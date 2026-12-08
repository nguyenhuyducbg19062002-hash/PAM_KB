# Đo nhịp nói thật của video render so với prompt (việc 4.5 / 4.6 của docs/KE-HOACH-GIAM-LOI-VIDEO-2026-12-08.md).
# Mỗi câu thoại trong prompt (đúng cut [a-b s]) được tìm trong lời nghe được (faster-whisper small.en, mốc từng từ):
#   bắt đầu / kết thúc thật, trễ so với đầu cut, số từ / giây, và trạng thái: đủ / mất chữ / mất câu / bị cắt khi hết clip.
# Cách chạy:  python -I docs/qa/speech-timing.py "<thư mục KET QUA PAM - ...>" [--json out.json]
#   thư mục có FINAL_VIDEO_PROMPTS.txt (mỗi dòng "N. <prompt>") và phim/NNN.mp4
import json, os, re, subprocess, sys, statistics
import numpy as np
from faster_whisper import WhisperModel
sys.stdout.reconfigure(encoding='utf-8')

folder = sys.argv[1]
out_json = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'"))

prompts = {}
for line in open(os.path.join(folder, 'FINAL_VIDEO_PROMPTS.txt'), encoding='utf-8'):
    m = re.match(r'^(\d+)\. (.*)$', line.strip())
    if m: prompts[int(m.group(1))] = m.group(2)

def lines_of(prompt):
    """[(cut_start, cut_end, speaker, text)] in prompt order; a continuation cut extends the previous line's cut end."""
    out = []
    blocks = re.split(r'(\[[\d.]+-[\d.]+s\]|\[final hold\])', prompt)
    cur = None
    for b in blocks:
        t = re.match(r'\[([\d.]+)-([\d.]+)s\]', b)
        if t: cur = (float(t.group(1)), float(t.group(2))); continue
        if b == '[final hold]': cur = None; continue
        if not cur: continue
        if 'Dialogue continuation:' in b and out: out[-1][1] = cur[1]
        for d in re.finditer(r'- ([A-Z][^:"]*?)(?:,[^:"]*)?: "([^"]+)"', b):
            out.append([cur[0], cur[1], d.group(1).strip(), d.group(2)])
    return out

model = WhisperModel('small.en', device='cpu', compute_type='int8')
rows = []
for n in sorted(prompts):
    f = os.path.join(folder, 'phim', f'{n:03d}.mp4')
    if not os.path.exists(f): continue
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    if not raw: continue
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    dur = len(audio) / 16000
    segs, _ = model.transcribe(audio, language='en', beam_size=5, word_timestamps=True)
    words = [(norm(w.word), w.start, w.end) for s in segs for w in (s.words or []) if norm(w.word)]
    used = 0
    for a, b, who, text in lines_of(prompts[n]):
        want = [norm(w) for w in text.split() if norm(w)]
        # greedy in-order match from where the last line ended; a word counts once
        hits, k = [], used
        for w in want:
            j = next((i for i in range(k, min(len(words), k + 12)) if words[i][0] == w), None)
            if j is not None: hits.append(j); k = j + 1
        got = len(hits) / max(1, len(want))
        if hits: used = hits[-1] + 1
        start = words[hits[0]][1] if hits else None
        end = words[hits[-1]][2] if hits else None
        status = 'missing' if got < 0.34 else 'partial' if got < 0.8 else 'ok'
        if hits and end > dur - 0.25 and got < 1: status = 'cut-at-end'
        rows.append({'video': n, 'cut': [a, b], 'who': who, 'text': text, 'words': len(want), 'heard': round(got, 2),
                     'start': start and round(start, 2), 'end': end and round(end, 2), 'lead': start and round(start - a, 2),
                     'overrun': end and round(end - b, 2), 'wps': round(len(hits) / (end - start), 2) if hits and end > start else None,
                     'cutSeconds': round(b - a, 2), 'status': status, 'duration': round(dur, 2)})
        r = rows[-1]
        print(f"{n:03d} [{a:>4}-{b:>4}] {r['status']:<10} lead={r['lead']} overrun={r['overrun']} wps={r['wps']} {who}: {text[:60]}")
    sys.stdout.flush()

if out_json: json.dump(rows, open(out_json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ok = [r for r in rows if r['status'] == 'ok' and r['wps']]
print('\n== tổng hợp')
print(f"câu: {len(rows)} | đủ {sum(r['status']=='ok' for r in rows)} | mất chữ {sum(r['status']=='partial' for r in rows)} | mất câu {sum(r['status']=='missing' for r in rows)} | cắt cuối clip {sum(r['status']=='cut-at-end' for r in rows)}")
if ok:
    print(f"từ/giây (câu đủ): trung vị {statistics.median(r['wps'] for r in ok):.2f}, p25 {np.percentile([r['wps'] for r in ok], 25):.2f}")
    print(f"trễ đầu câu so với đầu cut: trung vị {statistics.median(r['lead'] for r in ok):.2f} s, p75 {np.percentile([r['lead'] for r in ok], 75):.2f} s")
    print(f"câu tràn quá cuối cut: {sum(r['overrun'] > 0.3 for r in ok)}/{len(ok)}")
