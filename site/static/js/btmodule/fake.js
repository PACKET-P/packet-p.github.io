// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// A simulated DM-36 with PACKET/P and its Bluetooth module, for the page's practice mode and the tests: the debug link's
// VERSION and tunnel, the module's AT commands and updater, and our two programs, over a stream like SerialStream.
// Written from the protocols, apart from module.js. No real firmware: the flash image is made up.

import { concat, equal, le32, sha256, u16le, u32le } from "../flasher/bytes.js";
import { frame, parseFrames } from "../flasher/link.js";
import { APP_AREA, FLASH_SIZE, SECTOR, crc16 } from "./image.js";
import { APPS, APP_SIZE, TABLE, VERSION_AT, applyKiss } from "./kiss.js";

const ascii = (s) => new TextEncoder().encode(s);
const u16 = (n) => new Uint8Array([n & 0xFF, n >> 8]);

export function noise(n, seed) {
	const out = new Uint8Array(n);
	for (let i = 0; i < n; i++) out[i] = (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7FFFFFFF) >> 16;
	return out;
}

// The keystream a byte at a time, so image.js and this can't share a mistake
function keystream(at, key) {
	let k = (key ^ (Math.floor(at / 32) * 8)) & 0xFFFF;
	for (let i = 0; i < at % 32; i++) k = ((k << 1) ^ (k >> 15 ? 0x1021 : 0)) & 0xFFFF;
	return k & 0xFF;
}

export const APP_AT = 0x100, APP_TAIL = 40;
const KEY = 0xB00C;

// An application with a GATT table of the stock one's shape (0x16 records, the last five of them 108 bytes together) and
// its version: what the KISS patch needs to find
export function makeApp() {
	const app = noise(APP_SIZE, 3), v = new DataView(app.buffer);
	const sizes = { 0x0C: 24, 0x0D: 27, 0x0E: 22, 0x0F: 10, 0x10: 27, 0x11: 22, 0x12: 24, 0x13: 27, 0x14: 22, 0x15: 27, 0x16: 8 };
	let o = TABLE.at;
	for (let h = 1; h <= 0x16; h++) {
		const n = sizes[h] || 16;
		v.setUint16(o, n, true);
		v.setUint16(o + 2, 2, true);
		v.setUint16(o + 4, h, true);
		o += n;
	}
	v.setUint16(o, 0, true);
	app.set(ascii("V1004"), VERSION_AT);
	return app;
}

// kiss.js APPS for that application
export const makeApps = async (app) => ({
	stock: { ...APPS.stock, sha256: await sha256(app) },
	kiss: { ...APPS.kiss, sha256: await sha256(applyKiss(app)) },
});

// A flash image with app as its application, encrypted and with its checksums right
export function makeFlash(app, key = KEY) {
	const HEAD = APP_AREA.start, flash = noise(FLASH_SIZE, 7), v = new DataView(flash.buffer), size = APP_AT + app.length + APP_TAIL;
	flash.set(app, HEAD + APP_AT);
	const put = (o, name, from, offset, n) => {
		flash.fill(0, o + 12, o + 32);
		flash.set(ascii(name), o + 16);
		v.setUint32(o + 4, offset, true);
		v.setUint32(o + 8, n, true);
		v.setUint16(o + 2, crc16(flash.subarray(from, from + n - (o === HEAD ? 32 : 0))), true);
		v.setUint16(o, crc16(flash.subarray(o + 2, o + 32)), true);
	};
	put(HEAD + 32, "app.bin", HEAD + APP_AT, APP_AT, app.length);
	put(HEAD, "app_area_head", HEAD + 32, 0, size);
	for (let i = 0; i < size; i++) flash[HEAD + i] ^= keystream(i, key);
	return flash;
}

class FakeModule {
	// writer: the program with write.S's commands, loader the one with backup.S's. version: null to read it from the flash.
	// sectorMs: how long a sector takes to write. cut: the write ends in a reset halfway through that many sectors, once
	constructor(out, { flash, version, loader, writer, boot = 0x97E2047A, updater = true, sectorMs = 0, cut = null }) {
		Object.assign(this, { out, flash, fixedVersion: version, loader, writer, boot, updater, sectorMs, cut });
		Object.assign(this, { state: "app", baud: 115200, rx: new Uint8Array(0), reads: 0, writes: 0, busy: false });
	}

	plain(at, n) { return this.flash.slice(at, at + n).map((b, i) => b ^ keystream(at - APP_AREA.start + i, KEY)); }

	get version() { return this.fixedVersion || `ET25_BFDZ_${String.fromCharCode(...this.plain(APP_AREA.start + APP_AT + VERSION_AT, 5))}`; }

	// Power on, or a reset: the application, or without a valid header of its area the writer, from its update record
	restart() {
		const h = this.plain(APP_AREA.start, 32);
		Object.assign(this, { rx: new Uint8Array(0), busy: false, baud: 115200 });
		if (crc16(h.subarray(2)) === u16le(h, 0)) {
			this.flash.fill(0xFF, 0x7A000, 0x7C000);
			this.state = "app";
			this.out(ascii("\r\n+READY\r\n"));
		} else this.run(true, true);
	}

	run(writes, alone = false) {
		Object.assign(this, { state: "program", canWrite: writes, unfinished: alone, store: new Uint8Array(0x10000 + 128) });
		this.info();
	}

	hear(bytes) {
		this.rx = concat(this.rx, bytes);
		while (!this.busy && this[this.state]());
	}

	skip(n) { this.rx = this.rx.slice(n); return true; }

	// the module's own firmware
	app() {
		const end = this.rx.indexOf(0x0A);
		if (end < 0) return false;
		const line = String.fromCharCode(...this.rx.subarray(0, end)).trim();
		this.skip(end + 1);
		if (line === "AT+VER?") this.out(ascii(`\r\n+VER:${this.version}\r\n`));
		else if (line === "AT+UPGRADE=1" && this.updater) {
			this.out(ascii("\r\nOK\r\n"));
			Object.assign(this, { state: "update", baud: 9600, file: new Uint8Array(0), started: 0, rx: new Uint8Array(0) });
			return false;
		} else this.out(ascii("\r\n+ERR:7\r\n"));
		return true;
	}

	message(data) {
		const b = concat(new Uint8Array([0xAA, 0x55]), u16(data.length), data);
		this.out(concat(b, u16(crc16(b))));
	}

	askBlock() { this.message(concat(new Uint8Array([2]), le32(this.file.length), le32(512))); }

	update() {
		const b = this.rx;
		if (b.length < 6) return false;
		if (b[0] !== 0xAA || b[1] !== 0x55) return this.skip(1);
		const n = u16le(b, 2);
		if (n > 600) return this.skip(2);
		if (b.length < n + 6) return false;
		const d = b.slice(4, 4 + n), good = crc16(b.subarray(0, n + 4)) === u16le(b, n + 4);
		this.skip(n + 6);
		if (!good) return true;
		if (d[0] === 6 && !this.started) this.message(new Uint8Array([1]));
		else if (d[0] === 1) {
			if (!this.started++) this.baud = u32le(d, 1);
			else {
				this.message(d);
				this.askBlock();
			}
		} else if (d[0] === 2 && u32le(d, 1) === this.file.length) {
			this.file = concat(this.file, d.subarray(9));
			if (this.file.length < (this.loader || this.writer).length) this.askBlock();
			else if ([this.loader, this.writer].some((l) => l && equal(this.file, l))) {
				// the update's own traces, which a backup must not keep
				this.flash.fill(0x5A, 0x7A000, 0x7C000);
				this.run(!equal(this.file, this.loader || []));
			} else this.state = "dead";
		}
		return true;
	}

	dead() { return false; }

	answer(cmd, data = new Uint8Array(0)) {
		const b = concat(ascii(cmd), u16(data.length), data);
		this.out(concat(new Uint8Array([0xA5]), b, u16(crc16(b))));
	}

	info() { this.answer("I", concat(...[this.canWrite ? 0x57334D44 : 0x36334D44, this.boot, 0x20604, 0, 0xF0C, 3].map(le32))); }

	// loader/backup.S and write.S
	program() {
		const b = this.rx;
		if (b.length < 10) return false;
		if (b[0] !== 0x5A || crc16(b.subarray(1, 8)) !== u16le(b, 8)) return this.skip(1);
		const cmd = String.fromCharCode(b[1]), a = u32le(b, 2), n = u16le(b, 6);
		if (cmd === "S" && this.canWrite && b.length < 12 + n) return false;
		this.skip(10);
		if (this.canWrite && "CSW".includes(cmd)) return this.writerCommand(cmd, a, n);
		if (cmd === "I") this.info();
		else if (cmd === "R" && n && n <= 2048 && a + n <= this.flash.length) {
			this.reads++;
			this.answer("R", this.flash.subarray(a, a + n));
		} else if (cmd === "Q") {
			this.answer("Q");
			this.leave();
		} else this.answer("!");
		return true;
	}

	writerCommand(cmd, a, n) {
		if (cmd === "C") this.answer("C", u16(crc16(this.flash.subarray(a, a + n))));
		else if (cmd === "S") {
			const d = this.rx.slice(0, n), good = crc16(d) === u16le(this.rx, n);
			this.skip(n + 2);
			if (!good) return true;
			this.store.set(d, a);
			this.answer("S");
		} else this.write(a, n);
		return true;
	}

	async write(tableCrc, n) {
		const t = this.store.slice(0x10000, 0x10000 + 8 * n), HEAD = APP_AREA.start;
		const list = Array.from({ length: n }, (_, i) => ({ at: u32le(t, 8 * i), crc: u32le(t, 8 * i + 4), data: this.store.slice(i * SECTOR, (i + 1) * SECTOR) }));
		if (!n || n > 16 || crc16(t) !== tableCrc || list.some((e, i) => e.at % SECTOR || e.at < HEAD || e.at >= APP_AREA.end
			|| crc16(e.data) !== e.crc || (e.at === HEAD) !== (i === n - 1))) return this.answer("!");
		this.busy = true;
		this.writes++;
		this.flash.fill(0, HEAD, HEAD + 32);
		for (const [i, e] of list.entries()) {
			if (this.sectorMs) await new Promise((r) => { setTimeout(r, this.sectorMs); });
			if (this.cut === i) {
				this.cut = null;
				this.flash.fill(0xFF, e.at, e.at + SECTOR);
				this.flash.set(e.data.subarray(SECTOR / 2), e.at + SECTOR / 2);
				return this.restart();
			}
			this.flash.set(e.data, e.at);
		}
		Object.assign(this, { busy: false, unfinished: false });
		this.answer("W", le32(0));
		this.hear(new Uint8Array(0));
	}

	leave() { this.restart(); }
}

// options: flash, version, loader (the program it accepts), bluetooth (false: off in Settings), tunnel (false: a
// firmware without it), board, busy (so many requests answered with busy); harm(bytes, toHost): the bytes that get through, or null for a cable pulled out; delay ms
export class FakeRadio {
	constructor({ flash, version = null, loader, bluetooth = true, tunnel = true, board = "Baofeng DM-36", busy = 0, harm = (b) => b, delay = 0, ...module }) {
		Object.assign(this, { bluetooth, hasTunnel: tunnel, board, busy, harm, delay, tunnel: false, baud: 115200, buf: new Uint8Array(0), line: new Uint8Array(0), lost: false, closed: false });
		this.module = new FakeModule((b) => this.fromModule(b), { flash, version, loader, ...module });
	}

	// as SerialStream
	clear() { this.buf = new Uint8Array(0); }
	take(n) { const out = this.buf.slice(0, n); this.buf = this.buf.slice(n); return out; }
	async close() { this.closed = true; }
	async write(data) {
		if (this.lost) throw new DOMException("The device has been lost.", "NetworkError");
		const b = this.harm(data.slice(), false);
		if (!b) { this.lost = true; return; }
		if (this.delay) await new Promise((r) => { setTimeout(r, this.delay); });
		this.hear(b);
	}

	toHost(bytes) {
		const b = this.lost ? null : this.harm(bytes.slice(), true);
		if (b) this.buf = concat(this.buf, b);
		else this.lost = true;
	}

	fromModule(bytes) {
		if (this.tunnel) this.toHost(this.module.baud === this.baud || this.module.state !== "update" ? bytes : noise(bytes.length, 9));
	}

	toModule(bytes) {
		if (bytes.length) this.module.hear(this.module.baud === this.baud ? new Uint8Array(bytes) : noise(bytes.length, 5));
	}

	hear(bytes) {
		this.line = concat(this.line, bytes);
		if (!this.tunnel) {
			for (const f of parseFrames(this.line)) {
				this.line = new Uint8Array(0);
				this.command(f);
			}
			return;
		}
		const plain = [], b = this.line;
		let i = 0;
		for (; i < b.length && this.tunnel; i++) {
			if (b[i] !== 0x10) { plain.push(b[i]); continue; }
			const op = b[i + 1];
			if (op === undefined || (op === 0x42 && i + 5 >= b.length) || (op === 0x50 && i + 2 >= b.length)) break;
			i++;
			if (op === 0x10) { plain.push(0x10); continue; }
			this.toModule(plain.splice(0));
			if (op === 0x42) { this.baud = u32le(b, i + 1); i += 4; }
			if (op === 0x50) i++;
			if (op === 0x51) { this.tunnel = false; this.baud = 115200; }
		}
		this.line = b.slice(i);
		this.toModule(plain);
	}

	command({ cmd, seq, payload }) {
		const answer = (status, data = new Uint8Array(0)) => this.toHost(frame(cmd | 0x80, seq, concat(new Uint8Array([status]), data)));
		if (cmd === 0x02) answer(0, ascii(`proto=1\nproduct=packetp\nboard=${this.board}\n`));
		else if (cmd === 0x2A && this.hasTunnel) {
			if (payload.length !== 1 || payload[0] !== 2) answer(2);
			else if (!this.bluetooth) answer(4);
			else if (this.busy > 0) { this.busy--; answer(3); }
			else {
				answer(0);
				this.tunnel = true;
			}
		} else answer(1);
	}
}
