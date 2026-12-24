<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 02-aprs.md (see its sources), as of DM32-packet patch 0116. -->

# APRS Mode

The radio hears APRS only on the APRS frequency. On any other channel (a PACKET channel, a repeater) messages to you
and the acknowledgments of your own messages go unheard. **APRS mode** fixes that two ways: **Hold** (below)
keeps the radio on the APRS frequency, whatever channel or VFO you picked; **Scan** (below) listens to your
channel and the APRS frequency in turn. Hold needs your callsign and an APRS frequency it may send on; until then the
setting waits and the radio stays on the channel.

Set it on the [APRS page](../02-aprs.md#the-aprs-page)'s first row, with quick settings tile **9** (**\***, **9**: Off, Hold, Scan in turn, Scan
skipped while USB serial is KISS; it works on APRS mode's Home too), or with a side key set to APRS mode.

## Hold

With **APRS mode** set to Hold, the radio stays on the APRS frequency in FM.

- Everything APRS works there: messages and their acknowledgments, Stations heard, Chat, your beacons (as
  **Automatic beacons** says) and the digipeater if it is on.
- The channel you were on stays selected. Turn APRS mode off and the radio is back on it, as it was.
- Channel and zone changes, the VFO, frequency entry, scans and the quick settings that change the channel are refused
  with "APRS mode on: turn it off first". Power, squelch, monitor, brightness and the volume still work.
- PTT does nothing: the screen says "APRS mode: PTT off". No voice goes out on the APRS frequency.
- The setting is saved: after power off and on, the radio comes up in APRS mode.
- The status bar's state box says **APRS** on every screen (**RX APRS**, **TX APRS** while it receives or sends).
  In Scan it says **SCAN** instead.

Home shows APRS mode instead of the channel:

<img src="../img/aprs_mode_width.png" alt="APRS mode's Home" width="240">

| Line | Shows |
|---|---|
| Title | APRS mode |
| Frequency | The APRS frequency, green while a signal comes in, red while the radio sends |
| Modem | How packets go out and the width, which follows the modem (AFSK 1200, 12.5 kHz) |
| Digipeater | Digipeater Fill-in or Wide, while the digipeater is on |
| Messages / Chat | Messages and Chat messages you haven't read; orange when there are any |
| Heard | Packets heard since power-up, and with the digipeater the packets it repeated |
| Stations | The last stations heard, newest first, with how long ago. With the digipeater, an arrow marks a packet it repeated; the others are dim |

To stop it, hold **Back** on that screen and press **OK** at "Stop APRS mode?" (**Back** keeps it on), set **APRS
mode** to Off on the APRS page, or use tile 9 or the side key. Either way the digipeater goes off too.

With APRS mode off and the radio not on the APRS frequency anyway, the APRS page, APRS Messages and the message screen
say "Not listening: APRS mode off": a reply would not be heard. In Hold or Scan they don't.

## Scan

With **APRS mode** set to Scan, the radio watches two frequencies in turn: your channel and the APRS frequency (in FM,
as wide as the APRS modem needs: 12.5 kHz for AFSK 1200). It listens to each for a moment, and stays on one while
something is heard there: a packet on the APRS frequency is heard to its end, a call on your channel to its end and a
second after. It needs your callsign and an APRS frequency it may send on.

- Messages to you and their acknowledgments, your messages' acknowledgments, Chat and Stations heard work while the
  radio listens to the APRS frequency.
- Everything APRS sends in Scan (your beacons, messages, acknowledgments, Chat) goes out in AFSK 1200, whatever the
  **Modem** row says.
- PTT talks on your channel, as usual. Afterwards the radio waits on your channel a moment for a reply, then the scan
  goes on.
- You can change channels, zones and the VFO: the scan follows the channel you pick.
- On a PACKET channel there is no scan: the radio stays on your channel and Home says "No APRS scan: PACKET channel".
  The setting is kept, and the scan goes on by itself when you pick an FM channel again.
- Home is your channel's screen, with "APRS scan 144.800" and "Msg 0  Chat 0" at the bottom: the APRS frequency, and
  the messages and Chat messages you haven't read (orange when there are any). The screen stays on your channel while
  the radio checks the APRS frequency: nothing on it changes with each hop, and the signal bars show your channel's
  signal, blinking slowly while Scan runs.
- The status bar's state box says **SCAN** (**RX APRS** while a packet comes in).
- Holding **Back** on Home doesn't stop it. To stop it, set **APRS mode** to Off on the APRS page, or use tile 9 or
  the side key. Opening Chat turns Scan into Hold.
- The setting is saved: after power off and on, the radio comes up in Scan.
- Scan is never for packet work. Turning on the digipeater, or setting Settings > Connections > USB serial to KISS, sets
  APRS mode to Hold ("KISS on: APRS mode is Hold"), and the APRS mode row skips Scan while USB serial is KISS ("No
  Scan while KISS is on").
- While the radio is on your channel it can't hear the APRS frequency: a packet that starts then is still heard if
  its sender's preamble (TX delay) is long enough, as the usual 300 ms is. A long call on your channel can cost
  packets.

## Digipeater

With **Digipeater** set to Fill-in or Wide, the radio becomes a digipeater. The digipeater runs inside APRS mode's Hold
(above): turning it on sets APRS mode to Hold (from Scan too), and Hold's rules apply. It needs your callsign and an
APRS frequency it may send on; until then the setting waits and the radio works as usual.

- The radio listens in FM on the APRS frequency (as wide as the APRS modem needs: 12.5 kHz for AFSK 1200) and repeats
  the packets the setting asks for. Your own beacons follow **Automatic beacons** as usual.
- Refused changes say "Digipeater on: turn it off first", and PTT says "Digipeater on: PTT off".
- Home shows APRS mode with a line "Digipeater Fill-in" or "Digipeater Wide", and the packets it repeated.
- Setting **Digipeater** to Off stops repeating and leaves APRS mode on. Stopping APRS mode (hold **Back** on its
  Home, then **OK**, or **APRS mode** Off) stops the digipeater too.
- The setting is saved: after power off and on, the radio comes up as a digipeater.
