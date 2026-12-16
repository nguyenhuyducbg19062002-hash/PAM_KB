"""Kiểm contract bộ 6 file Omni trước khi đưa sang Studio_tool / Google Flow, rồi giao (tùy chọn).

Chạy:  python -I docs/qa/flow_contract.py <thư mục 6 file> [--expect 30] [--deliver <đích>] [--json out.json]
Mã thoát: 0 đạt · 1 sai contract (in từng lỗi kèm file:dòng) · 2 sai tham số.
--deliver chỉ chạy khi contract đạt: chép 6 file vào thư mục tạm cạnh đích rồi đổi tên (không để đích dở dang),
ghi MANIFEST.sha256; chạy lại với cùng nguồn cho kết quả giống từng byte.
"""
import argparse, hashlib, json, os, re, shutil, sys

FILES = ["FINAL_VIDEO_PROMPTS.txt", "all-video-prompts.xlsx", "reference-id-list.txt",
         "reference-prompts.txt", "reference-prompts.xlsx", "voice-overlay.xlsx"]
VIDEO_HEADER = ["STT segment", "Nội dung prompt của segment", "Reference IDs", "Thời lượng (giây)",
                "Tóm tắt segment (tiếng Việt)"]
REF_HEADER = ["STT", "Reference ID", "Prompt tạo reference"]
RENDER_SECONDS = {4, 6, 8, 10, 15}          # độ dài Flow/Vidora tạo được (PipelineService.RENDER_SECONDS)
ID_RE = re.compile(r"@((?:CHAR|LOC|PROP)-[A-Za-z0-9-]*[A-Za-z0-9])")  # bắt cả chữ thường để báo lỗi, Studio_tool phân biệt hoa thường
LIST_RE = re.compile(r"^(\d+)\. (.*)$")
BLOCK_RE = re.compile(r"\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)s\]")
WIDE_RE = re.compile(r"Shot size: (Extreme wide|Wide|Full|Medium wide|Medium long|Establishing)", re.I)
MAX_REFS, MAX_PEOPLE, MAX_CHARS = 10, 3, 5000  # Omni: >10 ảnh thì Studio_tool dừng cả clip; ≥3 người hỏng ~42%; >5000 ký tự chỉ thống kê (over_chars)
DOUBLE_RE = re.compile(r"\b(\w{2,}) \1\b")
NOSPACE_RE = re.compile(r"[a-z][.,;][A-Z][a-z]")
VAGUE_RE = re.compile(r"\b(somewhere|nearby|near the|off to the side|in the background somewhere)\b", re.I)


def same(a, b):
    """txt gộp prompt thành 1 dòng, xlsx giữ xuống dòng: so sau khi gộp khoảng trắng."""
    return " ".join(a.split()) == " ".join(b.split())


class Report:
    def __init__(self):
        self.errors, self.warnings, self.stats = [], [], {}

    def err(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"{where}: {msg}")


def numbered_lines(path, rep):
    """Đọc file dạng 'N. nội dung' mỗi dòng; số phải liên tục từ 1."""
    out = []
    with open(path, encoding="utf-8-sig") as f:
        for i, raw in enumerate(f, 1):
            line = raw.rstrip("\r\n")
            if not line.strip():
                continue
            m = LIST_RE.match(line)
            if not m:
                rep.err(f"{os.path.basename(path)}:{i}", "dòng không có dạng 'N. nội dung'")
                continue
            n, body = int(m.group(1)), m.group(2).strip()
            if n != len(out) + 1:
                rep.err(f"{os.path.basename(path)}:{i}", f"số thứ tự {n}, cần {len(out) + 1}")
            if not body:
                rep.err(f"{os.path.basename(path)}:{i}", "nội dung rỗng")
            out.append(body)
    return out


def sheet_rows(path, rep):
    import openpyxl  # lỗi import phải nổi lên: thiếu openpyxl là thiếu môi trường, không phải "đạt"
    wb = openpyxl.load_workbook(path, read_only=True)
    ws = wb.worksheets[0]
    rows = [["" if c is None else str(c).strip() for c in r] for r in ws.iter_rows(values_only=True)]
    names = [w.title for w in wb.worksheets]
    wb.close()
    return rows, names


def check_header(rows, want, where, rep):
    if not rows or rows[0][:len(want)] != want:
        rep.err(where, f"tiêu đề cột phải bắt đầu bằng {want}, đang là {rows[0] if rows else '(trống)'}")
        return False
    return True


STOP = {"the", "a", "an", "of", "on", "in", "at", "to", "and", "her", "his", "their", "with", "from", "into", "over",
        "frame", "shot", "camera", "same", "side", "left", "right", "centre", "center", "edge", "foreground", "background"}


def near_repeat(text, window=6):
    """Cụm 3 từ có ≥ 2 từ nội dung lặp lại sau ≤ 3 từ chen giữa — dấu vết bước rút gọn của engine
    ("the gold ring with a small green stone gold with its small green stone glinting").
    Bỏ mã @ID và mẫu cố ý "goes to X and reaches X"."""
    for sentence in re.split(r"[.;:!?]", ID_RE.sub(" ", text)):  # lỗi nằm trong một câu
        words = re.findall(r"[A-Za-z']+", sentence.lower())
        seen = {}
        for i in range(len(words) - 2):
            tri = tuple(words[i:i + 3])
            if sum(1 for w in tri if w not in STOP and len(w) > 3) < 2:
                continue
            j = seen.get(tri)
            if j is not None and 3 <= i - j <= window and "reaches" not in words[j:i]:
                return " ".join(words[j:i + 3])
            seen[tri] = i
    return None


def check_prompt(n, body, ref_col, duration, rep):
    """Luật trong 1 prompt video: thời lượng, ID khai báo/đính kèm, timeline liền mạch, block có cỡ cảnh + hành động."""
    where = f"prompt {n}"
    m = re.search(r"Requested duration: (\d+) seconds", body)
    if not m:
        rep.err(where, "thiếu 'Requested duration: N seconds'")
    elif int(m.group(1)) != duration:
        rep.err(where, f"thời lượng trong prompt {m.group(1)}s khác cột Thời lượng {duration}s")
    if duration not in RENDER_SECONDS:
        rep.err(where, f"thời lượng {duration}s không thuộc {sorted(RENDER_SECONDS)} (Flow làm tròn → model bịa phần thừa)")

    binding = body.split("SCENE STATE")[0] if "SCENE STATE" in body else ""
    if "REFERENCE BINDING" not in body or not binding:
        rep.err(where, "thiếu REFERENCE BINDING / SCENE STATE")
    declared = set(re.findall(ID_RE.pattern + " = ", binding))
    used = set(ID_RE.findall(body))
    for i in sorted(x for x in used if x != x.upper()):
        rep.err(where, f"@{i} có chữ thường (tên ảnh/mã của Studio_tool phân biệt hoa thường)")
    attached = set(ref_col)
    for i in sorted(used - declared):
        rep.err(where, f"@{i} được dùng nhưng không khai báo trong REFERENCE BINDING")
    for i in sorted(declared - attached):
        rep.err(where, f"@{i} khai báo nhưng không có trong cột Reference IDs (Studio_tool sẽ không đính kèm ảnh)")
    for i in sorted(attached - declared):
        rep.err(where, f"{i} đính kèm nhưng prompt không khai báo (ảnh thừa, Flow dễ đưa người/vật lạ vào)")
    if len(attached) > MAX_REFS:
        rep.err(where, f"{len(attached)} ảnh đính kèm, Omni nhận tối đa {MAX_REFS}")
    people = sorted(i for i in attached if i.startswith("CHAR-"))
    if len(people) > MAX_PEOPLE:
        rep.err(where, f"{len(people)} nhân vật có ảnh ({', '.join(people)}), tối đa {MAX_PEOPLE} để không lẫn mặt")
    for rx, what in ((DOUBLE_RE, "lặp chữ"), (NOSPACE_RE, "thiếu dấu cách sau dấu câu")):
        m2 = rx.search(body)
        if m2:
            rep.warn(where, f"{what}: '{m2.group(0)}'")
    if not any(i.startswith("LOC-") for i in attached):
        rep.err(where, "không có ảnh bối cảnh LOC- (mất mỏ neo không gian)")

    timeline = body.split("TIMELINE", 1)[1] if "TIMELINE" in body else ""
    blocks = list(BLOCK_RE.finditer(timeline))
    if not blocks:
        rep.err(where, "TIMELINE không có block [a-bs]")
        return {}
    t = 0.0
    for b in blocks:
        a, e = float(b.group(1)), float(b.group(2))
        if abs(a - t) > 1e-6 or e <= a:
            rep.err(where, f"block [{b.group(1)}-{b.group(2)}s] không nối liền (cần bắt đầu ở {t:g}s)")
        t = e
    if t > duration - 1 + 1e-6:
        rep.err(where, f"nội dung kết thúc ở {t:g}s, phải ≤ {duration - 1}s để còn khung giữ cuối")
    if "[final hold]" not in timeline:
        rep.err(where, "thiếu [final hold] (khung giữ cuối)")
    chunks = BLOCK_RE.split(timeline)[3::3]  # nội dung sau mỗi [a-bs]
    for k, c in enumerate(chunks, 1):
        c = c.split("[final hold]")[0]
        if "Shot size:" not in c:
            rep.err(where, f"block {k} thiếu 'Shot size:'")
        if "Action:" not in c:
            rep.err(where, f"block {k} thiếu 'Action:' (cảnh không thoại phải có hành động đọc được)")
        rp = near_repeat(c)
        if rp:
            rep.warn(where, f"block {k} lặp cụm từ (câu hỏng?): '{rp}'")
        if VAGUE_RE.search(c):
            rep.warn(where, f"block {k} có từ chỉ vị trí mơ hồ: '{VAGUE_RE.search(c).group(0)}'")
    first = chunks[0] if chunks else ""
    return {
        "blocks": len(blocks),
        "dialogue": "Dialogue:" in timeline,
        "closeup": bool(re.search(r"Shot size: (Extreme close-up|Close-up|Medium close-up)", timeline, re.I)),
        "opens_wide": bool(WIDE_RE.search(first)),
        "location": next((i for i in ref_col if i.startswith("LOC-")), ""),
        "chars": len(body),
    }


def check(folder, expect):
    rep = Report()
    missing = [f for f in FILES if not os.path.isfile(os.path.join(folder, f))]
    for f in missing:
        rep.err(f, "thiếu file")
    if missing:
        return rep
    p = lambda f: os.path.join(folder, f)

    prompts = numbered_lines(p("FINAL_VIDEO_PROMPTS.txt"), rep)
    ids = numbered_lines(p("reference-id-list.txt"), rep)
    ref_prompts = numbered_lines(p("reference-prompts.txt"), rep)
    rep.stats.update(prompts=len(prompts), references=len(ids))
    if expect and len(prompts) != expect:
        rep.err("FINAL_VIDEO_PROMPTS.txt", f"có {len(prompts)} prompt, cần đúng {expect}")
    if len(set(prompts)) != len(prompts):
        rep.err("FINAL_VIDEO_PROMPTS.txt", "có prompt trùng nhau từng chữ")
    if len(set(ids)) != len(ids):
        rep.err("reference-id-list.txt", "có ID trùng")
    if len(ref_prompts) != len(ids):
        rep.err("reference-prompts.txt", f"{len(ref_prompts)} prompt ảnh cho {len(ids)} ID")

    rows, _ = sheet_rows(p("reference-prompts.xlsx"), rep)
    if check_header(rows, REF_HEADER, "reference-prompts.xlsx", rep):
        body = [r for r in rows[1:] if any(r)]
        if [r[1] for r in body] != ids:
            rep.err("reference-prompts.xlsx", "cột Reference ID khác thứ tự/nội dung reference-id-list.txt")
        for k, r in enumerate(body, 1):
            if k <= len(ref_prompts) and not same(r[2], f"{k}. {ref_prompts[k - 1]}"):
                rep.err(f"reference-prompts.xlsx:{k + 1}", "prompt ảnh khác reference-prompts.txt")

    rows, _ = sheet_rows(p("all-video-prompts.xlsx"), rep)
    segs = []
    if check_header(rows, VIDEO_HEADER, "all-video-prompts.xlsx", rep):
        body = [r for r in rows[1:] if any(r)]
        if len(body) != len(prompts):
            rep.err("all-video-prompts.xlsx", f"{len(body)} dòng, FINAL_VIDEO_PROMPTS.txt có {len(prompts)}")
        used_ids = set()
        for k, r in enumerate(body, 1):
            where = f"all-video-prompts.xlsx:{k + 1}"
            if r[0] != str(k):
                rep.err(where, f"STT '{r[0]}', cần {k}")
            if k <= len(prompts) and not same(r[1], f"{k}. {prompts[k - 1]}"):
                rep.err(where, "nội dung prompt khác FINAL_VIDEO_PROMPTS.txt")
            refs = [x.strip() for x in r[2].split(";") if x.strip()]
            if len(set(refs)) != len(refs):
                rep.err(where, f"Reference IDs có mã lặp ({r[2]}): Studio_tool gửi trùng ảnh, lệch thứ tự ảnh")
            for x in refs:
                if x not in ids:
                    rep.err(where, f"Reference ID {x} không có trong reference-id-list.txt")
            used_ids.update(refs)
            if not r[4]:
                rep.err(where, "thiếu tóm tắt tiếng Việt")
            try:
                dur = int(r[3])
            except ValueError:
                rep.err(where, f"thời lượng '{r[3]}' không phải số nguyên")
                continue
            info = check_prompt(k, r[1].split(". ", 1)[1] if ". " in r[1] else r[1], refs, dur, rep)
            info.update(n=k, seconds=dur)
            segs.append(info)
        for x in ids:
            if x not in used_ids:
                rep.err("reference-id-list.txt", f"{x} không segment nào dùng (ảnh thừa)")

    _, names = sheet_rows(p("voice-overlay.xlsx"), rep)
    if "voice-overlay" not in names:
        rep.err("voice-overlay.xlsx", f"thiếu sheet 'voice-overlay' (có {names})")

    # luật cấp phim: đủ cận mặt, cảnh không thoại, mở cảnh mới bằng cỡ rộng để neo không gian
    if segs:
        rep.stats.update(
            seconds=sum(s["seconds"] for s in segs),
            closeup_segments=sum(1 for s in segs if s.get("closeup")),
            max_chars=max(s.get("chars", 0) for s in segs),
            over_chars=[s["n"] for s in segs if s.get("chars", 0) > MAX_CHARS],
            silent_segments=[s["n"] for s in segs if not s.get("dialogue")],
            scene_openers=[],
        )
        prev = None
        for s in segs:
            if s.get("location") and s["location"] != prev:
                rep.stats["scene_openers"].append(s["n"])
                if not s.get("opens_wide"):
                    rep.warn(f"prompt {s['n']}", f"vào bối cảnh {s['location']} mà block đầu không phải cỡ rộng (thiếu mỏ neo không gian)")
            prev = s.get("location") or prev
        if rep.stats["closeup_segments"] < max(1, len(segs) // 5):
            rep.err("phim", f"chỉ {rep.stats['closeup_segments']} segment có cận mặt (cần ≥ {max(1, len(segs) // 5)})")
    return rep


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


class DeliverRefused(Exception):
    pass


def deliver(src, dest):
    """Thư mục đích chỉ chứa 6 file + MANIFEST. Không bao giờ xóa thứ khác (vd `Ảnh tham chiếu/` của thư mục giao PAM):
    đích trùng / lồng nguồn hoặc có file lạ → từ chối. Thay bằng đổi tên: đích cũ → .old, .tmp → đích, rồi xóa .old."""
    src, dest = os.path.realpath(src), os.path.realpath(dest)
    if os.path.normcase(src) == os.path.normcase(dest) or \
            os.path.normcase(dest).startswith(os.path.normcase(src) + os.sep) or \
            os.path.normcase(src).startswith(os.path.normcase(dest) + os.sep):
        raise DeliverRefused(f"đích {dest} trùng hoặc lồng với nguồn {src}")
    own = set(FILES) | {"MANIFEST.sha256"}
    if os.path.exists(dest):
        foreign = sorted(set(os.listdir(dest)) - own)
        if foreign:
            raise DeliverRefused(f"đích {dest} có thứ khác 6 file + MANIFEST ({', '.join(foreign[:5])}) — chọn thư mục riêng")
    tmp, old = dest + ".tmp", dest + ".old"
    for d in (tmp, old):
        if os.path.exists(d):
            shutil.rmtree(d)
    os.makedirs(tmp)
    for f in FILES:
        shutil.copyfile(os.path.join(src, f), os.path.join(tmp, f))
    with open(os.path.join(tmp, "MANIFEST.sha256"), "w", encoding="utf-8", newline="\n") as m:
        for f in FILES:
            m.write(f"{sha256(os.path.join(tmp, f))}  {f}\n")
    if os.path.exists(dest):
        os.replace(dest, old)
    os.replace(tmp, dest)
    if os.path.exists(old):
        shutil.rmtree(old)
    return dest


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):  # console Windows mặc định cp1252, không in được tiếng Việt
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("folder")
    ap.add_argument("--expect", type=int, default=0, help="số prompt video bắt buộc (0 = không ép)")
    ap.add_argument("--deliver", help="thư mục giao (chỉ chép khi contract đạt)")
    ap.add_argument("--json", help="ghi kết quả ra file JSON")
    a = ap.parse_args(argv)
    if not os.path.isdir(a.folder):
        print(f"Không thấy thư mục {a.folder}", file=sys.stderr)
        return 2
    rep = check(a.folder, a.expect)
    for w in rep.warnings:
        print("CẢNH BÁO", w)
    for e in rep.errors:
        print("LỖI", e)
    print("THỐNG KÊ", json.dumps(rep.stats, ensure_ascii=False))
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump({"errors": rep.errors, "warnings": rep.warnings, "stats": rep.stats}, f, ensure_ascii=False, indent=1)
    if rep.errors:
        print(f"KHÔNG ĐẠT: {len(rep.errors)} lỗi contract", file=sys.stderr)
        return 1
    if a.deliver:
        try:
            print("ĐÃ GIAO", deliver(a.folder, a.deliver))
        except DeliverRefused as e:
            print(f"KHÔNG GIAO: {e}", file=sys.stderr)
            return 3
    print(f"ĐẠT: {rep.stats.get('prompts')} prompt, {rep.stats.get('references')} reference")
    return 0


if __name__ == "__main__":
    sys.exit(main())
