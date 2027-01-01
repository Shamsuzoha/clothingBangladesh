#!/usr/bin/env python3
"""Prepares a photo for the website: crops it to 3:2, turns it black and white in
the site's colours, and saves two sizes in site/photos/. Location data is dropped.

    python3 tools/photo.py fabric-cutting-bangladesh ~/Pictures/cutting.jpg
    python3 tools/photo.py fabric-cutting-bangladesh ~/Pictures/cutting.jpg --crop .42 .39 .50

--crop says where the crop starts (left, top) and how wide it is, as parts of the
whole photo. Without it you get the middle. If a red and a blue thing come out the
same grey, --filter red or --filter blue makes that colour light and the other dark.
Needs Pillow: pip install pillow
"""
import argparse
import sys
from pathlib import Path
from PIL import Image, ImageOps

FILTERS = {"none": (0.299, 0.587, 0.114, 0), "red": (0.9, 0.1, 0, 0), "blue": (0, 0.15, 0.85, 0)}
args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
args.add_argument("name", help="what the website calls it, as in site/photos.json")
args.add_argument("photo", type=Path)
args.add_argument("--crop", type=float, nargs=3, metavar=("LEFT", "TOP", "WIDTH"))
args.add_argument("--filter", choices=FILTERS, default="none")
args = args.parse_args()

im = ImageOps.exif_transpose(Image.open(args.photo.expanduser())).convert("RGB")
W, H = im.size
if args.crop:
    left, top, wide = args.crop
else:
    wide = min(1, H * 1.5 / W)
    left, top = (1 - wide) / 2, (1 - wide * W / 1.5 / H) / 2
w = round(wide * W)
h = round(w / 1.5)
x, y = round(left * W), min(round(top * H), H - h)
if x < 0 or y < 0 or x + w > W:
    sys.exit(f"That crop doesn't fit in a {W} x {H} photo.")
if w < 1200:
    sys.exit(f"That crop is only {w} pixels wide. It needs 1200.")
im = ImageOps.autocontrast(im.crop((x, y, x + w, y + h)).convert("L", FILTERS[args.filter]), cutoff=(0.5, 0.5))
im = ImageOps.colorize(im, "#0c0b09", "#f2ede2")
for size, quality in ((1200, 58), (640, 64)):
    out = Path(__file__).parent.parent / "site/photos" / f"{args.name}-{size}.webp"
    im.resize((size, round(size / 1.5)), Image.LANCZOS).save(out, quality=quality, method=6)
    print(f"{out.name}: {out.stat().st_size // 1024} KB")
