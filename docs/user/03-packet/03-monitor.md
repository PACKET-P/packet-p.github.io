<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 03-packet.md; written from DM32-packet's core/ui/ui_packet.c as of patch 0116. -->

# Monitor

**Tools > Packet Monitor** (**OK**, **8**, **4**) shows every packet heard on the
[PACKET channel](../03-packet.md#packet-channels), in its mode, one line each, in
TNC2 style: `SOURCE>DEST,DIGI*: text`. The newest is at the bottom.

<img src="../img/p5_monitor.png" alt="Monitor" width="240">

A side key can open Monitor from anywhere: give it **Packet Monitor** in Settings > Keys.

## On a Computer

At the serial terminal's `cmd:` prompt, `MONitor ON` prints the same lines: see
[Terminal: On a Computer](02-terminal.md#on-a-computer).
