<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- From DM32-packet's docs/EYE-DIAGRAMS.md and docs/screens/eye_*.png (build cf8f2ce, 40 bursts per mode, recorded
     2026-12-24). The figures are made by DM32-packet's tools/eye_plots.py. -->

# Eye Diagrams

The modem in the DM-32UV and the DM-36 only speaks DMR, so PACKET/P generates its packet modes by driving the transmitter
directly through its frequency registers. It's an unorthodox approach, but the eye diagrams look good.

## Reading the Diagrams

What each packet mode looks like on the air, as a DM-32UV and a DM-36 running PACKET/P transmit it. Every figure has
three parts:

- **Eye:** the received signal, cut into two-symbol slices and drawn on top of each other. A clean, wide-open eye
  means the receiver can tell the symbols apart easily.
- **Levels:** where the signal sits at the moment each symbol is read. Tight, well-separated peaks are good.
- **Spectrum:** how much RF bandwidth the signal takes, with the 99% occupied bandwidth marked.

## How They Were Made

Each radio sent 40 packets of 128 bytes in every mode at 5 W on 438.800 MHz, into a dummy load next to an RTL-SDR, with a 300 ms
TXDELAY. Every packet is used. The recording was FM-demodulated in software. The eye and the levels use the frame after the
preamble; the spectrum is drawn for the whole burst and for the frame alone. The numbers are printed on each figure,
and summarized in the table at the end.

## C4FSK 9600, IL2Pc (9600CI)

The default mode: 4-level FSK, 9600 bit/s at 4800 baud.

**DM-32UV**

[![Eye diagram, FM levels and spectrum of 9600CI from a DM-32UV](img/eye_9600CI.png)](img/eye_9600CI.png)

**DM-36**

[![Eye diagram, FM levels and spectrum of 9600CI from a DM-36](img/eye_dm36_9600CI.png)](img/eye_dm36_9600CI.png)

## C4FSK 19200, IL2Pc (19200CI)

4-level FSK, 19200 bit/s at 9600 baud, with NinoTNC's 5 kHz deviation.

**DM-32UV**

[![Eye diagram, FM levels and spectrum of 19200CI from a DM-32UV](img/eye_19200CI.png)](img/eye_19200CI.png)

**DM-36**

[![Eye diagram, FM levels and spectrum of 19200CI from a DM-36](img/eye_dm36_19200CI.png)](img/eye_dm36_19200CI.png)

## GFSK 9600, AX.25 (9600G)

The classic G3RUH 9600 baud packet. Its preamble is scrambled flags, which look like data, so here the whole burst is
used.

**DM-32UV**

[![Eye diagram, FM levels and spectrum of 9600G from a DM-32UV](img/eye_9600G.png)](img/eye_9600G.png)

**DM-36**

[![Eye diagram, FM levels and spectrum of 9600G from a DM-36](img/eye_dm36_9600G.png)](img/eye_dm36_9600G.png)

## GFSK 9600, IL2Pc (9600GI)

2-level GFSK, BT 0.5, ±3 kHz.

**DM-32UV**

[![Eye diagram, FM levels and spectrum of 9600GI from a DM-32UV](img/eye_9600GI.png)](img/eye_9600GI.png)

**DM-36**

[![Eye diagram, FM levels and spectrum of 9600GI from a DM-36](img/eye_dm36_9600GI.png)](img/eye_dm36_9600GI.png)

## GFSK 4800, IL2Pc (4800GI)

2-level GFSK, BT 0.5, ±1.2 kHz.

**DM-32UV**

[![Eye diagram, FM levels and spectrum of 4800GI from a DM-32UV](img/eye_4800GI.png)](img/eye_4800GI.png)

**DM-36**

[![Eye diagram, FM levels and spectrum of 4800GI from a DM-36](img/eye_dm36_4800GI.png)](img/eye_dm36_4800GI.png)

## QPSK 3600, IL2Pc (3600QI)

QPSK at 1800 baud on a 1650 Hz audio carrier, sent through FM. The eye is of I after the matched filter, and the levels
show I and Q at the symbol instants.

**DM-32UV**

[![Eye diagram, constellation and spectrum of 3600QI from a DM-32UV](img/eye_3600QI.png)](img/eye_3600QI.png)

**DM-36**

[![Eye diagram, constellation and spectrum of 3600QI from a DM-36](img/eye_dm36_3600QI.png)](img/eye_dm36_3600QI.png)

## AFSK 1200, AX.25 (1200A)

The APRS standard. The eye is of the audio tone's frequency (1200 and 2200 Hz), and the deviation is the RF deviation.

**DM-32UV**

[![Eye diagram, tones and spectrum of 1200A from a DM-32UV](img/eye_1200A.png)](img/eye_1200A.png)

**DM-36**

[![Eye diagram, tones and spectrum of 1200A from a DM-36](img/eye_dm36_1200A.png)](img/eye_dm36_1200A.png)

## AFSK 1200, IL2Pc (1200AI)

The same as 1200A, with IL2Pc framing.

**DM-32UV**

[![Eye diagram, tones and spectrum of 1200AI from a DM-32UV](img/eye_1200AI.png)](img/eye_1200AI.png)

**DM-36**

[![Eye diagram, tones and spectrum of 1200AI from a DM-36](img/eye_dm36_1200AI.png)](img/eye_dm36_1200AI.png)

## The Numbers

| Mode | Ideal | Radio | At the symbol instants | Peak deviation | Eye opening | 99% bandwidth |
|---|---|---|---|---|---|---|
| 9600CI | ±2465 Hz | DM-32UV | ±2463 Hz | 2694 Hz | 59.7 (19.6) | 7.8 kHz |
| | | DM-36 | ±2489 Hz | 2729 Hz | 70.6 (22.1) | 7.8 kHz |
| 19200CI | ±4886 Hz | DM-32UV | ±4838 Hz | 5362 Hz | 40.0 (13.7) | 15.2 kHz |
| | | DM-36 | ±4937 Hz | 5512 Hz | 45.4 (15.1) | 15.8 kHz |
| 9600G | ±2793 Hz | DM-32UV | ±2798 Hz | 3322 Hz | 20.1 | 10.2 kHz |
| | | DM-36 | ±2810 Hz | 3323 Hz | 20.1 | 10.2 kHz |
| 9600GI | ±2793 Hz | DM-32UV | ±2796 Hz | 3316 Hz | 20.4 | 10.2 kHz |
| | | DM-36 | ±2815 Hz | 3340 Hz | 19.6 | 10.5 kHz |
| 4800GI | ±1125 Hz | DM-32UV | ±1125 Hz | 1327 Hz | 22.2 | 5.2 kHz |
| | | DM-36 | ±1127 Hz | 1327 Hz | 23.1 | 5.0 kHz |
| 3600QI | - | DM-32UV | EVM 13% | 2556 Hz | 7.4 | 7.2 kHz |
| | | DM-36 | EVM 13% | 2583 Hz | 7.5 | 7.2 kHz |
| 1200A | 1200 / 2200 Hz | DM-32UV | 1154 / 2230 Hz | 2647 Hz | 12.9 | 8.8 kHz |
| | | DM-36 | 1156 / 2230 Hz | 2668 Hz | 13.1 | 8.8 kHz |
| 1200AI | 1200 / 2200 Hz | DM-32UV | 1161 / 2226 Hz | 2642 Hz | 13.4 | 8.8 kHz |
| | | DM-36 | 1161 / 2227 Hz | 2666 Hz | 13.3 | 8.8 kHz |

- **Ideal:** what an exact signal reads through the same measurement, which rounds the peaks off a little. For the AFSK
  modes it is the two tones.
- **Eye opening:** the separation of the outer levels divided by the sum of their spreads (standard deviations).
  Bigger is better. For the 4-level modes the worst pair of neighboring levels is in brackets. For QPSK it uses the I
  and Q clusters.
- Eye openings are comparable between modes of the same kind, not across kinds: a 2-level and a 4-level eye are
  measured differently, and the AFSK and QPSK eyes come from audio, not straight from the FM discriminator.

## On 2 m

These figures are from 70 cm. On 2 m the transmitter reaches about ±2.5 to 2.8 kHz, so 19200CI has about half its deviation
there and needs a much stronger signal, and 9600G and 9600GI have 85 to 95% of theirs. The other modes are about the same
on both bands.
