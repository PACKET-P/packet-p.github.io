<!-- SPDX-License-Identifier: MIT -->

# source/

What the site reads from the RadioFoundry repository, captured once by [tools/snapshot.py](../tools/snapshot.py).
RadioFoundry's site generator reads these from its whole tree at every build; this repository has only the site, so
they are made here and checked in. Never edit them by hand: run the snapshot again.

| File | What | Upstream source |
|---|---|---|
| `repo.json` | Feature switches (help, needs, feature matrix rows), the one build (as variant `full`), the DM-32UV's registry record with the switches our build turns on, the switches a radio reports, the radio's key names | `config/features.mk`, `docs/feature-matrix.md`, `tools/boards.py json --for site`, `make print-config` / `print-required` with DM32-packet's build switches, `core/hostlink/build_info.c`, `tools/svg_keys.py key_names` |
| `flash-boards.json` | rfoundry's flash tables for the web flasher | `tools/rfoundry` (`boards.py`, `stockfw.py`, `codecmap`), `stub/stubtool.py`, `tools/hrc7000_codec.py`, `stub/f4stub.py` |
| `c7000-stub.json`, `f4-stub.json` | The stubs the flasher sends | `stub/stubtool.py`, `stub/f4stub.py` |
| `rfoundry-tool.zip` | The rfoundry tool for the flasher's manual install kit | `tools/rfoundry` and the scripts it loads |
| `screens/<gallery>/` | The DM-32UV's UI gallery | `docs/ux/screens/<gallery>/` |
| `snapshot.json` | Where all this came from: RadioFoundry's commit, DM32-packet's patches, the build switches, when | |

## Making it again

When DM32-packet moves to a new RadioFoundry pin, adds a patch that changes a feature switch, the flasher's tables or
the UI, or changes its build switches:

```sh
# in DM32-packet: build/rf at the pin with every patch (tools/prepare.sh)
cd ../DM32-packet && tools/prepare.sh && cd -
uv run --python 3.12 --no-project --with-requirements site/requirements.txt python3 tools/snapshot.py
git diff --stat source/
```

The defaults are `../DM32-packet/build/rf` and the `CONFIG="..."` line of `../DM32-packet/build.sh`; `--tree` and
`--config` take others. It needs Python 3.11 or later and `make` (only `make print-config` and `print-required`: no
compiling). It reads the tree and writes nothing into it.

A new RadioFoundry pin may also change `site/`: merge upstream's `site/` changes as [UPSTREAM.md](../UPSTREAM.md)
says, in the same commit as the new snapshot, so the generator and its data agree.
