// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The Bluetooth module page's writes (static/js/btmodule/writer.js) against the simulated radio and module (fake.js):
// KISS and back, writes cut short in every sector and finished, a bad line, and what must be refused.

import { test } from "node:test";
import assert from "node:assert/strict";

import { FakeRadio, makeApp, makeApps, makeFlash, noise } from "../static/js/btmodule/fake.js";
import { APP_AREA, FLASH_SIZE, changedSectors } from "../static/js/btmodule/image.js";
import { addKiss } from "../static/js/btmodule/kiss.js";
import { writeLoader } from "../static/js/btmodule/loaders.js";
import { checkBackup, finish, moduleVersion } from "../static/js/btmodule/module.js";
import { ModuleError, Tunnel } from "../static/js/btmodule/tunnel.js";
import { findWriter, leaveWriter, startWriter, writeFlash } from "../static/js/btmodule/writer.js";
import { equal } from "../static/js/flasher/bytes.js";

const writer = await writeLoader();
const app = makeApp(), apps = await makeApps(app);
const STOCK = makeFlash(app);
STOCK.fill(0xFF, 0x7A000, 0x7C000);
const KISS = await addKiss(STOCK, apps);
const SECTORS = changedSectors(STOCK, KISS);
const radio = (o = {}) => new FakeRadio({ flash: STOCK.slice(), writer, ...o });
const code = (c) => (e) => e instanceof ModuleError && e.code === c;
const start = async (r) => { const t = await Tunnel.open(r); await startWriter(t, writer); return t; };

test("the made-up module: the patch changes the six sectors it changes in a real one", async () => {
	assert.deepEqual(SECTORS.map((a) => a.toString(16)), ["3000", "47000", "4a000", "51000", "5e000", "5f000"]);
	assert.deepEqual(await checkBackup(STOCK, apps), { whole: true, app: "stock" });
	assert.deepEqual(await checkBackup(KISS, apps), { whole: true, app: "kiss" });
});

test("KISS and back to stock: every byte, and the module starts the new firmware", async () => {
	const r = radio(), phases = new Set();
	for (const [from, to, version] of [[STOCK, KISS, "ET25_BFDZ_V4K01"], [KISS, STOCK, "ET25_BFDZ_V1004"]]) {
		const t = await start(r);
		await writeFlash(t, from, to, { progress: (p) => phases.add(p) });
		await leaveWriter(t);
		assert.equal(await moduleVersion(t), version);
		assert.equal(await finish(t), true);
		assert.ok(equal(r.module.flash, to));
	}
	assert.deepEqual([...phases], ["compare", "send", "write", "check", "final"]);
	assert.equal(r.module.writes, 2);
});

test("a write cut short in any sector: found again, and finished or taken back", async () => {
	await Promise.all(SECTORS.flatMap((_, cut) => [KISS, STOCK].map(async (goal) => {
		const r = radio({ cut }), t = await start(r);
		await assert.rejects(writeFlash(t, STOCK, KISS), code("broken"), `cut ${cut}`);
		assert.ok(!(await checkBackup(r.module.flash, apps)).whole, "no application that looks whole");
		// as after a reload of the page: the old tunnel still open, the module silent to AT commands
		const again = await Tunnel.open(r);
		assert.equal(await moduleVersion(again, 1), null);
		assert.equal(await findWriter(again), true);
		await writeFlash(again, goal === KISS ? STOCK : KISS, goal, { resume: true });
		await leaveWriter(again);
		assert.equal(await moduleVersion(again), goal === KISS ? "ET25_BFDZ_V4K01" : "ET25_BFDZ_V1004");
		assert.ok(equal(r.module.flash, goal), `cut ${cut}`);
	})));
});

test("a second cut while finishing the first", async () => {
	const r = radio({ cut: 2 }), t = await start(r);
	await assert.rejects(writeFlash(t, STOCK, KISS), code("broken"));
	r.module.cut = 4;
	await assert.rejects(writeFlash(t, STOCK, KISS, { resume: true }), code("broken"));
	await writeFlash(t, STOCK, KISS, { resume: true });
	assert.ok(equal(r.module.flash.subarray(0, APP_AREA.end), KISS.subarray(0, APP_AREA.end)));
});

test("a backup of another module is refused, and nothing is written", async () => {
	const other = STOCK.slice();
	other[0x20000] ^= 1;
	const r = radio({ flash: other }), t = await start(r);
	await assert.rejects(writeFlash(t, STOCK, KISS), code("mismatch"));
	assert.equal(r.module.writes, 0);
	await assert.rejects(writeFlash(t, STOCK, KISS, { resume: true }), code("mismatch"));
	assert.equal(r.module.writes, 0);
	await leaveWriter(t);
	assert.equal(await moduleVersion(t), "ET25_BFDZ_V1004");
});

test("a module that holds the new image already isn't written again", async () => {
	const r = radio({ flash: KISS.slice() });
	await writeFlash(await start(r), STOCK, KISS);
	assert.equal(r.module.writes, 0);
});

test("damaged and lost data both ways: the module still ends up right", async () => {
	let n = 0;
	const r = radio({ harm: (b) => {
		if (r.module?.state !== "program") return b;
		n++;
		if (n % 60 === 9) b[b.length >> 1] ^= 4;
		if (n % 60 === 41) return new Uint8Array(0);
		return b;
	} });
	await writeFlash(await start(r), STOCK, KISS);
	assert.ok(equal(r.module.flash.subarray(0, APP_AREA.end), KISS.subarray(0, APP_AREA.end)));
});

test("a write whose request is lost isn't taken for one that was cut", { timeout: 60000 }, async () => {
	const r = radio();
	const t = await start(r), send = t.send.bind(t);
	t.send = (d) => (d.length === 10 && d[1] === 0x57 ? Promise.resolve() : send(d));
	await assert.rejects(writeFlash(t, STOCK, KISS), code("not_written"));
	assert.equal(r.module.writes, 0);
});

test("a write whose answer is lost is checked and found right", { timeout: 60000 }, async () => {
	const r = radio({ harm: (b, toHost) => (toHost && b[0] === 0xA5 && b[1] === 0x57 ? new Uint8Array(0) : b) });
	await writeFlash(await start(r), STOCK, KISS);
	assert.equal(r.module.writes, 1);
});

test("the cable pulled out during the write: the module finishes by itself", async () => {
	const r = radio({ sectorMs: 20 }), t = await start(r);
	setTimeout(function pull() { if (r.module.busy) r.lost = true; else setTimeout(pull, 1); }, 1);
	await assert.rejects(writeFlash(t, STOCK, KISS), code("broken"));
	while (r.module.busy) await new Promise((f) => { setTimeout(f, 5); });
	assert.ok(equal(r.module.flash.subarray(0, APP_AREA.end), KISS.subarray(0, APP_AREA.end)));
});

test("a change outside the application area never reaches the module", async () => {
	const r = radio(), t = await start(r), bad = KISS.slice();
	bad[0x6D000] ^= 1;
	await assert.rejects(writeFlash(t, STOCK, bad), (e) => e.code === "outside");
	await assert.rejects(writeFlash(t, STOCK, noise(FLASH_SIZE, 2)), (e) => ["outside", "too_many"].includes(e.code));
	assert.equal(r.module.writes, 0);
});
