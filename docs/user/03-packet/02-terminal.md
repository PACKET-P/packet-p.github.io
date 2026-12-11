<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 03-packet.md; written from DM32-packet's docs/CONNECTED-PACKET-PLAN.md, src/pkt/pkt_term.c and pkt_cterm.c as of patch 0116. -->

# Terminal

The terminal connects the radio to another station: a node, a BBS, or another radio. You need a PACKET channel on the
station's frequency, in its mode (see [PACKET Channels](../03-packet.md#packet-channels)). The
[link settings](../03-packet.md#link-settings) set how the radio paces the connection.

## Connecting

<img src="../img/p5_terminal_session.png" alt="Terminal: a connected session" width="240">

1. Press **OK**, **3** (Packet Terminal). The screen says **Disconnected**.
2. Press **OK**. A list opens: **Type a callsign...**, then the stations you connected to last (Recent), then the
   stations heard on the PACKET channel, with how long ago.
3. Pick a station, or type one with the callsign keys. To go through digipeaters, type them after the callsign:
   `GB7PKT M0ABC-1`. A station picked from the list keeps the digipeaters you used for it last time.
4. Press **OK** to connect. The title shows the station; "*** CONNECTED to ..." appears when it answers.

## While Connected

- The station's text scrolls in, the newest line at the bottom. **Up / Down** or the knob scroll back.
- Press **OK**, or start typing with a digit key, to write a line. **OK** sends it; it shows dim as "> text".
- Press **#** to disconnect. Press **#** while connecting to cancel.
- **Back** leaves the screen; the link stays up. The main menu's Packet Terminal row shows the station.
- Switching the radio off while a link is up (Terminal, Mail or Frames) sends a disconnect first, so the other station
  doesn't wait minutes for it to time out. The radio waits up to 3 seconds for the answer.

## Incoming Connections

Other stations can connect to the radio too, while KISS is off. Their text shows in Terminal.

## The Command Line

While disconnected, a digit key opens a **Command** line: type a command as at the serial
terminal's `cmd:` prompt and press **OK**. The line and its answer go into the terminal's log.

<img src="../img/terminal_command_help.png" alt="Terminal: the command line's Help" width="240">

| Command | What it does |
|---|---|
| `C CALL [V DIGI [DIGI]]` | Connect to a station, through up to two digipeaters |
| `D` | Disconnect |
| `MY [CALL[-n] \| n \| OFF]` | Show the callsign, or use another one for this session only: a callsign (with its SSID), an SSID for yours, or OFF for the saved one. It applies to the serial terminal too |
| `H` | Help |

`DISP` and the link settings answer "?In Settings > Packet": set them there.

## On a Computer

The same terminal, with more commands and a converse mode, is on the programming cable's serial port: see
[With a Computer](../03-packet.md#with-a-computer).
