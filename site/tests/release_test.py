# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
"""The release the site's flasher installs, the beta it offers (site/rfoundrysite/build.py release_and_beta) and the
footer's firmware line. Needs site/requirements.txt (tools/ci.sh runs it with the site build's Python).

    python3 site/tests/release_test.py
"""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from rfoundrysite import build, repo  # noqa: E402


class Release(unittest.TestCase):
	def test_newest_release_and_newer_beta(self):
		self.assertEqual(build.release_and_beta(["v0.11.0", "v0.11.0"], "v0.12.0b1"), ("v0.11.0", "v0.12.0b1"))

	def test_beta_older_than_release_is_dropped(self):
		self.assertEqual(build.release_and_beta(["v0.12.0"], "v0.12.0b2"), ("v0.12.0", ""))
		self.assertEqual(build.release_and_beta(["v1.1.0"], "v0.12.0b1"), ("v1.1.0", ""))

	def test_no_release(self):
		self.assertEqual(build.release_and_beta([], ""), ("", ""))
		self.assertEqual(build.release_and_beta([], "v0.12.0b1"), ("", "v0.12.0b1"))

	def test_bad_beta_refused(self):
		with self.assertRaises(repo.SourceError):
			build.release_and_beta(["v0.11.0"], "v26.11")

	def test_footer_line(self):
		with tempfile.TemporaryDirectory() as out:
			site = build.Site(out, "https://github.com/o/r", "main", log=lambda *a: None)
			site.release = ""
			self.assertEqual(site.firmware_line("en"), '<a href="https://github.com/o/r/commits/main">Changelog</a>')
			site.release = "v0.11.0"
			self.assertEqual(site.firmware_line("en"), '<a href="https://github.com/o/r/releases/tag/v0.11.0">Firmware v0.11.0</a>'
					 ' · <a href="https://github.com/o/r/releases">Changelog</a>')


class Manifests(unittest.TestCase):
	"""repo.releases: the release files site/pages-build.sh downloads, under PACKET/P's names (packetp-<board>-<version>,
	DM32-packet tools/package-release.py) as well as RadioFoundry's (rfoundry-...)"""

	def write(self, d, name, image_ok=True):
		import json
		with open(os.path.join(d, name + ".json"), "w") as f:
			json.dump({"format": "rfoundry-release/1", "board": "dm32", "version": "v0.1.0b1",
				   "image": {"file": name + ".bin"}}, f)
		if image_ok:
			with open(os.path.join(d, name + ".bin"), "wb") as f:
				f.write(b"\0")

	def test_packetp_and_rfoundry_names(self):
		with tempfile.TemporaryDirectory() as d:
			self.write(d, "packetp-dm32-v0.1.0b1")
			self.write(d, "rfoundry-dm32-v26.11")
			self.assertEqual(sorted(os.path.basename(img) for _, img in repo.releases(d)),
					 ["packetp-dm32-v0.1.0b1.bin", "rfoundry-dm32-v26.11.bin"])

	def test_manifest_without_its_image_is_skipped(self):
		with tempfile.TemporaryDirectory() as d:
			self.write(d, "packetp-dm32-v0.1.0b1", image_ok=False)
			self.assertEqual(repo.releases(d), [])


if __name__ == "__main__":
	unittest.main()
