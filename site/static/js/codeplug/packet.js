// DM32-packet: PACKET channels (record mode byte 6, the packet mode in the color code nibble) and the packet modes the
// radio carries, by NinoTNC number (DM32-packet src/pkt/pkt_mode.c)
export const PACKET_MODE_BYTE = 6;
export const PACKET_MODES = { 3: "C4FSK 9600", 4: "GFSK 4800", 5: "QPSK 3600", 6: "AFSK 1200", 7: "AFSK 1200 IL2P" };
export const packetModeOk = (n) => Object.prototype.hasOwnProperty.call(PACKET_MODES, n);
