<!-- SPDX-License-Identifier: MIT -->

# Upstream

`site/` is RadioFoundry's web site (MIT), forked so that its fixes can still be merged.

| | |
|---|---|
| Upstream | https://github.com/radiofoundry/radiofoundry, directory `site/` |
| Forked at | `352a320e40445cd8be516e2e4d24dd640597070d` (2026-12-04), this repository's first commit |
| Merged up to | `2bb59fe1b663fe5b158917b81ffb2731e35099eb` (2026-12-18): `git diff 352a320e 2bb59fe1 -- site/`, without the pages we cut |
| Then | DM32-packet patch 0018's `site/` part (PACKET channels in the codeplug editor), the second commit |
| Data | `source/` from a RadioFoundry tree at the same commit with DM32-packet's patches ([source/README.md](source/README.md)) |

The first commit is upstream's `site/` unchanged, so `git diff f89ca3b -- site/` is everything we changed.

## Merging an upstream change

```sh
git -C ../RadioFoundry fetch
git -C ../RadioFoundry diff 2bb59fe1 <new> -- site/ > /tmp/upstream-site.diff
git apply -3 /tmp/upstream-site.diff      # resolve conflicts against the table below
```

Then update "Merged up to" above, run `tools/snapshot.py` against a tree at the new commit, and build with `--strict`.
Upstream's changes to files we deleted are dropped; check the table for where their content went.

## What we changed in upstream's files

Every change to an upstream file, so a merge knows what to keep. New files of ours aren't listed.

| File | Change | Why |
|---|---|---|
| `site/rfoundrysite/repo.py` | Rewritten: reads `source/`, `site/data/feature-rows.md` (switch rows, capabilities, and the switches PACKET/P doesn't offer) and our screens in `site/data/screens/` (before the gallery's); no `make`, no board registry, no rfoundry imports | No RadioFoundry tree here |
| `site/rfoundrysite/cache.py` | `tree_state()` and its make-input lists removed | Only the make queries and registry used them |
| `site/rfoundrysite/toolzip.py` | Copies `source/rfoundry-tool.zip` instead of zipping `tools/rfoundry` | No `tools/rfoundry` here |
| `site/rfoundrysite/device.py` | Key names from `repo.key_names()` | `svg_keys.key_names` reads a board C header |
| `site/rfoundrysite/shots.py`, `social.py`, `device.py` | Gallery screens from `repo.gallery_path()` (`source/screens/`) | No `docs/ux/screens` here |
| `site/static/js/flasher/app.js` | No choosing features while our `flasher/packetp.js` `FEATURE_PICKER` is false: the build step hides its feature groups, language suggestion, start language and counts (title "Firmware", `flash.build.title_one`, `.lead_one`), Update hides Edit Build | One build for now; hidden, not removed |
| `site/static/js/flasher/app.js` | `API = null`; each use guarded (flash log, sample upload, build record, problem report backend); `requestBuild` takes a release the site carries (`takeRelease`, our `release.js`); no Custom card without the API | RadioFoundry's backend isn't ours; upstream installs every image through its build service |
| `site/build.py` | `DEFAULT_REPO` https://github.com/PACKET-P/PACKET-P | Our repository |
| `site/rfoundrysite/build.py` | `feature_state`: a switch in `repo.not_offered()` (DMR) reads off | DMR is not offered although the image builds it |
| `site/rfoundrysite/build.py` | `RFOUNDRY_SENTRY_DSN` not read; `SITE_URL` from `PACKETP_SITE_URL` | RadioFoundry's Sentry project and address aren't ours |
| `site/i18n/en.json` | `flash.build.fetching`, `.release`, `.release_only`, `.no_release`, `.no_version` added. Rewritten: `site.*`, `home.*`, `footer.*`, `support.lead`, `docs.lead`, `flash.beta.*` (README's disclaimer; no testing, fixes or feedback claims). Removed: `radio(s).*`, `tools.*`, `faq.*`, `planned.*`, `screens.*`, `nav.screenshots`, `features.variants_title`, `variant.custom_*`, `variant.nothing_off`; `features.lead` removed, `features.all_title` ("RadioFoundry") rewritten, `features.packet_title` ("PACKET/P"), `.packet_lead`, `.all_lead` added, the old home sections, community and theme keys | Our wording; English only |
| `site/rfoundrysite/build.py` | Pages cut: radios index, radio pages, Tools, Satellite TLE, FAQ, Screenshots (their methods and `check_screenshots` deleted); Features without the Build Versions cards (`variant_cards` deleted), and our feature rows' groups (Packet) in a table of their own above RadioFoundry's, with our capabilities (no switch of their own) after the switches; nav Features, Install, Codeplug, Docs, Support; Docs opens the first docs page (`docs_start`) and docs/index.html redirects there; no radio-page links on Screenshots and Features; home context only the radio; `COMMUNITY_URL` empty; no flash log note | SITE-PLAN.md "Pages kept / removed" |
| `site/templates/home.html` | Replaced: the mock's jumbotron (no grey), the disclaimer in red, packet screens (`static/img/packet/`), three columns | Our home page is also the DM-32UV page |
| `site/templates/base.html` | Name from `site.name`; brand PACKET/P; `bootstrap-look.css`; no theme toggle or stored theme (light only); footer: GitHub card only, Support link, attribution line | Rebrand, look |
| `site/templates/support.html` | Issue and Update cards; no FAQ; About shot from the DM-32UV gallery | No FAQ; one gallery |
| `site/i18n/en.json`, `site/static/js/**/*.js` (not `fake*.js`), tests | "RadioFoundry" → "PACKET/P" in every string people read: 93 catalog strings (all but the home page's and the footer attribution) and 45 string literals in `support.js`, `flasher/{backup,c7000,codeplug,decide,f4stub,iap,manifest,manual,stub,vendorfile}.js` (kit file name `PACKET-P_…`). Not renamed: the `"RadioFoundry"` byte marker (`RFOUNDRY_MARK`, `encode("RadioFoundry")`) the installer finds in a firmware image, identifiers (`rfoundry`, `kind: "rfoundry"`), the `rfoundry` tool's name, comments, the simulators. Five test expectations follow | Rebrand; the marker is in PACKET/P's image too |
| `site/static/js/editor/app.js` | `features()` from our `editor/packetp.js` (`editorFeatures`: the radio's or the build's switches, without DMR_TRUNK, DMR_AES, P25, P25_TRUNK, NXDN; never null); no Contacts, RX Group Lists, Systems or DMR ID Database tab; the Radio tab's DMR settings (DMR ID, hang times, ARS server, IP gateway) only with a DMR channel | PACKET/P's radio offers DMR only to a channel that already is one (DM32-packet patch 0021) |
| `site/static/js/editor/views.js` | Mode list: DMR only for a DMR channel (`dmrOffered`); the DMR columns only while the codeplug has a DMR channel (`hasDmrChannel`); the channel form hides No Power Saving on a PACKET channel (value kept) | Same; the user's call for PACKET channels |
| `site/static/js/codeplug/model.js` | The missing DMR ID warning only with a DMR channel | Its field is hidden otherwise |
| `site/tests/editor.test.mjs`, `modes.test.mjs` | The Tier III test puts its channel in the codeplug; the mode list test expects no DMR for a new channel | The rules above |
| `site/static/img/icon.svg`, `icon-32.png`, `apple-touch-icon.png` | Replaced with the PACKET/P logo (`assets/`); the header shows our `logo.svg` wordmark instead of the icon and the name in text | Rebrand |
| `site/templates/features.html` | No lead line, no Build Versions section; a PACKET/P table, then the packet modes panel (from the home page), above the RadioFoundry table, with a gap | One build; ours first |
| `site/templates/partials/beta_notice.html` | Rewritten around the README's disclaimer | RadioFoundry's testing claims aren't ours |
| `site/i18n/languages.json` | English only | Decided 2026-12-08 |
| `site/rfoundrysite/build.py` | `board_title`: "In development" beside a radio below `supported` | The DM-36 |
| `site/static/js/flasher/{c7000,c7000ui,iapui}.js` | `codecUnused` / `d.unused`: no codec is asked for when the image has no `CODEC_HOST` | PACKET/P has no DMR voice |
| `site/tests/{anytoneui,flasherpage}.test.mjs` | "can run PACKET/P" | Rebrand. The AnyTone tests that need the build service or `FEATURE_PICKER` fail here |
| Deleted | `tests/flash_cta_test.py` (radio pages), `templates/{radios,radio,tools,satellite_tle,faq,screenshots}.html`, `partials/{radio_card,radio_row,request_card,variant_card,variant_custom_card}.html`, `static/js/{tools,satellite-tle,satellite-radio,tletool}.js` and their tests, `faq/`, `i18n/{es,it,zh}.json` | Pages and languages cut |

`tools/release_version.py`, `tools/glossary.py` and `tools/svg_keys.py` are upstream's, unchanged; the generator
imports them by path.
