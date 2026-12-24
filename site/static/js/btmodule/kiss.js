// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The BLE KISS patch for the application of Baofeng's ET25SE Bluetooth module, firmware ET25_BFDZ_V1004: the open BLE
// KISS API service next to the stock ones, in place of a vendor service nothing uses. Its data goes where the stock
// serial service's goes, so the radio needs no change. The stock application is known by its SHA-256; none of it is
// here. Ported from dm36-jieli-bt-tools' ble_kiss_patch.py; the code bytes are assembled from its ble_kiss.S.

import { concat, fromHex, sha256, u16le } from "../flasher/bytes.js";
import { ImageError, extractApp, replaceApp } from "./image.js";

// What the module's applications hash to, and the version each answers AT+VER? with. The functions below take another
// table for the simulated module, whose application is made up
export const APPS = {
	stock: { version: "ET25_BFDZ_V1004", sha256: "14a4c29c274f3d862a19deb4a0847404ac4f0c7ff5b8694ddd64c5fbe2a88a62" },
	kiss: { version: "ET25_BFDZ_V4K01", sha256: "896950eccb2b929f9880d75c60a09bae28aea00b0ae415621dc772b2ae874afc" },
};

const BASE = 0x1E00100;		// where the application runs
export const APP_SIZE = 407148;
export const VERSION_AT = 0x1E5BF62 - BASE;	// the last five characters of the version
// The GATT table: records of u16 length (its own included), flags, handle and the rest; a zero length ends it. The new
// table is shorter, and the patch's code goes right behind it, where the calls below expect it
export const TABLE = { at: 0x1E5C9E0 - BASE, size: 418, newSize: 0x1E5CB16 - 0x1E5C9E0 };
const hex = (s) => fromHex(s.replace(/ /g, ""));
const CODE = [
	[BASE + VERSION_AT, "56 34 4b 30 31"],		// AT+VER? answers V4K01: V1004 with KISS patch 01
	[0x1E44DDE, "6016 c1ff42cbe501 1098 1207 8207 4021 52ee7c08 6316" + "0000".repeat(6)],	// advert: copy 25 bytes to RAM
	[0x1E44E04, "4239"],			// advert length 7 -> 25
	[0x1E47314, "21"],			// write to handle 0F (CCC): as handle 07
	[0x1E47316, "2f"],			// write to handle 11: as handle 09 (ffe3)
	[0x1E4736C, "80eaddab"],		// set a CCC: call one_ccc
	[0x1E47372, "21160000"],		// stock bug: the length of a write was cut to 8 bits
	[0x1E4E526, "80eaf672"],		// notify handle: call pick_handle
];
// ble_kiss.S's pick_handle and one_ccc, then the advert's first 9 bytes; the service's UUID follows
const STUBS = hex("1004 402f bdea52ed 4ee00600 0042 4ee00e00 0004"
	+ "7404 1416 4028 5819 4120 bdea5fed 5016 4116 3404 fdea5aed"
	+ "02010603033faf1107");

// The BLE KISS API's UUIDs, in the order they go over the air. 1: the service, 2: write (app to radio), 3: notify
export const kissUuid = (n) => hex(n.toString(16).padStart(8, "0") + "ba2a46c9ae4901b0961f68bb").reverse();

export function gattRecords(app) {
	const out = new Map(), end = TABLE.at + TABLE.size;
	let o = TABLE.at;
	for (;;) {
		const n = u16le(app, o);
		if (!n) break;
		if (n < 6 || o + n + 2 > end) throw new ImageError("app", "unexpected GATT table");
		out.set(u16le(app, o + 4), app.slice(o, o + n));
		o += n;
	}
	if (o + 2 !== end) throw new ImageError("app", "unexpected GATT table");
	return out;
}

// The patch itself, on an application of the right shape. patchApp is the one to call: it checks what it is given
export function applyKiss(app) {
	if (app.length !== APP_SIZE) throw new ImageError("app", "unexpected application size");
	const r = gattRecords(app), out = app.slice(), WRITE = 0x08;
	const rec = (h, size) => {
		const b = r.get(h);
		if (!b || b.length < size) throw new ImageError("app", "unexpected GATT table");
		return b;
	};
	rec(0x0C, 24).set(kissUuid(1), 8);			// service
	rec(0x0D, 27).set(kissUuid(3), 11);			// notify, module to app
	rec(0x0E, 22).set(kissUuid(3), 6);
	rec(0x10, 27).set(kissUuid(2), 11);			// write, app to module
	rec(0x11, 22).set(kissUuid(2), 6);
	r.get(0x10)[8] |= WRITE;
	r.get(0x11)[2] |= WRITE;
	const kept = [...r.keys()].filter((h) => h < 0x12 || h > 0x16).sort((a, b) => a - b).map((h) => r.get(h));
	const table = concat(...kept, new Uint8Array(2));
	const block = concat(table, STUBS, kissUuid(1));
	if (table.length !== TABLE.newSize || block.length > TABLE.size) throw new ImageError("app", "unexpected GATT table");
	out.fill(0, TABLE.at, TABLE.at + TABLE.size);
	out.set(block, TABLE.at);
	for (const [at, bytes] of CODE) out.set(hex(bytes), at - BASE);
	return out;
}

// "stock", "kiss" or null for an application this page doesn't know
export async function identifyApp(app, apps = APPS) {
	const h = await sha256(app);
	return Object.keys(apps).find((k) => apps[k].sha256 === h) || null;
}

// The flash image with KISS, from a backup of the same module with the stock firmware. Refuses anything but exactly
// the application the patch was made for, and gives out only exactly the one that was tested
export async function addKiss(flash, apps = APPS) {
	const app = extractApp(flash), is = await identifyApp(app, apps);
	if (is === "kiss") throw new ImageError("has_kiss", "the image has KISS already");
	if (is !== "stock") throw new ImageError("unknown_app", "not the application the patch is for");
	const patched = applyKiss(app);
	if (await identifyApp(patched, apps) !== "kiss") throw new ImageError("patch", "the patch didn't give the tested application");
	const out = replaceApp(flash, patched);
	if (await identifyApp(extractApp(out), apps) !== "kiss") throw new ImageError("patch", "the new image doesn't read back");
	return out;
}
