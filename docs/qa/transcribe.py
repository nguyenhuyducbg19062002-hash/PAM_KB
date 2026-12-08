# Nghe thoại trong từng video (faster-whisper, chạy trên máy), in câu kèm mốc giây. Âm thanh tách bằng ffmpeg (bản av của máy lệch phiên bản).
import glob, os, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

folder = sys.argv[1]
model = WhisperModel("small.en", device="cpu", compute_type="int8")
for f in sorted(glob.glob(os.path.join(folder, "*.mp4"))):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    if not raw:
        print(f"=== {os.path.basename(f)}: ffmpeg khong doc duoc"); continue
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    segs, _ = model.transcribe(audio, language="en", beam_size=5, word_timestamps=True)
    print(f"=== {os.path.basename(f)}")
    for s in segs:
        print(f"  [{s.start:5.1f}-{s.end:5.1f}] {s.text.strip()}")
    sys.stdout.flush()
