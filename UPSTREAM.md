<!-- SPDX-License-Identifier: MIT -->

# Upstream

`site/` is RadioFoundry's web site (MIT), forked so that its fixes can still be merged.

| | |
|---|---|
| Upstream | https://github.com/radiofoundry/radiofoundry, directory `site/` |
| Forked at | `352a320e40445cd8be516e2e4d24dd640597070d` (2026-12-04), this repository's first commit |
| Then | DM32-packet patch 0018's `site/` part (PACKET channels in the codeplug editor), the second commit |
| Data | `source/` from a RadioFoundry tree at the same commit with DM32-packet's patches ([source/README.md](source/README.md)) |

The first commit is upstream's `site/` unchanged, so `git diff f89ca3b -- site/` is everything we changed.

## Merging an upstream change

```sh
git -C ../RadioFoundry fetch
git -C ../RadioFoundry diff 352a320e <new> -- site/ > /tmp/upstream-site.diff
git apply -3 /tmp/upstream-site.diff      # resolve conflicts against the table below
```

Then update "Forked at" above, run `tools/snapshot.py` against a tree at the new commit, and build with `--strict`.
Upstream's changes to files we deleted are dropped; check the table for where their content went.

## What we changed in upstream's files

Every change to an upstream file, so a merge knows what to keep. New files of ours aren't listed.

| File | Change | Why |
|---|---|---|
| `site/rfoundrysite/repo.py` | Rewritten: reads `source/` and `site/data/feature-rows.md`; no `make`, no board registry, no rfoundry imports | No RadioFoundry tree here |
| `site/rfoundrysite/cache.py` | `tree_state()` and its make-input lists removed | Only the make queries and registry used them |
| `site/rfoundrysite/toolzip.py` | Copies `source/rfoundry-tool.zip` instead of zipping `tools/rfoundry` | No `tools/rfoundry` here |
| `site/rfoundrysite/device.py` | Key names from `repo.key_names()` | `svg_keys.key_names` reads a board C header |
| `site/rfoundrysite/shots.py`, `social.py`, `device.py` | Gallery screens from `repo.gallery_path()` (`source/screens/`) | No `docs/ux/screens` here |
| `site/templates/home.html` | Carousel: DM-32UV screens only | Only its gallery is here |
| `site/static/js/flasher/app.js` | `API = null`; each use guarded (flash log, sample upload, build record, problem report backend); `requestBuild` takes a release the site carries (`takeRelease`, our `release.js`); no Custom card without the API | RadioFoundry's backend isn't ours; upstream installs every image through its build service |
| `site/rfoundrysite/build.py` | `RFOUNDRY_SENTRY_DSN` not read; `SITE_URL` from `PACKETP_SITE_URL` | RadioFoundry's Sentry project and address aren't ours |
| `site/i18n/en.json` | `flash.build.fetching`, `.release`, `.release_only`, `.no_release`, `.no_version` added | Release-only installs |

`tools/release_version.py`, `tools/glossary.py` and `tools/svg_keys.py` are upstream's, unchanged; the generator
imports them by path.
