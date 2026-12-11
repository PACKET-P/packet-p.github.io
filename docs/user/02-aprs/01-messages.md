<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 02-aprs.md (see its sources), as of DM32-packet patch 0116. -->

# Messages

**APRS Messages** (**OK**, **4**) lists the messages you received, newest first, after its first row, **New APRS
message**. Select a message to read it. The radio keeps messages in memory; they are gone after power off.

To send one:

1. Choose **New APRS message**, or open **Stations heard** (see [Station Details](../02-aprs.md#station-details)), select a station and choose **Message** to fill its
   callsign.
2. Select **To callsign** and enter the recipient's callsign, with an optional SSID (for example, `K1ABC-9`). While
   the callsign is empty, the screen lists up to ten stations to pick: the ones you messaged last, then those whose
   messages are in APRS Messages, then those heard in [Chat](02-chat.md). A digit key starts typing at once: the callsign while
   there is none, else the text.
3. Choose **Request acknowledgment** and **Include position** if needed. Both apply only to this message.
4. Choose **Write...** (the first row) to type your own text, or pick a preset, and press **OK** to send. A message
   holds up to 67 characters. "Sending to ..." means queued, not delivered.

When a message arrives, a banner ("APRS message from &lt;callsign&gt;" on an orange band, and the first words) shows
for about 8 seconds, with a short tone; press **#** while it is up to open the message. Unread messages are highlighted
in the list.
