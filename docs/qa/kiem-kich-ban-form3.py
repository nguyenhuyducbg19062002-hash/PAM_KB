#!/usr/bin/env python
"""Kiểm kịch bản FORM 3 (mẫu sếp Sơn, IDEA_11_12_01 SECRET BRIDE) TRƯỚC khi nạp vào PAM.

Chỉ đọc, không sửa file. Báo các chỗ mà PAM đã từng render lỗi (xem docs/QUY-CHUAN-KICH-BAN-FORM3-2026-12-15.md).

    python -X utf8 docs/qa/kiem-kich-ban-form3.py KICH_BAN.docx [MA.xlsx] [--out bao-cao.md]

Mã kiểm (K1…K12) trùng với mục 3 của file quy chuẩn. Mức: LỖI = phải sửa kịch bản trước khi chạy;
CẢNH BÁO = PAM sẽ tự xử lý nhưng nên xem lại; GHI CHÚ = chỉ để biết.
"""
import re
import sys
from collections import defaultdict
from itertools import combinations

import docx  # python-docx

WPM = 145          # nhịp đọc kịch bản dùng (dòng "Duration check")
CLIP_SEC = 14      # nội dung tối đa 1 clip PAM (15 s = 14 s + 1 s giữ)
MAX_PEOPLE = 3     # gate PAM: tối đa 3 người / segment
DLG = re.compile(r'^([A-Z][A-Z .\'/&-]+?) \((.*?)\): [“"](.*)[”"]\s*$')
SAY_VERB = re.compile(r'(?<!\w)(yêu cầu|đề nghị|giải thích|kể|nhắc|khoe|hỏi|trả lời|phản đối|chào|phụ họa|'
                      r'bàn tán|xì xào|cảm ơn|xin lỗi)(?!\w)')
# danh từ / cử chỉ không phải lời nói: "đưa yêu cầu bảo toàn", "bài viết đặt câu hỏi", "cúi đầu chào", "tin nhắn: … yêu cầu"
NOT_SPEECH = re.compile(r'(đưa|trình|nhận|gửi|đặt|ký|bản|tờ|đơn|câu|tay|đầu|cúi|gật)\s*$|tin nhắn|bài viết|màn hình')
PENDING = re.compile(r'chờ duyệt|cần duyệt|chưa có trong nguồn|chờ xác nhận|chưa xác định')
TIME_JUMP = re.compile(r'dần sáng|khi trời sáng|trời tối dần|vài phút sau|một lúc sau|hôm sau|ngủ thiếp|nhiều giờ sau')
GROUP_LISTENER = re.compile(r'nói với (khách mời|hội đồng|mọi người|nhóm|cả phòng|các |đám đông)')
WORD = re.compile(r"[A-Za-z0-9’']+")


def speech_without_line(a):
    """Đoạn hành động có người nói (khoe, hỏi, yêu cầu…) mà không có câu thoại trong ngoặc kép."""
    for m in SAY_VERB.finditer(a):
        before = a[max(0, m.start() - 90):m.start()]
        if not NOT_SPEECH.search(before.split('.')[-1]):
            return True
    return False


def words(s):
    return len(WORD.findall(s))


def parse_docx(path):
    d = docx.Document(path)
    scenes, sc, bt = [], None, None
    for p in d.paragraphs:
        t, st = p.text.strip(), p.style.name
        if not t:
            continue
        m = re.match(r'(EP\d\d-SC\d\d) – (.*)', t)
        if st.startswith('Heading 1') and m:
            sc = dict(id=m[1], name=m[2], meta={}, beats=[])
            scenes.append(sc)
            bt = None
            continue
        if st.startswith('Heading 1'):
            sc, bt = None, None
            continue
        if not sc:
            continue
        m = re.match(r'(EP\d\d-SC\d\d-B\d\d).*\((\d+)s\)', t)
        if st.startswith('Heading 3') and m:
            bt = dict(id=m[1], sec=int(m[2]), lines=[], acts=[])
            sc['beats'].append(bt)
            continue
        if st.startswith('Heading'):
            bt = None
            continue
        m = re.match(r'(CHARACTERS|LOCATION|Duration check|OPENING STATE[^:]*|Continuity|TIMECODE / DURATION|'
                     r'Ghi chú nội bộ[^:]*):\s*(.*)', t)
        if m and not bt:
            sc['meta'][m[1].split(' ')[0]] = m[2]
            continue
        if bt:
            dm = DLG.match(t)
            (bt['lines'].append((dm[1].strip(), dm[2], dm[3])) if dm else bt['acts'].append(t))
    return scenes


def parse_xlsx(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True)
    ids, scene_map = {}, {}
    if 'Tong_Quan' in wb.sheetnames:
        for r in wb['Tong_Quan'].iter_rows(values_only=True):
            if r and r[0] and str(r[0]).startswith('@'):
                ids[str(r[0])] = dict(kind=r[1], label=r[2] or '', desc=r[3] or '', status=r[4] or '', scenes=r[5] or '')
    if 'Scene_Map' in wb.sheetnames:
        for r in wb['Scene_Map'].iter_rows(values_only=True):
            if r and r[1] and str(r[1]).startswith('EP'):
                scene_map[str(r[1])] = set(re.findall(r'@(?:CHAR|EXTRAS)-[A-Z-]+-\d+', f"{r[5] or ''};{r[6] or ''}"))
    return ids, scene_map


def look_pairs(ids):
    """Cặp nhân vật gốc cùng cảnh có màu da + màu tóc giống nhau (theo chữ mô tả) — xem bằng mắt ảnh trước khi render."""
    base = {}
    for k, v in ids.items():
        if v['kind'] != 'CHAR' or 'VOICE ONLY' in v['status']:
            continue
        root = re.search(r'Mã gốc:\s*(@\S+)', v['desc'])
        root = root[1] if root else k
        ident = re.search(r'Nhận diện:\s*([^|]*)', v['desc'])
        ident = (ident[1] if ident else v['desc']).lower()
        b = base.setdefault(root, dict(label=v['label'], ident=ident, scenes=set()))
        b['scenes'] |= {s.strip()[:9] for s in v['scenes'].split(';') if s.strip()}
    out = []
    for (a, x), (b, y) in combinations(base.items(), 2):
        if 'chờ' in x['ident'] or 'chờ' in y['ident']:
            continue
        skin = lambda s: (re.search(r'(?:^|\W)da ([^,;|.]+)', s) or [None, ''])[1].strip()
        hair = lambda s: (re.search(r'(?:^|\W)tóc ([^,;|.]+)', s) or [None, ''])[1].strip()
        colour = lambda h: h.split()[0] if h else ''
        same_skin = skin(x['ident']) and skin(x['ident']) == skin(y['ident'])
        same_hair = colour(hair(x['ident'])) and colour(hair(x['ident'])) == colour(hair(y['ident']))
        shared = x['scenes'] & y['scenes']
        if same_skin and same_hair and shared:
            out.append((a, b, x['label'], y['label'], len(shared), skin(x['ident']), hair(x['ident']), hair(y['ident'])))
    return sorted(out, key=lambda r: -r[4])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out_path = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out_path in args:
        args.remove(out_path)
    if not args:
        print(__doc__)
        return 2
    scenes = parse_docx(args[0])
    ids, scene_map = parse_xlsx(args[1]) if len(args) > 1 else ({}, {})
    R = defaultdict(list)  # (mã, mức, tiêu đề) -> dòng

    def add(code, level, title, line):
        R[(code, level, title)].append(line)

    n_beats = sum(len(s['beats']) for s in scenes)
    for s in scenes:
        toks = [t.strip() for t in s['meta'].get('CHARACTERS', '').split(';') if t.strip()]
        onscreen = [t for t in toks if t.startswith('@CHAR') and 'VOICE ONLY' not in t and 'OFF-SCREEN' not in t]
        dur = re.search(r'\|\s*(\d+)s', s['meta'].get('TIMECODE', ''))
        if dur and s['beats'] and int(dur[1]) != sum(b['sec'] for b in s['beats']):
            add('K1', 'LỖI', 'Tổng thời lượng beat ≠ thời lượng cảnh', f"{s['id']}: cảnh {dur[1]}s, cộng beat {sum(b['sec'] for b in s['beats'])}s")
        if scene_map and s['id'] in scene_map:
            d = set(re.findall(r'@(?:CHAR|EXTRAS)-[A-Z-]+-\d+', s['meta'].get('CHARACTERS', '')))
            if d != scene_map[s['id']]:
                add('K1', 'LỖI', 'Danh sách nhân vật docx ≠ xlsx', f"{s['id']}: chỉ xlsx {sorted(scene_map[s['id']] - d)}, chỉ docx {sorted(d - scene_map[s['id']])}")
        if ';' in s['meta'].get('LOCATION', ''):
            add('K9', 'CẢNH BÁO', 'Một cảnh có 2 địa điểm (phải tách clip ở chỗ đổi phòng)', f"{s['id']}: {s['meta']['LOCATION']}")
        if len(onscreen) > MAX_PEOPLE:
            sp = sorted({x[0] for b in s['beats'] for x in b['lines']})
            add('K7', 'CẢNH BÁO', f'Cảnh có hơn {MAX_PEOPLE} người trên hình (PAM chia cut ≤ {MAX_PEOPLE} người)',
                f"{s['id']}: {len(onscreen)} người; người có thoại: {', '.join(sp) or '—'}")
        for b in s['beats']:
            w = sum(words(x[2]) for x in b['lines'])
            if w and w / WPM * 60 > 0.8 * b['sec']:
                add('K6', 'CẢNH BÁO', 'Beat dày thoại (> 80% thời lượng là lời nói, ít chỗ cho phản ứng)',
                    f"{b['id']}: {w} từ ≈ {round(w / WPM * 60)}s / {b['sec']}s")
            if not b['lines'] and b['sec'] > CLIP_SEC:
                add('K12', 'CẢNH BÁO', 'Beat dài không thoại (montage / chỉ hành động) — dễ bị model tự thêm lời hoặc dồn sự kiện',
                    f"{b['id']}: {b['sec']}s, {len(b['acts'])} đoạn hành động")
            for who, par, txt in b['lines']:
                wc = words(txt)
                if '*' in txt:
                    add('K4', 'LỖI', 'Dấu * trong câu thoại (model có thể đọc thành tiếng / hiện chữ)', f"{b['id']} {who}: {txt[:70]}")
                if wc / WPM * 60 > CLIP_SEC - 2:
                    add('K5', 'CẢNH BÁO', f'Câu thoại dài > {CLIP_SEC - 2}s (không vừa 1 clip cùng phản ứng → PAM phải cắt đôi câu)',
                        f"{b['id']} {who}: {wc} từ ≈ {round(wc / WPM * 60)}s")
                if re.search(r'nhìn [A-Z][A-Z ]+, nói với', par):
                    add('K8', 'GHI CHÚ', 'Nhìn người này, nói với người khác (giữ đúng, PAM có luật hướng nhìn)', f"{b['id']} {who}: {par[-60:]}")
                if GROUP_LISTENER.search(par):
                    add('K8', 'GHI CHÚ', 'Thoại nói với cả nhóm (người nghe là nhóm, không phải 1 người)', f"{b['id']} {who}")
                if 'VOICE ONLY' in par or 'điện thoại' in par:
                    add('K10', 'GHI CHÚ', 'Thoại qua điện thoại / chỉ giọng (gate heard-only)', f"{b['id']} {who}")
            for a in b['acts']:
                quoted = re.findall(r'[“"]([^”"]+)[”"]', a)
                for q in quoted:
                    if q.upper() == q and re.search('[A-Z]', q):
                        add('K3', 'GHI CHÚ', 'Chữ trên màn hình / giấy (phải in đúng nguyên văn EN, không phải phụ đề)', f"{b['id']}: {q[:80]}")
                if speech_without_line(a) and not quoted:
                    add('K2', 'LỖI', 'Có người NÓI trong đoạn hành động nhưng không có câu thoại (model sẽ tự bịa lời hoặc câm)',
                        f"{b['id']}: {a[:150]}")
                if TIME_JUMP.search(a):
                    add('K9', 'CẢNH BÁO', 'Thời gian trôi bên trong 1 beat (đêm → sáng…): phải là 1 cut riêng có chuyển ánh sáng', f"{b['id']}: {a[:120]}")
                if re.search(r'@VIDEO-\d+|chiếu (video|clip)|video (cắt ghép|trên)', a):
                    add('K11', 'CẢNH BÁO', 'Video / màn hình có người bên trong (người trong màn hình phải đúng mặt nhân vật)', f"{b['id']}: {a[:120]}")
        note = s['meta'].get('Ghi', '')
        if PENDING.search(note):
            add('K13', 'LỖI', 'Mục còn "chờ duyệt / cần duyệt" ngay trong cảnh', f"{s['id']}: {note[:150]}")
    for k, v in ids.items():
        if PENDING.search(v['desc']) and v['kind'] in ('CHAR', 'EXTRAS', 'PROP'):
            add('K13', 'CẢNH BÁO', 'Tài nguyên còn "chờ duyệt" (PAM sẽ tự điền — nên chốt trước)', f"{k} {v['label']}: {v['desc'][:110]}")
    for a, b, la, lb, n, skin, ha, hb in look_pairs(ids):
        add('K10', 'CẢNH BÁO', 'Cặp nhân vật dễ lẫn mặt (cùng da, cùng màu tóc, có chung cảnh)',
            f"{a} ({la}) ↔ {b} ({lb}): da {skin}; tóc '{ha}' / '{hb}'; chung {n} cảnh")

    order = {'LỖI': 0, 'CẢNH BÁO': 1, 'GHI CHÚ': 2}
    md = [f"# Kiểm kịch bản FORM 3 — {args[0]}", '',
          f"{len(scenes)} cảnh, {n_beats} beat, {len(ids)} mã tài nguyên.", '']
    tally = defaultdict(int)
    for (code, level, title), lines in sorted(R.items(), key=lambda kv: (order[kv[0][1]], kv[0][0])):
        tally[level] += len(lines)
        md += [f"## {code} · {level} · {title} ({len(lines)})", ''] + [f"- {x}" for x in lines[:60]]
        if len(lines) > 60:
            md.append(f"- … còn {len(lines) - 60} dòng")
        md.append('')
    md.insert(3, 'Tổng: ' + ', '.join(f"{k} {tally[k]}" for k in order) + '\n')
    text = '\n'.join(md)
    if out_path:
        open(out_path, 'w', encoding='utf-8').write(text)
        print(f"Đã ghi {out_path} — " + ', '.join(f"{k} {tally[k]}" for k in order))
    else:
        print(text)
    return 1 if tally['LỖI'] else 0


if __name__ == '__main__':
    sys.exit(main())
