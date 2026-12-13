# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
# Copyright (c) 2026 The PACKET/P Authors
"""Everything the site shows that isn't a page of its own: the radio, its feature switches and build, the UI
gallery, the flash tables the web flasher uses.

Upstream (RadioFoundry) reads these from its whole repository at every build. This repository has only the site:
they come from source/, which tools/snapshot.py makes once from a RadioFoundry tree with DM32-packet's patches
(source/README.md), and from files of our own (site/data/feature-rows.md, docs/). Nothing here runs make or
RadioFoundry's tools.
"""
import functools
import glob
import json
import os
import re
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SOURCE = os.path.join(ROOT, "source")


class SourceError(Exception):
	"""A source the site depends on doesn't have the shape the parser expects."""


def path(*parts):
	return os.path.join(ROOT, *parts)


def read(rel):
	with open(path(rel), encoding="utf-8") as f:
		return f.read()


def git(*args, default=""):
	try:
		return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
	except (OSError, subprocess.CalledProcessError):
		return default


def source_json(name):
	try:
		with open(os.path.join(SOURCE, name), encoding="utf-8") as f:
			return json.load(f)
	except FileNotFoundError:
		raise SourceError("source/%s is missing: run tools/snapshot.py (source/README.md)" % name)
	except ValueError as e:
		raise SourceError("source/%s: %s" % (name, e))


@functools.lru_cache(maxsize=None)
def snapshot():
	"""source/repo.json: features, variants, boards, reported features, key names."""
	data = source_json("repo.json")
	if data.get("format") != "packetp-source/1":
		raise SourceError("source/repo.json: format %r, expected packetp-source/1" % data.get("format"))
	return data


# ---------------------------------------------------------------------------------------------------------------
# Markdown tables

def md_tables(text):
	"""[(heading, header cells, rows)] for every pipe table, with the nearest ## or ### heading above it."""
	out, heading, lines = [], "", text.splitlines()
	i = 0
	while i < len(lines):
		line = lines[i]
		m = re.match(r"^(#{2,3})\s+(.*)", line)
		if m:
			heading = m.group(2).strip()
		if line.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|\s*$", lines[i + 1]):
			head = split_row(line)
			rows = []
			i += 2
			while i < len(lines) and lines[i].startswith("|"):
				rows.append(split_row(lines[i]))
				i += 1
			out.append((heading, head, rows))
			continue
		i += 1
	return out


def split_row(line):
	cells = re.split(r"(?<!\\)\|", line.strip().strip("|"))
	return [c.strip().replace("\\|", "|") for c in cells]


def strip_md(text):
	"""Plain text of a short Markdown cell: links to their text, no emphasis or code marks."""
	text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
	return re.sub(r"[*`]", "", text).strip()


# ---------------------------------------------------------------------------------------------------------------
# feature switches

FEATURE_ROWS = "site/data/feature-rows.md"


def feature_rows():
	"""{switch: {group, title, bytes, notes}} from site/data/feature-rows.md: our rows, for switches RadioFoundry's
	feature matrix doesn't list (the packet modes) or that we describe differently. Same table shape as
	RadioFoundry's docs/feature-matrix.md: a ## heading per group, columns Switch, Feature, Notes."""
	if not os.path.exists(path(FEATURE_ROWS)):
		return {}
	out = {}
	for heading, head, rows in md_tables(read(FEATURE_ROWS)):
		if "Switch" not in head or "Feature" not in head:
			continue
		si, ti = head.index("Switch"), head.index("Feature")
		ni = head.index("Notes") if "Notes" in head else None
		for r in rows:
			if len(r) != len(head):
				raise SourceError("%s: a row of %d cells under a header of %d: %r" % (FEATURE_ROWS, len(r), len(head), r))
			out[r[si].strip("`")] = {"group": heading, "title": strip_md(r[ti]), "bytes": {},
						 "notes": strip_md(r[ni]) if ni is not None else ""}
	return out


def not_offered():
	"""{switch: why} from the site/data/feature-rows.md table with columns Switch and Why: switches the image builds
	that PACKET/P doesn't offer (DMR), shown as left out."""
	if not os.path.exists(path(FEATURE_ROWS)):
		return {}
	known = set(feature_names())
	out = {}
	for heading, head, rows in md_tables(read(FEATURE_ROWS)):
		if head != ["Switch", "Why"]:
			continue
		for r in rows:
			name = r[0].strip("`")
			if name not in known:
				raise SourceError("%s: %s is not a switch of the build" % (FEATURE_ROWS, name))
			out[name] = strip_md(r[1])
	return out


def packet_modes():
	"""{board: [{nino, short, name, carried, tx, status, note}]} from source/packet-modes.json (tools/snapshot.py, from
	DM32-packet's tools/packet_modes.py): the packet modes each radio's build carries. {} when the file is missing"""
	if not os.path.exists(os.path.join(SOURCE, "packet-modes.json")):
		return {}
	data = source_json("packet-modes.json")
	if data.get("format") != "packetp-modes/1":
		raise SourceError("source/packet-modes.json: format %r, expected packetp-modes/1" % data.get("format"))
	return data["boards"]


def capabilities():
	"""[{group, title, needs, help}] from site/data/feature-rows.md tables with a Capability column: what the build does
	that has no switch of its own (DM32-packet puts most of the packet features under PKT). Columns Capability, Needs
	(the switches it needs, space separated, each in backticks), Description. In the file's order."""
	if not os.path.exists(path(FEATURE_ROWS)):
		return []
	known = set(feature_names())
	out = []
	for heading, head, rows in md_tables(read(FEATURE_ROWS)):
		if "Capability" not in head:
			continue
		ci, ni, di = head.index("Capability"), head.index("Needs"), head.index("Description")
		for r in rows:
			if len(r) != len(head):
				raise SourceError("%s: a row of %d cells under a header of %d: %r" % (FEATURE_ROWS, len(r), len(head), r))
			needs = [n.strip("`") for n in r[ni].split()]
			unknown = sorted(set(needs) - known)
			if unknown or not needs:
				raise SourceError("%s: capability %r needs %s, not switches of the build" % (FEATURE_ROWS, r[ci], unknown or "nothing"))
			out.append({"group": heading, "title": strip_md(r[ci]), "needs": needs, "help": strip_md(r[di])})
	return out


def features():
	"""Every switch, in RadioFoundry's order: name, help, default, needs, and the feature matrix's group, title,
	sizes and notes, ours (feature_rows) in place of upstream's where we have one."""
	ours = feature_rows()
	out = [dict(f) for f in snapshot()["features"]]
	names = {f["name"] for f in out}
	unknown = sorted(set(ours) - names)
	if unknown:
		raise SourceError("%s: switches the build doesn't have: %s" % (FEATURE_ROWS, ", ".join(unknown)))
	for f in out:
		f.update(ours.get(f["name"], {}))
	return out


def feature_names():
	return [f["name"] for f in snapshot()["features"]]


def variants():
	"""One build, as the "full" variant the pages expect."""
	return [dict(v) for v in snapshot()["variants"]]


# ---------------------------------------------------------------------------------------------------------------
# the radio

# a board's [status] level as the site's badge
LEVEL_STATUS = {"supported": "supported", "testing": "testing", "bring-up": "testing"}


def boards(feature_names, variant_ids):
	"""The radio (source/repo.json), and no planned radios."""
	out = []
	for b in snapshot()["boards"]:
		b = json.loads(json.dumps(b))	# a copy: the build adds to it
		gal = gallery_path(b["gallery"])
		if not os.path.isdir(gal):
			raise SourceError("source/screens/%s is missing (tools/snapshot.py)" % b["gallery"])
		missing = set(variant_ids) - set(b["config"])
		if missing:
			raise SourceError("source/repo.json: board %s has no config for %s" % (b["id"], ", ".join(sorted(missing))))
		unknown = {s for cfg in b["config"].values() for s in cfg} - set(feature_names)
		if unknown:
			raise SourceError("source/repo.json: board %s turns on unknown switches %s" % (b["id"], sorted(unknown)))
		out.append(b)
	return out, []


def key_names(board):
	"""The board's key names (RadioFoundry's tools/svg_keys.py key_names), for the drawing's key tag check."""
	try:
		return snapshot()["keys"][board]
	except KeyError:
		raise SourceError("source/repo.json: no key names for %s" % board)


OVERRIDES = os.path.join(ROOT, "site", "data", "screens")


def gallery_path(gallery, name=None):
	"""source/screens/<gallery>[/<name>.png]: the radio's UI gallery. A screen of our own in site/data/screens/<gallery>/
	takes the gallery's place (the boot screen with our logo: tools/boot_screen.py)."""
	if name is None:
		return os.path.join(SOURCE, "screens", gallery)
	ours = os.path.join(OVERRIDES, gallery, name + ".png")
	return ours if os.path.exists(ours) else os.path.join(SOURCE, "screens", gallery, name + ".png")


def screens(gallery):
	return sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(gallery_path(gallery), "*.png")))


# ---------------------------------------------------------------------------------------------------------------
# flashing: rfoundry's tables, the stubs and the tool, as tools/snapshot.py wrote them

def flash_boards():
	return source_json("flash-boards.json")


def c7000_stub():
	return source_json("c7000-stub.json")


def f4_stub():
	return source_json("f4-stub.json")


def tool_zip():
	"""The rfoundry tool zip for the flasher's manual install kit (toolzip.py), as bytes."""
	p = os.path.join(SOURCE, "rfoundry-tool.zip")
	try:
		with open(p, "rb") as f:
			return f.read()
	except FileNotFoundError:
		raise SourceError("source/rfoundry-tool.zip is missing (tools/snapshot.py)")


def reported_features():
	"""The switches a radio names in its VERSION features= list, for matching an installed build to a release."""
	return list(snapshot()["reported_features"])


# ---------------------------------------------------------------------------------------------------------------
# release images for the flasher: a directory of release manifests and their images: PACKET/P's packetp-<board>-<version>.json
# (DM32-packet tools/package-release.py) or RadioFoundry's rfoundry-*.json (tools/release.py)

def releases(dist):
	"""[(manifest dict, image path)] for every manifest in dist whose image is next to it."""
	out = []
	if not dist:
		return out
	found = set()
	for pattern in ("packetp-*.json", "rfoundry-*.json"):
		found.update(glob.glob(os.path.join(dist, "**", pattern), recursive=True))
	for p in sorted(found):
		with open(p, encoding="utf-8") as f:
			m = json.load(f)
		img = os.path.join(os.path.dirname(p), m.get("image", {}).get("file", ""))
		if m.get("format", "").startswith("rfoundry-release/") and os.path.isfile(img):
			out.append((m, img))
	return out
