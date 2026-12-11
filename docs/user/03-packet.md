<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Written from DM32-packet's README, docs/CONNECTED-PACKET-PLAN.md, docs/WHATSPAC-PLAN.md, docs/CLOCK-PLAN.md and the
     firmware (core/ui/ui_packet.c, ui_whatspac.c, ui_menus.c, src/pkt/pkt_term.c, pkt_cterm.c, core/aprs defaults)
     as of patch 0116. -->

# Packet

PACKET/P turns a radio into a packet station. It supports 8 of the NinoTNC's modes, with a KISS and TNC2 interface
over serial, a packet terminal on the radio, a BBS mail client, Frames (WhatsPac chat), and APRS beacons, messages,
chat and digipeating.

This page covers what all of packet shares: PACKET channels, the modes, the settings, Mail, the clock and the
computer. The screens have pages of their own:

- [Frames](03-packet/01-frames.md): WhatsPac chat through a node.
- [Terminal](03-packet/02-terminal.md): connect to a station and type.
- [Monitor](03-packet/03-monitor.md): every packet heard.

Packet works on a **PACKET channel**. On any other channel the radio is an FM radio, and APRS works as the APRS
chapter says.

## Before You Start

- You need an amateur radio license. Packet sends only on amateur frequencies, and the radio refuses others.
- Your callsign is the first word of the radio name (Settings > My radio > Callsign & name, or the codeplug's radio
  name). Packet uses it with the Packet **SSID**. Without a valid callsign nothing is sent.
- Both ends must use the same mode. A station in 9600CI doesn't hear one in 4800GI.

## Where Packet Is

The main menu (**OK**) opens with what you use most:

<img src="img/p7_packet_menu_wps.png" alt="The main menu" width="240">

| Key | Row | What it opens |
|---|---|---|
| **1** | Frames | WhatsPac chat through a node (see [Frames](03-packet/01-frames.md)). The row shows how many messages you haven't read |
| **2** | Packet Mail | Your mail on a BBS (see Mail below) |
| **3** | Packet Terminal | Connect to a station and type (see [Terminal](03-packet/02-terminal.md)). The row shows the station while a link is up |
| **4** | APRS Messages | See the APRS chapter |
| **5** | APRS Chat | See the APRS chapter |

**Tools > Packet Monitor** (**OK**, **8**, **4**) shows every packet heard (see [Monitor](03-packet/03-monitor.md)). The packet settings are in **Settings >
Packet** (**OK**, **9**, **2**).

Settings > Keys can give a side key (press or long press) **Frames**, **Packet Mail**, **Packet Terminal** or
**Packet Monitor**, to open that screen from anywhere.

## PACKET Channels

A PACKET channel is a channel with Mode **PACKET** and a **Packet mode** of its own. Make one in the Codeplug Editor
(Mode PACKET, then the Packet section), or on the radio: edit a channel, set **Mode** to PACKET and choose the
**Packet mode**. The VFO's Mode tile steps to PACKET too.

<img src="img/p1_home_packet.png" alt="Home on a PACKET channel" width="240">

On a PACKET channel:

- The radio listens for packets on the channel's frequency, in its mode, and sends there.
- The status bar says **PACKET**. While a link is up Home says "Connected to CALL" (or Connecting, Disconnecting);
  otherwise the last station heard and how long ago ("No activity yet" before the first).
- The speaker stays silent. Hold the monitor key to listen anyway.
- PTT does nothing: the screen says "Packet channel: no voice". Packets go out from the packet screens.
- The green LED lights while a packet signal comes in.
- The quick tiles have a **Packet** tile to change the channel's mode.
- The bandwidth follows the packet mode: 25 kHz for 19200CI, 9600GI, 9600G and 9600CI, 12.5 kHz for 4800GI, 3600QI,
  1200AI and 1200A. The channel editor and the Width tile show it, and can't change it.
- Tones and squelch work as on an FM channel.

A computer can change the mode for a while with KISS SETHW (see With a Computer below). A channel change or a new
mode set on the radio ends that.

## Packet Modes

| Mode | Short name | NinoTNC mode (SETHW) | Notes |
|---|---|---|---|
| GFSK 9600, AX.25 (G3RUH) | 9600G | 0 | The classic 9600 baud packet |
| C4FSK 19200, IL2Pc | 19200CI | 1 | Deviation is limited to about 3.3 kHz |
| GFSK 9600, IL2Pc | 9600GI | 2 | |
| C4FSK 9600, IL2Pc | 9600CI | 3 | |
| GFSK 4800, IL2Pc | 4800GI | 4 | |
| QPSK 3600, IL2Pc | 3600QI | 5 | Through FM audio; decodes flat and microphone audio |
| AFSK 1200, AX.25 | 1200A | 6 | The packet and APRS standard; the default |
| AFSK 1200, IL2Pc | 1200AI | 7 | |

IL2Pc is IL2P with a CRC: forward error correction for AX.25 frames, as the NinoTNC sends it. The radio shows the
short names everywhere: the channel, Home, the Packet tile and Settings > Packet. Every mode has been tested on a bench
(AFSK 1200 AX.25 in RadioFoundry, which PACKET/P is built on).

[Eye Diagrams](04-eye-diagrams.md) shows each mode as the radio transmits it: the eye, the levels and the spectrum.

## Packet Settings

**Settings > Packet** (**OK**, **9**, **2**). **OK** steps a setting on and holding **OK** steps it back.

<img src="img/p2_packet_settings.png" alt="Settings > Packet" width="240">

| Row | What it does |
|---|---|
| Default mode | The mode of a new PACKET channel and of the VFO: 1200A by default. Steps through every mode |
| USB serial | What the programming cable's serial port speaks: **KISS** (a KISS TNC, as KISS on USB on the APRS page), **Terminal** (the TNC2-like terminal, see With a Computer) or **Off** (the default) |
| KISS beacon pause | After a computer sends KISS data, automatic APRS beacons wait until it has been quiet this long: 30 s to about 4 minutes, 60 s by default. They wait while a link is up too. Tools > Send APRS Beacon still works |
| SSID | The number after your callsign for packet: 0 to 15, 0 by default (the callsign alone). APRS has its own SSID |
| Mail BBS | The BBS that Mail connects to, for example GB7PKT-1. Press **OK** to pick a station or type one |
| Link settings | The channel and connection settings below |

## Link Settings

Settings > Packet > **Link settings**. They apply to every packet the radio sends on a PACKET channel, and to its own
connections: [Terminal](03-packet/02-terminal.md), Mail, [Frames](03-packet/01-frames.md) and the computer's terminal.

<img src="img/p7_packet_link_settings.png" alt="Settings > Packet > Link settings" width="240">

| Row | What it does |
|---|---|
| TXDELAY | How long the radio sends a preamble before each packet: 10 ms to 1 s, 100 ms by default. APRS has its own TXDELAY |
| Persistence | How eager the radio is to send on a clear channel: 31 to 255, 63 by default. Higher sends sooner |
| Slot time | How long the radio waits between tries for a clear channel: 50 to 300 ms, 100 ms by default |
| FRACK | How long the radio waits for an answer before it asks again: 1 to 30 s, 4 s by default |
| RETRY | How many times it asks before it gives up the link: 1 to 20, 10 by default |
| MAXFRAME | How many packets it sends before it waits for an answer: 1 to 7, 4 by default |
| PACLEN | The longest packet it sends: 32 to 128 bytes, 128 by default |
| Busy detect | What counts as a busy channel before the radio sends: **Decoder** (a packet or a preamble heard, the default) or **Decoder + carrier** (any FM carrier too) |

## Mail

**Note:** Mail hasn't been tested against a real BBS. Use at your own risk.

Mail reads and sends your messages on a BBS, such as LinBPQ's. Set **Mail BBS** in Settings > Packet first, and
select a PACKET channel the BBS can hear.

<img src="img/p6_mail_list.png" alt="Mail: the message list" width="240">

1. Press **OK**, **2** (Packet Mail). The radio connects to the BBS, logs in with your callsign and lists your
   messages. The top line says what the BBS is doing: Connecting, Logging in, "3 messages".
2. **New message** writes one: the callsign it goes to, the subject, then the text (one paragraph, up to 199
   characters).
3. **Check for mail** lists your messages again.
4. Your messages follow, newest first: `*` marks one you haven't read, the sender is on the right. Press **OK** to read
   it. In a message, **OK** replies (the callsign and "Re: subject" are filled in) and **#** twice deletes it.

Nothing is stored on the radio: Mail fetches the list and each message when you ask. The radio leaves the BBS a couple
of seconds after you leave Mail. A BBS may hold a new user's messages until its sysop lets them through.

Through a node: the radio connects to the node and asks it for its BBS. Set the node's callsign as the Mail BBS.

## Clock

**Settings > Clock** keeps the date and time (UTC) in the radio's real-time clock, so it is right after a power-off.
[Frames](03-packet/01-frames.md) needs it.

| Row | What it does |
|---|---|
| Time | The date and time, or "Not set". **OK** opens a page to set the time and the date by hand, which also says what set them last |
| Time zone | Your offset from UTC, in 15-minute steps |
| Daylight saving | Off, EU or US: when summer time starts and ends |
| Sync from GPS | On: the GPS sets the clock while **Settings > Location > GPS** is on and has a fix. The radio never turns the GPS on just for the time |

The clock shows 24-hour time.

## With a Computer

The radio works with packet programs on the computer over its programming cable. **Settings > Packet > USB serial**
says what the serial port speaks: KISS, Terminal or Off.

**KISS**: set USB serial to KISS (or turn on KISS on USB on the APRS page). The radio is then a KISS TNC for programs
such as LinBPQ. On a PACKET channel every AX.25 frame passes both ways, in the channel's mode, so a node or a BBS
program can use the radio as its radio port. On other channels KISS carries APRS only.

- **SETHW** (KISS command 6, as the NinoTNC takes it) changes the PACKET channel's mode. 0 to 7 selects that mode
  and saves it as the Default mode; 16 to 23 selects mode N-16 until a restart or a channel change. The mode numbers
  are in Packet Modes above.
- The KISS return frame (C0 FF C0) leaves KISS, as a TNC2 does: USB serial goes to Terminal and the `cmd:` prompt
  opens.

**Terminal**: with USB serial set to Terminal, the port is the radio's TNC2-like terminal: type anything and the
`cmd:` prompt answers, and it never closes for being idle. In the other settings, send **Ctrl-C** to the radio's
serial port (in a terminal program) and it answers with a `cmd:` prompt too. While the prompt is open KISS frames
wait; after 10 minutes without typing it closes.

| Command | What it does |
|---|---|
| `Connect CALL [Via DIGI [DIGI]]` | Connect to a station, through up to two digipeaters |
| `Disconnect` | End the link |
| `CONVerse` or `K` | Converse mode: each line you type goes to the station. **Ctrl-C** goes back to `cmd:` |
| `MONitor ON` or `OFF` | Show the packets heard, one TNC2-style line each, at the prompt |
| `MYcall [CALL[-n] \| n \| OFF]` | Show the callsign, or use another one for this session only (as on the radio's [Terminal](03-packet/02-terminal.md#the-command-line)) |
| `DISPlay` | Show the callsign, the mode, the link settings and whether the link is up |
| `MODE`, `PACLEN`, `MAXframe`, `FRACK`, `RETRY`, `TXdelay` | Show the setting. They are set on the radio: a value answers "?Set in Settings > Packet" |
| `FRAMES` (or `WPS`) | [Frames](03-packet/01-frames.md) in the terminal (see below) |
| `ACHAT` (or `APRSCHAT`) | APRS Chat in the terminal |
| `KISS ON` | Leave the prompt with KISS on |
| `QUIT` | Leave the prompt (`EXIT` too) |
| `Help` or `?` | List the commands |

The capitals in each command are the shortest form it takes: `C GB7PKT` connects, `D` disconnects.

**Chat in the terminal.** `FRAMES` and `ACHAT` hand the serial port to a chat client, one line at a time: Frames'
channels and messages, or the APRS Chat group. It prints in plain ASCII, or in ANSI (UTF-8, callsigns in their
station colors, and a status bar with the chats and what's new), set with `/ansi on` or `off` and remembered.

| Command | What it does |
|---|---|
| a line of text | Sends it to the open chat |
| `/chats` (`/c`) | The chats, numbered, with what's new |
| `/open N` or `NAME` (`/o`) | Open a chat: its number, a #channel or a callsign. In Frames, `/o home` (or 0) shows who is online and the channels |
| `/next` (`/n`) | The next chat with something new |
| `/history [N]` (`/h`) | The open chat's last N messages (20) |
| `/redraw` (**Ctrl-L**) | Draw the screen again, after resizing the window |
| `/quit` (`/q`, **Ctrl-C**) | Back to the `cmd:` prompt |
| `/connect`, `/disconnect`, `/status` | Frames: the session, to the station set on the radio |
| `/channels`, `/join #NAME`, `/part #NAME`, `/online` | Frames: the channels, joining and leaving one, who's online |

In ANSI, **Tab** and **Shift-Tab** (or **Right** and **Left** on an empty line) open the next and the previous chat.
