// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The DM-36's Bluetooth module over its UART (tunnel.js): its version, a program of ours given to it through its own
// AT+UPGRADE command, and its whole flash read out by that program. Ported from dm36-jieli-bt-tools' atupdate.py and
// serialbackup.py; the protocols are in that repository's docs/BLUETOOTH-FIRMWARE.md and loader/flash.inc.

import { concat, le32, sleep, u16le, u32le } from "../flasher/bytes.js";
import { note } from "../diag.js";
import { FLASH_SIZE, crc16, extractApp } from "./image.js";
import { APPS, identifyApp } from "./kiss.js";
import { BAUD, ModuleError } from "./tunnel.js";

const ascii = (s) => new TextEncoder().encode(s);
const latin1 = (b) => { let s = ""; for (const c of b) s += String.fromCharCode(c); return s; };
export const u16 = (n) => new Uint8Array([n & 0xFF, n >> 8]);
export const withCrc = (body) => concat(body, u16(crc16(body)));

// ---- the module's own firmware: AT commands

// The answer to an AT command, once it matches; null after ms
async function at(tunnel, command, match, ms = 1000) {
	tunnel.clear();
	await tunnel.send(ascii(`${command}\r\n`));
	return (await tunnel.wait((buf) => latin1(buf).match(match) || undefined, ms)) || null;
}

// The firmware's version ("ET25_BFDZ_V1004"), or null when the module doesn't answer
export async function moduleVersion(tunnel, tries = 3) {
	for (let i = 0; i < tries; i++) {
		const m = await at(tunnel, "AT+VER?", /\+VER:([\w.-]+)\r\n/);
		if (m) return m[1];
	}
	return null;
}

export const knownVersion = (version) => Object.keys(APPS).find((k) => APPS[k].version === version) || null;

// ---- AT+UPGRADE: the module asks for a file, block by block. Frames: AA 55, length, data, CRC

const UPDATE_BAUD = 9600, BLOCK_MAX = 512;
const MSG = { START: 1, READ: 2, END: 3, READY: 6 };

function updateFrame(buf) {
	for (let i = 0; i + 6 <= buf.length; i++) {
		if (buf[i] !== 0xAA || buf[i + 1] !== 0x55) continue;
		const n = u16le(buf, i + 2);
		if (!n || n > 600 || i + n + 6 > buf.length) continue;
		if (crc16(buf.subarray(i, i + n + 4)) === u16le(buf, i + n + 4)) return { data: buf.slice(i + 4, i + 4 + n), end: i + n + 6 };
	}
	return undefined;
}

const sendUpdate = (tunnel, data) => tunnel.send(withCrc(concat(new Uint8Array([0xAA, 0x55]), u16(data.length), data)));

// ---- our program: request 5A, command, address, length, CRC; answer A5, command, length, data, CRC

export const READ_MAX = 2048;

export function loaderFrame(buf) {
	for (let i = 0; i + 6 <= buf.length; i++) {
		if (buf[i] !== 0xA5 || !"IRQCSW!".includes(String.fromCharCode(buf[i + 1]))) continue;
		const n = u16le(buf, i + 2);
		if (n > READ_MAX || i + n + 6 > buf.length) continue;
		if (crc16(buf.subarray(i + 1, i + n + 4)) === u16le(buf, i + n + 4)) {
			return { cmd: String.fromCharCode(buf[i + 1]), data: buf.slice(i + 4, i + 4 + n), end: i + n + 6 };
		}
	}
	return undefined;
}

// Gives the module one of our programs (loaders.js) and returns when it runs, with its information frame
export async function startLoader(tunnel, file) {
	if (!await at(tunnel, "AT+UPGRADE=1", /OK/)) throw new ModuleError("upgrade", "the module did not take AT+UPGRADE");
	await tunnel.baud(UPDATE_BAUD);
	tunnel.clear();
	let ready = false;
	for (let i = 0; i < 20 && !ready; i++) {
		await sleep(100);
		await sendUpdate(tunnel, new Uint8Array([MSG.READY]));
		ready = (await tunnel.wait(updateFrame, 300))?.data[0] === MSG.START;
	}
	if (!ready) throw new ModuleError("upgrade", "the module's updater did not start");
	// the first start command changes the speed, the second starts the update
	const start = concat(new Uint8Array([MSG.START]), le32(BAUD));
	await sendUpdate(tunnel, start);
	await tunnel.baud(BAUD);
	await tunnel.wait(updateFrame, 500);
	await sendUpdate(tunnel, start);
	let blocks = 0;
	for (;;) {
		const m = await tunnel.wait((buf) => {
			const u = updateFrame(buf), l = loaderFrame(buf);
			return l?.cmd === "I" && (!u || l.end < u.end) ? l : u;
		}, 2000);
		if (m?.cmd === "I") {
			note("bluetooth module program runs", `${blocks} blocks sent`);
			return m.data;
		}
		if (!m || m.data[0] === MSG.END) break;
		if (m.data[0] !== MSG.READ || m.data.length !== 9) continue;
		const from = u32le(m.data, 1), n = u32le(m.data, 5);
		if (n > BLOCK_MAX) throw new ModuleError("transfer", `the module asked for ${n} bytes`);
		const block = new Uint8Array(n).fill(0xFF);
		block.set(file.subarray(from, from + n));
		await sendUpdate(tunnel, concat(m.data, block));
		blocks++;
	}
	// its information came damaged, or it never started
	const info = blocks ? await ask(tunnel, "I").catch(() => null) : null;
	if (!info) throw new ModuleError("transfer", `the module's program did not start (${blocks} blocks sent)`);
	return info;
}

// Nothing has come for a while. An answer carries no address: one that comes after its request was given up and sent
// again would pass for the next block's
export async function quiet(tunnel, ms = 250) {
	do tunnel.clear(); while (await tunnel.wait((buf) => buf.length || undefined, ms));
}

export async function ask(tunnel, cmd, address = 0, length = 0) {
	const request = concat(new Uint8Array([0x5A]), withCrc(concat(ascii(cmd), le32(address), u16(length))));
	for (let i = 0; i < 5; i++) {
		if (i) await quiet(tunnel);
		else tunnel.clear();
		await tunnel.send(request);
		const r = await tunnel.wait(loaderFrame, 300 + length / 8);
		if (r?.cmd === "!") throw new ModuleError("read", `the module refused ${cmd} at ${address.toString(16)}`);
		if (r?.cmd !== cmd || (cmd === "R" && r.data.length !== length)) continue;
		if (i) await quiet(tunnel);
		return r.data;
	}
	throw new ModuleError("read", `no answer to ${cmd} at ${address.toString(16)}`);
}

// The boot loader the programs call into: a chip mark and the CRC of its code, the first two words of the information
const BOOT = [0x36334D44, 0x97E2047A];
// The update keeps our program and its record in these two sectors while it runs, and the module's firmware erases them
// afterwards. In a backup they are blank, as they are in normal use: restored, they could start the program again
const UPDATE_SECTORS = [0x7A000, 0x7C000];

// The module's whole flash. progress(bytes done, bytes in all). The module's firmware runs again when this returns; when
// it throws, the program leaves by itself after some 8 s
export async function readFlash(tunnel, file, progress = () => {}) {
	const info = await startLoader(tunnel, file);
	if (info.length < 8 || u32le(info, 0) !== BOOT[0] || u32le(info, 4) !== BOOT[1]) {
		await ask(tunnel, "Q").catch(() => {});
		throw new ModuleError("module_other", "not the boot loader the program was made for");
	}
	const flash = new Uint8Array(FLASH_SIZE);
	for (let a = 0; a < FLASH_SIZE; a += READ_MAX) {
		flash.set(await ask(tunnel, "R", a, READ_MAX), a);
		progress(a + READ_MAX, FLASH_SIZE);
	}
	flash.fill(0xFF, ...UPDATE_SECTORS);
	await ask(tunnel, "Q").catch(() => {});		// the answer can be lost: the module's own firmware shows that it left
	return flash;
}

// What a backup holds: {whole: its checksums are right, app: "stock", "kiss" or null}
export async function checkBackup(flash, apps) {
	try {
		return { whole: true, app: await identifyApp(extractApp(flash), apps) };
	} catch (e) {
		return { whole: false, app: null, error: e };
	}
}

// Ends a job: true when the module's firmware answered and the tunnel is closed. Otherwise the tunnel is left to the
// radio's own 30 s, in which the module finds back to its firmware: closed now, the radio would look for the module and
// could switch it off
export async function finish(tunnel) {
	await tunnel.baud(BAUD);
	if (!await moduleVersion(tunnel, 4)) return false;
	await tunnel.end();
	return true;
}
