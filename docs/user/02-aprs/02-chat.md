<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 02-aprs.md (see its sources), as of DM32-packet patch 0116. -->

# Chat

Chat is a conversation with every station that sends APRS messages to your group (CQ unless you change the **Chat
group** on the [APRS page](../02-aprs.md#the-aprs-page)). Open it from the main menu: **OK**, **5** (APRS Chat).

<img src="../img/chat.png" alt="APRS Chat" width="240">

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
- Messages to your callsign still go to [APRS Messages](01-messages.md), and bulletins never show in Chat.
- A new message from another station raises a banner, "Chat: CALL" on a green band, on any other screen; press **#**
  to open Chat. The main menu's APRS Chat row counts the messages you haven't seen.
- The radio keeps about the last 12 to 60 messages, fewer when they are long. They are gone after power off.

Opening Chat sets [APRS mode](03-aprs-mode.md) to Hold if it is off or in Scan (the toast says "APRS mode on"), so the radio hears the
whole group whatever channel you picked; in Scan it would only hear the lines sent while it listens to the APRS
frequency. **Back** leaves Chat and keeps APRS mode as it is: write a direct message or change a setting, and Chat
keeps collecting. Holding **Back** goes to Home, as anywhere, with APRS mode still on. To end it, hold **Back** on
APRS mode's Home and press **OK** at "Stop APRS mode?": APRS mode and the digipeater go off and the radio is back on
your channel as it was.
