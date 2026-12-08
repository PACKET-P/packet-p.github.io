<!-- SPDX-License-Identifier: MIT -->

# PACKET/P web site

The web site for PACKET/P, packet radio firmware for the Baofeng DM-32UV: the installer (back up, install, restore
in the browser over WebUSB / Web Serial), the codeplug editor, the feature list, screenshots and documentation.

It is a fork of [RadioFoundry](https://github.com/radiofoundry/radiofoundry)'s site ([UPSTREAM.md](UPSTREAM.md)).
The firmware itself is built in DM32-packet.

```sh
uv run --no-project --with-requirements site/requirements.txt python3 site/build.py            # build/site/
uv run --no-project --with-requirements site/requirements.txt python3 site/build.py --serve    # http://localhost:8000
uv run --no-project --with-requirements site/requirements.txt python3 site/build.py --strict   # any warning fails
```

(Or `pip install -r site/requirements.txt` and plain `python3`.) The pages need no build step:
plain HTML, CSS and ES modules. WebUSB needs `localhost` or https.

## Layout

| Path | What |
|---|---|
| `site/` | The generator (`build.py`, `rfoundrysite/`), templates, string catalogs, static files, tests: upstream's layout |
| `site/data/` | Data of our own: `screens.json` (which screens show where), `feature-rows.md` (feature titles and groups), `screens/` (screens that replace the gallery's: the boot screen with our logo, `tools/boot_screen.py`) |
| `source/` | What RadioFoundry's repository provides, captured once by `tools/snapshot.py` ([source/README.md](source/README.md)) |
| `docs/` | Our documentation, rendered into the site's Docs pages |
| `tools/` | `snapshot.py`, `boot_screen.py`; three upstream scripts the generator imports |

## License

MIT ([LICENSE](LICENSE)). The site is derived from RadioFoundry's, whose copyright notices stay in the files.
