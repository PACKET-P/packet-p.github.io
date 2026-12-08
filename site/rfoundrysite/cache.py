# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
"""Slow results kept between the builds of one editing session (docs/dev/website.md "Serving while editing").

Off unless RFOUNDRY_SITE_CACHE names a directory, which build.py --serve sets for its builds: a plain build, CI's and
the deployed one included, computes everything.

An entry's name is a hash of all its inputs, so a changed input is a new entry and nothing is ever invalidated in
place.
"""
import functools
import hashlib
import os

def directory():
	return os.environ.get("RFOUNDRY_SITE_CACHE")


def memo(kind, inputs, compute):
	"""compute()'s bytes, from the cache when an earlier build computed them from the same inputs. inputs: everything
	the result depends on, each bytes or something with a repr that says it all. Nothing is kept when compute raises."""
	if not directory():
		return compute()
	h = hashlib.sha256()
	for part in inputs:
		part = part if isinstance(part, bytes) else repr(part).encode()
		h.update(b"%d:" % len(part))
		h.update(part)
	path = os.path.join(directory(), kind, h.hexdigest())
	try:
		with open(path, "rb") as f:
			return f.read()
	except FileNotFoundError:
		pass
	data = compute()
	os.makedirs(os.path.dirname(path), exist_ok=True)
	# threads and a second build may write the same entry: each its own file, then one rename
	partial = "%s.%d-%d" % (path, os.getpid(), id(data))
	with open(partial, "wb") as f:
		f.write(data)
	os.replace(partial, path)
	return data


@functools.lru_cache(maxsize=None)
def code(module_file):
	"""A module's source, as an input of what it computes."""
	with open(module_file, "rb") as f:
		return hashlib.sha256(f.read()).hexdigest()
