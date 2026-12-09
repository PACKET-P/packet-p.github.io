// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// editor/packetp.js: the Codeplug Editor without DMR
import { test } from "node:test";
import assert from "node:assert/strict";
import { editorFeatures, dmrOffered, hasDmrChannel, DMR_TABS, aprsCallOf } from "../static/js/editor/packetp.js";
import { offeredKinds, offeredTypes } from "../static/js/codeplug/modes.js";

test("the build's features with no radio, the radio's with one, never the DMR-based kinds", () => {
	const build = ["FM", "DMR", "PKT", "DMR_TRUNK", "DMR_AES", "APRS"];
	assert.equal(editorFeatures(null, build), "FM,DMR,PKT,APRS");
	assert.equal(editorFeatures("FM,DMR,P25,NXDN,PKT", build), "FM,DMR,PKT");
	assert.equal(editorFeatures("", build), "", "a radio that reports nothing");
	assert.equal(editorFeatures(null, undefined), "", "radios.json not loaded yet: nothing, not everything");
	const m = { channels: [], systems: [] };
	assert.deepEqual(offeredKinds(m, editorFeatures(null, build)), []);
	assert.deepEqual(offeredTypes(m, editorFeatures(null, build)), []);
});

test("DMR is offered only to a DMR channel; its columns show only while there is one", () => {
	assert.equal(dmrOffered({ mode: "dmr" }), true);
	assert.equal(dmrOffered({ mode: "fm" }), false);
	assert.equal(dmrOffered(undefined), false);
	assert.equal(hasDmrChannel({ channels: [{ mode: "fm" }, { mode: "packet" }] }), false);
	assert.equal(hasDmrChannel({ channels: [{ mode: "fm" }, { mode: "dmr" }] }), true);
	assert.deepEqual(DMR_TABS, ["rxLists", "systems"]);	// contacts and the ID database shown: APRS messages
});

test("the channel form hides No Power Saving on a PACKET channel, and keeps its value", async () => {
	const { channelForm } = await import("../static/js/editor/views.js");
	const { empty } = await import("../static/js/codeplug/model.js");
	const t = (k) => k;
	const f = channelForm(empty(), t, { features: "FM,PKT" }).find((x) => x.key === "noEco");
	assert.equal(f.show({ mode: "packet", noEco: true }), false);
	assert.equal(f.show({ mode: "fm" }), true);
	assert.equal(f.show({ mode: "dmr" }), true);
});

test("a contact's APRS callsign is the one its name starts with, as the radio takes it (patch 0075)", async () => {
	const cases = [["2E0SIP Matthew", "2E0SIP"], ["2e0sip-7", "2E0SIP-7"], ["G4ABC-15", "G4ABC-15"], ["G4ABC-16", null],
		["G4ABC-", null], ["Joe Smith", null], ["ABCDEFG", null], ["123456", null], ["VK2ABC-9 Sydney", "VK2ABC-9"],
		["2E0SIP,Matt", "2E0SIP"], [" G7XYZ", "G7XYZ"], ["", null]];
	for (const [name, call] of cases) assert.equal(aprsCallOf(name), call, name);
	const { columns } = await import("../static/js/editor/views.js");
	const { empty } = await import("../static/js/codeplug/model.js");
	const t = (k) => k;
	const c = columns("contacts", empty(), t).find((x) => x.key === "aprsCall");
	assert.equal(c.get({ name: "M0LTE Tom", type: "private" }), "M0LTE");
	assert.equal(c.get({ name: "Tom", type: "private" }), t("editor.aprs_call.iddb"));
	assert.equal(c.get({ name: "Local", type: "group" }), "");
	assert.equal(columns("contacts", empty(), t).some((x) => x.key === "timeslot"), false);	// no DMR channel
});
