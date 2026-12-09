// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// editor/packetp.js: the Codeplug Editor without DMR
import { test } from "node:test";
import assert from "node:assert/strict";
import { editorFeatures, dmrOffered, hasDmrChannel, DMR_TABS } from "../static/js/editor/packetp.js";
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
	assert.deepEqual(DMR_TABS, ["contacts", "rxLists", "systems", "iddb"]);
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
