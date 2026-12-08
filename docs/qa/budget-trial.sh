#!/usr/bin/env bash
# Thử engine PAM mới (có prompt-budget) trên bản sao của một phim đã chạy trong bản cài; in độ dài prompt và các dòng quan trọng còn hay mất.
set -e
FILM="$1"
T=$(mktemp -d)
cp -r "/d/Dev/app test/PAM-Studio/engines/omni-flash-b" "$T/eng"
E="$T/eng"; R=/d/Dev/PAM_KB/engines/omni-flash-b; SK=production/seedance/shuohao-skills/skills/seedance-production/scripts
for f in compiler.mjs declared.mjs planner.mjs stagingchecks.mjs offscreen-audio.mjs castlimit.mjs; do cp "$R/$SK/$f" "$E/$SK/$f"; done
for f in space.mjs build-input.mjs check-specs.mjs build-full-video-prompts.mjs; do cp "$R/production-template/tools/$f" "$E/production-template/tools/$f"; cp "$R/production-template/tools/$f" "$E/production-$FILM/tools/$f"; done
for f in prompt-budget.json heard-only.json time-of-day.json; do cp "$R/production-template/source/$f" "$E/production-$FILM/source/"; done
cd "$E"
/d/Dev/PAM_KB/tools/node/node.exe run-pipeline.mjs "$FILM" 2>&1 | grep -E "STAGE:|segment qua gate|^\s+\[|Xong" | cut -c1-300 | head -6
cd "production-$FILM/video-full"
for d in $(ls -d [0-9][0-9]* 2>/dev/null); do
  f="$d/prompt.txt"; [ -f "$f" ] || f="$d/prompt.DRAFT-GATE-FAILED.txt"; [ -f "$f" ] || continue
  n=$(tr -s ' \n\r\t' ' ' < "$f" | wc -c)
  printf "%s %5d ky tu | thoai=%s vitri=%s quanao=%s vai=%s motlan=%s\n" "$d" "$n" "$(grep -c '^- [^"]*: "' "$f")" "$(grep -c 'positions in this shot' "$f")" "$(grep -c 'Clothes in this shot' "$f")" "$(grep -c 'Foreground figure' "$f")" "$(grep -c 'One person, once' "$f")"
done
echo "$T"
