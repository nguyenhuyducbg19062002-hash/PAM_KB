#!/usr/bin/env python3
"""Static checks of a reference board file (asset system V1.1 §3.2, §4.2). Read only; never edits the image.

Measures only what a file can prove: size, ratio, colour mode, sha256, and that the margins/gutters of the
fixed layout are plain white. Identity, outfit, topology and "one person" are checked by eye (AS-1..AS-3).

  python -I tools/check_board.py char <board.png> [<base-board.png>]   char-board-5/v1 (16:9; a look edit
                                                                          must have the base board's size)
  python -I tools/check_board.py env  <board.png>                       env-board-2/v1: joined (1920x2190, 30 px
                                                                          gap) or one-pass (portrait, one white gap
                                                                          near the middle, two non-blank photographs)
                                                                          or master template V2.0 (landscape 16:9,
                                                                          one thin white gap near the middle, two
                                                                          full-width panels of equal height)
A static PASS proves only the layout; the same place in both panels and no mirror are checked by eye.
Exit 0 = every static check PASS, 1 = a check FAILED.
"""
import hashlib
import json
import sys

from PIL import Image, ImageStat

WHITE = 235  # mean of each channel a "plain white" strip must reach


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def strip_white(im, box):
    s = ImageStat.Stat(im.crop(box))
    return min(s.mean) >= WHITE and max(s.stddev) < 12, [round(x, 1) for x in s.mean]


def check_char(path, base=None):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    m = max(2, int(w * 0.01))  # inner part of the ~2.5 % outer margin
    res = {"file": path, "sha256": sha(path), "size": [w, h], "checks": {}}
    c = res["checks"]
    c["ratio_16_9"] = abs((w / h) / (16 / 9) - 1) <= 0.01
    c["min_size_1376x768"] = w >= 1376 and h >= 768
    for name, box in {"margin_top": (0, 0, w, m), "margin_bottom": (0, h - m, w, h),
                      "margin_left": (0, 0, m, h), "margin_right": (w - m, 0, w, h)}.items():
        c[name + "_white"], res[name + "_mean"] = strip_white(im, box)
    if base:
        b = Image.open(base)
        c["same_size_as_base"] = b.size == im.size
        c["differs_from_base"] = sha(base) != sha(path)
        res["base"] = {"file": base, "sha256": sha(base), "size": list(b.size)}
    return res


def find_gap(im):
    """One-pass board: the first and last row of the plain white horizontal band nearest the middle (35-65 % of the
    height), or None. A row counts as white when its mean of every channel is >= WHITE and it is nearly flat."""
    w, h = im.size
    runs, start = [], None
    for y in range(int(h * 0.35), int(h * 0.65) + 2):
        white = y <= int(h * 0.65) and strip_white(im, (0, y, w, y + 1))[0]
        if white and start is None:
            start = y
        elif not white and start is not None:
            runs.append((start, y - 1))
            start = None
    return min(runs, key=lambda r: abs((r[0] + r[1]) / 2 - h / 2)) if runs else None


def check_env(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    res = {"file": path, "sha256": sha(path), "size": [w, h], "checks": {}}
    c = res["checks"]
    if (w, h) == (1920, 2190):  # joined by tools/pack_env_board.py (chain)
        res["made"] = "joined"
        c["size_1920x2190"] = True
        top, bottom = (0, 0, w, 1080), (0, 1110, w, h)
        c["gap_white"], res["gap_mean"] = strip_white(im, (0, 1080, w, 1110))
    elif w > h:  # master template V2.0 (board.template "env-master/v2"): one 16:9 image, two full-width panels stacked
        res["made"] = "one-pass env-master/v2"
        c["ratio_16_9"] = abs((w / h) / (16 / 9) - 1) <= 0.02
        gap = find_gap(im)
        c["gap_white"] = gap is not None
        if not gap:
            return res
        res["gap_rows"] = [gap[0], gap[1]]
        top, bottom = (0, 0, w, gap[0]), (0, gap[1] + 1, w, h)
        ht, hb = top[3], h - bottom[1]
        res["panel_heights"] = [ht, hb]
        c["panels_equal_height"] = abs(ht - hb) <= 0.1 * max(ht, hb)
        c["gap_thin"] = gap[1] - gap[0] + 1 <= 0.05 * h
        # No wide side margins: the outer 2 % columns of each panel are not plain white.
        m = max(2, int(w * 0.02))
        for name, (y0, y1) in {"top": (0, gap[0]), "bottom": (gap[1] + 1, h)}.items():
            c[f"{name}_no_side_margin"] = not strip_white(im, (0, y0, m, y1))[0] and not strip_white(im, (w - m, y0, w, y1))[0]
    else:  # one-pass board (references.json board.generation "one-pass"): any portrait size, one white gap
        res["made"] = "one-pass"
        c["portrait"] = h > w
        gap = find_gap(im)
        c["gap_white"] = gap is not None
        if not gap:
            return res
        res["gap_rows"] = [gap[0], gap[1]]
        top, bottom = (0, 0, w, gap[0]), (0, gap[1] + 1, w, h)
        # Information only: each photograph should be about 16:9; a model may crop a little.
        res["photo_ratios"] = [round(w / max(1, top[3]), 3), round(w / max(1, h - bottom[1]), 3)]
    for name, box in {"primary_not_blank": top, "secondary_not_blank": bottom}.items():
        s = ImageStat.Stat(im.crop(box))
        c[name] = max(s.stddev) > 20
    return res


def main(argv):
    if len(argv) < 3 or argv[1] not in ("char", "env"):
        sys.exit(__doc__)
    res = check_char(argv[2], argv[3] if len(argv) > 3 else None) if argv[1] == "char" else check_env(argv[2])
    res["layout"] = "char-board-5/v1" if argv[1] == "char" else "env-board-2/v1"
    res["static_pass"] = all(res["checks"].values())
    print(json.dumps(res, indent=2))
    sys.exit(0 if res["static_pass"] else 1)


if __name__ == "__main__":
    main(sys.argv)
