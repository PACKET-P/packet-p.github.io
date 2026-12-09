// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// release.js: the install's image from the site's releases when there is no build service
import { test } from "node:test";
import assert from "node:assert/strict";
import { releaseFor, fetchRelease } from "../static/js/flasher/release.js";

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
