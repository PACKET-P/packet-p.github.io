<!-- SPDX-License-Identifier: MIT -->

# Feature rows of our own

The site's feature list takes each switch's group, title and notes from RadioFoundry's feature matrix, as captured in
`source/repo.json` (`tools/snapshot.py`). A row here replaces upstream's for its switch, or adds one for a switch
upstream doesn't list (the packet modes). Each `##` heading is a group; `Bench` is never shown to visitors.

## Packet

| Switch | Feature | Notes |
|---|---|---|
| `PKT` | Packet modes: eight NinoTNC modes from AFSK 1200 to C4FSK 19200 | 9600G, 19200CI, 9600GI, 9600CI, 4800GI, 3600QI, 1200A, 1200AI: per channel, for APRS and the KISS port |
| `PKT_RX_WIDE` | Wide receive filter for 9600 | The receiver's wide-band filter for the 9600 packet mode |
| `PKT_GFSK_SOFT` | GFSK 4800 from the software modulator | Experimental |
| `APRS_CHAT` | APRS Chat | Group messages in a chat window, reached from the APRS page |

Capabilities without a switch of their own (DM32-packet builds most of them under `PKT`), shown after the switches,
on when the build has every switch in Needs:

| Capability | Needs | Description |
|---|---|---|
| KISS TNC on the serial port | `PKT` | KISS over the programming cable or USB, with NinoTNC's SETHW to change the packet mode, saved or for the session. |
| TNC2 terminal on the serial port | `PKT` | Ctrl-C (or KISS's return frame) opens a cmd: prompt: Connect via digipeaters, Disconnect, Converse, Monitor, MYcall, MODE, PACLEN, MAXframe, FRACK, RETRY, TXDELAY, KISS ON. |
| AX.25 connected mode | `PKT` | AX.25 2.0 links from the radio and to it, through digipeaters. Tested against LinBPQ. |
| Packet terminal on the radio | `PKT` | Packet > Terminal: connect to a station, read the session and type lines on the keypad. |
| Station picker | `PKT` | The stations connected to last and those heard on the PACKET channel, offered when connecting or choosing the mail BBS. |
| Monitor | `PKT` | Every frame heard as a TNC2-style line, on the radio and at the serial prompt. |
| Packet mail | `PKT` | A BPQ-style BBS client: list, read, send, reply to and delete messages, fetched when asked for. |
| PACKET channels | `PKT` | A channel mode with its own packet mode. Home shows the link or the last station heard; a Quick tile changes the mode. |
| Packet and link settings | `PKT` | Callsign SSID, default mode, TXDELAY, the mail BBS, and the link's PACLEN, MAXframe, FRACK, RETRY and busy detect. |
| Carrier LED | `PKT` | The green LED lights for a packet signal in every mode. |
| APRS on the packet modes | `PKT` `APRS` | APRS's Modem setting sends and hears APRS in any of the packet modes, not only AFSK 1200. |
| APRS mode and digipeater | `APRS_RX` | APRS mode holds the APRS frequency whatever channel is selected; its digipeater repeats packets heard on RF, with a log. |
| APRS scan | `APRS_RX` | Watches the selected channel and the APRS frequency together. |

## Bench

| Switch | Feature | Notes |
|---|---|---|
| `PKT_BENCH` | Packet bench commands | Developer builds only |
| `PKT_DIAG` | Packet receiver diagnostics | Developer builds only |
