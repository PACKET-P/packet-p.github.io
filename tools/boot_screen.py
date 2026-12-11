#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The PACKET/P Authors
"""Writes site/data/screens/240x320i10x5/boot.png and stub_entry.png: the screens the site draws in the radio's
display, the PACKET/P wordmark (site/static/img/logo.svg) on black at the gallery's size, in place of the gallery's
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
GALLERY, W, H = "240x320i10x5", 220, 310	# the DM-32UV's gallery and its screens' size
LOGO_W = 184					# the wordmark's width on the screen, in pixels
LOGO_Y = 0.42					# its center, as a fraction of the height (a boot screen's logo sits high)
STUB_ROWS = (208, 261)				# the gallery stub_entry.png's separator and "PC Loader Connected" lines
STUB_GAP = 22					# pixels between the wordmark and that strip


def main():
	with open(os.path.join(ROOT, "site", "static", "img", "logo.svg"), encoding="utf-8") as f:
		logo = f.read()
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
