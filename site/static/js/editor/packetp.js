// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The Codeplug Editor without DMR, as PACKET/P's radio has it: the radio offers DMR only to a channel that already is
// one (DM32-packet patch 0021), and runs none of the DMR-based or other digital channel kinds. A codeplug's DMR
// records (RX group lists, systems) are kept as they are, only not shown. Contacts and the DMR ID database are
// shown: the radio sends APRS messages to contacts (DM32-packet patch 0075)

// channel kinds and system types (codeplug/modes.js) never offered, whatever the build or the radio reports
export const NOT_OFFERED = ["DMR_TRUNK", "DMR_AES", "P25", "P25_TRUNK", "NXDN"];

// tabs of DMR records only
export const DMR_TABS = ["rxLists", "systems"];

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

// Where the radio sends an APRS message to a contact (DM32-packet patch 0075, ui_menus.c aprs_first_call): the
// callsign the name starts with ("2E0SIP-7 Matt" -> "2E0SIP-7"), upper case; null when it doesn't start with one, and
// the radio then takes the callsign the DMR ID database gives for the contact's ID
export function aprsCallOf(name) {
	const w = String(name ?? "").trim().split(/[ ,]/)[0].toUpperCase();
	const m = /^([A-Z0-9]{3,6})(?:-(\d{1,2}))?$/.exec(w);
	if (!m || !/[A-Z]/.test(m[1]) || !/\d/.test(m[1])) return null;
	if (m[2] !== undefined && (Number(m[2]) > 15 || (m[2].length === 2 && m[2][0] !== "1"))) return null;
	return w;
}
