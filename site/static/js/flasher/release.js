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

// The image the flasher installs for a radio: { rel } or { error } (a message key). Without a version link, the newest
// release's image that is exactly the selection (releaseFor). With one (versionRef, a release name), that release: the
// selection's match among its variants, else its image as it was built, since the build step's switches start from
// the default release's and a newer release (a beta) adds features. The site builds nothing on request, so a version
// it doesn't carry is an error, never another image
export function pickRelease(releases, radioId, on, versionRef = null, skip = () => false) {
	const list = versionRef ? releases.filter((r) => r.version === versionRef) : releases;
	if (versionRef && !list.some((r) => r.board === radioId)) return { error: "flash.build.no_version" };
	const rel = releaseFor(list, radioId, on, skip) || (versionRef ? list.filter((r) => r.board === radioId).at(-1) : null);
	if (rel) return { rel };
	return { error: releases.some((r) => r.board === radioId) ? "flash.build.release_only" : "flash.build.no_release" };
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
