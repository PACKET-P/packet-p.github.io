<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- From DM32-packet's docs/EYE-DIAGRAMS.md and docs/screens/eye40_*.png (build p79, 40 bursts per mode, recorded
     2026-12-09). The figures are made by DM32-packet's tools/eye_plots.py. -->

# Eye Diagrams

The DM-32UV's modem only speaks DMR, so PACKET/P generates faster modes by driving the transmitter directly through a
frequency bias register. It's an unorthodox approach, but the eye diagrams look encouraging.

## Reading the Diagrams

What each packet mode looks like on the air, as a DM-32UV running PACKET/P transmits it. Every figure has three
parts:

- **Eye:** the received signal, cut into two-symbol slices and drawn on top of each other. A clean, wide-open eye
  means the receiver can tell the symbols apart easily.
- **Levels:** where the signal sits at the moment each symbol is read. Tight, well-separated peaks are good.
- **Spectrum:** how much RF bandwidth the signal takes, with the 99% occupied bandwidth marked.

## How They Were Made

The radio sent each mode at 500 mW on 438.800 MHz, a few metres from an RTL-SDR. Each mode sent 40 AX.25 connect
attempts with a 300 ms TXDELAY, and every burst is used. The recording was FM-demodulated in software. The eye and the levels use the frame
after the preamble; the spectrum is drawn for the whole burst and for the frame alone. The numbers are printed on each
figure, and summarised in the table at the end.

## C4FSK 9600, IL2Pc (9600CI)

The default mode: 4-level FSK, 9600 bit/s at 4800 baud.

[![Eye diagram, FM levels and spectrum of 9600CI](img/eye_9600CI.png)](img/eye_9600CI.png)

## C4FSK 19200, IL2Pc (19200CI)

4-level FSK, 19200 bit/s at 9600 baud. Its deviation is limited to about 3.3 kHz.

[![Eye diagram, FM levels and spectrum of 19200CI](img/eye_19200CI.png)](img/eye_19200CI.png)

## GFSK 9600, AX.25 (9600G)

The classic G3RUH 9600 baud packet. Its preamble is scrambled flags, which look like data, so here the whole burst is
used.

[![Eye diagram, FM levels and spectrum of 9600G](img/eye_9600G.png)](img/eye_9600G.png)

## GFSK 9600, IL2Pc (9600GI)

2-level GFSK, BT 0.5, ±3 kHz.

[![Eye diagram, FM levels and spectrum of 9600GI](img/eye_9600GI.png)](img/eye_9600GI.png)

## GFSK 4800, IL2Pc (4800GI)

2-level GFSK, BT 0.5, ±1.2 kHz.

[![Eye diagram, FM levels and spectrum of 4800GI](img/eye_4800GI.png)](img/eye_4800GI.png)

## QPSK 3600, IL2Pc (3600QI)

QPSK at 1800 baud on a 1650 Hz audio carrier, sent through FM. The eye is of I after the matched filter, and the levels
show I and Q at the symbol instants.

[![Eye diagram, constellation and spectrum of 3600QI](img/eye_3600QI.png)](img/eye_3600QI.png)

## AFSK 1200, AX.25 (1200A)

The APRS standard. The eye is of the audio tone's frequency (1200 and 2200 Hz), and the deviation is the RF deviation.

[![Eye diagram, tones and spectrum of 1200A](img/eye_1200A.png)](img/eye_1200A.png)

## AFSK 1200, IL2Pc (1200AI)

The same as 1200A, with IL2Pc framing.

[![Eye diagram, tones and spectrum of 1200AI](img/eye_1200AI.png)](img/eye_1200AI.png)

## The Numbers

| Mode | At the symbol instants | Peak deviation | Eye opening | 99% bandwidth (frame) |
|---|---|---|---|---|
| 9600CI | ±2648 Hz, inner 0.34 of outer | 2915 Hz | 64.9 (worst adjacent pair 20.7) | 8.8 kHz |
| 19200CI | ±3411 Hz, inner 0.34 of outer | 3827 Hz | 42.9 (worst adjacent pair 13.3) | 11.2 kHz |
| 9600G | ±2978 Hz | 3511 Hz | 19.7 | 10.2 kHz (whole burst) |
| 9600GI | ±2930 Hz | 3468 Hz | 20.7 | 10.5 kHz |
| 4800GI | ±1198 Hz | 1427 Hz | 22.4 | 5.2 kHz |
| 3600QI | EVM 22% | 1150 Hz (RF) | 4.5 | 4.8 kHz |
| 1200A | tones 1179 / 2216 Hz | 1634 Hz (RF) | 14.1 | 5.2 kHz |
| 1200AI | tones 1176 / 2219 Hz | 1665 Hz (RF) | 14.1 | 5.0 kHz |

- **Eye opening:** the separation of the outer levels divided by the sum of their spreads (standard deviations).
  Bigger is better. For the 4-level modes the worst pair of neighbouring levels is given too. For QPSK it uses the I
  and Q clusters.
- Eye openings are comparable between modes of the same kind, not across kinds: a 2-level and a 4-level eye are
  measured differently, and the AFSK and QPSK eyes come from audio, not straight from the FM discriminator.
