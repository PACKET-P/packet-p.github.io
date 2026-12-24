<!-- SPDX-License-Identifier: MIT -->

# Feature rows of our own

The site's feature list takes each switch's group, title and notes from RadioFoundry's feature matrix, as captured in
`source/repo.json` (`tools/snapshot.py`). A row here replaces upstream's for its switch, or adds one for a switch
upstream doesn't list (the packet modes). Each `##` heading is a group; `Bench` is never shown to visitors, so a switch kept off the page goes there.

## Packet

| Switch | Feature | Notes |
|---|---|---|
| `PKT_WPS` | Frames | Frames (formerly WhatsPac) chat through a packet node: channels and direct messages, unread counts, banners, read receipts. The main menu's first row |
| `APRS_CHAT` | APRS Chat | Group messages in a chat window: the main menu's APRS Chat |
| `PKT_CHAT_TERM` | Chat on the serial port | Frames or APRS Chat from a terminal program (FRAMES or ACHAT at the cmd: prompt): plain ASCII, or ANSI with station colors and a status bar |
| `PKT_BT` | KISS and the terminal over Bluetooth | The Baofeng DM-36's Bluetooth module carries the KISS TNC or the TNC2 terminal to a phone or computer (Settings > Connections > Bluetooth) |

Capabilities without a switch of their own (DM32-packet builds most of them under `PKT`), shown after the switches,
on when the build has every switch in Needs:

| Capability | Needs | Description |
|---|---|---|
| KISS TNC on the serial port | `PKT` | KISS over the programming cable or USB (Settings > Connections > USB serial), with NinoTNC's SETHW to change the packet mode, saved or for the session. |
| TNC2 terminal on the serial port | `PKT` | USB serial set to Terminal, or Ctrl-C, opens a cmd: prompt: Connect via digipeaters, Disconnect, Converse, Monitor, MYcall for the session, DISPlay, KISS ON. The link's settings are the radio's. |
| AX.25 connected mode | `PKT` | AX.25 2.0 links from the radio and to it, through digipeaters. Tested against LinBPQ and checked against ax25sdl's AX.25 traces; a link still up at power-off is disconnected first. |
| Packet terminal on the radio | `PKT` | The main menu's Packet Terminal: connect to a station picked from those connected to last and heard, read the session and type lines on the keypad; a command line for Connect, Disconnect and MYcall. |
| Monitor | `PKT` | Every frame heard as a TNC2-style line: Tools > Packet Monitor, and at the serial prompt. |
| Packet mail | `PKT` | A BPQ-style BBS client: list, read, send, reply to and delete messages, fetched when asked for. |
| PACKET channels | `PKT` | A channel mode with its own packet mode, and the bandwidth the mode needs. Home shows the link or the last station heard; a Quick tile changes the mode. |
| Packet and link settings | `PKT` | Settings > Packet: default mode, KISS beacon pause, SSID, the mail BBS; Link settings: TXDELAY, persistence, slot time, FRACK, RETRY, MAXFRAME, PACLEN, busy detect. |
| Packet main menu and side keys | `PKT` | The main menu opens with Frames, Packet Mail, Packet Terminal, APRS Messages and APRS Chat. Side keys can open those and Packet Monitor, send an APRS beacon or switch APRS mode. |
| APRS settings and messages | `PKT` | Settings > APRS: the modem (AFSK 1200 or any packet mode, the width following it), 5 W to start, symbol, TXDELAY. The message screen offers the stations messaged and heard; each kind of message has a banner color. |
| APRS mode and digipeater | `APRS_RX` | APRS mode holds the APRS frequency whatever channel is selected, from Settings > APRS, Quick tile 9 or a side key; its digipeater repeats packets heard on RF, with a log. |
| APRS scan | `APRS_RX` | Watches the selected channel and the APRS frequency together. |

## Radio

| Switch | Feature | Notes |
|---|---|---|
| `CLOCK` | Clock | UTC kept in the radio's real-time clock, set from GPS, the CPS, WPS or by hand; time zone and daylight saving (Settings > Clock). Frames stamps messages with it |

## Bench

| Switch | Feature | Notes |
|---|---|---|
| `PKT_NON_AFSK` | Packet modes above 1200 baud | The modes beyond 1200A and 1200AI. Left out on the Baofeng DM-1701, where nobody has tested them yet |
| `PKT_BENCH` | Packet bench commands | Developer builds only |
| `PKT_DIAG` | Packet receiver diagnostics | Developer builds only |
| `PKT_RX_WIDE` | Wide receive filter for 9600 | Not listed on the page (the user's call) |
| `PKT_GFSK_SOFT` | GFSK 4800 from the software modulator | Not listed on the page (the user's call); on in the build since DM32-packet's build.sh turned it on |
| `PKT` | Packet modes: eight NinoTNC modes from AFSK 1200 to C4FSK 19200 | Not listed on the page (the user's call): the Packet Modes panel and the capability rows cover it |
| `PKT_C4_TAP` | C4FSK 9600 on the 4-level tap receiver | Not listed on the page: a receiver choice inside 9600CI (DM32-packet patch 0072, on in the build) |
| `APRS_REGION_EU` | APRS starts on Europe's 144.800 MHz | Not listed on the page: the APRS frequency's default region (DM32-packet patch 0077, on in the build) |
| `SCREEN_STREAM` | Live screen capture over the debug link | Developer builds' tool (DM32-packet patch 0082, tools/screencap.py) |
| `CODEC_HOST` | Host for the stock DMR voice codec | Off in the build: no DMR voice in PACKET/P (DM32-packet patch 0073) |
| `PKT_FAST` | The 9600-baud packet modes (9600G, 9600GI, 19200CI) | Not listed on the page: the Packet Modes table shows them per radio (off on the RT3S, DM32-packet patch 0123) |
| `PKT_WPS_SCRATCH` | Frames' receive buffers in the flash stub's idle RAM | Not listed on the page: a RAM choice for the RT3S (DM32-packet patch 0130) |

## Not offered

Switches the image still builds (DM32-packet keeps DMR: the FM receive path and the packet modem run on its code) that
PACKET/P doesn't offer. The page shows them as left out (○). The IP services over USB or PPP on the serial port
(TCP, HTTP, KISS over TCP, TFTP, mDNS, SNMP) aren't DMR features and stay as built.

| Switch | Why |
|---|---|
| `DMR` | DMR is not offered: the radio's mode choices leave it out (DM32-packet patch 0021) |
| `DMR_PRIVACY` | Part of DMR |
| `DMR_AES` | Part of DMR |
| `DMR_GPS` | Part of DMR |
| `DMR_SMS` | Part of DMR |
| `DMR_TMS` | Part of DMR |
| `DMR_ARS` | Part of DMR |
| `DMR_LRRP` | Part of DMR |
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
| `CONTACT_EDIT` | Works over DMR only |
