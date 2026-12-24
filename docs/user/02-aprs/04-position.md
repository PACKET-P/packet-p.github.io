<!-- SPDX-License-Identifier: MIT -->
<!-- Copyright (c) 2026 The RadioFoundry Authors -->
<!-- Copyright (c) 2026 The PACKET/P Authors -->
<!-- Split from 02-aprs.md (see its sources), as of DM32-packet patch 0116. -->

# Position

APRS sends the position the radio has. It comes from:


- **GPS**: the radio's own GPS.
- **Computer**: NMEA from a GPS on the computer, sent over the programming cable by RadioFoundry's `aprs_gate.py
  --nmea <GPS port>` (see [With a Computer](../02-aprs.md#with-a-computer-kiss); Settings > Connections > USB serial must be KISS).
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

## GPS Status

**Tools > Position** shows what the radio's GPS is doing, on three pages. Press Up or Down (or turn the knob) for the
next page, or press its number.

| Page | What it shows |
|---|---|
| 1 Status | 3D Fix, 2D Fix (Fix when the receiver doesn't say which) or Searching; satellites used and seen; position, altitude, speed, HDOP (accuracy: good, fair, poor), the UTC time of the fix, the grid locator, and the position in degrees, minutes and seconds |
| 2 Sky | where each satellite is: the outer ring is the horizon, the middle ring 45 degrees up, north at the top. A filled dot is used in the fix. The colors and the legend show the system: GPS, GLONASS, Galileo, BeiDou, QZSS |
| 3 Signal | each satellite's signal strength as a bar; filled bars are used in the fix |

"No GPS, or it is off" means **Settings > Location > GPS** is off. A first fix outdoors takes from a few seconds to a
few minutes; indoors there may be none.
