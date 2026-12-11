<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 02-aprs.md (see its sources), as of DM32-packet patch 0116. -->

# Messages

**APRS Messages** (**OK**, **4**) lists the messages you received, newest first, after its first row, **New APRS
message**. A message you haven't read is highlighted. The radio keeps messages in memory; they are gone after power
off.

<img src="../img/aprs_messages.png" alt="APRS Messages: the list" width="240">

## Reading

Select a message and press **OK** to read it. The page shows who sent it and how long ago, the text, and what you can
do with it: **Reply "OK"** and **Reply "On my way"** send that answer at once, and **Delete** removes it. A text too
long for the page gets a **Full message** row first, which shows all of it.

<img src="../img/aprs_message_read.png" alt="APRS Messages: a message" width="240">

On the list, **#** writes a reply to the selected message's sender.

## Sending

<img src="../img/aprs_message_pick.png" alt="New APRS message: the stations to pick" width="240">
<img src="../img/aprs_message_compose.png" alt="New APRS message: the message form" width="240">

1. Choose **New APRS message**, or open **Stations heard** (see [Station Details](../02-aprs.md#station-details)),
   select a station and choose **Message** to fill its callsign.
2. Select **To callsign** and enter the recipient's callsign, with an optional SSID (for example, `K1ABC-9`). While
   the callsign is empty, the screen lists up to ten stations to pick: the ones you messaged last, then those whose
   messages are in APRS Messages, then those heard in [Chat](03-chat.md). A digit key starts typing at once: the
   callsign while there is none, else the text.
3. Choose **Request acknowledgment** and **Include position** if needed. Both apply only to this message.
4. Choose **Write...** to type your own text, or pick a preset ("OK", "On my way", "Call me", "Can't talk now"), and
   press **OK** to send. A message holds up to 67 characters. "Sending to ..." means queued, not delivered.

## New Messages

When a message arrives, a banner ("APRS message from &lt;callsign&gt;" on an orange band, and the first words) shows
for about 8 seconds, with a short tone; press **#** while it is up to open the message. The main menu's APRS Messages
row counts the messages you haven't read.

<img src="../img/aprs_message_banner.png" alt="The banner for a new APRS message" width="240">

Messages arrive only while the radio listens on the APRS frequency: use [APRS mode](01-aprs-mode.md). With APRS mode
off and the radio elsewhere, the list says "Not listening: APRS mode off".
