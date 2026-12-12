// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// release.js: the install's image from the site's releases when there is no build service
import { test } from "node:test";
import assert from "node:assert/strict";
import { releaseFor, pickRelease, fetchRelease } from "../static/js/flasher/release.js";

const rels = [
	{ board: "dm32", variant: "full", version: "v0.11.0", features: "FM,PKT", image: "firmware/dm32/a.bin", manifest: "firmware/dm32/a.json" },
	{ board: "dm32", variant: "full", version: "v0.12.0", features: "FM,PKT", image: "firmware/dm32/b.bin", manifest: "firmware/dm32/b.json" },
	{ board: "dm32", variant: "full", version: "v0.12.0", features: ["FM"], image: "x", manifest: "y" },
	{ board: "md380", variant: "full", version: "v0.12.0", features: "FM,PKT", image: "z", manifest: "w" },
];

test("the newest release with exactly the selection's switches", () => {
	assert.equal(releaseFor(rels, "dm32", new Set(["PKT", "FM"])).version, "v0.12.0");
	assert.equal(releaseFor(rels, "dm32", ["FM"]).image, "x");	// a list of features too
	assert.equal(releaseFor(rels, "dm32", ["FM", "PKT", "APRS"]), null);
	assert.equal(releaseFor(rels, "dm32", ["PKT"]), null);
	assert.equal(releaseFor(rels, "dm5", ["FM", "PKT"]), null);
});

test("skipped switches (the start language) don't count on either side", () => {
	const skip = (n) => n.startsWith("LANG_DEFAULT_");
	assert.equal(releaseFor(rels, "dm32", ["FM", "PKT", "LANG_DEFAULT_IT"], skip).version, "v0.12.0");
	const withStart = [{ ...rels[1], features: "FM,PKT,LANG_DEFAULT_EN" }];
	assert.equal(releaseFor(withStart, "dm32", ["FM", "PKT"], skip).version, "v0.12.0");
});

test("fetchRelease reads both files from the site root and fails on a missing one", async () => {
	const seen = [];
	const fake = async (url) => {
		seen.push(url);
		if (url.endsWith(".json")) return { ok: true, json: async () => ({ version: "v0.12.0" }) };
		return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
	};
	const got = await fetchRelease(rels[1], "../", fake);
	assert.deepEqual(seen.sort(), ["../firmware/dm32/b.bin", "../firmware/dm32/b.json"]);
	assert.equal(got.manifest.version, "v0.12.0");
	assert.deepEqual([...got.image], [1, 2, 3]);
	await assert.rejects(fetchRelease(rels[1], "", async () => ({ ok: false, status: 404 })), /HTTP 404/);
});

// The live site's case (v0.2.0b1): the build step's selection is the default release's switches, and the beta adds
// CLOCK, PKT_WPS and PKT_CHAT_TERM, so no beta image matches the selection
test("pickRelease: a version link installs that release as built, whatever the selection", () => {
	const base = "PKT,APRS,APRS_CHAT";
	const rels = [
		{ board: "dm32", version: "v0.1.0b1", features: base },
		{ board: "dm32", version: "v0.2.0b1", features: base + ",CLOCK,PKT_WPS,PKT_CHAT_TERM" },
		{ board: "dm32", version: "v0.1.0", features: base },	// the default release: last
	];
	const on = new Set(base.split(","));
	assert.equal(pickRelease(rels, "dm32", on).rel.version, "v0.1.0", "no link: the default release");
	assert.equal(pickRelease(rels, "dm32", on, "v0.2.0b1").rel.version, "v0.2.0b1", "the beta, with more switches");
	assert.equal(pickRelease(rels, "dm32", on, "v0.1.0b1").rel.version, "v0.1.0b1", "an older beta");
	assert.equal(pickRelease(rels, "dm32", on, "v9.9.9").error, "flash.build.no_version", "not carried: no other image");
	assert.equal(pickRelease(rels, "dm1701", on, "v0.2.0b1").error, "flash.build.no_version", "not for this radio");
	assert.equal(pickRelease(rels, "dm32", new Set(["PKT"])).error, "flash.build.release_only", "no link, no match");
	assert.equal(pickRelease([], "dm32", on).error, "flash.build.no_release");
	// several variants of the linked release: the selection's match is preferred
	const two = [...rels, { board: "dm32", version: "v0.2.0b1", variant: "small", features: base }];
	assert.equal(pickRelease(two, "dm32", on, "v0.2.0b1").rel.variant, "small");
});
