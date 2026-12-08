// SPDX-License-Identifier: MIT
// Copyright (c) 2026 The PACKET/P Authors
// The install's image on a site without a build service (app.js API null): a release the site carries
// (releases.json, firmware/<board>/), taken when the selection is that release's build. Upstream builds every install
// through its build service, even the release's own selection; this site has no service, so any other selection
// can't be installed from it.

const split = (s) => String(s || "").split(",").filter(Boolean);

// The newest release for the radio whose switches are exactly the selection's (on: a Set or array of switch names).
// skip(name): switches left out of the comparison on both sides (the start language, langsuggest.js startCode). null
// for none
export function releaseFor(releases, radioId, on, skip = () => false) {
	const want = [...on].filter((n) => !skip(n));
	const fits = (r) => {
		const have = new Set(split(r.features).filter((n) => !skip(n)));
		return have.size === want.length && want.every((n) => have.has(n));
	};
	return releases.filter((r) => r.board === radioId && fits(r)).at(-1) || null;
}

// The release's manifest and image from the site (root: the path to the site root). The caller verifies them
export async function fetchRelease(rel, root, fetchFn = fetch) {
	const get = async (path) => {
		const r = await fetchFn(root + path);
		if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
		return r;
	};
	const [manifest, image] = await Promise.all([get(rel.manifest).then((r) => r.json()),
		get(rel.image).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))]);
	return { manifest, image };
}
