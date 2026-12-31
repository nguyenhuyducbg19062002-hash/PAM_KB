#!/usr/bin/env python3
"""Video-prompt workbook for the video tool, from a Continuity V1.1 film's export (code output only:
state.json for the segment order, export/image-en/<SEG>/prompt.txt and renderspec.json). Writes no image, calls nothing.

  python -I tools/export_video_xlsx.py <film dir> [<out.xlsx>]   write, then re-open and verify

Default output: <film dir>/handoff/<slug>-video-prompts.xlsx. Layout of the hero-name-v11 hand-off workbooks:
  sheet "seedance"   STT | Segment ID | Thời lượng (render seconds: duration_s + route tail pad, capped at the route's
                     max_render_s) | ID reference | Prompt Seedance ("N. " + prompt verbatim when the route's
                     prompt_prefix is "numbered", N = STT; amber = not render-ready)
  sheet "Ghi chú"    how to read the columns
  sheet "Trang thai" per segment: prompt exported / render-ready / what blocks render / images / prompt length
Clip films (state.json "clips", film.json "clips"; Owner unlock 2026-11-29): one row per clip, the render unit
(export/image-en/clips/<CLIP>/), STT = the clip's film-wide number, column B = the clip id (its segments joined by "+").
A missing reference image does not stop the workbook (the prompt text does not depend on it); the row is amber and
"Trang thai" names it. Refuses (exit 1, nothing written) on: a segment without export, an export marked NOT-CURRENT,
prompt.txt that does not match its renderspec sha256, @Image numbers that do not match the slots, more images than
the route allows, or an image file that the renderspec names but is not on disk.
"""
import hashlib
import json
import os
import re
import sys

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill

PLATFORM = "image-en"
HEAD = ["STT", "Segment ID", "Thời lượng", "ID reference", "Prompt Seedance"]
HEAD_CLIPS = ["STT", "Clip ID", "Thời lượng", "ID reference", "Prompt Seedance"]
WIDTHS = [6, 14, 11, 60, 120]
STATUS_HEAD = ["STT", "Segment ID", "Đã xuất prompt", "Sẵn sàng render", "Chặn render bởi", "Số ảnh", "Số ký tự prompt"]
STATUS_HEAD_CLIPS = ["STT", "Clip ID", "Đã xuất prompt", "Sẵn sàng render", "Chặn render bởi", "Số ảnh", "Số ký tự prompt"]
WRAP = Alignment(wrap_text=True, vertical="top")
GREY = PatternFill("solid", fgColor="DDDDDD")
AMBER = PatternFill("solid", fgColor="FFF2CC")
GREEN = PatternFill("solid", fgColor="E2EFDA")


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def route_of(state):
    route = state.get("route")
    routes = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "config", "routes.json")
    if isinstance(route, dict):
        route = route.get("id")
    return load_json(routes)["routes"].get(route or "") or {}


def max_images(film_dir, state):
    return route_of(state).get("max_images", 10)


def cell_prompt(r):
    """Column E: the prompt with the route's prefix. "numbered" = "N. " before the prompt, N = STT (Owner practice)."""
    return f"{r['stt']}. {r['prompt']}" if r["numbered"] else r["prompt"]


def rows(film_dir):
    state = load_json(os.path.join(film_dir, "state.json"))
    if state.get("continuity") != "v1.1":
        sys.exit("not a Continuity V1.1 film (state.json has no \"continuity\": \"v1.1\"): run the pipeline first")
    cap = max_images(film_dir, state)
    numbered = route_of(state).get("prompt_prefix") == "numbered"
    out, fails = [], []
    # Ark Studio writes a prompt of its own, from the name alone, for an id this workbook uses and the reference workbook
    # has no row for (2026-12-28: CHAR-DOOR-BULWARK came out as a door). So every id has a row there, or its image.
    man = os.path.join(film_dir, "reference-prompts", "BOARD-PROMPTS.json")
    rowed = {r["reference_id"] for r in load_json(man)["rows"]} if os.path.exists(man) else None
    clips = state.get("clips")
    units = [dict(s, segment=s["clip"], g3_ready=s.get("stage") == "exported") for s in clips] if clips is not None else state["segments"]
    for k, s in enumerate(units, 1):
        seg = s["segment"]
        d = os.path.join(film_dir, "export", PLATFORM, "clips", seg) if clips is not None else os.path.join(film_dir, "export", PLATFORM, seg)
        if not os.path.exists(os.path.join(d, "renderspec.json")):
            why = "export is NOT-CURRENT (a part's image changed: accept it by segment name)" if os.path.exists(os.path.join(d, "NOT-CURRENT.md")) else f"no export ({s.get('stage')})"
            fails.append(f"{seg}: {why}")
            continue
        if os.path.exists(os.path.join(d, "NOT-CURRENT.md")):
            fails.append(f"{seg}: export is NOT-CURRENT")
        spec = load_json(os.path.join(d, "renderspec.json"))
        with open(os.path.join(d, "prompt.txt"), encoding="utf-8") as f:
            prompt = f.read()
        if hashlib.sha256(prompt.encode("utf-8")).hexdigest() != spec["prompt_sha256"]:
            fails.append(f"{seg}: prompt.txt does not match renderspec sha256")
        used = sorted({int(n) for n in re.findall(r"@Image (\d+)\b", prompt)})
        slots = [im["slot"] for im in spec["images"]]
        if used != list(range(1, len(slots) + 1)) or slots != list(range(1, len(slots) + 1)):
            fails.append(f"{seg}: prompt @Image {used} vs slots {slots}")
        if len(slots) > cap:
            fails.append(f"{seg}: {len(slots)} images > {cap} (route)")
        for im in spec["images"]:
            if im.get("file") and not os.path.exists(os.path.join(d, im["file"])):
                fails.append(f"{seg}: {im['file']} not on disk")
        for im in spec["images"]:
            rid = im.get("image_id") or im["entity"]
            if rowed is not None and rid not in rowed and not im.get("file"):
                fails.append(f"{seg}: {rid} has no image and no row in the reference workbook; the image tool would invent it from its name")
        ids = "\n".join(f"{im['token']} = {im.get('image_id') or im['entity']}" for im in spec["images"])
        out.append(dict(stt=k, seg=seg, dur=spec["route"]["render_duration_s"], ids=ids, prompt=prompt, ready=bool(s.get("render_ready")),
                        g3=bool(s.get("g3_ready")), blocked="; ".join(spec.get("render_blocked_by") or []) or None,
                        n=len(slots), chars=len(prompt), numbered=numbered))
    return out, fails, clips is not None


def style(ws, widths):
    for i, w in enumerate(widths):
        ws.column_dimensions[chr(65 + i)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = WRAP
    for c in ws[1]:
        c.font = Font(bold=True); c.fill = GREY; c.alignment = WRAP
    ws.freeze_panes = "A2"


def write(film_dir, rs, out, by_clip=False):
    head = HEAD_CLIPS if by_clip else HEAD
    wb = Workbook(); ws = wb.active; ws.title = "seedance"
    ws.append(head)
    for r in rs:
        ws.append([r["stt"], r["seg"], r["dur"], r["ids"], cell_prompt(r)])
        if not r["ready"]:
            for c in ws[ws.max_row]:
                c.fill = AMBER
    style(ws, WIDTHS)
    ws.auto_filter.ref = ws.dimensions
    n = wb.create_sheet("Ghi chú")
    mx = route_of(load_json(os.path.join(film_dir, "state.json"))).get("max_render_s", 30)
    fc = load_json(os.path.join(film_dir, "film.json")).get("clips") or {}
    ms = fc.get("max_segments", 2)
    span = "1 hoặc 2 segment" if ms == 2 else f"1 tới {ms} segment"
    eps = "" if not fc.get("cross_episode") else "; clip có thể nối cuối tập này với đầu tập sau (cắt khi dựng tại mốc HARD CUT)"
    for row in [("Mục", "Nội dung"),
                ("Nguồn", os.path.abspath(film_dir) + (r"\export\image-en\clips\<Clip>\prompt.txt" if by_clip else r"\export\image-en\<Segment>\prompt.txt") + ", nguyên văn (sha256 khớp renderspec)."),
                ("Thời lượng", "Cột C = số giây cần render = duration_s của " + ("clip (tổng các segment)" if by_clip else "segment") + " + 1 s đuôi (route duration_pad_s), tối đa " + str(mx) + " s (route max_render_s): prompt " + str(mx - 6) + " s ghi " + str(mx - 5) + ", prompt " + str(mx) + " s ghi " + str(mx) + ". Mốc thời gian trong prompt vẫn theo duration_s; giây đuôi để có khoảng cắt khi edit."),
                *([("Clip", "Mỗi dòng là một clip để render: " + span + " của các scene liền nhau" + ("" if eps else " trong cùng một tập") + ", nối bằng cú cắt cứng" + eps + " (Clip ID = các segment nối bằng '+'). Thời điểm cắt cảnh có trong prompt (HARD CUT at …s) và trong clips.json.")] if by_clip else []),
                ("Tiền tố", "Cột E = \"N. \" + prompt nguyên văn, N = STT (route prompt_prefix \"numbered\"). FINAL_VIDEO_PROMPTS.txt dùng cùng số."),
                ("Ảnh", "Cột D: '@Image N = ID', đúng thứ tự upload = @Image 1..N trong prompt. Ảnh là references\\<ID>.png do anh/chị tạo từ Excel tham chiếu."),
                ("Dòng vàng", "Chưa sẵn sàng render: thiếu ảnh tham chiếu hoặc còn quyết định mở (xem sheet 'Trang thai'). Prompt không đổi khi thêm ảnh; chạy lại pipeline để cập nhật trạng thái.")]:
        n.append(list(row))
    style(n, [14, 130])
    st = wb.create_sheet("Trang thai")
    st.append(STATUS_HEAD_CLIPS if by_clip else STATUS_HEAD)
    for r in rs:
        st.append([r["stt"], r["seg"], "CÓ" if r["g3"] else "KHÔNG", "CÓ" if r["ready"] else "KHÔNG", r["blocked"], r["n"], r["chars"]])
        st.cell(st.max_row, 4).fill = GREEN if r["ready"] else AMBER
    style(st, [6, 14, 12, 12, 110, 8, 12])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    wb.save(out)
    back = load_workbook(out)
    got = list(back["seedance"].iter_rows(values_only=True))
    bad = [r["seg"] for r, g in zip(rs, got[1:]) if list(g) != [r["stt"], r["seg"], r["dur"], r["ids"], cell_prompt(r)]]
    if back.sheetnames[0] != "seedance" or list(got[0]) != head or len(got) - 1 != len(rs) or bad:
        sys.exit(f"verify failed: {bad or 'layout / row count'}")


def main(argv):
    sys.stdout.reconfigure(encoding="utf-8")
    if len(argv) < 2:
        sys.exit(__doc__)
    film_dir = argv[1]
    slug = load_json(os.path.join(film_dir, "film.json"))["slug"]
    out = argv[2] if len(argv) > 2 else os.path.join(film_dir, "handoff", f"{slug}-video-prompts.xlsx")
    rs, fails, by_clip = rows(film_dir)
    if fails:
        sys.exit("NOT WRITTEN:\n" + "\n".join(fails))
    write(film_dir, rs, out, by_clip)
    print(f"{out}: {len(rs)} {'clip' if by_clip else 'segment'} rows, {sum(r['ready'] for r in rs)} render-ready, verified")


if __name__ == "__main__":
    main(sys.argv)
