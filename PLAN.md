<!-- SPDX-License-Identifier: MIT -->

# Plan and status

The plan is DM32-packet's `docs/SITE-PLAN.md` (steps 1-7). This file tracks where this repository is.

| Step | Status |
|---|---|
| 1. Fork and decouple | Done. `source/` from `tools/snapshot.py`; the build reads only this repository |
| 2. Drop RadioFoundry's services | Done in the site: no Sentry, flash log, sample or report upload, build service. Installs take a release the site carries (`flasher/release.js`). **Open:** our release step (below) |
| 3. Cut pages | Done: Home, Install, Codeplug, Features, Docs, Support; English only; `--strict` passes. Screenshots page removed too (2026-12-08, the user's call); the home carousel shows the packet screens |
| 4. One radio, our features | Not started |
| Docs | Getting started (a stub); APRS, adapted from RadioFoundry's user manual chapter; Packet, written from DM32-packet's README, plan and firmware (2026-12-08); Eye diagrams, from DM32-packet's EYE-DIAGRAMS.md and figures (2026-12-09). APRS and Packet brought up to DM32-packet patch 0116 (2026-12-11): the main menu and Settings layout, Frames, the Clock, the terminals, the serial chat client |
| 5. Rebrand and re-theme | Started: name, brand, footer, home, support, beta dialog, `bootstrap-look.css` |
| 6. GitHub Pages | Workflow written 2026-12-09: `.github/workflows/pages.yml` runs `site/pages-build.sh` (was `cloudflare-build.sh`) on a push to main, a release, a `firmware-release` dispatch, daily and by hand; built end to end in a container on the VM (no Packet_P yet: warning, no firmware; `--strict` 0 warnings). **Open:** Settings > Pages > Source "GitHub Actions", the dispatch token from Packet_P's release workflow |
| 7. Check | Not started |

## Next

- **Release step** (DM32-packet): RadioFoundry's `tools/release.py` with `--features` from our build switches
  (its own `make print-features` doesn't pass `build.sh`'s CONFIG), so the manifest's `features` equal
  `source/repo.json`'s `config.full` and the installer matches the release. Publish the `.bin`, `.json` and
  `SHA256SUMS` as GitHub release assets; the Pages workflow downloads them into `--firmware`.
- **Features page** (step 4): only what the build has, packet group first (the Build Versions cards are gone, 2026-12-08);
  hide `DMR`-only rows we turned off? Decide with the user.
- **Install page** (steps 4-5): with one build the build step has nothing to choose; skip it. Visible "RadioFoundry"
  is renamed (2026-12-08); some strings still describe DMR voice, which PACKET/P has partly removed. Real `list-group` markup for the task picker.
- **Rebrand** (step 5): the link preview image (`social.py`; the icon is done, 2026-12-08); the radio drawing's boot screen is ours (the wordmark, 2026-12-08), the About shot is still
  RadioFoundry's gallery render; the firmware's own boot screen still reads "DM-32 PACKET"; the editor's DMR tabs, settings and modes are gone (2026-12-08); the remaining "RadioFoundry" in visible strings (not in names the radio reports).
- **Tests** (step 7): four tests in `i18n.test.mjs` and `buildfit.test.mjs` read the removed es/it/zh catalogs
  (test catalogs of their own would fix them). 20 of the Node test files need RadioFoundry's tree (fixtures made by `site/tests/fixtures.py`
  with rfoundry and the HR_C7000 tools, or firmware files). Snapshot the fixtures into `source/` too, or drop the
  tests of removed parts. The Python tests in `site/tests/` also import RadioFoundry's tools.
- **Workflow** (step 6): done (above). `PACKETP_SITE_URL` comes from `actions/configure-pages`; `--repo-url` keeps
  build.py's default (`PACKET-P/PACKET-P`). The site is served at the domain root, so no project-path check is needed.

## Open questions

1. ~~The site's address~~: decided 2026-12-09: https://packet-p.github.io/ from the repository
   `PACKET-P/packet-p.github.io` (was `PACKET-P/web`). Issues, releases and source links point at the firmware
   repository https://github.com/PACKET-P/PACKET-P (moved 2026-12-09 from `marrold/Packet_P`); the docs' "help wanted"
   link points here, where the pages are.
2. ~~Where firmware releases live~~: decided 2026-12-09: the firmware repository is the public `PACKET-P/PACKET-P`
   (DM32-packet; was `marrold/Packet_P`) and its GitHub releases carry `packetp-dm32-<version>.bin/.json`; names are `v0.1.0`, betas
   `v0.1.0b1` (DM32-packet docs/RELEASE-AND-TEST-PLAN.md). `site/pages-build.sh` and the release-name rule
   follow it.
