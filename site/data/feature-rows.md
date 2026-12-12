<!-- SPDX-License-Identifier: MIT -->

# Feature rows of our own

The site's feature list takes each switch's group, title and notes from RadioFoundry's feature matrix, as captured in
`source/repo.json` (`tools/snapshot.py`). A row here replaces upstream's for its switch, or adds one for a switch
upstream doesn't list (the packet modes). Each `##` heading is a group; `Bench` is never shown to visitors, so a switch kept off the page goes there.

## Packet

| Switch | Feature | Notes |
|---|---|---|
| `APRS_CHAT` | APRS Chat | Group messages in a chat window, reached from the APRS page |
| `PKT_WPS` | WhatsPac | WhatsPac chat on the radio, over a packet connection |
| `PKT_CHAT_TERM` | Chat from a serial terminal | WhatsPac and APRS Chat from a terminal program on the USB serial port: CHAT at the TNC prompt |
| `CLOCK` | Clock | The time in UTC, set from GPS, the CPS or Settings > Clock, and shown as local time from a time zone |

Capabilities without a switch of their own (DM32-packet builds most of them under `PKT`), shown after the switches,
on when the build has every switch in Needs:

| Capability | Needs | Description |
|---|---|---|
| KISS TNC on the serial port | `PKT` | KISS over the programming cable or USB, with NinoTNC's SETHW to change the packet mode, saved or for the session. |
| TNC2 terminal on the serial port | `PKT` | Ctrl-C (or KISS's return frame) opens a cmd: prompt: Connect via digipeaters, Disconnect, Converse, Monitor, MYcall, MODE, PACLEN, MAXframe, FRACK, RETRY, TXDELAY, KISS ON. |
| AX.25 connected mode | `PKT` | AX.25 2.0 links from the radio and to it, through digipeaters. Tested against LinBPQ. |
| Packet terminal on the radio | `PKT` | Packet > Terminal: connect to a station, read the session and type lines on the keypad. |
| Monitor | `PKT` | Every frame heard as a TNC2-style line, on the radio and at the serial prompt. |
| Packet mail | `PKT` | A BPQ-style BBS client: list, read, send, reply to and delete messages, fetched when asked for. |
| PACKET channels | `PKT` | A channel mode with its own packet mode. Home shows the link or the last station heard; a Quick tile changes the mode. |
| Packet and link settings | `PKT` | Callsign SSID, default mode, TXDELAY, the mail BBS, and the link's PACLEN, MAXframe, FRACK, RETRY and busy detect. |
| APRS mode and digipeater | `APRS_RX` | APRS mode holds the APRS frequency whatever channel is selected; its digipeater repeats packets heard on RF, with a log. |
| APRS scan | `APRS_RX` | Watches the selected channel and the APRS frequency together. |

## Bench

| Switch | Feature | Notes |
|---|---|---|
| `PKT_BENCH` | Packet bench commands | Developer builds only |
| `PKT_DIAG` | Packet receiver diagnostics | Developer builds only |
| `PKT_RX_WIDE` | Wide receive filter for 9600 | Not listed on the page (the user's call) |
| `PKT_GFSK_SOFT` | GFSK 4800 from the software modulator | Not listed on the page (the user's call); on in the build since DM32-packet's build.sh turned it on |
| `PKT` | Packet modes: eight NinoTNC modes from AFSK 1200 to C4FSK 19200 | Not listed on the page (the user's call): the Packet Modes panel and the capability rows cover it |
| `PKT_C4_TAP` | C4FSK 9600 on the 4-level tap receiver | Not listed on the page: a receiver choice inside 9600CI (DM32-packet patch 0072, on in the build) |
| `APRS_REGION_EU` | APRS starts on Europe's 144.800 MHz | Not listed on the page: the APRS frequency's default region (DM32-packet patch 0077, on in the build) |
| `SCREEN_STREAM` | Live screen capture over the debug link | Developer builds' tool (DM32-packet patch 0082, tools/screencap.py) |
| `CODEC_HOST` | Host for the stock DMR voice codec | Off in the build: no DMR voice in PACKET/P (DM32-packet patch 0073) |

## Not offered

Switches the image still builds (DM32-packet keeps DMR: the FM receive path and the packet modem run on its code) that
PACKET/P doesn't offer. The page shows them as left out (○). The IP services over USB or PPP on the serial port
(TCP, HTTP, KISS over TCP, TFTP, mDNS, SNMP) aren't DMR features and stay as built.

| Switch | Why |
|---|---|
| `DMR` | DMR is not offered: the radio's mode choices leave it out (DM32-packet patch 0021) |
| `DMR_PRIVACY` | Part of DMR |
| `DMR_AES` | Part of DMR |
| `DMR_TALKER_ALIAS` | Part of DMR |
| `DMR_GPS` | Part of DMR |
| `DMR_SMS` | Part of DMR |
| `DMR_TMS` | Part of DMR |
| `DMR_ARS` | Part of DMR |
| `DMR_LRRP` | Part of DMR |
| `DMR_SIGNALING` | Part of DMR |
| `DMR_EMERGENCY` | Part of DMR |
| `DMR_ROAMING` | Part of DMR |
| `DMR_TRUNK` | Part of DMR |
| `DMR_TRUNK_TX` | Part of DMR |
| `DMR_TRUNK_SUPL` | Part of DMR |
| `DMR_TRUNK_GW` | Part of DMR |
| `DMR_IP_GATEWAY` | Part of DMR |
| `ZONE_SHARE` | Works over DMR only |
| `DMR_UDP_COMPRESS` | Part of DMR |
| `TFTP_IDDB` | The DMR ID database |
| `IDDB_COMPACT` | The DMR ID database |
| `DMR_CONTROL_STATION` | Part of DMR |
| `VFO_DMR` | Part of DMR |
| `CRASH_REPORT` | Works over DMR only |
| `APRS_DMR` | Part of DMR |
| `CONTACT_EDIT` | Works over DMR only |
