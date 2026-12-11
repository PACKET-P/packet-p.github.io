<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Adapted from RadioFoundry's user manual, docs/user/13-aprs.md and 10-messages-and-signaling.md, as DM32-packet's
     patches left them (RadioFoundry 352a320e with patches through 0116): DMR, hotspot, USB network, dual watch and
     other radios left out; the menus after patch 0113 (APRS in Settings, Chat and Messages on the main menu, Send APRS
     Beacon in Tools), quick tile 9 (0114) and side keys (0115) from the firmware. -->

# APRS

APRS (Automatic Packet Reporting System) shares your position with other amateur stations and maps such as aprs.fi.
The radio sends APRS on FM: as 1200 baud AFSK packets on the APRS frequency of your region (or in one of the packet
modes, see Modem below). The radio leaves your channel for about a second, sends, and comes back.


This page covers the APRS settings and what all of APRS shares. These have pages of their own:

- [APRS Mode](02-aprs/01-aprs-mode.md): Hold, Scan and the digipeater, so the radio hears APRS.
- [Messages](02-aprs/02-messages.md): APRS messages to and from a station.
- [Chat](02-aprs/03-chat.md): a conversation with a group.
- [Position](02-aprs/04-position.md): where your position comes from, and GPS status.

## Before You Start

- You need an amateur radio license. APRS sends only on amateur frequencies, and the radio refuses others.
- Your callsign is the first word of the radio name (Settings > My radio > Callsign & name, or the codeplug's radio
  name). Without a valid callsign nothing is sent, and the APRS page says why.
- Sending is off until you turn it on. **Tools > Send APRS Beacon** sends your position once, at any time.

## Where APRS Is

| What | Where |
|---|---|
| [APRS Messages](02-aprs/02-messages.md) | Main menu **4** (**OK**, **4**). The row shows how many messages you haven't read |
| [APRS Chat](02-aprs/03-chat.md) | Main menu **5** (**OK**, **5**). The row shows the group, or how many lines you haven't read |
| APRS settings | **Settings > APRS** (**OK**, **9**, **1**) |
| Send APRS Beacon | **Tools > Send APRS Beacon** (**OK**, **8**, **3**): your position, once, now |
| APRS mode | Quick settings tile **9** (**\***, **9**) steps Off, Hold, Scan; see [APRS Mode](02-aprs/01-aprs-mode.md) |

Settings > Keys can also give a side key (press or long press) **APRS mode** (Off and Hold in turn; from Scan, Off),
**Send APRS Beacon**, **APRS Messages** or **APRS Chat**.

## The APRS Page

**Settings > APRS** holds the APRS settings. The top of the page shows your callsign, the APRS frequency, your position
and its source (see [Position](02-aprs/04-position.md)), and when the next beacon goes out. If the radio can't send, it says why.

<img src="img/chat_aprs_page.png" alt="Settings > APRS" width="240">

| Row | What it does |
|---|---|
| APRS mode | Off (the default), Scan or Hold; **OK** steps on, holding **OK** steps back. Hold: the radio stays on the APRS frequency in FM, whatever channel you picked, so it hears messages, acknowledgments, stations and Chat (see [Hold](02-aprs/01-aprs-mode.md#hold)). Scan: the radio listens to your channel and the APRS frequency in turn, so you keep your channel and still hear APRS (see [Scan](02-aprs/01-aprs-mode.md#scan)); not offered while KISS on USB is on. Off: the channel is back as it was |
| Automatic beacons | On: positions go out by themselves (see Triggers). Off by default |
| Frequency | Your region (Europe until you pick another): N America 144.390, Europe 144.800, Australia 145.175, New Zealand 144.575, Japan 144.660, China 144.640 MHz, or Custom. Press OK to step through them. After China, the radio asks for a custom frequency: type the digits (145570 for 145.570 MHz) and press OK. Press OK without typing to keep the custom frequency you set before. Back takes back a digit, then cancels. You can also set the frequency in the Codeplug Editor's APRS table (TX MHz); the radio takes the new frequency at start-up and whenever a codeplug is written. The first time the radio reads a codeplug frequency, after installing or updating the firmware, the radio keeps its own frequency. To use the codeplug frequency, choose that frequency here |
| Modem | How APRS packets go out: AFSK 1200, the APRS standard (the default), or one of the packet modes (9600CI, 4800GI, 3600QI, 1200AI and the others). Only stations using the same mode hear them. The width on the APRS frequency follows the modem, as a PACKET channel's: 12.5 kHz for AFSK 1200, 1200AI, 3600QI and 4800GI, 25 kHz for the 9600 and 19200 modes. APRS scan always sends in AFSK 1200 |
| Power | 5 W until you pick another level. As channel: APRS transmits at the radio's current power level. Or pick a level of its own, for example a low one for a nearby digipeater |
| Path | How far digipeaters pass your packets on: None, WIDE1-1, WIDE1-1,WIDE2-1 (the default), WIDE2-1 or WIDE2-2. See Path below |
| TXDELAY | How long the radio sends flags before each APRS packet: 50 ms to 1 s, 300 ms by default. Stations in [APRS scan](02-aprs/01-aprs-mode.md#scan) look at the APRS frequency for about 150 ms at a time, so keep it at 250 ms or more for them to hear you. APRS's own: Settings > Packet > Link settings has the TXDELAY for PACKET channels. **OK** steps up, holding **OK** steps down |
| Interval | How often: Off, 1, 2, 5, 10 or 30 minutes |
| SmartBeaconing | More often when you move fast, at once after a turn, rarely when you stand still. On by default |
| Symbol | How your position shows on other stations' maps: Person (the default), Car, Van, Truck, Motorcycle, Bicycle, RV, Boat, Sailboat, House or Portable, with its APRS code (Person is `/[`). **OK** steps on, holding **OK** steps back |
| KISS on USB | The radio works as a KISS TNC for APRS programs on the computer, over the programming cable. It reads Terminal while Settings > Packet > USB serial is set to the TNC2-like terminal; turning it on here sets USB serial to KISS |
| Chat group | The group Chat sends to and shows: CQ by default. Press **OK**, type 1 to 9 letters and digits (ALL and QST are other common groups), press **OK** |
| Digipeater | Pass on other stations' packets: Off (the default), Fill-in (only packets asking for WIDE1-1, for filling a gap near you) or Wide (WIDE1-1 and WIDE2-1 or WIDE2-2). Fill-in or Wide sets APRS mode to Hold too, from Scan as well: the digipeater runs inside Hold (see [Digipeater](02-aprs/01-aprs-mode.md#digipeater)). Off leaves APRS mode on. It adds its callsign to the path and sends each packet once. **OK** steps on, holding **OK** steps back |
| Stations heard | Stations the radio heard, newest first. A station that sent its position shows how far away and which way it was from yours, when the radio has a position too; the age on that row is then the age of that position. Other rows show when the station was last heard. Objects and items a station sends don't count as its position, and a position more than a day old is dropped. Select one and choose Message to fill its callsign |
| Mute APRS audio | On by default: the speaker stays off on the APRS frequency (see Receiving) |
| SSID | The number after your callsign (`N0ABC-9`): 0 to 15, 7 by default. **OK** steps up, holding **OK** steps down; 0 sends the callsign alone. See SSID below |

## Station Details

Open **Stations heard**, select a callsign, and press **OK**. **Message** is first; press OK again to open a message
addressed to that station. The selection stays on the same callsign when incoming packets reorder the heard list.

Scroll with **Up / Down** to see distance and direction (when both positions are known), when the station was heard,
**Direct** or **Via digipeater**, and the position's age if it differs from the last packet's age. Speed in km/h and
course appear only when known for the retained position. The remaining rows show the symbol's table and code,
the retained comment or status, and the packet count. The radio retains at most 23 text characters plus the end
marker; longer comments are incomplete. No digipeater name is retained.

If the station leaves the heard list, the page says **No longer in list**. You can still choose Message to address
that callsign.

## Path

The path says how many digipeater hops a packet may take. Each **WIDEn-N** entry allows N more hops. Press **OK** on
Path to step to the next choice.

| Path | Hops | Use it |
|---|---|---|
| None | 0 | Only stations that hear you directly (an iGate nearby) |
| WIDE1-1 | 1 | A fill-in digipeater or one wide digipeater |
| WIDE1-1,WIDE2-1 | 2 | Mobile and handheld use in most of North America and Europe (the default) |
| WIDE2-1 | 1 | Fixed stations that reach a wide digipeater directly |
| WIDE2-2 | 2 | Sparse areas; skips fill-in digipeaters |

More hops mean more copies on a busy frequency. Use the fewest that reach an iGate.

The path is also in the codeplug's first APRS configuration. A change on the radio is written there too, and a
codeplug written with a different path changes the radio's. Whichever changed last is used.

## SSID

The SSID tells your stations apart on APRS: a mobile and a handheld with the same callsign need different ones
(commonly 9 for a mobile, 7 for a handheld).

Like the path, the SSID is also in the codeplug's first APRS configuration. Set it on the APRS page or in the
codeplug: a change on the radio is written to the codeplug, and a codeplug written with a different SSID changes the
radio's. Whichever changed last is used. Only the first APRS configuration counts. After a firmware update, a codeplug
SSID of 0 is not taken the first time: the radio keeps its own (7 by default). To send without an SSID, set 0 on the
radio.

## Receiving

The radio decodes packets while you listen on the APRS frequency. Make a channel on the frequency shown in
**Frequency** on the APRS page (your region's, 144.800 MHz in Europe) in FM, or tune the VFO there, and leave the
radio on it, or use [APRS mode](02-aprs/01-aprs-mode.md). If the packets are sent on another frequency, set **Frequency** to Custom and enter it
first. Heard stations go into **Stations heard** and messages to your callsign appear in [APRS Messages](02-aprs/02-messages.md) and are
acknowledged. Messages from internet stations (an APRS messaging service, for example) reach you through a nearby
iGate. They appear under the sender's callsign, and the acknowledgment goes back to that sender.

Home's last-activity line names what the radio heard last on APRS: a message to you ("APRS: CALL 12s"), or else the
station heard last ("Heard CALL 1m ago"), in place of the usual "Last activity Xm ago".

<img src="img/home_activity_aprs_heard.png" alt="Home: the station heard last" width="240">

- It listens only on the APRS frequency, and the tuned frequency must equal the APRS **Frequency** exactly. On other
  FM channels nothing is decoded.
- The volume knob doesn't matter: a radio turned all the way down still decodes.
- Keep the squelch at its usual level, not tight: a packet must be strong enough to open it.
- Battery saving pauses while the radio listens for APRS: a sleeping receiver misses packets.
- **Mute APRS audio** (the APRS page, above SSID): the speaker stays off on the APRS frequency, so packets and
  noise there aren't heard; decoding, Stations heard and the green LED go on. Hold the monitor key to listen anyway.
  Other channels play as usual. On by default, so Chat (which holds the receiver on the APRS frequency) is quiet.

## Triggers

Automatic beacons go out at the interval, or with SmartBeaconing by speed and turns. Never more often than every
30 seconds. The radio waits for a clear APRS frequency before it sends, and gives up after 10 seconds. Pressing PTT
always wins: an APRS transmission in progress stops and your channel comes back. A zone or VFO scan delays the beacon
until the scan stops.

## With a Computer (KISS)

Turn on **KISS on USB** (or set Settings > Packet > USB serial to KISS): the radio is then a KISS TNC on its
programming cable's serial port, and APRS programs (Xastir, YAAC, APRSdroid) can send and receive through it. The
radio sends only packets from your own callsign, at most one every 10 seconds after a burst of three.

For an iGate or a TCP KISS port on the computer, RadioFoundry's helper
[aprs_gate.py](https://github.com/radiofoundry/radiofoundry/blob/main/tools/aprs_gate.py) bridges the radio's serial
port: `--kiss-tcp 8001` gives APRS programs a TCP port, and `--call <your call>` connects to APRS-IS, so the radio
passes what it hears to APRS-IS (and, if you allow it, messages from APRS-IS back on the air).

APRS Chat can also be read and written from a terminal program on the serial port: see the Packet chapter's
[Chat in the Terminal](03-packet/02-terminal.md#chat-in-the-terminal).
