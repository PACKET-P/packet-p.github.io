<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 03-packet.md; written from DM32-packet's docs/WHATSPAC-PLAN.md and core/ui/ui_whatspac.c as of patch 0116. -->

# Frames

Frames is the radio's client for WhatsPac: chat for packet radio, with public channels and direct messages, kept on a
WhatsPac server (WPS) that you reach through a packet node.

**Note:** Frames is new. It has been tested end to end against a real WPS in an emulator, but only in part on the
air. Use at your own risk.

<img src="../img/p7_wps_chats.png" alt="Frames: the chats" width="240">
<img src="../img/p7_wps_channel.png" alt="Frames: a channel" width="240">

## Before You Start

- Select a [PACKET channel](../03-packet.md#packet-channels) the node can hear, in its mode.
- Set the [clock](../03-packet.md#clock) (Settings > Clock): every message carries the time it was written, and without a
  time the radio says "Set the clock first". Once connected, the server's time sets the clock if nothing better has.

## Frames Settings

Press **OK**, **1** (Frames). The first time, Frames settings open. Later they are under **#** > Settings.

<img src="../img/p7_wps_settings.png" alt="Frames settings" width="240">

| Row | What it does |
|---|---|
| Station | The node to connect to, for example GB7PKT. Type its callsign |
| Then connect | When that node has no WPS of its own, the node to connect on to: a name, sent as `C NAME`, or a whole command. None by default |
| Node command | What the radio types at the node to reach WPS: **WPS** (the default), or **None** when the station is WPS itself |
| Name | The name others see beside your callsign: your callsign until you type one |
| Keep-alive | Off (the default), 5, 10, 15 or 30 minutes: how often the radio tells WPS it is still there while nothing else is sent |
| Sound | Which new messages sound a tone: **All** (the default), **Direct only** or **Off** |

## Connecting

Choose **Connect**. The radio connects to the node, reaches WPS and logs in with your callsign. The top line shows
the station and how many people are online.

The connection uses the [link settings](../03-packet.md#link-settings), as Terminal and Mail do.

## Chats

The chats list has **Channels** (the ones you joined) and **Messages** (direct messages, one chat per person), newest
first, each with its unread count and the time of its last message. **Left / Right** jump between the two headings.

- **OK** opens a chat. Its messages are in time order, the newest at the bottom; a check mark follows yours once WPS
  has it. **Up / Down** scroll; **OK** or a digit key writes a message; **Left / Right** go to the chat beside it.
- Hold **OK** on the list to open the next chat with something unread.
- **#** opens **More**: New message (to a callsign), Channels (all of WPS's channels: **OK** joins or leaves one, and
  joining fetches its last 10 posts), Who's online (**OK** writes to them), Next unread, Settings, and Leave (or
  Connect).

## New Messages

The session stays open when you leave the Frames screens. A new message raises a banner on a violet band, "Frames from
CALL" or "CALL in #channel", with the message under it; press **#** to open its chat. The main menu's Frames row counts
the messages you haven't read. A message that arrives late, after newer ones, is put in its place in time order; if its
chat is on screen, a toast says "Earlier message from CALL: put in order".

## Emoji

The radio has no emoji: received ones show as emoticons (🙂 as `:)`, 👍 as `(y)`, ❤️ as `<3`, others as `:?`), and
`:)`, `:D`, `:P`, `;)`, `<3`, `(y)` and the like typed on their own are sent as emoji.

The channel names are fetched once after each power-on; the messages and what you read are kept on WPS.

## On a Computer

The `FRAMES` command at the serial terminal's `cmd:` prompt opens Frames in a terminal program, with the same session
as the radio. See [Chat in the terminal](../03-packet.md#with-a-computer).
