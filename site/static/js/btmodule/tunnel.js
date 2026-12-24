// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The radio's tunnel from its programming cable to its Bluetooth module's UART. What is sent goes to the module, what
// the module says arrives in the stream's buffer; commands for the radio itself are behind an escape byte. The radio
// ends the tunnel after 30 s without a byte from here, so nothing is left open while the page waits for the user: each
// job opens it and ends it again. No page here: a stream (flasher/link.js SerialStream, or fake.js) is all it needs.

import { concat, le32, sleep } from "../flasher/bytes.js";
import { Link, LinkError } from "../flasher/link.js";
import { note } from "../diag.js";

export const BAUD = 115200;
const ESC = 0x10, ascii = (s) => new TextEncoder().encode(s);
// How the radio's firmware is asked for the tunnel: the debug link's BT command, operation TUNNEL. The same in PACKET/P
// (its src/pkt/pkt_bt.h) and RadioFoundry (PR #2195)
const REQUEST = { cmd: 0x2A, payload: new Uint8Array([2]) }, BUSY = 3;
const TRIES = 5, ANSWER_MS = 600;

// code, for the page's text: "no_answer", "refused" (status: the debug link's), "module_silent", "module_other",
// "upgrade", "transfer", "read"; from writer.js also "mismatch", "not_written" and "broken"
export class ModuleError extends Error {
	constructor(code, message, more = {}) {
		super(message);
		this.name = "ModuleError";
		Object.assign(this, { code }, more);
	}
}

export class Tunnel {
	constructor(stream) {
		this.s = stream;
		this.ended = false;
	}

	static async open(stream) {
		const link = new Link(stream, { timeout: ANSWER_MS });
		let status;
		for (let i = 0; i < TRIES; i++) {
			if (i === 2) {
				// the tunnel of a job that failed may still be open: the radio passed the request on to the module
				await stream.write(concat(new Uint8Array([ESC]), ascii("Q")));
				await sleep(50);
			}
			try {
				await link.request(REQUEST.cmd, REQUEST.payload);
				note("bluetooth module tunnel open");
				return new Tunnel(stream);
			} catch (e) {
				if (e?.status === BUSY) {	// another program had the port a moment ago
					status = BUSY;
					await sleep(ANSWER_MS);
					continue;
				}
				if (e?.status !== undefined) throw new ModuleError("refused", "the radio refused the tunnel", { status: e.status });
				if (!(e instanceof LinkError)) throw e;	// the cable or the port, not a missing answer
			}
		}
		if (status) throw new ModuleError("refused", "the radio's port stayed busy", { status });
		throw new ModuleError("no_answer", "the radio did not answer");
	}

	async send(data) {
		const extra = data.reduce((n, b) => n + (b === ESC), 0);
		if (!extra) return this.s.write(data);
		const out = new Uint8Array(data.length + extra);
		let o = 0;
		for (const b of data) {
			if (b === ESC) out[o++] = ESC;
			out[o++] = b;
		}
		return this.s.write(out);
	}

	// The module's side only; the radio waits until what was sent before has gone out
	baud(rate) { return this.s.write(concat(new Uint8Array([ESC]), ascii("B"), le32(rate))); }

	// The module's power
	supply(on) { return this.s.write(new Uint8Array([ESC, 0x50, on ? 1 : 0])); }

	clear() { this.s.clear(); }

	// find(buffer) until it gives something other than undefined, or ms have passed (undefined). It may give {end, ...}:
	// the buffer is then used up to there
	async wait(find, ms) {
		const until = Date.now() + ms;
		for (;;) {
			const r = find(this.s.buf);
			if (r !== undefined) {
				if (r?.end) this.s.take(r.end);
				return r;
			}
			if (this.s.lost) throw new DOMException("The device has been lost.", "NetworkError");
			if (Date.now() > until) return undefined;
			await sleep(2);
		}
	}

	async end() {
		if (this.ended) return;
		this.ended = true;
		await this.s.write(concat(new Uint8Array([ESC]), ascii("Q")));
		await sleep(50);
		this.s.clear();
		note("bluetooth module tunnel ended");
	}
}
