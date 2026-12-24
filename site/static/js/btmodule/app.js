// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The Bluetooth module page: connects to the module through the radio's cable, saves a backup of its flash, adds KISS to
// its firmware or puts the original back, and finishes a write that was cut short. Nothing is sent anywhere: the backup
// goes to the user's computer, and into this browser's storage while a write runs. #sim in the address: a simulated
// radio, no hardware; #sim-kiss: one whose module has KISS; #sim-cut: one whose first write is cut short.

import { h, t, num, download } from "../flasher/dom.js";
import { browserErrorKey, CableError, CABLES, Link, SerialStream, noDeviceChosen, serialApi, serialSupported } from "../flasher/link.js";
import { sha256 } from "../flasher/bytes.js";
import { note } from "../diag.js";
import { getBlob, putBlob } from "../flasher/codecsave.js";
import { FakeRadio, makeApp, makeApps, makeFlash } from "./fake.js";
import { FLASH_SIZE } from "./image.js";
import { APPS, addKiss } from "./kiss.js";
import { backupLoader, writeLoader } from "./loaders.js";
import { checkBackup, finish, knownVersion, moduleVersion, readFlash } from "./module.js";
import { ModuleError, Tunnel } from "./tunnel.js";
import { findWriter, leaveWriter, startWriter, writeFlash } from "./writer.js";

const RADIO = "Baofeng DM-36";
const root = document.getElementById("btmodule");
const sim = /^#sim(-kiss|-cut)?$/.exec(location.hash);
const STORED = "dm36-bluetooth-stock";	// the original image, kept in this browser while a write runs
// version: the module's, once it answered. unfinished: it waits in the write program instead. backup: {name, data,
// sha256, whole, app}. stock: this module's image with the original firmware, from a backup made now, a file or the
// browser's storage; both images a write needs come from it. sure: the user has the backup file. done: "kiss" or "stock"
const S = { stream: null, version: null, unfinished: false, backup: null, stock: null, sure: false, done: null, busy: null, error: null };
let apps = APPS;

async function connect() {
	if (S.stream && !S.stream.lost && !S.stream.fault) return;
	try { await S.stream?.close(); } catch (e) { /* gone */ }
	S.stream = null;
	if (sim) {
		const app = makeApp();
		apps = await makeApps(app);
		const stock = makeFlash(app);
		stock.fill(0xFF, 0x7A000, 0x7C000);
		if (sim[1] === "-kiss") S.simStock = stock;
		S.stream = new FakeRadio({ flash: sim[1] === "-kiss" ? await addKiss(stock, apps) : stock.slice(), loader: await backupLoader(), writer: await writeLoader(),
			delay: 8, sectorMs: 500, cut: sim[1] === "-cut" ? 3 : null });
	} else S.stream = await SerialStream.open(await serialApi().requestPort({ filters: CABLES }));
}

// The text for an error: what to do, not what went wrong inside
async function explain(e) {
	if (e instanceof ModuleError && e.code === "refused") {
		const board = (await new Link(S.stream).version().catch(() => ({}))).board;
		return board && board !== RADIO ? t("btmodule.err.radio", { board }) : t("btmodule.err.refused");
	}
	if (e instanceof ModuleError) return t(`btmodule.err.${e.code}`);
	if (e instanceof CableError) return t("btmodule.err.cable");
	const key = browserErrorKey(e);
	return key ? t(key) : t("btmodule.err.other", { error: String(e?.message || e) });
}

// One job with the module: the port, the tunnel, work(tunnel), the tunnel ended again
async function job(text, work) {
	Object.assign(S, { busy: { text, pct: null }, error: null, done: null });
	const leaving = (e) => e.preventDefault();
	addEventListener("beforeunload", leaving);
	let wake = null;
	try { wake = await navigator.wakeLock?.request("screen"); } catch (e) { /* not offered, or refused */ }
	try {
		render();
		await connect();
		const tunnel = await Tunnel.open(S.stream);
		let done = true;
		try {
			await work(tunnel);
		} finally {
			// a module waiting in the write program has no version to give: its tunnel ends by itself
			try { done = S.unfinished || await finish(tunnel); } catch (e) { done = false; }
		}
		if (!done) S.error = t("btmodule.err.slow");
	} catch (e) {
		if (!noDeviceChosen(e)) note("bluetooth module job failed", `${e?.code || e?.name}: ${e?.message || e}`);
		S.error = await explain(e);
	} finally {
		removeEventListener("beforeunload", leaving);
		wake?.release().catch(() => {});
		S.busy = null;
		render();
	}
}

const readVersion = () => job(t("btmodule.connecting"), async (tunnel) => {
	Object.assign(S, { version: null, unfinished: false });
	S.version = await moduleVersion(tunnel, 5);
	if (S.version) return;
	S.unfinished = await findWriter(tunnel);
	if (!S.unfinished) throw new ModuleError("module_silent", "the module did not answer");
	if (!S.stock && !sim) {
		const kept = await getBlob(STORED);
		if (kept?.length === FLASH_SIZE) await useStock(kept);
	}
});

function step(text, pct = null) {
	if (S.busy.text === text && S.busy.pct === pct) return;
	Object.assign(S.busy, { text, pct });
	render();
}

// An image of the module with the original firmware: false when it isn't one
async function useStock(data) {
	const c = await checkBackup(data, apps);
	if (!c.whole || c.app !== "stock") return false;
	S.stock = data;
	return true;
}

async function pickStock(input) {
	const f = input.files?.[0];
	if (!f) return;
	S.error = await useStock(new Uint8Array(await f.arrayBuffer())) ? null : t("btmodule.err.file", { file: f.name });
	render();
}

// goal: "kiss" or "stock". Both images are made from the original one, so an unfinished write can go either way
const write = (goal) => job(t("btmodule.starting"), async (tunnel) => {
	const kiss = await addKiss(S.stock, apps), resume = S.unfinished;
	const [base, next] = goal === "kiss" ? [S.stock, kiss] : [kiss, S.stock];
	if (!sim) await putBlob(STORED, S.stock);
	if (!resume) await startWriter(tunnel, await writeLoader());
	else if (!await findWriter(tunnel)) throw new ModuleError("module_silent", "the write program did not answer");
	try {
		await writeFlash(tunnel, base, next, { resume, progress: (phase, done, all) =>
			step(t(`btmodule.phase.${phase}`), phase === "write" ? null : Math.floor(done * 100 / all)) });
		S.unfinished = false;
	} catch (e) {
		if (e?.code === "broken") Object.assign(S, { unfinished: true, version: null });
		if (e?.code === "mismatch") Object.assign(S, { stock: null, backup: null });	// of another radio: ask again
		else if (!resume) await leaveWriter(tunnel);
		throw e;
	}
	step(t("btmodule.phase.restart"));
	await leaveWriter(tunnel);
	S.version = await moduleVersion(tunnel, 12);
	if (S.version !== apps[goal].version) throw new ModuleError("module_silent", `after the write: ${S.version}`);
	if (!sim) await putBlob(STORED, new Uint8Array(0));
	Object.assign(S, { done: goal, sure: false });
});

const save = () => download(S.backup.name, S.backup.data);

const backUp = () => job(t("btmodule.reading"), async (tunnel) => {
	Object.assign(S, { backup: null, sure: false });
	const data = await readFlash(tunnel, await backupLoader(), (done, all) => step(t("btmodule.reading"), Math.floor(done * 100 / all)));
	const at = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
	S.backup = { data, sha256: await sha256(data), ...await checkBackup(data, apps),
		name: `${sim ? "simulated-" : ""}dm36-bluetooth-${S.version}-${at}.bin` };
	if (S.backup.app === "stock") S.stock = data;
	if (S.backup.whole) save();
});

const button = (text, run, primary, off) => h("button", { class: `btn${primary ? " btn-primary" : ""}`, type: "button", disabled: !!S.busy || off, onclick: run }, text);

function progress() {
	const { text, pct } = S.busy;
	return h("div", {}, h("p", {}, pct === null ? text : `${text} ${num(pct)}%`),
		h("div", { class: "progress active", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct },
			h("span", { style: `width:${pct || 0}%` })),
		h("p", { class: "small muted" }, t("btmodule.stay")));
}

const stockPicker = () => h("p", {}, h("label", {}, t("btmodule.file"), " ",
	h("input", { type: "file", accept: ".bin", disabled: !!S.busy, onchange: (e) => pickStock(e.target) })),
	S.simStock && button(t("btmodule.sim_file"), async () => { S.error = null; await useStock(S.simStock); render(); }));

function writeSteps() {
	const known = knownVersion(S.version);
	if (S.unfinished) return [
		h("h2", {}, t("btmodule.finish.title")),
		h("div", { class: "notice" }, h("p", {}, t("btmodule.finish.text"))),
		...S.stock ? [h("p", {}, button(t("btmodule.finish.kiss"), () => write("kiss"), true), " ", button(t("btmodule.finish.stock"), () => write("stock")))]
			: [h("p", {}, t("btmodule.finish.file")), stockPicker()],
	];
	if (known === "stock") {
		const ready = S.backup?.app === "stock";
		return [
			h("h2", {}, t("btmodule.kiss.title")),
			h("p", {}, t("btmodule.kiss.text")),
			!ready && h("p", { class: "muted" }, t("btmodule.kiss.first")),
			ready && h("p", { class: "notice" }, t("btmodule.risk")),
			ready && h("p", {}, h("label", {}, h("input", { type: "checkbox", checked: S.sure, disabled: !!S.busy,
				onchange: (e) => { S.sure = e.target.checked; render(); } }), " ", t("btmodule.kiss.sure"))),
			ready && h("p", {}, button(t("btmodule.kiss.go"), () => write("kiss"), true, !S.sure)),
		];
	}
	if (known === "kiss") return [
		h("h2", {}, t("btmodule.restore.title")),
		h("p", {}, t(S.stock ? "btmodule.restore.ready" : "btmodule.restore.text")),
		!S.stock && stockPicker(),
		S.stock && h("p", { class: "notice" }, t("btmodule.risk")),
		S.stock && h("p", {}, button(t("btmodule.restore.go"), () => write("stock"))),
	];
	return [];
}

function moduleState() {
	const known = knownVersion(S.version);
	return h("p", { class: `notice ${known ? "ok" : ""}` }, t(`btmodule.version.${known || "unknown"}`, { version: S.version }));
}

function backupState() {
	const b = S.backup;
	if (!b.whole) return h("div", { class: "notice bad" }, h("p", {}, t("btmodule.backup.damaged")));
	return h("div", { class: "notice ok" },
		h("p", {}, t("btmodule.backup.saved", { file: b.name })),
		h("p", {}, t(`btmodule.backup.${b.app || "other"}`)),
		sim && h("p", {}, t("btmodule.backup.sim")),
		h("p", {}, t("btmodule.backup.keep")),
		h("p", { class: "small muted" }, `SHA-256 ${b.sha256}`),
		h("p", {}, button(t("btmodule.backup.again"), save)));
}

function render() {
	if (!serialSupported() && !sim) return root.replaceChildren(h("p", { class: "notice bad" }, t("flash.err.no_serial")));
	root.replaceChildren(...[
		sim && h("div", { class: "notice info" }, h("p", {}, t("btmodule.sim")),
			h("p", {}, t("btmodule.sim_try")), h("ul", {}, ["", "-kiss", "-cut"].map((k) => h("li", {},
				h("a", { href: `#sim${k}`, "aria-current": (sim[1] || "") === k ? "true" : null }, t(`btmodule.sim_start${k.replace("-", ".") || ".stock"}`)))))),
		h("h2", {}, t("btmodule.connect.title")),
		h("ul", {}, ["cable", "firmware", "bluetooth", "phone"].map((k) => h("li", {}, t(`btmodule.connect.${k}`)))),
		S.version && moduleState(),
		S.done && h("p", { class: "notice ok" }, t(`btmodule.done.${S.done}`)),
		h("p", {}, button(t(S.version || S.unfinished ? "btmodule.connect.again" : "btmodule.connect.go"), readVersion, !S.version && !S.unfinished)),
		S.version && h("h2", {}, t("btmodule.backup.title")),
		S.version && h("p", {}, t("btmodule.backup.text")),
		S.version && h("p", {}, button(t("btmodule.backup.go"), backUp, !S.backup)),
		S.version && S.backup && backupState(),
		...writeSteps(),
		S.busy && progress(),
		S.error && h("div", { class: "notice bad" }, h("p", {}, S.error)),
	].filter(Boolean));
}

addEventListener("hashchange", () => location.reload());
render();
