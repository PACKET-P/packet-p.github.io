// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The Codeplug Editor without DMR, as PACKET/P's radio has it: the radio offers DMR only to a channel that already is
// one (DM32-packet patch 0021), and runs none of the DMR-based or other digital channel kinds. A codeplug's DMR
// records (contacts, RX group lists, systems, the ID database) are kept as they are, only not shown.

// channel kinds and system types (codeplug/modes.js) never offered, whatever the build or the radio reports
export const NOT_OFFERED = ["DMR_TRUNK", "DMR_AES", "P25", "P25_TRUNK", "NXDN"];

// tabs of DMR records only
export const DMR_TABS = ["contacts", "rxLists", "systems", "iddb"];

// Radio tab settings of DMR only, shown while the codeplug has a DMR channel
export const DMR_SETTINGS = ["dmrId", "groupHang", "privateHang", "arsServer", "ipGateway"];

// The features the editor goes by (a comma-separated list, as a radio's probe gives it): the connected radio's
// (probe: its features string), else the build's (build: radios.json config.full of the site's radio), without the
// kinds above. Never null, so the editor never offers every mode as it does upstream without a radio
export function editorFeatures(probe, build) {
	const list = probe != null ? String(probe).split(",") : Array.isArray(build) ? build : [];
	return list.filter((f) => f && !NOT_OFFERED.includes(f)).join(",");
}

// Whether a channel's Mode list offers DMR: only to a channel that already is one
export const dmrOffered = (r) => r?.mode === "dmr";

// Whether the codeplug has a DMR channel: only then does the editor show the DMR columns (color code, timeslot,
// contact, RX group list), the DMR settings and the missing DMR ID warning (codeplug/model.js validate)
export const hasDmrChannel = (m) => (m.channels ?? []).some((c) => c.mode === "dmr");

// PACKET/P's settings on the Radio tab (kv.js KEYS 0x7000-0x70FF, DM32-packet patch 0118): a section each, a field per
// key. Not set is an absent key: the radio keeps the setting it has. The radio writes these keys from its own settings
// whenever they change, so a codeplug read from a radio shows them. kind: "enum" (a list), "bool" (On / Off), "num"
// or "text" (typed); unit: shown after a number
const PACKET_MODE_CHOICES = [[1, "19200CI"], [3, "9600CI"], [2, "9600GI"], [15, "9600G"], [4, "4800GI"], [5, "3600QI"],
	[7, "1200AI"], [6, "1200A"]];
export const PACKETP_SECTIONS = [
	{ title: "editor.pktp.packet", fields: [
		{ name: "pktMode", kind: "enum", choices: PACKET_MODE_CHOICES },
		{ name: "pktSsid", kind: "num" },
		{ name: "pktUsbSerial", kind: "enum", choices: [[1, "KISS"], [2, "editor.pktp.v.terminal"], [0, "editor.pktp.v.off"]] },
		{ name: "pktKissPause", kind: "num", unit: "s" },
		{ name: "pktMailBbs", kind: "text" },
		{ name: "pktTxdelay", kind: "num", unit: "x10 ms" },
		{ name: "pktPersist", kind: "num" },
		{ name: "pktSlot", kind: "num", unit: "x10 ms" },
		{ name: "pktFrack", kind: "num", unit: "s" },
		{ name: "pktRetry", kind: "num" },
		{ name: "pktMaxframe", kind: "num" },
		{ name: "pktPaclen", kind: "num" },
		{ name: "pktBusy", kind: "enum", choices: [[0, "editor.pktp.v.decoder"], [1, "editor.pktp.v.decoder_carrier"]] },
	] },
	{ title: "editor.pktp.aprs", fields: [
		{ name: "aprsMode", kind: "enum", choices: [[0, "editor.pktp.v.off"], [1, "editor.pktp.v.hold"], [2, "editor.pktp.v.scan"]] },
		{ name: "aprsAuto", kind: "bool" },
		{ name: "aprsModem", kind: "enum", choices: PACKET_MODE_CHOICES },
		{ name: "aprsPower", kind: "num" },
		{ name: "aprsTxdelay", kind: "num", unit: "x10 ms" },
		{ name: "aprsInterval", kind: "num", unit: "s" },
		{ name: "aprsSmart", kind: "bool" },
		{ name: "aprsSymbol", kind: "text" },
		{ name: "aprsDigi", kind: "enum", choices: [[0, "editor.pktp.v.off"], [1, "editor.pktp.v.fill_in"], [2, "editor.pktp.v.wide"]] },
		{ name: "aprsMute", kind: "bool" },
		{ name: "aprsChatGroup", kind: "text", upper: true },
	] },
	{ title: "editor.pktp.frames", fields: [
		{ name: "wpsStation", kind: "text", upper: true },
		{ name: "wpsVia", kind: "text", upper: true },
		{ name: "wpsApp", kind: "text" },
		{ name: "wpsName", kind: "text" },
		{ name: "wpsKeepalive", kind: "num", unit: "min" },
		{ name: "wpsSound", kind: "enum", choices: [[0, "editor.pktp.v.sound_all"], [1, "editor.pktp.v.sound_direct"], [2, "editor.pktp.v.off"]] },
	] },
	{ title: "editor.pktp.clock", fields: [
		{ name: "clockTz", kind: "num", unit: "min" },
		{ name: "clockDst", kind: "enum", choices: [[0, "editor.pktp.v.off"], [1, "EU"], [2, "US"]] },
		{ name: "clockGps", kind: "bool" },
	] },
];
