<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Adapted from RadioFoundry's user manual, docs/user/13-aprs.md, as DM32-packet's patches left it (RadioFoundry
     352a320e with patches through 0067): DMR, hotspot, USB network, dual watch and other radios left out; menu numbers
     after patch 0039; the Modem row added. -->

# APRS

APRS (Automatic Packet Reporting System) shares your position with other amateur stations and maps such as aprs.fi.
The radio sends APRS on FM: as 1200 baud AFSK packets on the APRS frequency of your region (or in one of the packet
modes, see Modem below). The radio leaves your channel for about a second, sends, and comes back.

## Before you start

- You need an amateur radio license. APRS sends only on amateur frequencies, and the radio refuses others.
- Your callsign is the first word of the radio name (Settings > My radio, or the codeplug's radio name). Without a
  valid callsign nothing is sent, and the APRS page says why.
- Sending is off until you turn it on. "Send position now" works at any time.

## The APRS page

Press **OK**, **6** (APRS). The top of the page shows your callsign, the APRS frequency, your position and its source,
and when the next beacon goes out. If the radio can't send, it says why.

| Row | What it does |
|---|---|
| Chat | Open Chat: talk by text with everyone on the APRS frequency who uses the same group (see Chat below). The row shows the group and how many new messages wait |
| APRS mode | Off (the default), Scan or Hold; **OK** steps on, holding **OK** steps back. Hold: the radio stays on the APRS frequency in FM, whatever channel you picked, so it hears messages, acknowledgments, stations and Chat (see APRS mode below). Scan: the radio listens to your channel and the APRS frequency in turn, so you keep your channel and still hear APRS (see APRS scan below); not offered while KISS on USB is on. Off: the channel is back as it was |
| Send position now | One position at once |
| Automatic beacons | On: positions go out by themselves (see Triggers) |
| Frequency | Your region: N America 144.390, Europe 144.800, Australia 145.175, New Zealand 144.575, Japan 144.660, China 144.640 MHz, or Custom. Press OK to step through them. After China, the radio asks for a custom frequency: type the digits (145570 for 145.570 MHz) and press OK. Press OK without typing to keep the custom frequency you set before. Back takes back a digit, then cancels. You can also set the frequency in the Codeplug Editor's APRS table (TX MHz); the radio takes the new frequency at start-up and whenever a codeplug is written. The first time the radio reads a codeplug frequency, after installing or updating the firmware, the radio keeps its own frequency. To use the codeplug frequency, choose that frequency here |
| Modem | How APRS packets go out: AFSK 1200, the APRS standard (the default), or one of the packet modes (9600CI, 4800GI, 3600QI, 1200AI and the others). Only stations using the same mode hear them. APRS scan always sends in AFSK 1200 |
| Power | As channel: APRS transmits at the radio's current power level. Or pick a level of its own, for example a low one for a nearby digipeater |
| Path | How far digipeaters pass your packets on: None, WIDE1-1, WIDE1-1,WIDE2-1 (the default), WIDE2-1 or WIDE2-2. See Path below |
| TXDELAY | How long the radio sends flags before each APRS packet: 50 ms to 1 s, 300 ms by default. Stations in APRS scan (below) look at the APRS frequency for about 150 ms at a time, so keep it at 250 ms or more for them to hear you. APRS's own: the Packet menu's TXDELAY is for PACKET channels. **OK** steps up, holding **OK** steps down |
| Interval | How often: Off, 1, 2, 5, 10 or 30 minutes |
| SmartBeaconing | More often when you move fast, at once after a turn, rarely when you stand still |
| KISS on USB | The radio works as a KISS TNC for APRS programs on the computer, over the programming cable |
| Chat group | The group Chat sends to and shows: CQ by default. Press **OK**, type 1 to 9 letters and digits (ALL and QST are other common groups), press **OK** |
| Digipeater | Pass on other stations' packets: Off (the default), Fill-in (only packets asking for WIDE1-1, for filling a gap near you) or Wide (WIDE1-1 and WIDE2-1 or WIDE2-2). Fill-in or Wide sets APRS mode to Hold too, from Scan as well: the digipeater runs inside Hold (see Digipeater mode below). Off leaves APRS mode on. It adds its callsign to the path and sends each packet once. **OK** steps on, holding **OK** steps back |
| Stations heard | Stations the radio heard, newest first. A station that sent its position shows how far away and which way it was from yours, when the radio has a position too; the age on that row is then the age of that position. Other rows show when the station was last heard. Objects and items a station sends don't count as its position, and a position more than a day old is dropped. Select one and choose Message to fill its callsign |
| SSID | The number after your callsign (`N0ABC-9`): 0 to 15, 7 by default. **OK** steps up, holding **OK** steps down; 0 sends the callsign alone. See SSID below |

## Station details

Open **Stations heard**, select a callsign, and press **OK**. **Message** is first; press OK again to open a message
addressed to that station. The selection stays on the same callsign when incoming packets reorder the heard list.

Scroll with **Up / Down** to see distance and direction (when both positions are known), when the station was heard,
**Direct** or **Via digipeater**, and the position's age if it differs from the last packet's age. Speed in km/h and
course appear only when known for the retained position. The remaining rows show the symbol's table and code,
the retained comment or status, and the packet count. The radio retains at most 23 text characters plus the end
marker; longer comments are incomplete. No digipeater name is retained.

If the station leaves the heard list, the page says **No longer in list**. You can still choose Message to address
that callsign.

## Chat

Chat is a conversation with every station that sends APRS messages to your group (CQ unless you change the Chat
group). Open it from the first row of the APRS page: **OK**, **6**, **1**.

- Each message shows the station's callsign in its own color, how long ago on the right, and the text below.
  Your own messages use your highlight color (Settings > Display). The newest is at the bottom.
- New messages scroll in while you are at the bottom. Scroll back with **Up / Down** or the knob; the window then
  stays put until you scroll down to the end again.
- Press **OK** (or start typing with the digit keys) to write a line of up to 67 characters, then **OK** to send it.
  **Back** on an empty line cancels.
- Hold **OK** to answer the station whose message is lowest on the screen directly: the radio opens a message to that
  station with an acknowledgment, as from Stations heard.

How it works on air:

- A Chat line is an APRS message to the group, sent once on your path, without asking for an acknowledgment. No one
  acknowledges it, so the radio doesn't know who heard it.
- The same message heard twice (directly and through a digipeater) shows once. Your own line coming back through a
  digipeater doesn't show again; a second radio of yours with another SSID does show.
- Messages to your callsign still go to Messages, and bulletins never show in Chat.
- A new message from another station raises a banner, "Chat: CALL", on any other screen; press **#** to open Chat.
  The APRS page's Chat row counts the messages you haven't seen.
- The radio keeps about the last 12 to 60 messages, fewer when they are long. They are gone after power off.

Opening Chat sets APRS mode to Hold if it is off (the toast says "APRS mode on"), so the radio hears the group
whatever channel you picked. Opened in Scan, it stays in Scan: the group is heard while the radio listens to the APRS
frequency. **Back** leaves Chat and keeps APRS mode as it is: write a direct message or change a setting, and Chat
keeps collecting. To end it, hold **Back** in Chat and press **OK** at "Stop APRS mode?": APRS mode and the
digipeater go off and the radio is back on your channel as it was. **Back** at the question keeps it on.

## APRS mode

The radio hears APRS only on the APRS frequency. On any other channel (a PACKET channel, a repeater) messages to you
and the acknowledgments of your own messages go unheard. **APRS mode** fixes that two ways: **Hold** (this section)
keeps the radio on the APRS frequency, whatever channel or VFO you picked; **Scan** (APRS scan, below) listens to your
channel and the APRS frequency in turn. Hold needs your callsign and an APRS frequency it may send on; until then the
setting waits and the radio stays on the channel.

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

| Line | Shows |
|---|---|
| Title | APRS mode |
| Frequency | The APRS frequency, green while a signal comes in, red while the radio sends |
| Modem | How packets go out and the width (AFSK 1200, 25 kHz) |
| Digipeater | Digipeater Fill-in or Wide, while the digipeater is on |
| Messages / Chat | Messages and Chat messages you haven't read; orange when there are any |
| Heard | Packets heard since power-up, and with the digipeater the packets it repeated |
| Stations | The last stations heard, newest first, with how long ago. With the digipeater, an arrow marks a packet it repeated; the others are dim |

To stop it, hold **Back** on that screen (or in Chat) and press **OK** at "Stop APRS mode?" (**Back** keeps it on),
or set **APRS mode** to Off on the APRS page. Either way the digipeater goes off too.

With APRS mode off and the radio not on the APRS frequency anyway, the APRS page, Messages and the message screen say
"Not listening: APRS mode off": a reply would not be heard. In Hold or Scan they don't.

## APRS scan

With **APRS mode** set to Scan, the radio watches two frequencies in turn: your channel and the APRS frequency (in FM,
12.5 kHz wide with APRS narrow set). It listens to each for a moment, and stays on one while something is heard there:
a packet on the APRS frequency is heard to its end, a call on your channel to its end and a second after. It needs
your callsign and an APRS frequency it may send on.

- Messages to you and their acknowledgments, your messages' acknowledgments, Chat and Stations heard work while the
  radio listens to the APRS frequency.
- Everything APRS sends in Scan (your beacons, messages, acknowledgments, Chat) goes out in AFSK 1200, whatever the
  **Modem** row says.
- PTT talks on your channel, as usual. Afterwards the radio waits on your channel a moment for a reply, then the scan
  goes on.
- You can change channels, zones and the VFO: the scan follows the channel you pick.
- On a PACKET channel the scan pauses: the radio stays on your channel and Home says "APRS scan paused". It goes on by
  itself when you pick an FM channel again.
- Home is your channel's screen, with "APRS scan 144.390" and "Msg 0  Chat 0" at the bottom: the APRS frequency, and
  the messages and Chat messages you haven't read (orange when there are any). The screen stays on your channel while
  the radio checks the APRS frequency: nothing on it changes with each hop.
- The status bar's state box says **SCAN** (**RX APRS** while a packet comes in).
- Holding **Back** on Home doesn't stop it. To stop it, set **APRS mode** to Off on the APRS page, or hold **Back** in
  Chat and press **OK** at "Stop APRS mode?".
- The setting is saved: after power off and on, the radio comes up in Scan.
- Scan is never for packet work. Turning on the digipeater or KISS on USB sets APRS mode to Hold ("KISS on: APRS mode
  is Hold"), and the APRS mode row skips Scan while KISS on USB is on ("No Scan while KISS is on").
- While the radio is on your channel it can't hear the APRS frequency: a packet that starts then is still heard if
  its sender's preamble (TX delay) is long enough, as the usual 300 ms is. A long call on your channel can cost
  packets.

## Digipeater mode

With **Digipeater** set to Fill-in or Wide, the radio becomes a digipeater. The digipeater runs inside APRS mode's Hold
(above): turning it on sets APRS mode to Hold (from Scan too), and Hold's rules apply. It needs your callsign and an
APRS frequency it may send on; until then the setting waits and the radio works as usual.

- The radio listens in FM on the APRS frequency (12.5 kHz wide with APRS narrow set) and repeats the packets the
  setting asks for. Your own beacons follow **Automatic beacons** as usual.
- Refused changes say "Digipeater on: turn it off first", and PTT says "Digipeater on: PTT off".
- Home shows APRS mode with a line "Digipeater Fill-in" or "Digipeater Wide", and the packets it repeated.
- Setting **Digipeater** to Off stops repeating and leaves APRS mode on. Stopping APRS mode (hold **Back**, then
  **OK**, or **APRS mode** Off) stops the digipeater too.
- The setting is saved: after power off and on, the radio comes up as a digipeater.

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
**Frequency** on the APRS page (your region's, 144.390 MHz in North America) in FM, or tune the VFO there, and leave
the radio on it, or use APRS mode. If the packets are sent on another frequency, set **Frequency** to Custom and enter
it first. Heard stations go into **Stations heard** and messages to your callsign appear in **Messages** and are
acknowledged. Messages from internet stations (an APRS messaging service, for example) reach you through a nearby
iGate. They appear under the sender's callsign, and the acknowledgment goes back to that sender.

When a message arrives, a banner ("APRS message from &lt;callsign&gt;") appears on the home screen for about 8 seconds.
The home screen's last-activity area also shows the sender's callsign and how long ago the message came in, in place
of the usual "Last activity Xm ago".

- It listens only on the APRS frequency, and the tuned frequency must equal the APRS **Frequency** exactly. On other
  FM channels nothing is decoded.
- The volume knob doesn't matter: a radio turned all the way down still decodes.
- Keep the squelch at its usual level, not tight: a packet must be strong enough to open it.
- Battery saving pauses while the radio listens for APRS: a sleeping receiver misses packets.
- **Mute APRS audio** (the APRS page, above SSID): the speaker stays off on the APRS frequency, so packets and
  noise there aren't heard; decoding, Stations heard and the green LED go on. Hold the monitor key to listen anyway.
  Other channels play as usual.

## Triggers

Automatic beacons go out at the interval, or with SmartBeaconing by speed and turns. Never more often than every
30 seconds. The radio waits for a clear APRS frequency before it sends, and gives up after 10 seconds. Pressing PTT
always wins: an APRS transmission in progress stops and your channel comes back. A zone or VFO scan delays the beacon
until the scan stops.

## Position

The position comes from:

- **GPS**: the radio's own GPS.
- **Computer**: NMEA from a GPS on the computer, sent over the programming cable by RadioFoundry's `aprs_gate.py
  --nmea <GPS port>` (see With a computer below; KISS on USB must be on).
- **Fixed**: a position you enter.

Auto takes a fresh GPS position, else the computer's, else the fixed one.

Its settings are under **Settings > Location**: **Position source** (Auto, GPS, Computer, Fixed) and **Fixed
position**, a page with **Latitude** and **Longitude**. To set the fixed position:

1. Open Settings > Location > Fixed position, select Latitude and press OK. The value opens for editing.
2. Type the degrees with the digits, decimal places included: `3`,`3`,`7`,`4`,`9`,`0` is 33.7490. The decimal point is
   already there. Longitude has three places before the point: 84.3880 is `8`,`4`,`3`,`8`,`8`,`0` (the radio puts the
   leading 0 in for you), and 122.4194 is `1`,`2`,`2`,`4`,`1`,`9`,`4`. For 10 to 19 degrees, type the 0 yourself.
3. Press Up or Down (or turn the knob) to switch between N and S, or E and W. West longitudes are W.
4. Press OK to save. Places you didn't type count as zeros. BACK removes the last digit; with nothing typed it closes
   the value unchanged.

Four decimal places put you within about 11 m. You can also type "latitude" or "fixed" on Home to find the page.

## GPS status

**Tools > Position** shows what the radio's GPS is doing, on three pages. Press Up or Down (or turn the knob) for the
next page, or press its number.

| Page | What it shows |
|---|---|
| 1 Status | 3D Fix, 2D Fix (Fix when the receiver doesn't say which) or Searching; satellites used and seen; position, altitude, speed, HDOP (accuracy: good, fair, poor), the UTC time of the fix, the grid locator, and the position in degrees, minutes and seconds |
| 2 Sky | where each satellite is: the outer ring is the horizon, the middle ring 45 degrees up, north at the top. A filled dot is used in the fix. The colors and the legend show the system: GPS, GLONASS, Galileo, BeiDou, QZSS |
| 3 Signal | each satellite's signal strength as a bar; filled bars are used in the fix |

"No GPS, or it is off" means **Settings > Location > GPS** is off. A first fix outdoors takes from a few seconds to a
few minutes; indoors there may be none.

## With a computer (KISS)

Turn on **KISS on USB**: the radio is then a KISS TNC on its programming cable's serial port, and APRS programs
(Xastir, YAAC, APRSdroid) can send and receive through it. The radio sends only
packets from your own callsign, at most one every 10 seconds after a burst of three.

For an iGate or a TCP KISS port on the computer, RadioFoundry's helper
[aprs_gate.py](https://github.com/radiofoundry/radiofoundry/blob/main/tools/aprs_gate.py) bridges the radio's serial
port: `--kiss-tcp 8001` gives APRS programs a TCP port, and `--call <your call>` connects to APRS-IS, so the radio
passes what it hears to APRS-IS (and, if you allow it, messages from APRS-IS back on the air).
