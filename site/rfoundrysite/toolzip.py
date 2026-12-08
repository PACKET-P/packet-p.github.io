# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
"""downloads/rfoundry-tool.zip: the rfoundry command line tool from RadioFoundry (source/rfoundry-tool.zip), for the web flasher's
manual install kit (static/js/flasher/manual.js, docs/dev/web-flasher.md "The manual install kit").

No release carries an rfoundry executable yet, and the tool must match the site: manifest.verify refuses a codec
profile or a board it doesn't know. So the site ships the sources, in the layout serialflash.py expects (it loads
tools/serial_loader.py, tools/hrc7000_codec.py and stub/stubtool.py by path from the package's grandparent), with a
launcher at the top that needs no install. The zip is reproducible: sorted entries, the commit's time on each.
"""
import hashlib
import os

from . import repo

NAME = "rfoundry-tool.zip"


def write(out_dir):
	"""Writes out_dir/rfoundry-tool.zip; returns site.json's "tool": {zip, sha256, size} (zip relative to the site
	root). The zip is made by tools/snapshot.py from the RadioFoundry tree (upstream builds it here, from its own
	tools/rfoundry), so it matches source/flash-boards.json."""
	data = repo.tool_zip()
	os.makedirs(out_dir, exist_ok=True)
	with open(os.path.join(out_dir, NAME), "wb") as f:
		f.write(data)
	return {"zip": "downloads/" + NAME, "sha256": hashlib.sha256(data).hexdigest(), "size": len(data)}
