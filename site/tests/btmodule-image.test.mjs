// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The Bluetooth module page's file work (static/js/btmodule/image.js, kiss.js) on a made-up flash image: nothing of a
// real module's firmware is here. With BTMODULE_STOCK and BTMODULE_KISS naming a stock backup and the Python tools'
// patched image of it (never committed), also byte for byte against those.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { APP_AREA, FLASH_SIZE, ImageError, SECTOR, changedSectors, crc16, extractApp, replaceApp } from "../static/js/btmodule/image.js";
import { APP_SIZE, TABLE, addKiss, applyKiss, gattRecords, identifyApp, kissUuid } from "../static/js/btmodule/kiss.js";
import { APP_AT, makeApp, makeFlash, noise } from "../static/js/btmodule/fake.js";
import { equal, toHex } from "../static/js/flasher/bytes.js";

const HEAD = APP_AREA.start, KEY = 0xB00C;
const code = (c) => (e) => e instanceof ImageError && e.code === c;

test("crc16 is CRC-16/XMODEM", () => {
	assert.equal(crc16(new TextEncoder().encode("123456789")), 0x31C3);
});

test("an application comes out of the image, and goes back in unchanged", () => {
	const app = noise(5000, 1);
	for (const key of [0, 1, KEY, 0xFFFF]) {
		const flash = makeFlash(app, key);
		assert.ok(equal(extractApp(flash), app), `key ${key}`);
		assert.ok(equal(replaceApp(flash, app), flash), `key ${key}`);
	}
});

test("a changed application: whole image valid, nothing outside the area touched, the header among the sectors", () => {
	const app = noise(20000, 1), flash = makeFlash(app), before = flash.slice(), next = app.slice();
	next[9000] ^= 1;
	const out = replaceApp(flash, next);
	assert.ok(equal(extractApp(out), next));
	assert.ok(equal(flash, before), "the backup itself is left alone");
	const area = HEAD + APP_AT + app.length + 40;
	assert.ok(equal(out.subarray(0, HEAD), flash.subarray(0, HEAD)) && equal(out.subarray(area), flash.subarray(area)));
	assert.deepEqual(changedSectors(flash, out), [HEAD, HEAD + Math.floor((APP_AT + 9000) / SECTOR) * SECTOR]);
});

test("a damaged or wrong image is refused", () => {
	const app = noise(5000, 1), flash = makeFlash(app);
	for (const at of [HEAD, HEAD + 5, HEAD + 40, HEAD + APP_AT + 777, HEAD + APP_AT + app.length + 3]) {
		const bad = flash.slice();
		bad[at] ^= 0x10;
		assert.throws(() => extractApp(bad), code("image"), `damaged at ${at.toString(16)}`);
	}
	assert.throws(() => extractApp(flash.subarray(1)), code("size"));
	assert.throws(() => extractApp(new Uint8Array(FLASH_SIZE).fill(0xFF)), code("image"));
	assert.throws(() => replaceApp(flash, app.subarray(1)), code("app_size"));
});

test("sectors that may not be written are refused", () => {
	const base = noise(FLASH_SIZE, 5);
	const changed = (...at) => { const n = base.slice(); for (const a of at) n[a] ^= 1; return n; };
	assert.throws(() => changedSectors(base, base), code("same"));
	for (const a of [0, HEAD - 1, APP_AREA.end, FLASH_SIZE - 1]) {
		assert.throws(() => changedSectors(base, changed(HEAD, a)), code("outside"), a.toString(16));
	}
	assert.throws(() => changedSectors(base, changed(HEAD + SECTOR)), code("image"));
	const many = Array.from({ length: 17 }, (_, i) => HEAD + i * SECTOR);
	assert.throws(() => changedSectors(base, changed(...many)), code("too_many"));
	assert.equal(changedSectors(base, changed(...many.slice(1), HEAD).fill(base[many[16]], many[16], many[16] + 1)).length, 16);
	assert.throws(() => changedSectors(base, base.subarray(1)), code("size"));
});

test("the KISS UUIDs are the BLE KISS API's, last byte first", () => {
	assert.equal(toHex(kissUuid(1).reverse()), "00000001ba2a46c9ae4901b0961f68bb");
	assert.equal(toHex(kissUuid(3).reverse()), "00000003ba2a46c9ae4901b0961f68bb");
});

test("the patch puts the KISS service in the table and keeps the others", () => {
	const app = makeApp(), before = app.slice(), stock = gattRecords(app), out = applyKiss(app);
	assert.ok(equal(app, before), "the application given is left alone");
	assert.equal(out.length, APP_SIZE);
	const records = [];
	let o = TABLE.at;
	for (let n; (n = out[o] | (out[o + 1] << 8)); o += n) records.push(out.slice(o, o + n));
	assert.equal(o + 2 - TABLE.at, TABLE.newSize);
	assert.deepEqual(records.map((r) => r[4]), Array.from({ length: 0x11 }, (_, i) => i + 1));
	for (const r of records.slice(0, 11)) assert.ok(equal(r, stock.get(r[4])), `handle ${r[4]}`);
	assert.ok(equal(records[0x0B].subarray(8, 24), kissUuid(1)));
	assert.ok(equal(records[0x0C].subarray(11, 27), kissUuid(3)) && equal(records[0x0D].subarray(6, 22), kissUuid(3)));
	assert.ok(equal(records[0x0F].subarray(11, 27), kissUuid(2)) && equal(records[0x10].subarray(6, 22), kissUuid(2)));
	assert.ok(records[0x0F][8] & 8 && records[0x10][2] & 8, "writable");
	assert.ok(equal(out.subarray(TABLE.at + TABLE.size), app.subarray(TABLE.at + TABLE.size)), "nothing behind the table changes");
});

test("an application the patch wasn't made for is refused", async () => {
	assert.throws(() => applyKiss(noise(APP_SIZE - 1, 1)), code("app"));
	assert.throws(() => applyKiss(noise(APP_SIZE, 1)), code("app"));
	// the right shape, but not the stock application
	const app = makeApp();
	assert.equal(await identifyApp(app), null);
	await assert.rejects(addKiss(makeFlash(app)), code("unknown_app"));
});

const { BTMODULE_STOCK: STOCK, BTMODULE_KISS: KISS } = process.env;
test("a real backup: the same image as the Python tools make", { skip: !(STOCK && KISS) && "no BTMODULE_STOCK and BTMODULE_KISS" }, async () => {
	const stock = new Uint8Array(readFileSync(STOCK)), kiss = new Uint8Array(readFileSync(KISS));
	assert.equal(await identifyApp(extractApp(stock)), "stock");
	assert.equal(await identifyApp(extractApp(kiss)), "kiss");
	const out = await addKiss(stock);
	assert.ok(equal(out, kiss), "byte for byte");
	assert.deepEqual(changedSectors(stock, out).map((a) => a.toString(16)), ["3000", "47000", "4a000", "51000", "5e000", "5f000"]);
	assert.deepEqual(changedSectors(out, stock), changedSectors(stock, out));
	await assert.rejects(addKiss(kiss), code("has_kiss"));
});
