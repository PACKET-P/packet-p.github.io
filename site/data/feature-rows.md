<!-- SPDX-License-Identifier: MIT -->

# Feature rows of our own

The site's feature list takes each switch's group, title and notes from RadioFoundry's feature matrix, as captured in
`source/repo.json` (`tools/snapshot.py`). A row here replaces upstream's for its switch, or adds one for a switch
upstream doesn't list (the packet modes). Each `##` heading is a group; `Bench` is never shown to visitors.

## Packet

| Switch | Feature | Notes |
|---|---|---|
| `PKT` | Packet modes: C4FSK 9600, GFSK 4800, QPSK 3600, AFSK 1200 IL2P | For APRS and the KISS port, compatible with NinoTNC modes |
| `PKT_RX_WIDE` | Wide receive filter for 9600 | The receiver's wide-band filter for the 9600 packet mode |
| `PKT_GFSK_SOFT` | GFSK 4800 from the software modulator | Experimental |
| `APRS_CHAT` | APRS Chat | Group messages in a chat window, reached from the APRS page |

## Bench

| Switch | Feature | Notes |
|---|---|---|
| `PKT_BENCH` | Packet bench commands | Developer builds only |
| `PKT_DIAG` | Packet receiver diagnostics | Developer builds only |
