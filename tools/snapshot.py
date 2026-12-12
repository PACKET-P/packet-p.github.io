#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
# Copyright (c) 2026 The PACKET/P Authors
"""Writes source/: what the site reads from the RadioFoundry repository, taken once from a RadioFoundry tree.

The site generator came from RadioFoundry, where it reads the whole repository at every build (board registry,
make queries, rfoundry's flash tables, the UI gallery). This repository has only the site, so those results are
made here, from a tree with DM32-packet's patches applied, and checked in (source/README.md).

    tools/snapshot.py                       the defaults below: DM32-packet's build/rf, its image's switches
                                            (tools/build-image.sh --print-config)
    tools/snapshot.py --tree DIR --config "CONFIG_PKT=y ..."

Needs Python 3.11 or later (the tree's tools/boards.py) and make. Runs the tree's own site modules, so the shapes
match what the generator expects.
"""
import argparse
import datetime
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DM32_PACKET = os.path.join(HERE, "..", "DM32-packet")
BOARD = "dm32"
UPSTREAM_URL = "https://github.com/radiofoundry/radiofoundry"


def packet_config(dm32_packet):
	"""The switches DM32-packet's image is built with: tools/build-image.sh --print-config, or the CONFIG="..." line of
	an older tree's build.sh"""
	script = os.path.join(dm32_packet, "tools", "build-image.sh")
	if os.path.isfile(script):
		return subprocess.run(["sh", script, "--print-config"], capture_output=True, text=True, check=True).stdout.split()
	return build_sh_config(os.path.join(dm32_packet, "build.sh"))


def build_sh_config(path):
	"""The CONFIG="..." of DM32-packet's build.sh (before tools/build-image.sh held it)."""
	with open(path, encoding="utf-8") as f:
		text = f.read()
	m = re.search(r'^CONFIG="((?:[^"\\]|\\\n)*)"', text, re.M)
	if not m:
		raise SystemExit("snapshot: no CONFIG=\"...\" in %s" % path)
	return m.group(1).replace("\\\n", " ").split()


def git(tree, *args):
	return subprocess.run(["git", "-C", tree, *args], capture_output=True, text=True, check=True).stdout.strip()


def upstream_pin(dm32_packet, radiofoundry):
	"""RadioFoundry's commit under the tree: DM32-packet's submodule upstream/RadioFoundry (an older tree: PIN in
	tools/prepare.sh), and its subject from the RadioFoundry clone when there is one"""
	full = ""
	gitlink = subprocess.run(["git", "-C", dm32_packet, "ls-files", "-s", "upstream/RadioFoundry"], capture_output=True,
				 text=True).stdout.split()
	if gitlink[:1] == ["160000"]:
		full = gitlink[1]
	else:
		with open(os.path.join(dm32_packet, "tools", "prepare.sh"), encoding="utf-8") as f:
			m = re.search(r"PIN=\$\{PIN:-(\w+)\}", f.read())
		if m and os.path.isdir(radiofoundry):
			full = git(radiofoundry, "rev-parse", m.group(1) + "^{commit}")
	subject = ""
	if full and os.path.isdir(radiofoundry):
		subject = subprocess.run(["git", "-C", radiofoundry, "show", "-s", "--format=%s (%cs)", full],
					 capture_output=True, text=True).stdout.strip()
	return {"commit": full, "subject": subject}


def main(argv=None):
	ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
	ap.add_argument("--tree", default=os.path.join(DM32_PACKET, "build", "rf"),
			help="a RadioFoundry tree with DM32-packet's patches (DM32-packet tools/prepare.sh makes build/rf)")
	ap.add_argument("--config", help="the build's switches, space separated (default: DM32-packet's, from "
			"tools/build-image.sh --print-config)")
	ap.add_argument("--radiofoundry", default=os.path.join(HERE, "..", "RadioFoundry"),
			help="a RadioFoundry clone, to name the pin's full commit")
	ap.add_argument("--out", default=os.path.join(HERE, "source"))
	args = ap.parse_args(argv)
	if sys.version_info < (3, 11):
		raise SystemExit("snapshot: needs Python 3.11 or later (the tree's tools/boards.py): "
				 "uv run --python 3.12 --no-project --with-requirements site/requirements.txt tools/snapshot.py")
	tree = os.path.abspath(args.tree)
	config = args.config.split() if args.config else packet_config(DM32_PACKET)
	# switches (y/n) and settings with a value (features.mk VALUES, such as CONFIG_APRS_POWER_DEFAULT=4): both go to
	# make as given; only the switches are features the site shows
	for c in config:
		if not re.match(r"^CONFIG_\w+=[\w.-]+$", c):
			raise SystemExit("snapshot: %r is not CONFIG_X=y, CONFIG_X=n or CONFIG_X=<value>" % c)

	# the tree's own site modules, reading the tree
	sys.path.insert(0, os.path.join(tree, "site"))
	from rfoundrysite import repo, toolzip  # noqa: E402
	assert os.path.samefile(repo.ROOT, tree), repo.ROOT

	features = repo.features()
	names = [f["name"] for f in features]
	reg = repo.registry("site")
	board = next((b for b in reg["boards"] if b["id"] == BOARD), None)
	if board is None:
		raise SystemExit("snapshot: no board %s in the tree's registry" % BOARD)

	def query(target):
		r = subprocess.run(["make", "-s", "--no-print-directory", "BOARD=" + BOARD, *config, target], cwd=tree,
				   capture_output=True, text=True)
		if r.returncode:
			raise SystemExit("snapshot: make %s failed: %s" % (target, r.stderr.strip()[-400:]))
		return r.stdout
	cfg = dict(l.split("=", 1) for l in query("print-config").split())
	unknown = set(cfg) - set(names)
	if unknown:
		raise SystemExit("snapshot: print-config lists unknown switches %s" % sorted(unknown))
	board["status"] = repo.LEVEL_STATUS[board["level"]]
	board["unsupported_reasons"] = board["unsupported"]
	board["unsupported"] = list(board["unsupported"])
	board["not_written_reasons"] = board["not_written"]
	board["not_written"] = list(board["not_written"])
	board["required"] = query("print-required").split()
	# one build: DM32-packet's image, as the "full" variant
	board["config"] = {"full": sorted(k for k, v in cfg.items() if v == "y")}

	# the drawing's key tags are checked against the board's keys (tools/svg_keys.py key_names reads a C header)
	sys.path.insert(0, os.path.join(tree, "tools"))
	import svg_keys  # noqa: E402
	keys = svg_keys.key_names(BOARD)

	out = os.path.abspath(args.out)
	os.makedirs(out, exist_ok=True)
	# everything is made again, apart from the folder's README (written by hand)
	for name in os.listdir(out):
		if name == "README.md":
			continue
		p = os.path.join(out, name)
		shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)

	def dump(name, obj):
		with open(os.path.join(out, name), "w", encoding="utf-8") as f:
			json.dump(obj, f, indent=1, ensure_ascii=False, sort_keys=True)
			f.write("\n")

	dump("repo.json", {
		"format": "packetp-source/1",
		"features": features,
		"variants": [{"id": "full", "title": "PACKET/P", "summary": "The PACKET/P build for the DM-32UV.", "off": []}],
		"boards": [board],
		"reported_features": repo.reported_features(),
		"keys": {BOARD: keys},
	})
	dump("flash-boards.json", repo.flash_boards())
	dump("c7000-stub.json", repo.c7000_stub())
	dump("f4-stub.json", repo.f4_stub())

	gallery = os.path.join(tree, "docs", "ux", "screens", board["gallery"])
	shutil.copytree(gallery, os.path.join(out, "screens", board["gallery"]),
			ignore=lambda d, files: [f for f in files if not f.endswith(".png")])

	tool = toolzip.build()
	with open(os.path.join(out, toolzip.NAME), "wb") as f:
		f.write(tool)

	patches = [s for s in git(tree, "log", "--reverse", "--format=%s").splitlines() if s != "pin"]
	dump("snapshot.json", {
		"made": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
		"upstream": dict(upstream_pin(DM32_PACKET, args.radiofoundry),
				 url=UPSTREAM_URL),
		"patches": patches,
		"board": BOARD,
		"config": config,
		"tool_sha256": hashlib.sha256(tool).hexdigest(),
		"screens": len(glob.glob(os.path.join(out, "screens", board["gallery"], "*.png"))),
	})
	print("snapshot: %s (%d features, %d on; %d screens; %s %d bytes)" % (
		os.path.relpath(out), len(features), len(board["config"]["full"]),
		len(os.listdir(os.path.join(out, "screens", board["gallery"]))), toolzip.NAME, len(tool)))
	return 0


if __name__ == "__main__":
	sys.exit(main())
