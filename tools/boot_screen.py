#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The PACKET/P Authors
"""Writes site/data/screens/<gallery>/boot.png and stub_entry.png for each radio's gallery (the DM-32UV's 240x320i10x5,
the RT3S's 160x128, the DM-1701's 160x120i5): the screens the site draws in the radio's display, the PACKET/P wordmark (site/static/img/logo.svg) on black at the gallery's size, in place of the gallery's
RadioFoundry ones (repo.gallery_path takes site/data/screens/ first). boot.png is on the home page and the radio
drawings; stub_entry.png is the flasher's "PC Loader Connected" screen, so it keeps the gallery's separator and two
lines of text (cut from source/screens/<gallery>/stub_entry.png) under the wordmark.

    uv run --no-project --with-requirements site/requirements.txt --with pillow python3 tools/boot_screen.py

The gallery's PNG form (8-bit RGB, no ancillary chunks), so shots.py scales it like any gallery screen.
"""
import io
import os
import re

import resvg_py
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Per gallery: its screens' size; the wordmark's width on the screen (as the firmware draws it, splash/ in
# DM32-packet); its center, as a fraction of the height (a boot screen's logo sits high); the gallery
# stub_entry.png's rows holding its separator and "PC Loader Connected" lines; and the pixels between the wordmark
# and that strip
GALLERIES = [
	{"gallery": "240x320i10x5", "w": 220, "h": 310, "logo_w": 184, "logo_y": 0.42, "stub_rows": (208, 261), "gap": 22},
	{"gallery": "160x128", "w": 160, "h": 128, "logo_w": 150, "logo_y": 0.40, "stub_rows": (78, 118), "gap": 8},
	{"gallery": "160x120i5", "w": 150, "h": 120, "logo_w": 140, "logo_y": 0.40, "stub_rows": (70, 110), "gap": 8},
]


def main():
	with open(os.path.join(ROOT, "site", "static", "img", "logo.svg"), encoding="utf-8") as f:
		logo = f.read()
	for g in GALLERIES:
		draw(logo, g)


def draw(logo, g):
	GALLERY, W, H, LOGO_W, LOGO_Y = g["gallery"], g["w"], g["h"], g["logo_w"], g["logo_y"]
	STUB_ROWS, STUB_GAP = g["stub_rows"], g["gap"]
	vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', logo).group(1).split()]
	path = re.search(r'<path [^>]*/>', logo).group(0)
	lh = LOGO_W * vb[3] / vb[2]
	x, y = (W - LOGO_W) / 2, H * LOGO_Y - lh / 2
	svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">'
	       '<rect width="%d" height="%d" fill="#000"/>'
	       '<svg x="%.2f" y="%.2f" width="%.2f" height="%.2f" viewBox="%s">%s</svg></svg>'
	       % (W, H, W, H, W, H, x, y, LOGO_W, lh, " ".join("%g" % v for v in vb), path))
	boot = Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=svg)))).convert("RGB")
	stub = boot.copy()
	src = Image.open(os.path.join(ROOT, "source", "screens", GALLERY, "stub_entry.png")).convert("RGB")
	stub.paste(src.crop((0, STUB_ROWS[0], W, STUB_ROWS[1])), (0, round(y + lh + STUB_GAP)))
	for name, img in (("boot", boot), ("stub_entry", stub)):
		out = os.path.join(ROOT, "site", "data", "screens", GALLERY, name + ".png")
		os.makedirs(os.path.dirname(out), exist_ok=True)
		img.save(out, format="PNG", optimize=True)
		print("boot_screen: %s (%dx%d)" % (os.path.relpath(out, ROOT), W, H))


if __name__ == "__main__":
	main()
