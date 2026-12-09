#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
# Copyright (c) 2026 The PACKET/P Authors
"""PACKET/P release names (DM32-packet docs/RELEASE-AND-TEST-PLAN.md): semantic versions, not RadioFoundry's calendar
names (vYY.M), so our v0.2.0 is never read as RadioFoundry's release of a month.

  vMAJOR.MINOR.PATCH   a release (v0.1.0; v0.1.1 fixes only; v0.2.0 new features, a settings change or a new
                       RadioFoundry base)
  ...bN                a pre-release (beta) of that name (v0.2.0b1), sorting before its final

No leading zeros, at most three digits a part, the beta count from 1: a bare `b` and its count, not semver's
`-beta.N`, to save room on the radio's small display. DM32-packet's firmware build carries the same rule (a patch to
RadioFoundry's copy of this file); the site's build, site/pages-build.sh and the flasher (static/js/flasher/version.js
releaseKey, which site/tests/version.test.mjs checks against this file) all follow it.

  tools/release_version.py check TAG       exit 0 for a release name, else 1 with the reason
  tools/release_version.py pick TAG...     print the newest release name among TAGs (other tags ignored), or nothing
  tools/release_version.py prerelease TAG  exit 0 when TAG is a pre-release (GitHub marks it so)
  tools/release_version.py --self-test
"""
import re
import sys

# RadioFoundry's fix releases (v26.11.1) have this shape too: the name alone doesn't say whose release it is. The
# flasher reads a radio's release as ours only when its VERSION says the firmware is PACKET/P
_PART = r"(0|[1-9][0-9]{0,2})"
NAME_RE = re.compile(r"v%s\.%s\.%s(?:b([1-9][0-9]{0,2}))?" % (_PART, _PART, _PART))


def parse(tag):
    """The sort key of a release name (newer is larger), or None when TAG isn't one."""
    m = NAME_RE.fullmatch(tag or "")
    if m is None:
        return None
    major, minor, patch, beta = m.groups()
    # a beta sorts before its final: v0.2.0b2 < v0.2.0
    return (int(major), int(minor), int(patch), (0, int(beta)) if beta else (1, 0))


def is_prerelease(tag):
    return parse(tag) is not None and "b" in tag


def newest(tags):
    names = [t for t in tags if parse(t) is not None]
    return max(names, key=parse) if names else None


def self_test():
    ok = True

    def want(cond, what):
        nonlocal ok
        if not cond:
            print("FAIL:", what)
            ok = False

    for good in ("v0.1.0", "v0.1.0b1", "v0.1.1", "v0.10.0", "v1.0.0", "v0.0.1", "v12.345.678b999", "v26.11.1"):
        want(parse(good) is not None, "accepts " + good)
    for bad in ("v26.11", "v26.12b1", "0.1.0", "v0.1", "v0.1.0.1", "v00.1.0", "v0.01.0", "v0.1.00",
                "v0.1.0b0", "v0.1.0b", "v0.1.0B1", "v0.1.0-beta.1", "v0.1.0-b1", "v0.1.0-rc1", "v1000.0.0", "V0.1.0", ""):
        want(parse(bad) is None, "refuses " + repr(bad))
    want(newest(["v0.1.0", "v0.2.0b1", "v0.1.1", "v26.12"]) == "v0.2.0b1", "newest with a beta")
    want(newest(["v0.2.0b2", "v0.2.0", "v0.2.0b10"]) == "v0.2.0", "the final after its betas")
    want(newest(["v0.2.0b2", "v0.2.0b10"]) == "v0.2.0b10", "betas sort as numbers")
    want(newest(["v0.9.0", "v0.10.0"]) == "v0.10.0", "parts sort as numbers")
    want(newest(["v0.9.9", "v1.0.0b1"]) == "v1.0.0b1", "a major beta after the last minor")
    want(newest(["main", "v26.11"]) is None, "no release name")
    want(is_prerelease("v0.2.0b1") and not is_prerelease("v0.2.0"), "pre-release")

    print("release_version self-test: %s" % ("passed" if ok else "FAILED"))
    return ok


def main(argv):
    if argv[:1] == ["--self-test"]:
        return 0 if self_test() else 1
    if len(argv) == 2 and argv[0] == "check":
        if parse(argv[1]) is None:
            print("%r is not a release name: vMAJOR.MINOR.PATCH, optionally with bN (v0.2.0, v0.2.0b1)" % argv[1],
                  file=sys.stderr)
            return 1
        return 0
    if argv[:1] == ["pick"]:
        n = newest(argv[1:])
        if n:
            print(n)
        return 0
    if len(argv) == 2 and argv[0] == "prerelease":
        return 0 if is_prerelease(argv[1]) else 1
    print("usage: release_version.py check TAG | pick TAG... | prerelease TAG | --self-test", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
