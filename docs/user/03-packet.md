<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Written from DM32-packet's README, docs/CONNECTED-PACKET-PLAN.md and the firmware (core/ui/ui_packet.c,
     src/pkt/pkt_term.c, core/aprs defaults) as of patch 0067. -->

# Packet

PACKET/P turns a radio into a packet station. It supports 8 of the NinoTNC's modes, with a KISS and TNC2 interface
over serial, a packet terminal on the radio, a BBS mail client, and APRS beacons, messages, chat and digipeating.

Packet works on a **PACKET channel**. On any other channel the radio is an FM radio, and APRS works as the APRS
chapter says.

## Before you start

- You need an amateur radio license. Packet sends only on amateur frequencies, and the radio refuses others.
- Your callsign is the first word of the radio name (Settings > My radio, or the codeplug's radio name). Packet uses
  it with the Packet **SSID**. Without a valid callsign nothing is sent.
- Both ends must use the same mode. A station in 9600CI doesn't hear one in 4800GI.

## PACKET channels

A PACKET channel is a channel with Mode **PACKET** and a **Packet mode** of its own. Make one in the Codeplug Editor
(Mode PACKET, then the Packet section), or on the radio: edit a channel, set **Mode** to PACKET and choose the
**Packet mode**. The VFO's Mode tile steps to PACKET too.

<img src="img/p1_home_packet.png" alt="Home on a PACKET channel" width="240">

On a PACKET channel:

- The radio listens for packets on the channel's frequency, in its mode, and sends there.
- The status bar says **PACKET**. While a link is up Home says "Connected to CALL" (or Connecting, Disconnecting);
  otherwise the last station heard and how long ago ("No activity yet" before the first).
- The speaker stays silent. Hold the monitor key to listen anyway.
- PTT does nothing: no voice goes out on a packet channel.
- The green LED lights while a packet signal comes in.
- The quick tiles have a **Packet** tile to change the channel's mode.
- Bandwidth, tones and squelch work as on an FM channel.

A computer can change the mode for a while with KISS SETHW (see With a computer below). A channel change or a new
mode set on the radio ends that.

## Packet modes

| Mode | Short name | NinoTNC mode (SETHW) | Notes |
|---|---|---|---|
| GFSK 9600, AX.25 (G3RUH) | 9600G | 0 | The classic 9600 baud packet |
| C4FSK 19200, IL2Pc | 19200CI | 1 | Deviation is limited to about 3.3 kHz |
| GFSK 9600, IL2Pc | 9600GI | 2 | |
| C4FSK 9600, IL2Pc | 9600CI | 3 | The default |
| GFSK 4800, IL2Pc | 4800GI | 4 | |
| QPSK 3600, IL2Pc | 3600QI | 5 | Through FM audio; decodes flat and microphone audio |
| AFSK 1200, AX.25 | 1200A | 6 | The APRS standard |
| AFSK 1200, IL2Pc | 1200AI | 7 | |

IL2Pc is IL2P with a CRC: forward error correction for AX.25 frames, as the NinoTNC sends it. The radio shows the
short names everywhere: the channel, Home, the Packet tile and the Packet menu. Every mode has been tested on a bench
(AFSK 1200 AX.25 in RadioFoundry, which PACKET/P is built on).

[Eye diagrams](04-eye-diagrams.md) shows each mode as the radio transmits it: the eye, the levels and the spectrum.

## The Packet menu

Press **OK**, **7** (Packet).

| Row | What it does |
|---|---|
| Terminal | Connect to a station and type (see Terminal below). Shows the station while a link is up |
| Monitor | Every packet heard (see Monitor below) |
| Mail | Your mail on the BBS (see Mail below). Shows the Mail BBS |
| Default mode | The mode of a new PACKET channel and of the VFO: 9600CI by default. **OK** steps on, holding **OK** steps back |
| TXDELAY | How long the radio sends a preamble before each packet: 10 ms to 1 s, 300 ms by default. APRS has its own TXDELAY |
| Persistence | How eager the radio is to send on a clear channel: 31 to 255, 63 by default. Higher sends sooner |
| Slot time | How long the radio waits between tries for a clear channel: 50 to 300 ms, 100 ms by default |
| KISS on USB | The radio works as a KISS TNC on the programming cable (see With a computer). The same setting as the APRS page's |
| Session holds beacons | While a link is up, or a computer sends KISS data, automatic APRS beacons wait until it has been quiet this long: 30 s to about 4 minutes, 60 s by default. "Send position now" still works |
| SSID | The number after your callsign for packet: 0 to 15, 0 by default (the callsign alone). APRS has its own SSID |
| Mail BBS | The BBS that Mail connects to, for example GB7PKT-1. Press **OK** to pick a station or type one |
| Link settings | The connection settings below |

**OK** steps a setting on and holding **OK** steps it back.

## Link settings

Packet > **Link settings**. They apply to the radio's own connections: Terminal, Mail and the computer's terminal.

| Row | What it does |
|---|---|
| FRACK | How long the radio waits for an answer before it asks again: 1 to 30 s, 4 s by default |
| RETRY | How many times it asks before it gives up the link: 1 to 20, 10 by default |
| MAXFRAME | How many packets it sends before it waits for an answer: 1 to 7, 4 by default |
| PACLEN | The longest packet it sends: 32 to 128 bytes, 128 by default |
| Busy detect | What counts as a busy channel before the radio sends: **Decoder** (a packet or a preamble heard, the default) or **Decoder + carrier** (any FM carrier too) |

## Terminal

The terminal connects the radio to another station: a node, a BBS, or another radio. You need a PACKET channel on the
station's frequency, in its mode.

<img src="img/p5_terminal_session.png" alt="Terminal: a connected session" width="240">

1. Press **OK**, **7**, **1** (Packet > Terminal). The title says **Disconnected**.
2. Press **OK**. A list opens: **Type a callsign...**, then the stations you connected to last (Recent), then the
   stations heard on the PACKET channel, with how long ago.
3. Pick a station, or type one with the callsign keys. To go through digipeaters, type them after the callsign:
   `GB7PKT M0ABC-1`. A station picked from the list keeps the digipeaters you used for it last time.
4. Press **OK** to connect. The title shows the station; "*** CONNECTED to ..." appears when it answers.

While connected:

- The station's text scrolls in, the newest line at the bottom. **Up / Down** or the knob scroll back.
- Press **OK**, or start typing with a digit key, to write a line. **OK** sends it; it shows dim as "> text".
- Press **#** to disconnect. Press **#** while connecting to cancel.
- **Back** leaves the screen; the link stays up. The Packet menu's Terminal row shows the station.

Other stations can connect to the radio too, while KISS on USB is off. Their text shows in Terminal.

## Monitor

Packet > **Monitor** shows every packet heard on the PACKET channel, one line each, in TNC2 style:
`SOURCE>DEST,DIGI*: text`. The newest is at the bottom.

<img src="img/p5_monitor.png" alt="Monitor" width="240">

## Mail

**Note:** Mail hasn't been tested against a real BBS. Use at your own risk.

Mail reads and sends your messages on a BBS, such as LinBPQ's. Set **Mail BBS** in the Packet menu first, and select a
PACKET channel the BBS can hear.

<img src="img/p6_mail_list.png" alt="Mail: the message list" width="240">

1. Press **OK**, **7**, **3** (Packet > Mail). The radio connects to the BBS, logs in with your callsign and lists your
   messages. The top line says what the BBS is doing: Connecting, Logging in, "3 messages".
2. **New message** writes one: the callsign it goes to, the subject, then the text (one paragraph, up to 199
   characters).
3. **Check for mail** lists your messages again.
4. Your messages follow, newest first: `*` marks one you haven't read, the sender is on the right. Press **OK** to read
   it. In a message, **OK** replies (the callsign and "Re: subject" are filled in) and **#** twice deletes it.

Nothing is stored on the radio: Mail fetches the list and each message when you ask. The radio leaves the BBS a couple
of seconds after you leave Mail. A BBS may hold a new user's messages until its sysop lets them through.

Through a node: the radio connects to the node and asks it for its BBS. Set the node's callsign as the Mail BBS.

## With a computer

The radio works with packet programs on the computer over its programming cable.

**KISS**: turn on **KISS on USB** (Packet menu or APRS page). The radio is then a KISS TNC for programs such as LinBPQ.
On a PACKET channel every AX.25 frame passes both ways, in the channel's mode, so a node or a BBS program can use the
radio as its radio port. On other channels KISS carries APRS only.

- **SETHW** (KISS command 6, as the NinoTNC takes it) changes the PACKET channel's mode. 0 to 7 selects that mode
  and saves it as the Default mode; 16 to 23 selects mode N-16 until a restart or a channel change. The mode numbers
  are in Packet modes above.
- The KISS return frame (C0 FF C0) leaves KISS, as a TNC2 does: KISS on USB goes off and the terminal's `cmd:` prompt
  opens.

**Terminal**: send **Ctrl-C** to the radio's serial port (in a terminal program) and it answers with a `cmd:` prompt,
whatever the KISS setting. While the prompt is open KISS frames wait. After 10 minutes without typing it closes.

| Command | What it does |
|---|---|
| `Connect CALL [Via DIGI [DIGI]]` | Connect to a station, through up to two digipeaters. The terminal goes to converse mode |
| `Disconnect` | End the link |
| `CONVerse` or `K` | Converse mode: each line you type goes to the station. **Ctrl-C** goes back to `cmd:` |
| `MONitor ON` or `OFF` | Show the packets heard, one TNC2-style line each, at the prompt |
| `MYcall [SSID]` | Show or set the Packet SSID |
| `MODE [name]` | Show or set the PACKET channel's mode: 9600CI, 4800GI, 3600QI, 1200AI, 1200A and the others |
| `PACLEN n`, `MAXframe n`, `FRACK s`, `RETRY n` | The link settings (saved, as in Link settings) |
| `TXdelay n` | The Packet TXDELAY, in 10 ms units |
| `DISPlay` | Show the settings and whether the link is up |
| `KISS ON` | Leave the prompt with KISS on |
| `QUIT` | Leave the prompt (`EXIT` too) |
| `Help` or `?` | List the commands |

The capitals in each command are the shortest form it takes: `C GB7PKT` connects, `D` disconnects.
