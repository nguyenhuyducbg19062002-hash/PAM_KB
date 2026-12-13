#!/usr/bin/env python3
"""Join two approved views of one location state into one env-board-2/v1 board (asset system V1.1 §4.2, §4.3).

Fixed code, no AI: primary view on top, secondary view below, each resized to 1920x1080, a plain white gap of
30 px between them, no text, no outer margin. Output 1920x2190 PNG with no metadata. A view that is not 16:9
(more than 1 % off) is refused, never cropped silently.

  python -I tools/pack_env_board.py <primary> <secondary> <out.png>
"""
import hashlib
import sys

from PIL import Image

W, H, GAP = 1920, 1080, 30
TOL = 0.01


def load(path, name):
    im = Image.open(path)
    im.load()
    ratio = im.width / im.height
    if abs(ratio / (16 / 9) - 1) > TOL:
        sys.exit(f"pack_env_board: {name} view {path} is {im.width}x{im.height} (ratio {ratio:.4f}), not 16:9; "
                 "make the view 16:9, do not crop it here")
    return im.convert("RGB").resize((W, H), Image.LANCZOS)


def main(argv):
    if len(argv) != 4:
        sys.exit(__doc__)
    prim, sec, out = argv[1], argv[2], argv[3]
    board = Image.new("RGB", (W, 2 * H + GAP), (255, 255, 255))
    board.paste(load(prim, "primary"), (0, 0))
    board.paste(load(sec, "secondary"), (0, H + GAP))
    board.save(out, format="PNG", optimize=False)
    digest = hashlib.sha256(open(out, "rb").read()).hexdigest()
    print(f"pack_env_board: {out} {board.width}x{board.height} sha256 {digest}")


if __name__ == "__main__":
    main(sys.argv)
