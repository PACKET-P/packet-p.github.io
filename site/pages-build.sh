#!/bin/sh
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
# Copyright (c) 2026 The PACKET/P Authors
# The site's build for GitHub Pages (.github/workflows/pages.yml), from the repository root: fetches the firmware
# releases' files, then writes the site to build/site. Upstream ran this on Cloudflare Pages (cloudflare-build.sh).
#   site/pages-build.sh
# PACKETP_SITE_URL (the address the site is served at, for link previews), PACKETP_SITE_REF (the commit the site's
# source links point at, default main) and GITHUB_TOKEN come from the workflow; all are optional for a local run
set -eu
cd "$(dirname "$0")/.."
python3 -m pip install -q -r site/requirements.txt
# the newest release's images for the flasher, from the public API of PACKET/P's repository (PACKETP_RELEASE_REPO,
# owner/name), and a newer pre-release's name (a bN tag), which the flasher offers as an opt-in version link. Release
# names are tools/release_version.py's (v0.2.0, v0.2.0b1). No release yet is fine. Any other failure stops the build,
# so a deployment never loses the images by accident
export PACKETP_RELEASE_REPO="${PACKETP_RELEASE_REPO:-PACKET-P/PACKET-P}"
mkdir -p build/dist
# Without a token the API allows 60 requests an hour per address, and the Pages builders share theirs, so a build can
# get 403 "rate limit exceeded". GITHUB_TOKEN (a read-only token in the Pages project's variables) raises that to 5000;
# without one, a rate limit is retried for about a minute before the build fails. A repository that doesn't exist yet
# (404: not pushed, or private) counts as no release, with a warning, so the site still deploys
python3 - build/dist build/dist-beta <<'EOF'
import importlib.util, json, os, sys, time, urllib.error, urllib.request
spec = importlib.util.spec_from_file_location("release_version", "tools/release_version.py")
rv = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rv)
api = "https://api.github.com/repos/%s/releases?per_page=30" % os.environ["PACKETP_RELEASE_REPO"]
headers = {"Accept": "application/vnd.github+json"}
if os.environ.get("GITHUB_TOKEN"):
	headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
for attempt in range(4):
	try:
		rels = json.load(urllib.request.urlopen(urllib.request.Request(api, headers=headers), timeout=60))
		break
	except urllib.error.HTTPError as e:
		if e.code == 404:
			print("::warning::no releases: %s not found (not pushed yet, or private)" % os.environ["PACKETP_RELEASE_REPO"])
			rels = []
			break
		if e.code not in (403, 429) or attempt == 3:
			if e.code in (403, 429):
				print("GitHub API rate limit: pass GITHUB_TOKEN (site/pages-build.sh)")
			raise
		print("GitHub API %d, retrying" % e.code)
		time.sleep(10 * (attempt + 1))
# by release name (tools/release_version.py), never drafts; a tag that isn't a release name is not offered
named = {r["tag_name"]: r for r in rels if not r.get("draft") and rv.parse(r["tag_name"]) is not None}
stable = rv.newest([t for t, r in named.items() if not r.get("prerelease")])
beta = rv.newest([t for t, r in named.items() if r.get("prerelease")])
if beta and stable and rv.parse(beta) < rv.parse(stable):
	beta = None
with open(sys.argv[2], "w") as f:
	f.write(beta or "")
print("beta", beta or "none")
if not stable:
	print("no release yet")
	sys.exit(0)
print("release", stable)
# Every published release's files, betas and older releases too: the flasher installs the newest release by default
# and any of these by a version link (/flash/?version=v0.2.0b1). The names carry the version, so they never collide
for tag in sorted(named, key=rv.parse):
	for a in named[tag]["assets"]:
		if a["name"].startswith("packetp-"):	# packetp-<board>-<version>.bin and .json
			urllib.request.urlretrieve(a["browser_download_url"], os.path.join(sys.argv[1], a["name"]))
			print("release asset", a["name"])
EOF
python3 site/build.py --strict --out build/site --firmware build/dist --beta "$(cat build/dist-beta)" \
	--ref "${PACKETP_SITE_REF:-main}"
