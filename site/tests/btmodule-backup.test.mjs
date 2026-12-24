// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The Bluetooth module page's backup over the cable (static/js/btmodule/tunnel.js, module.js) against the simulated
// radio and module (fake.js), on a good line and a bad one.

import { test } from "node:test";
import assert from "node:assert/strict";

import { FakeRadio, makeFlash, noise } from "../static/js/btmodule/fake.js";
import { backupLoader } from "../static/js/btmodule/loaders.js";
import { checkBackup, finish, knownVersion, moduleVersion, readFlash } from "../static/js/btmodule/module.js";
import { ModuleError, Tunnel } from "../static/js/btmodule/tunnel.js";
import { equal } from "../static/js/flasher/bytes.js";

const loader = await backupLoader();
const FLASH = makeFlash(noise(30000, 1));
FLASH.fill(0xFF, 0x7A000, 0x7C000);
const radio = (o = {}) => new FakeRadio({ flash: FLASH.slice(), version: "ET25_BFDZ_V1004", loader, ...o });
const code = (c) => (e) => e instanceof ModuleError && e.code === c;

test("the version, and the radio back to its debug link afterwards", async () => {
	const r = radio(), t = await Tunnel.open(r);
	assert.equal(await moduleVersion(t), "ET25_BFDZ_V1004");
	assert.equal(knownVersion("ET25_BFDZ_V1004"), "stock");
	assert.equal(knownVersion("ET25_BFDZ_V4K01"), "kiss");
	assert.equal(knownVersion("ET25_BFDZ_V1005"), null);
	assert.equal(await finish(t), true);
	assert.equal(r.tunnel, false);
	await Tunnel.open(r);
});

test("a whole backup equals the flash, without the update's own traces, and the module runs again", async () => {
	const r = radio(), t = await Tunnel.open(r), seen = [];
	const flash = await readFlash(t, loader, (done, all) => seen.push(done / all));
	assert.ok(equal(flash, FLASH));
	assert.equal(seen.length, 256);
	assert.equal(seen.at(-1), 1);
	assert.equal(await finish(t), true);
	assert.equal(r.module.state, "app");
	assert.deepEqual(await checkBackup(flash), { whole: true, app: null });
	const bad = flash.slice();
	bad[0x4000] ^= 1;
	assert.equal((await checkBackup(bad)).whole, false);
});

test("damaged and lost data: read again, and the backup is still right", async () => {
	let n = 0;
	const r = radio({ harm: (b, toHost) => {
		// only once the program runs: the module's own updater has no second try
		if (r.module?.state !== "program" || !toHost || b.length < 100) return b;
		if (++n % 40 === 7) b[b.length >> 1] ^= 4;
		if (n % 40 === 19) return b.slice(0, 500);
		if (n % 40 === 31) return new Uint8Array(0);
		return b;
	} });
	const t = await Tunnel.open(r);
	assert.ok(equal(await readFlash(t, loader), FLASH));
	assert.ok(r.module.reads > 256, "some blocks were read twice");
});

test("an answer that comes after its request was given up isn't taken for the next block's", async () => {
	const r = radio(), t = await Tunnel.open(r), toHost = r.toHost.bind(r);
	// every answer takes 10 ms; a few come only after the 556 ms the page waits, around the answers that follow
	const late = new Map([562, 566, 570, 574, 578, 582].map((ms, i) => [5 + i * 9, ms]));
	let n = 0;
	r.toHost = (b) => setTimeout(() => toHost(b), (r.module.state === "program" && b.length > 2000 && late.get(++n)) || 10);
	assert.ok(equal(await readFlash(t, loader), FLASH));
	assert.ok(n >= 256 + late.size);
});

test("a module that answers late", async () => {
	const r = radio({ delay: 3 }), t = await Tunnel.open(r);
	assert.ok(equal(await readFlash(t, loader), FLASH));
});

test("the tunnel of a job that failed is taken over", async () => {
	const r = radio();
	await Tunnel.open(r);
	const t = await Tunnel.open(r);
	assert.equal(await moduleVersion(t), "ET25_BFDZ_V1004");
});

test("refused, unanswered and unsuitable: each its own error, and nothing hangs", async () => {
	await assert.rejects(Tunnel.open(radio({ bluetooth: false })), (e) => code("refused")(e) && e.status === 4);
	await assert.rejects(Tunnel.open(radio({ tunnel: false })), (e) => code("refused")(e) && e.status === 1);
	await assert.rejects(Tunnel.open(radio({ busy: 9 })), (e) => code("refused")(e) && e.status === 3);
	await (await Tunnel.open(radio({ busy: 2 }))).end();
	await assert.rejects(Tunnel.open(radio({ harm: () => new Uint8Array(0) })), code("no_answer"));
	await assert.rejects(readFlash(await Tunnel.open(radio({ updater: false })), loader), code("upgrade"));
	const other = radio({ boot: 0x12345678 }), t = await Tunnel.open(other);
	await assert.rejects(readFlash(t, loader), code("module_other"));
	assert.equal(other.module.state, "app", "its firmware runs again");
	assert.equal(other.module.reads, 0);
	// a program that doesn't start: the tunnel is left to the radio's own time-out
	const dead = radio({ loader: noise(5120, 4) }), d = await Tunnel.open(dead);
	await assert.rejects(readFlash(d, loader), code("transfer"));
	assert.equal(await finish(d), false);
	assert.equal(dead.tunnel, true);
});

test("the cable pulled out at any step ends in an error", async () => {
	const lost = (e) => e?.name === "NetworkError" || e instanceof ModuleError;
	const steps = [1, 2, 3, 5, 6, 8, 12, 20, 100];
	await Promise.all(steps.map(async (at) => {
		let n = 0;
		const r = radio({ harm: (b, toHost) => (!toHost && ++n >= at ? null : b) });
		await assert.rejects(async () => readFlash(await Tunnel.open(r), loader), lost, `at write ${at}`);
	}));
});

test("an escape byte for the module arrives as it is", async () => {
	const r = radio(), t = await Tunnel.open(r), got = [];
	r.module.hear = (b) => got.push(...b);
	await t.send(new Uint8Array([0x10, 0x51, 1, 0x10, 0x10]));
	assert.deepEqual(got, [0x10, 0x51, 1, 0x10, 0x10]);
	assert.equal(r.tunnel, true);
});
