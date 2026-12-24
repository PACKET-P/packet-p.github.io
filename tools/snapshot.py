#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
# Copyright (c) 2026 The PACKET/P Authors
"""Writes source/: what the site reads from the RadioFoundry repository, taken once from a RadioFoundry tree.

The site generator came from RadioFoundry, where it reads the whole repository at every build (board registry,
make queries, rfoundry's flash tables, the UI gallery). This repository has only the site, so those results are
made here, from a tree with DM32-packet's patches applied, and checked in (source/README.md).

    tools/snapshot.py                       the defaults below: DM32-packet's build/rf, each radio's image switches
                                            (tools/build-image.sh BOARD=<radio> --print-config)
    tools/snapshot.py --dm32-packet DIR     another DM32-packet checkout (its build/rf made by tools/prepare.sh)
    tools/snapshot.py --tree DIR --config "CONFIG_PKT=y ..."   one radio's switches given (BOARDS[0] only)

The radios are BOARDS, the first the default (the home page's). For each: its registry entry, make queries and keys
with its own switches, its screen gallery, and the packet modes its build carries (DM32-packet tools/packet_modes.py,
source/packet-modes.json).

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
BOARDS = ["dm32", "dm36", "mduv380", "dm1701"]
# The radios the site offers as beta (a label on their pages and in the flasher), by board id
BETA = set()
# PACKET/P's names for a radio where RadioFoundry's registry names it otherwise: the RT3S is the one sold most here
DISPLAY = {"mduv380": {"name": "Retevis RT3S / TYT MD-UV380 / UV390", "model": "RT3S / MD-UV380",
		       "also": ["TYT MD-UV390"], "power": "1 / 2 / 5 W"},	# the 5 W radios only: no 10 W image
	   "dm36": {"power": "4 W", "bands": "136-174 / 400-470 MHz",
		    "summary": "All eight packet modes work on air against a DM-32UV. Tried on one radio so far.",
		    # a full backup of the original firmware through this installer's route worked on a DM-36 (2026-12-18)
		    "backup": {"stock": "full", "rfoundry": "full", "spi_size": 0x1000000}},
	   # RadioFoundry supports it; PACKET/P has never been run on one, so it is in development here (status, level:
	   # repo.LEVEL_STATUS's "testing")
	   "dm1701": {"level": "testing", "status": "testing",
		      "summary": "In development: 1200A and 1200AI only. PACKET/P has never been run on this radio."}}
# What the installer says and offers for a radio where RadioFoundry's board.toml [flash] is written for its developers:
# the DM-36's is its bring-up plan. No update_mode: installing through Baofeng's update mode hasn't been tried on a
# DM-36, so only the route through the chip's boot ROM (with a backup first) is offered
FLASH = {"dm36": {
	"notice": "PACKET/P has been tried on one DM-36 so far. Make the backup when the installer offers it and keep the file.",
	"bootloader": ["Turn the radio off and connect the programming cable.", "Hold PTT and SK1.",
		       "Turn the radio on while you hold both keys.", "Release the keys."],
	"update_mode": None},
	 "dm1701": {
	"notice": "PACKET/P has never been run on a DM-1701. Install it only to test it, and keep the stock firmware file: it is "
		  "the way back."}}
# The hardware build options PACKET/P releases offer (board.toml build_options): the values released, by board and
# option. The RT3S's 5 W build only (POWER=10w isn't released). An option narrowed to one value loses its help, and
# the radio its flash notice, since both are about choosing between the values
OPTIONS = {"mduv380": {"POWER": ["5w"]}}
UPSTREAM_URL = "https://github.com/radiofoundry/radiofoundry"


def packet_config(dm32_packet, board="dm32"):
	"""The switches DM32-packet's image for board is built with: tools/build-image.sh BOARD=<board> --print-config, or
	the CONFIG="..." line of an older tree's build.sh (the DM-32 only)"""
	script = os.path.join(dm32_packet, "tools", "build-image.sh")
	if os.path.isfile(script):
		return subprocess.run(["sh", script, "BOARD=" + board, "--print-config"], capture_output=True, text=True,
				      check=True).stdout.split()
	if board != "dm32":
		raise SystemExit("snapshot: %s has no tools/build-image.sh, so no %s build" % (dm32_packet, board))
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


def packet_modes(dm32_packet, board):
	"""The packet modes board's build carries (DM32-packet tools/packet_modes.py --json): [{nino, short, name, carried,
	tx, status, note}] in NinoTNC's order"""
	tool = os.path.join(dm32_packet, "tools", "packet_modes.py")
	if not os.path.isfile(tool):
		raise SystemExit("snapshot: %s has no tools/packet_modes.py" % dm32_packet)
	out = subprocess.run([sys.executable, tool, "--board", board, "--json"], capture_output=True, text=True, check=True)
	return json.loads(out.stdout)["modes"]


def check_config(config):
	for c in config:
		# a feature switch is y or n; a build value (CONFIG_APRS_POWER_DEFAULT=4) is a number
		if not re.match(r"^CONFIG_\w+=(?:[yn]|\d+)$", c):
			raise SystemExit("snapshot: %r is not CONFIG_X=y, CONFIG_X=n or CONFIG_X=<number>" % c)


def main(argv=None):
	ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
	ap.add_argument("--dm32-packet", default=DM32_PACKET, help="the DM32-packet checkout (default %(default)s)")
	ap.add_argument("--tree", help="a RadioFoundry tree with DM32-packet's patches (default: the checkout's build/rf, "
			"made by its tools/prepare.sh)")
	ap.add_argument("--config", help="the first radio's switches, space separated (default: DM32-packet's, from "
			"tools/build-image.sh --print-config)")
	ap.add_argument("--radiofoundry", default=os.path.join(HERE, "..", "RadioFoundry"),
			help="a RadioFoundry clone, to name the pin's full commit")
	ap.add_argument("--out", default=os.path.join(HERE, "source"))
	args = ap.parse_args(argv)
	if sys.version_info < (3, 11):
		raise SystemExit("snapshot: needs Python 3.11 or later (the tree's tools/boards.py): "
				 "uv run --python 3.12 --no-project --with-requirements site/requirements.txt tools/snapshot.py")
	dm32_packet = os.path.abspath(args.dm32_packet)
	tree = os.path.abspath(args.tree or os.path.join(dm32_packet, "build", "rf"))
	configs = {b: packet_config(dm32_packet, b) for b in BOARDS}
	if args.config:
		configs[BOARDS[0]] = args.config.split()
	for c in configs.values():
		check_config(c)

	# the tree's own site modules, reading the tree
	sys.path.insert(0, os.path.join(tree, "site"))
	from rfoundrysite import repo, toolzip  # noqa: E402
	assert os.path.samefile(repo.ROOT, tree), repo.ROOT
	# the drawing's key tags are checked against the board's keys (tools/svg_keys.py key_names reads a C header)
	sys.path.insert(0, os.path.join(tree, "tools"))
	import svg_keys  # noqa: E402

	features = repo.features()
	names = [f["name"] for f in features]
	reg = repo.registry("site")
	boards, keys, modes = [], {}, {}
	for bid in BOARDS:
		board = next((b for b in reg["boards"] if b["id"] == bid), None)
		if board is None:
			raise SystemExit("snapshot: no board %s in the tree's registry" % bid)
		config = configs[bid]

		def query(target):
			r = subprocess.run(["make", "-s", "--no-print-directory", "BOARD=" + bid, *config, target], cwd=tree,
					   capture_output=True, text=True)
			if r.returncode:
				raise SystemExit("snapshot: make %s for %s failed: %s" % (target, bid, r.stderr.strip()[-400:]))
			return r.stdout
		cfg = dict(l.split("=", 1) for l in query("print-config").split())
		unknown = set(cfg) - set(names)
		if unknown:
			raise SystemExit("snapshot: print-config for %s lists unknown switches %s" % (bid, sorted(unknown)))
		board["status"] = repo.LEVEL_STATUS[board["level"]]
		# PACKET/P's own label: a radio it offers as beta (BETA), whatever RadioFoundry's level for the radio
		board["beta"] = bid in BETA
		board.update(DISPLAY.get(bid, {}))
		board["flash"].update(FLASH.get(bid, {}))
		for opt in board.get("flash", {}).get("build_options", []):
			keep = OPTIONS.get(bid, {}).get(opt["name"])
			if keep is not None:
				opt["values"] = [v for v in opt["values"] if v["id"] in keep]
				if len(opt["values"]) == 1:
					opt.pop("help", None)
					board["flash"].pop("notice", None)
		board["unsupported_reasons"] = board["unsupported"]
		board["unsupported"] = list(board["unsupported"])
		board["not_written_reasons"] = board["not_written"]
		board["not_written"] = list(board["not_written"])
		# not known yet whether the radio has the part (board.toml [hardware] unconfirmed): not offered either
		board["unconfirmed_reasons"] = board["unconfirmed"]
		board["unconfirmed"] = list(board["unconfirmed"])
		board["required"] = query("print-required").split()
		# one build a radio: DM32-packet's image, as the "full" variant
		board["config"] = {"full": sorted(k for k, v in cfg.items() if v == "y")}
		boards.append(board)
		keys[bid] = svg_keys.key_names(bid)
		modes[bid] = packet_modes(dm32_packet, bid)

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
		"variants": [{"id": "full", "title": "PACKET/P", "summary": "The PACKET/P build for the radio.", "off": []}],
		"boards": boards,
		"reported_features": repo.reported_features(),
		"keys": keys,
	})
	dump("packet-modes.json", {"format": "packetp-modes/1", "boards": modes})
	dump("flash-boards.json", repo.flash_boards())
	dump("c7000-stub.json", repo.c7000_stub())
	dump("f4-stub.json", repo.f4_stub())

	shots = {}
	for board in boards:
		gallery = os.path.join(tree, "docs", "ux", "screens", board["gallery"])
		dest = os.path.join(out, "screens", board["gallery"])
		if not os.path.isdir(dest):
			shutil.copytree(gallery, dest, ignore=lambda d, files: [f for f in files if not f.endswith(".png")])
		shots[board["gallery"]] = len(glob.glob(os.path.join(dest, "*.png")))

	tool = toolzip.build()
	with open(os.path.join(out, toolzip.NAME), "wb") as f:
		f.write(tool)

	patches = [s for s in git(tree, "log", "--reverse", "--format=%s").splitlines() if s != "pin"]
	dump("snapshot.json", {
		"made": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
		"upstream": dict(upstream_pin(dm32_packet, args.radiofoundry),
				 url=UPSTREAM_URL),
		"patches": patches,
		"boards": BOARDS,
		"config": configs,
		"tool_sha256": hashlib.sha256(tool).hexdigest(),
		"screens": shots,
	})
	print("snapshot: %s (%d features; %s; screens %s; %s %d bytes)" % (
		os.path.relpath(out), len(features),
		", ".join("%s %d on" % (b["id"], len(b["config"]["full"])) for b in boards),
		", ".join("%s %d" % kv for kv in shots.items()), toolzip.NAME, len(tool)))
	return 0


if __name__ == "__main__":
	sys.exit(main())
