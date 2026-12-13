"""Render ledger (S8, Owner approval 2026-11-30): which clips of a film are already rendered, read from the Owner's
render list and checked against the clips the pipeline really produces.

    python -I tools/render_ledger.py films/<slug> <render list .xlsx> [--baseline <export dir>] [--pending <pending .xlsx>] [--write]

- The render list is the Owner's workbook (sheet "Doi soat 116": STT, Clip ID, Trang thai render).
- Status, from the cell text (kept verbatim in `source_status`):
    DA_RENDER ... RENDER_LAI_*   -> rerender_approved (rendered; the Owner asked for it to be rendered again)
    DA_RENDER ...                -> locked (rendered and immutable)
    EXCLUDED_BY_USER             -> locked (rendered; the Owner excluded it from any new render)
    CHUA_RENDER ...              -> not_rendered
- Checks (any failure: nothing is written, exit 1): every Clip ID exists in clips.json; the STT is that clip's place
  in clips.json; no clip or STT twice (duplicate rows are listed); an unknown status cell; with --pending, no row of
  the pending workbook is a locked clip.
- prompt_sha256: sha256 of export/<platform>/clips/<CLIP>/prompt.txt in --baseline (default: the film's export).
- Without --write the counts and findings are printed only (dry run).
"""
import hashlib
import json
import os
import sys

import openpyxl


def main():
    args = sys.argv[1:]
    if len(args) < 2:
        print(__doc__)
        return 2
    film_dir, xlsx = args[0], args[1]
    opt = lambda k: args[args.index(k) + 1] if k in args else None
    baseline = opt('--baseline') or os.path.join(film_dir, 'export')
    pending_x = opt('--pending')
    write = '--write' in args
    film = json.load(open(os.path.join(film_dir, 'film.json'), encoding='utf-8'))
    clips = json.load(open(os.path.join(film_dir, 'clips.json'), encoding='utf-8'))['clips']
    order = {c['clip']: i + 1 for i, c in enumerate(clips)}
    by_id = {c['clip']: c for c in clips}
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    ws = wb['Doi soat 116'] if 'Doi soat 116' in wb.sheetnames else wb.worksheets[0]
    rows = list(ws.iter_rows(values_only=True))
    head = [str(h or '').strip() for h in rows[0]]
    col = lambda name: next(i for i, h in enumerate(head) if h.lower().startswith(name.lower()))
    c_stt, c_id, c_st = col('STT'), col('Clip ID'), col('Trạng thái render')
    errors, seen, seen_stt, out = [], {}, {}, []
    for n, r in enumerate(rows[1:], start=2):
        if r[c_id] is None and r[c_stt] is None:
            continue
        cid = str(r[c_id]).strip()
        stt = int(r[c_stt]) if r[c_stt] is not None else None
        cell = str(r[c_st] or '').strip()
        if cid in seen:
            errors.append(f'row {n}: {cid} already on row {seen[cid]} (duplicate)')
            continue
        seen[cid] = n
        if stt in seen_stt:
            errors.append(f'row {n}: STT {stt} already used by {seen_stt[stt]}')
        seen_stt[stt] = cid
        if cid not in by_id:
            errors.append(f'row {n}: {cid} is not a clip of clips.json')
            continue
        if order[cid] != stt:
            errors.append(f'row {n}: {cid} has STT {stt}, clips.json places it at {order[cid]}')
        if cell.startswith('DA_RENDER') and 'RENDER_LAI' in cell:
            status = 'rerender_approved'
        elif cell.startswith('DA_RENDER') or cell.startswith('EXCLUDED_BY_USER'):
            status = 'locked'
        elif cell.startswith('CHUA_RENDER'):
            status = 'not_rendered'
        else:
            errors.append(f'row {n}: {cid}: unknown status "{cell}"')
            continue
        segs = []
        for s in by_id[cid]['segments']:
            sj = json.load(open(os.path.join(film_dir, 'segments', s, 'segment.json'), encoding='utf-8'))
            segs.append({'segment': s, 'scene': sj['scene'], 'beats': sj['beats'], 'duration_s': sj['duration_s']})
        sha = {}
        for pid in film['export']['platforms']:
            for cand in (os.path.join(baseline, pid, 'clips', cid, 'prompt.txt'), os.path.join(baseline, pid, cid, 'prompt.txt')):
                if os.path.exists(cand):
                    sha[pid] = hashlib.sha256(open(cand, 'rb').read()).hexdigest()
                    break
        if status == 'locked' and len(sha) != len(film['export']['platforms']):
            errors.append(f'{cid}: no baseline prompt.txt for every platform under {baseline}')
        out.append({'clip': cid, 'stt': stt, 'status': status, 'source_status': cell, 'segments': segs, 'prompt_sha256': sha})
    missing = [c for c in order if c not in seen]
    if missing:
        errors.append(f'clips of clips.json with no row: {", ".join(missing)}')
    if pending_x:
        pw = openpyxl.load_workbook(pending_x, read_only=True, data_only=True)['seedance']
        pend = [str(r[1]).strip() for r in list(pw.iter_rows(values_only=True))[1:] if r[1]]
        dup = sorted({p for p in pend if pend.count(p) > 1})
        if dup:
            errors.append(f'pending workbook lists twice: {", ".join(dup)}')
        lk = [p for p in pend if next((o['status'] for o in out if o['clip'] == p), None) == 'locked']
        if lk:
            errors.append(f'pending workbook holds locked (rendered) clips: {", ".join(lk)}')
    counts = {k: sum(1 for o in out if o['status'] == k) for k in ('locked', 'rerender_approved', 'not_rendered')}
    print(json.dumps({'rows': len(out), 'counts': counts, 'clips_json': len(clips), 'errors': errors}, ensure_ascii=False, indent=1))
    for k in ('locked', 'rerender_approved'):
        print(k, ' '.join(f"{o['stt']}" for o in out if o['status'] == k))
    if errors:
        return 1
    if write:
        ledger = {'schema': 'render-ledger/1', 'film': film['slug'],
                  'source': {'file': os.path.abspath(xlsx), 'sha256': hashlib.sha256(open(xlsx, 'rb').read()).hexdigest(), 'sheet': ws.title,
                             'baseline_exports': os.path.abspath(baseline), 'pending': os.path.abspath(pending_x) if pending_x else None},
                  'rule': 'locked = rendered and immutable (only the Owner unlocks a clip, by name); rerender_approved = rendered, the Owner asked for a new render; not_rendered = still to render',
                  'counts': counts, 'clips': out}
        with open(os.path.join(film_dir, 'render-ledger.json'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n')
        print('written', os.path.join(film_dir, 'render-ledger.json'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
