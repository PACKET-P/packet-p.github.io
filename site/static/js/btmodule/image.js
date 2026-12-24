// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The flash image of a JieLi BR23 Bluetooth module (512 KiB), as a backup holds it: its application taken out, and a
// changed one put back. The application area is encrypted with a 16-bit key of the chip's, and its two directory
// entries carry CRCs. Works on bytes only: no module, no page. Ported from dm36-jieli-bt-tools' patch_fw.py.

import { equal, u16le, u32le } from "../flasher/bytes.js";
import { crc16 as crc } from "../flasher/link.js";

export const FLASH_SIZE = 0x80000, SECTOR = 0x1000;
// The application area, the only part that is ever written: not the boot loader, the settings, the pairings or the keys
export const APP_AREA = { start: 0x3000, end: 0x6C000 };
// The module's store for one write (loader/write.S)
export const MAX_SECTORS = 16;
const HEAD = APP_AREA.start, ENTRY = 32, APP_ENTRY = HEAD + ENTRY;

// code, for the page's text: "size", "image" (not a module's flash, or a damaged one), "app_size", "outside", "same",
// "too_many"; from kiss.js also "app", "has_kiss", "unknown_app" and "patch"
export class ImageError extends Error {
	constructor(code, message) {
		super(message);
		this.name = "ImageError";
		this.code = code;
	}
}

// CRC-16 with polynomial 1021 from 0, as the image and the module's loader use it
export const crc16 = (data) => crc(data, 0);

// En- and decrypts in place (the same operation): a fresh keystream for every 32 bytes from HEAD
function crypt(buf, start, end, key) {
	for (let o = start; o < end; o += ENTRY) {
		let k = (key ^ ((o - HEAD) >> 2)) & 0xFFFF;
		for (let i = o; i < Math.min(o + ENTRY, end); i++) {
			buf[i] ^= k & 0xFF;
			k = (k & 0x8000 ? (k << 1) ^ 0x1021 : k << 1) & 0xFFFF;
		}
	}
}

const nameIs = (buf, o, name) => {
	for (let i = 0; i <= name.length; i++) if (buf[o + 16 + i] !== (name.charCodeAt(i) || 0)) return false;
	return true;
};

// A directory entry: its CRC, the CRC of its data, offset, size, 4 bytes, the name in 16
function entry(buf, o, name) {
	if (crc16(buf.subarray(o + 2, o + ENTRY)) !== u16le(buf, o) || !nameIs(buf, o, name)) {
		throw new ImageError("image", `no valid ${name} entry`);
	}
	return { dataCrc: u16le(buf, o + 2), offset: u32le(buf, o + 4), size: u32le(buf, o + 8) };
}

function findKey(flash) {
	for (let key = 0; key < 0x10000; key++) {
		const h = flash.slice(HEAD, HEAD + ENTRY);
		let k = key;
		for (let i = 0; i < ENTRY; i++) {
			h[i] ^= k & 0xFF;
			k = (k & 0x8000 ? (k << 1) ^ 0x1021 : k << 1) & 0xFFFF;
		}
		if (nameIs(h, 0, "app_area_head")) return key;
	}
	throw new ImageError("image", "no application area found");
}

// The decrypted image with every CRC checked: {plain, key, end, appStart, appSize}
function open(flash) {
	if (flash.length !== FLASH_SIZE) throw new ImageError("size", `${flash.length} bytes, not ${FLASH_SIZE}`);
	const key = findKey(flash), plain = flash.slice();
	crypt(plain, HEAD, HEAD + ENTRY, key);
	const area = entry(plain, HEAD, "app_area_head"), end = HEAD + area.size;
	if (area.size < 2 * ENTRY || end > APP_AREA.end) throw new ImageError("image", "application area size");
	crypt(plain, HEAD + ENTRY, end, key);
	const app = entry(plain, APP_ENTRY, "app.bin"), appStart = HEAD + app.offset;
	if (app.offset < 2 * ENTRY || appStart + app.size > end) throw new ImageError("image", "application size");
	if (crc16(plain.subarray(HEAD + ENTRY, end)) !== area.dataCrc) throw new ImageError("image", "application area CRC");
	if (crc16(plain.subarray(appStart, appStart + app.size)) !== app.dataCrc) throw new ImageError("image", "application CRC");
	return { plain, key, end, appStart, appSize: app.size };
}

// The application in a flash image. Throws an ImageError when the image isn't whole
export function extractApp(flash) {
	const { plain, appStart, appSize } = open(flash);
	return plain.slice(appStart, appStart + appSize);
}

// A new flash image: flash with app in place of its application, which must keep its size. Everything outside the
// application area stays as it is
export function replaceApp(flash, app) {
	const { plain, key, end, appStart, appSize } = open(flash);
	if (app.length !== appSize) throw new ImageError("app_size", `the application is ${app.length} bytes, not ${appSize}`);
	plain.set(app, appStart);
	const seal = (o, from, to) => {
		const put = (at, c) => { plain[at] = c & 0xFF; plain[at + 1] = c >> 8; };
		put(o + 2, crc16(plain.subarray(from, to)));
		put(o, crc16(plain.subarray(o + 2, o + ENTRY)));
	};
	// the inner entry first: the outer one's CRC covers it
	seal(APP_ENTRY, appStart, appStart + appSize);
	seal(HEAD, HEAD + ENTRY, end);
	crypt(plain, HEAD, end, key);
	return plain;
}

// The addresses of the sectors a write from base to next changes, in order. Throws when that isn't a write the module
// may be given
export function changedSectors(base, next) {
	if (base.length !== FLASH_SIZE || next.length !== FLASH_SIZE) throw new ImageError("size", "both images must be whole");
	const out = [];
	for (let a = 0; a < FLASH_SIZE; a += SECTOR) {
		if (equal(base.subarray(a, a + SECTOR), next.subarray(a, a + SECTOR))) continue;
		if (a < APP_AREA.start || a >= APP_AREA.end) throw new ImageError("outside", `a change outside the application area, at ${a.toString(16)}`);
		out.push(a);
	}
	if (!out.length) throw new ImageError("same", "nothing to change");
	if (out.length > MAX_SECTORS) throw new ImageError("too_many", `${out.length} sectors to change, more than ${MAX_SECTORS}`);
	// the area's header is written last, so a write cut short never leaves an application that looks whole
	if (out[0] !== HEAD) throw new ImageError("image", "the application changed but its header didn't");
	return out;
}
