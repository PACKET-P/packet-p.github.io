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

The same terminal is on the programming cable's serial port, with more commands and a converse mode, for a terminal
program on the computer. With **Settings > Connections > USB serial** set to Terminal, the port is the radio's TNC2-like
terminal: type anything and the `cmd:` prompt answers, and it never closes for being idle. With KISS or Off (see
[With a Computer](../03-packet.md#with-a-computer)) there is no prompt: set USB serial to Terminal first.

`KISS ON` hands the port to a KISS program for this session: the setting stays Terminal. **Ctrl-C**, the KISS return
frame (C0 FF C0) or a restart brings the `cmd:` prompt back.

| Command | What it does |
|---|---|
| `Connect CALL [Via DIGI [DIGI]]` | Connect to a station, through up to two digipeaters |
| `Disconnect` | End the link |
| `CONVerse` or `K` | Converse mode: each line you type goes to the station. **Ctrl-C** goes back to `cmd:` |
| `MONitor ON` or `OFF` | Show the packets heard, one TNC2-style line each, at the prompt |
| `MYcall [CALL[-n] \| n \| OFF]` | Show the callsign, or use another one for this session only (as on the radio's [Terminal](#the-command-line)) |
| `DISPlay` | Show the callsign, the mode, the link settings and whether the link is up |
| `MODE`, `PACLEN`, `MAXframe`, `FRACK`, `RETRY`, `TXdelay` | Show the setting. They are set on the radio: a value answers "?Set in Settings > Packet" |
| `FRAMES` (or `WPS`) | [Frames](01-frames.md) in the terminal (see below) |
| `ACHAT` (or `APRSCHAT`) | APRS Chat in the terminal |
| `KISS ON` | KISS until Ctrl-C, the KISS return frame or a restart; the setting stays Terminal |
| `QUIT` | Leave the prompt (`EXIT` too) |
| `Help` or `?` | List the commands |

The capitals in each command are the shortest form it takes: `C GB7PKT` connects, `D` disconnects.

### Chat in the Terminal

`FRAMES` and `ACHAT` hand the serial port to a chat client, one line at a time: Frames'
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
