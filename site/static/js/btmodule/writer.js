// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// Changes the application in the DM-36 Bluetooth module's flash through our write program (dm36-jieli-bt-tools'
// loader/write.S), and finishes a write that was cut short. All new contents are in the module's RAM, checked, before
// the first erase; from there it needs neither the page nor the cable. The application's header is made invalid first and
// written last, so a module that lost its power halfway starts the write program again by itself, and waits. Ported from
// serialwrite.py.

import { concat, equal, le32, sleep, u16le, u32le } from "../flasher/bytes.js";
import { note } from "../diag.js";
import { APP_AREA, SECTOR, changedSectors, crc16 } from "./image.js";
import { READ_MAX, ask, loaderFrame, quiet, startLoader, u16, withCrc } from "./module.js";
import { ModuleError } from "./tunnel.js";

const MARK = 0x57334D44;	// "DM3W", the first word of the write program's information
const STAGE = 1024, TABLE = 0x10000, WRITE_MS = 20000;
const isWriter = (info) => info.length >= 4 && u32le(info, 0) === MARK;
const part = (image, a) => image.subarray(a, a + SECTOR);

// Whether the module waits in the write program, after a write that was cut short. It answers at once, or a few
// seconds after a reset
export async function findWriter(tunnel, tries = 4) {
	await tunnel.supply(true);
	for (let i = 0; i < tries; i++) {
		const info = await ask(tunnel, "I").catch((e) => { if (e instanceof ModuleError) return null; throw e; });
		if (info) return isWriter(info);
	}
	return false;
}

export async function startWriter(tunnel, file) {
	if (isWriter(await startLoader(tunnel, file))) return;
	await ask(tunnel, "Q").catch(() => {});
	throw new ModuleError("module_other", "not the write program");
}

const sectorCrc = async (tunnel, a) => u16le(await ask(tunnel, "C", a, SECTOR), 0);

// Data into the module's store
async function stage(tunnel, offset, data) {
	const request = concat(new Uint8Array([0x5A]), withCrc(concat(new Uint8Array([0x53]), le32(offset), u16(data.length))), withCrc(data));
	for (let i = 0; i < 6; i++) {
		if (i) await quiet(tunnel);
		else tunnel.clear();
		await tunnel.send(request);
		if ((await tunnel.wait(loaderFrame, 400 + request.length / 5))?.cmd !== "S") continue;
		if (i) await quiet(tunnel);
		return;
	}
	throw new ModuleError("read", "the module doesn't take the data");
}

// Writes the sectors in which next differs from base, the image the module holds now, and checks the result. The write
// program must be running. resume: a write between the two was cut short, so those sectors may hold anything.
// progress(phase, done, all): "compare", "send", "write", "check", "final". Throws "mismatch" or "not_written" with the module
// unchanged, "broken" when it is left without an application
export async function writeFlash(tunnel, base, next, { resume = false, progress = () => {} } = {}) {
	const sectors = changedSectors(base, next), all = APP_AREA.end / SECTOR;
	const compare = async (free, phase) => {
		const todo = [];
		for (let a = 0; a < APP_AREA.end; a += SECTOR) {
			const c = await sectorCrc(tunnel, a), change = sectors.includes(a);
			progress(phase, a / SECTOR + 1, all);
			if (change && c === crc16(part(next, a))) continue;
			if (change) todo.push(a);
			if (!(change && free) && c !== crc16(part(base, a))) throw new ModuleError("mismatch", `the module differs from the backup at ${a.toString(16)}`);
		}
		return todo;
	};
	const broken = (why) => new ModuleError("broken", why);
	const todo = await compare(resume, "compare");
	if (!todo.length) return;

	// the header's sector goes last
	const order = [...sectors.slice(1), sectors[0]];
	const table = concat(...order.map((a) => concat(le32(a), le32(crc16(part(next, a))))));
	const pieces = order.length * SECTOR / STAGE;
	for (let i = 0; i < pieces; i++) {
		await stage(tunnel, i * STAGE, part(next, order[Math.floor(i * STAGE / SECTOR)]).subarray(i * STAGE % SECTOR, i * STAGE % SECTOR + STAGE));
		progress("send", i + 1, pieces);
	}
	await stage(tunnel, TABLE, table);
	progress("write", 0, 1);
	tunnel.clear();
	note("bluetooth module write", `${order.length} sectors`);
	// once only: whether an unanswered write started isn't known
	await tunnel.send(concat(new Uint8Array([0x5A]), withCrc(concat(new Uint8Array([0x57]), le32(crc16(table)), u16(order.length)))));
	try {
		const r = await tunnel.wait(loaderFrame, WRITE_MS);
		if (r?.cmd === "!") throw new ModuleError("not_written", "the module refused the write");
		if (r?.cmd === "W" && u32le(r.data, 0)) throw broken(`sector ${u32le(r.data, 0).toString(16)} could not be written`);
		if (r?.cmd !== "W") {
			// no answer, or the program started anew: what the flash holds decides
			await sleep(500);
			await quiet(tunnel);
			let written = 0, untouched = 0;
			for (const a of sectors) {
				const c = await sectorCrc(tunnel, a);
				written += c === crc16(part(next, a));
				untouched += c === crc16(part(base, a));
			}
			if (untouched === sectors.length) throw new ModuleError("not_written", "the module did not start the write");
			if (written !== sectors.length) throw broken("the write was cut short");
		}
		for (const [i, a] of sectors.entries()) {
			for (let o = 0; o < SECTOR; o += READ_MAX) {
				if (!equal(await ask(tunnel, "R", a + o, READ_MAX), next.subarray(a + o, a + o + READ_MAX))) throw broken(`sector ${a.toString(16)} reads back wrong`);
			}
			progress("check", i + 1, sectors.length);
		}
		if ((await compare(false, "final")).length) throw broken("the final check failed");
	} catch (e) {
		if (e instanceof ModuleError && ["not_written", "broken"].includes(e.code)) throw e;
		throw broken(`during the write: ${e?.message || e}`);
	}
	note("bluetooth module write verified");
}

// The module starts its firmware again: at once, or after a write that had been cut short by a reset, some 5 s later
export const leaveWriter = (tunnel) => ask(tunnel, "Q").catch(() => {});
