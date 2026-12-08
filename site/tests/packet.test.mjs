// DM32-packet: PACKET channels in the codeplug editor (records.js mode byte 6, the packet mode in the color code
// nibble) and in the CSV tables (Mode "PACKET", the Packet Mode column)

import { test } from "node:test";
import assert from "node:assert/strict";

import { decodeChannel, encodeChannel } from "../static/js/codeplug/records.js";
import { empty, newChannel } from "../static/js/codeplug/model.js";
import { exportTable, importTable, parse } from "../static/js/codeplug/csv.js";
import { PACKET_MODES } from "../static/js/codeplug/packet.js";

const RECORD = 0x40;

test("a PACKET channel's record: mode byte 6, the packet mode in the color code nibble, and back", () => {
	const r = new Uint8Array(RECORD);
	const c = newChannel({ name: "GB7PKT", rxHz: 144950000, txHz: 144950000, mode: "packet", colorCode: 4 });
	encodeChannel(c, r);
	assert.equal(r[0x18], 6);
	assert.equal(r[0x2C] & 0x0F, 4);
	const d = decodeChannel(r);
	assert.equal(d.mode, "packet");
	assert.equal(d.colorCode, 4);
	assert.equal(d.rxHz, 144950000);
});

test("CSV: a PACKET channel exports as PACKET with its packet mode, and imports back", () => {
	const m = empty();
	const c = newChannel({ name: "GB7PKT", rxHz: 144950000, txHz: 144950000, mode: "packet", colorCode: 3 });
	m.channels.push(c);
	const text = exportTable(m, "channels");
	const rows = parse(text);
	const head = rows[0], row = rows.find((x) => x[head.indexOf("Name")] === "GB7PKT");
	assert.equal(row[head.indexOf("Mode")], "PACKET");
	assert.equal(row[head.indexOf("Packet Mode")], PACKET_MODES[3]);
	// a file that names another mode: it wins over the color code column
	const m2 = empty();
	const edited = text.replace("C4FSK 9600", "GFSK 4800");
	importTable(m2, edited, "channels");
	const got = m2.channels.find((x) => x.name === "GB7PKT");
	assert.equal(got.mode, "packet");
	assert.equal(got.colorCode, 4);
});

test("channel form: PACKET is offered with no radio, on a packet build (PKT), and on a PACKET channel", async () => {
	const { channelForm } = await import("../static/js/editor/views.js");
	const t = (k) => k;
	const m = empty();
	const c = newChannel({ name: "Ch" });
	m.channels.push(c);
	const opts = (features, r) => channelForm(m, t, { features }).find((x) => x.key === "mode").options(r).map(([v]) => v);
	assert.ok(opts(null, c).includes("packet"));
	assert.ok(opts("FM,DMR,PKT", c).includes("packet"));
	assert.ok(!opts("FM,DMR", c).includes("packet"));
	assert.ok(opts("FM,DMR", { ...c, mode: "packet" }).includes("packet"));
});
