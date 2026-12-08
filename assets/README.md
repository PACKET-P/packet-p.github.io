<!-- SPDX-License-Identifier: MIT -->

# assets/

Source artwork, not served. `site/static/img/` holds what the pages use, made from these:

| File | What | Made into |
|---|---|---|
| `PACKETP_Favicon.svg` | The PACKET/P logo, as drawn (Inkscape) | `icon.svg` (the same path without the editor's metadata: the favicon and the header logo), `icon-32.png` (32 px), `apple-touch-icon.png` (180 px, on white) |

The PNGs are rendered with resvg (`resvg_py`, in `site/requirements.txt`) from `icon.svg`.
