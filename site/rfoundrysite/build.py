# SPDX-License-Identifier: MIT
# Copyright (c) 2026 The RadioFoundry Authors
"""Builds the static site into one directory (docs/dev/website.md).

Layout of the output:

  index.html, radios/, features/, flash/, tools/, docs/   pages of the default language
  <lang>/...                                              the same pages in another language
  data/*.json                                             what the pages and the flasher read (also a public API)
  static/                                                 CSS, scripts, images (shared by every language)
  firmware/<board>/                                       release images and manifests, with --firmware
  downloads/rfoundry-tool.zip                             the rfoundry tool for the flasher's manual install kit
"""
import datetime
import hashlib
import html
import importlib.util
import json
import os
import posixpath
import re
import shutil

from . import device, docs as docsmod, i18n, repo, shots, social, tmpl, toolzip


def _release_version():
	"""tools/release_version.py: the release names (vMAJOR.MINOR.PATCH[bN]) and their order."""
	spec = importlib.util.spec_from_file_location("release_version", repo.path("tools", "release_version.py"))
	mod = importlib.util.module_from_spec(spec)
	spec.loader.exec_module(mod)
	return mod


release_version = _release_version()


def release_and_beta(versions, beta):
	"""The release the flasher installs by default (the newest full release among the images' versions; with none, the
	newest pre-release; "" for no image) and the pre-release it offers (beta when it is newer, else "")."""
	full = [v for v in versions if not release_version.is_prerelease(v)]
	release = release_version.newest(full or versions) or ""
	if beta and release_version.parse(beta) is None:
		raise repo.SourceError("--beta %s is not a release name (tools/release_version.py)" % beta)
	if beta and release and release_version.parse(beta) <= release_version.parse(release):
		beta = ""
	return release, beta

# feature-matrix.md groups of developer tools that never ship in a release: not on the visitor pages
BENCH_ONLY = {"Bench"}
# the production address: link previews need absolute URLs (og:url, og:image). The Pages workflow passes its address;
# a local build gets a placeholder
SITE_URL = os.environ.get("PACKETP_SITE_URL", "http://localhost:8000/").rstrip("/") + "/"
# where users help each other, linked next to the GitHub issues: none (RadioFoundry's Facebook group isn't ours); help
# goes through GitHub issues. site.json community "" leaves it out of the scripts' help lines
COMMUNITY_URL = ""
BOARD_ORDER = {"supported": 0, "testing": 1, "in_progress": 2, "planned": 3}
# a radio page's documentation links (board.toml [docs]), in this order
DOC_ORDER = ("hardware", "install", "codec", "bringup")


class Site:
	def __init__(self, out, repo_url, ref, firmware=None, strict=False, log=print, beta="", i18n_dir=None):
		self.out = out
		self.repo_url = repo_url.rstrip("/")
		self.ref = ref
		self.firmware = firmware
		self.beta = beta	# a pre-release newer than the release in firmware (site/pages-build.sh), or ""
		self.strict = strict
		self.log = log
		self.warnings = []
		self.i18n_dir = i18n_dir	# site/i18n unless given (a test's languages)
		self.i18n = i18n.load(i18n_dir)
		self.tpl = tmpl.Templates(repo.path("site", "templates"), self.i18n.t)
		self.shots = shots.Shots()
		self.git = repo.git("rev-parse", "--short=8", "HEAD", default="unknown")
		# where the web tools send error reports (report.js): nowhere. RadioFoundry's Sentry project isn't ours, so
		# RFOUNDRY_SENTRY_DSN is not read; the privacy note and the reporting switch stay off the pages
		self.sentry_dsn = ""
		# the branch this site is built from, for the flasher's default build ref: the workflow's (PACKETP_SITE_BRANCH),
		# else the checked-out one (empty on a detached HEAD)
		self.branch = os.environ.get("PACKETP_SITE_BRANCH") or repo.git("branch", "--show-current", default="")
		self.git_dirty = bool(repo.git("status", "--porcelain", "--untracked-files=no"))
		self.version = repo.git("describe", "--tags", "--always", "--dirty", default=self.git)
		now = datetime.datetime.now(datetime.timezone.utc)
		self.built = now.strftime("%Y-%m-%d")
		self.built_at, self.built_iso = now.strftime("%Y-%m-%d %H:%M UTC"), now.strftime("%Y-%m-%dT%H:%MZ")
		self.git_full = repo.git("rev-parse", "HEAD", default="")
		self.asset_version = self.static_hash()
		self.tool = None	# downloads/rfoundry-tool.zip, once built (toolzip.write)

	@staticmethod
	def static_hash():
		"""A short hash of site/static: the version stamped on scripts and styles, so it changes with their content
		(an uncommitted change included) and a browser never mixes cached files of two builds."""
		h = hashlib.sha256()
		for dirpath, dirs, files in sorted(os.walk(repo.path("site", "static"))):
			dirs.sort()
			for f in sorted(files):
				p = os.path.join(dirpath, f)
				h.update(os.path.relpath(p, repo.ROOT).encode())
				with open(p, "rb") as fh:
					h.update(fh.read())
		return h.hexdigest()[:10]

	def warn(self, msg):
		self.warnings.append(msg)
		self.log("warning: " + msg)

	# -----------------------------------------------------------------------------------------------------------
	# data

	def load(self):
		self.features = repo.features()
		self.fmap = {f["name"]: f for f in self.features}
		self.variants = repo.variants()
		vids = [v["id"] for v in self.variants]
		self.boards, self.planned = repo.boards(list(self.fmap), vids)
		# board.toml order: the first is the home page's radio
		self.boards.sort(key=lambda b: (BOARD_ORDER[b["status"]], b["order"]))
		self.flash = repo.flash_boards()
		with open(repo.path("site", "data", "screens.json"), encoding="utf-8") as f:
			self.screens = json.load(f)
		for f in self.features:
			if "group" not in f:
				self.warn("feature %s has no row in docs/feature-matrix.md" % f["name"])
				f["group"], f["title"], f["bytes"], f["notes"] = "Other", f["name"], {}, ""
		for v in self.variants:
			for off in v["off"]:
				if off["name"] not in self.fmap:
					raise repo.SourceError("variant %s turns off unknown switch %s" % (v["id"], off["name"]))
		for name, entry in self.screens["screens"].items():
			if entry["group"] not in self.screens["groups"]:
				self.warn("site/data/screens.json: screen %s has group %s, not in \"groups\"" % (name, entry["group"]))
		for b in self.boards:
			names = repo.screens(b["gallery"])
			unknown = [n for n in names if self.screen(n) is None]
			if unknown:
				self.warn("screens not in site/data/screens.json: %s" % ", ".join(unknown))
			# a radio without a display shows no screens on the site
			b["screens"] = [n for n in names if self.screen(n) is not None] if device.has_display(b) else []
			if b["flash"].get("board") and b["flash"]["board"] not in self.flash["boards"]:
				raise repo.SourceError("boards/%s/board.toml: flash board %s isn't in rfoundry" % (b["id"],
															 b["flash"]["board"]))
		self.groups = []
		for f in self.features:
			if f["group"] not in self.groups:
				self.groups.append(f["group"])
		self.not_offered = repo.not_offered()
		self.releases = repo.releases(self.firmware)
		self.release, self.beta = release_and_beta([m["version"] for m, _ in self.releases], self.beta)
		self.release_config()

	def release_config(self):
		"""The release is the build: a board's "full" switches become those of the release the flasher installs, so its
		preset selection is exactly that image (release.js installs a release only for its own selection). The
		snapshot's copy (source/repo.json, tools/snapshot.py) lags whenever DM32-packet's switches change: a difference
		is only a note (the pages follow the release); a switch the site doesn't know is a warning, as the flasher can't
		offer it, so its selection can't match the release."""
		for b in self.boards:
			rel = [m for m, _ in self.releases if m["board"] == b["id"] and m["version"] == self.release]
			if not rel:
				continue
			on = set(filter(None, str(rel[-1].get("features", "")).split(",")))
			unknown = on - set(self.fmap)
			if unknown:
				self.warn("release %s for %s turns on switches the site doesn't know: %s (run tools/snapshot.py)"
					  % (self.release, b["id"], ", ".join(sorted(unknown))))
				on -= unknown
			snap = set(b["config"]["full"])
			if on != snap:
				self.log("note: source/repo.json's %s switches differ from release %s (on there only: %s; in the release "
					  "only: %s): the site follows the release; run tools/snapshot.py" % (
						  b["id"], self.release, ", ".join(sorted(snap - on)) or "none",
						  ", ".join(sorted(on - snap)) or "none"))
			b["config"]["full"] = sorted(on)

	def feature_state(self, board, name, variant="full"):
		"""on: in this build; off: the board supports it but this build leaves it out; nw: the hardware can, the
		board's code isn't written yet; na: the hardware can't. PACKET/P: a switch it doesn't offer (repo.not_offered,
		DMR) reads off although the image builds it."""
		if name in self.not_offered:
			return "off"
		if name in board["config"][variant]:
			return "on"
		if name in board["unsupported"]:
			return "na"
		if name in board["not_written"]:
			return "nw"
		return "off"

	def json_data(self):
		radios = []
		for b in self.boards:
			r = {k: b[k] for k in ("id", "name", "maker", "model", "also", "kind", "order", "status", "bands",
					       "power", "gallery", "cpu", "display", "docs", "flash", "backup", "unsupported",
					       "unsupported_reasons", "not_written", "not_written_reasons", "unconfirmed", "unconfirmed_reasons", "default_off", "required", "config", "screens", "codeplug", "volts",
					       "clock", "variants", "variant_pattern", "variant_check", "beta")}
			if b.get("variant_boards"):
				r["variant_boards"] = b["variant_boards"]
			r["support"] = docsmod.plain(b["summary"])
			r["image"] = "static/img/radios/%s.svg" % b["id"]
			r["frame_image"] = "static/img/radios/%s-frame.svg" % b["id"]
			r["frame_geometry"] = b["frame_geometry"]
			radios.append(r)
		planned = [{"radio": p["radio"], "support": p["support"], "status": p["status"], "pr": p["pr"],
			    "hardware_needed": p["hardware_needed"]} for p in self.planned]
		features = [{k: f.get(k) for k in ("name", "title", "group", "help", "needs", "bytes", "notes")}
			    for f in self.features]
		return {
			"site.json": {"format": "rfoundry-site/1", "git": self.git, "version": self.version, "built": self.built,
				      "release": self.release, "beta": self.beta,
				      "branch": self.branch, "repo": self.repo_url, "community": COMMUNITY_URL, "languages": self.i18n.languages, "default_language": self.i18n.default,
				      "reports": {"sentry_dsn": self.sentry_dsn}, "tool": self.tool},
			"radios.json": {"radios": radios, "planned": planned},
			"features.json": {"groups": self.groups, "features": features, "reported": repo.reported_features()},
			"variants.json": {"variants": self.variants},
			"flash-boards.json": self.flash,
			"c7000-stub.json": repo.c7000_stub(),
			"f4-stub.json": repo.f4_stub(),
			"screens.json": self.screens,
			"releases.json": {"releases": self.release_list()},
		}

	def firmware_line(self, lang):
		"""The footer's firmware release (what the flasher installs) and the changelog: the GitHub releases, or main's
		commits when no tagged release is installed."""
		rels = self.repo_url + "/releases"
		log = rels if self.release else self.repo_url + "/commits/main"
		line = '<a href="%s">%s</a>' % (html.escape(log), html.escape(self.i18n.t(lang, "footer.changelog")))
		if self.release:
			line = '<a href="%s/tag/%s">%s</a> · %s' % (html.escape(rels), html.escape(self.release),
				html.escape(self.i18n.t(lang, "footer.firmware", version=self.release)), line)
		return line

	def commit_time(self, commit):
		"""A commit's time (Unix seconds) for manifests from before they carried git_time; None when the clone
		doesn't have it"""
		t = repo.git("show", "-s", "--format=%ct", commit, default="") if commit else ""
		return int(t) if t.isdigit() else None

	def release_list(self):
		"""Every image the site carries, oldest version first and the default release's last: the flasher takes a
		radio's last entry as the release it installs, and a version link's entries by their version"""
		out = []
		key = lambda r: (r[0]["version"] == self.release, release_version.parse(r[0]["version"]) or ())
		for m, img in sorted(self.releases, key=key):
			out.append({"board": m["board"], "variant": m.get("variant", "full"), "version": m["version"],
				    "git": m.get("git"), "git_time": m.get("git_time") or self.commit_time(m.get("git_full")),
				    "features": m.get("features", ""), "off": m.get("off"),
				    "image": "firmware/%s/%s" % (m["board"], m["image"]["file"]),
				    "manifest": "firmware/%s/%s" % (m["board"], os.path.basename(img)[:-4] + ".json"),
				    "size": m["image"]["size"], "sha256": m["image"]["sha256"]})
		return out

	# -----------------------------------------------------------------------------------------------------------
	# output helpers

	def write(self, rel, text):
		p = os.path.join(self.out, rel)
		os.makedirs(os.path.dirname(p), exist_ok=True)
		with open(p, "w", encoding="utf-8") as f:
			f.write(text)

	def page(self, lang, rel, title, content, page_class, description="", scripts="", nav="", footer="", styles=""):
		"""A page of the site: rel is its path inside the language's tree; footer goes above the site footer's line.
		styles: stylesheet links ahead of the site's own, so site.css overrides them"""
		prefix = self.i18n.prefix(lang)
		full = prefix + rel
		depth = full.count("/")
		root = "../" * depth
		meta = next(l for l in self.i18n.languages if l["code"] == lang)
		# the switcher and the alternate links only when there is another language: each names this page in it
		many = len(self.i18n.languages) > 1
		# a compact menu (details: works without script). Each link carries its language's own words for the
		# first-visit hint (static/js/langhint.js), which offers that language in that language
		langs = ('<details class="lang-switch"><summary aria-label="%s" title="%s">%s</summary><nav aria-label="%s">%s</nav>'
			 '</details>' % (html.escape(self.t(lang, "nav.languages")), html.escape(self.t(lang, "nav.languages")),
					 html.escape(meta["code"].upper()), html.escape(self.t(lang, "nav.languages")), "".join(
			'<a href="%s%s%s"%s lang="%s" hreflang="%s" data-hint="%s" data-go="%s" data-no="%s">%s</a>' % (
				root, self.i18n.prefix(l["code"]), rel, ' aria-current="true"' if l["code"] == lang else "",
				l["code"], l["code"], html.escape(self.t(l["code"], "nav.lang_hint")),
				html.escape(self.t(l["code"], "nav.lang_go")), html.escape(self.t(l["code"], "nav.lang_no")),
				html.escape(l["name"]))
			for l in self.i18n.languages))) if many else ""
		page_url = lambda code: SITE_URL + self.i18n.prefix(code) + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)
		alternates = "".join('<link rel="alternate" hreflang="%s" href="%s">\n' % (l["code"], html.escape(page_url(l["code"])))
				     for l in self.i18n.languages) if many else ""
		if many:
			alternates += '<link rel="alternate" hreflang="x-default" href="%s">\n' % html.escape(page_url(self.i18n.default))
		ctx = {"lang": lang, "dir": meta.get("dir", "ltr"), "title": title, "root": root,
		       "home": root + prefix, "content": content, "page_class": page_class,
		       "description": description or self.i18n.t(lang, "site.tagline"), "scripts": scripts, "styles": styles, "footer": footer,
		       "languages": langs, "alternates": alternates, "og_locale": meta.get("locale", lang).replace("-", "_"),
		       "git": self.git, "assets": self.asset_version, "version": self.version, "built": self.built,
		       "built_at": self.built_at, "built_iso": self.built_iso, "git_full": self.git_full,
		       "git_stamp": self.git + ("-dirty" if self.git_dirty else ""), "firmware_release": self.firmware_line(lang),
		       "repo": self.repo_url, "community": COMMUNITY_URL, "nav_current": nav, "docs_start": self.docs_start,
		       "url": SITE_URL + (full[:-len("index.html")] if full.endswith("index.html") else full),
		       "og_image": SITE_URL + "static/img/social.png?v=" + self.asset_version,
		       "og_width": social.W * social.ZOOM, "og_height": social.H * social.ZOOM}
		ctx["nav"] = self.nav(lang, ctx["home"], nav)
		self.write(full, self.tpl.render("base", ctx, lang).replace("{{root}}", root).replace("{{home}}", root + prefix))

	def nav(self, lang, home, current):
		# one radio, no Tools or Screenshots page: its page is the home page (SITE-PLAN.md "Pages kept")
		items = [("features", "features/index.html"), ("flash", "flash/index.html"), ("codeplug", "codeplug/index.html"),
			 ("docs", self.docs_start), ("support", "support/index.html")]
		return "".join('<a href="%s%s"%s>%s</a>' % (home, href, ' aria-current="page"' if key == current else "",
							    html.escape(self.i18n.t(lang, "nav." + key)))
			       for key, href in items)

	def t(self, lang, key, **fmt):
		return self.i18n.t(lang, key, **fmt)

	def screen(self, name):
		"""A gallery screen's screens.json entry; a color page's shot in a highlight color or a theme (<page>__<color>)
		takes the page's."""
		return self.screens["screens"].get(name.partition("__")[0])

	def has_screen(self, board, name):
		"""The board's build shows this gallery screen: its gallery has the shot and the full build has every switch
		the screen needs; a screen with "knobs" (a knob per side, which no switch says) only on a board with as many."""
		s = self.screen(name)
		return (name in board["screens"] and s is not None and all(x in board["config"]["full"] for x in s["needs"])
			and board.get("knobs", 1) >= s.get("knobs", 1))

	def screen_caption(self, lang, name):
		page, _, color = name.partition("__")
		cap = self.t(lang, "screen." + page)
		if color in ("light", "high_contrast", "night"):	# a theme page in another theme (uiSim G_THEMES)
			return self.t(lang, "screen.in_theme", screen=cap, theme=self.t(lang, "theme." + color))
		return self.t(lang, "screen.in_color", screen=cap, color=self.t(lang, "color." + color)) if color else cap

	def ftitle(self, lang, f):
		return self.i18n.opt(lang, "feature.%s.title" % f["name"], f["title"])

	def fhelp(self, lang, f):
		return self.i18n.opt(lang, "feature.%s.help" % f["name"], f["help"])

	def vtitle(self, lang, v):
		return self.i18n.opt(lang, "variant.%s.title" % v["id"], v["title"])

	def vsummary(self, lang, v):
		return self.i18n.opt(lang, "variant.%s.summary" % v["id"], v["summary"])

	def md_inline(self, text, src="README.md"):
		"""A Markdown table cell from the repository as HTML (links rewritten like the docs)."""
		h = self.docs.md.renderInline(text)
		return self.docs.html_links(h, "docs/" + src) if src else h

	# -----------------------------------------------------------------------------------------------------------
	# pages

	def build(self):
		self.load()
		if os.path.isdir(self.out):
			shutil.rmtree(self.out)
		os.makedirs(self.out)
		self.docs = docsmod.Docs(self.repo_url, self.ref, self.i18n.codes, self.i18n.default)
		# the Docs nav link's page: the first of the docs (the user manual's first chapter)
		self.docs_start = self.docs.pages[0]["out"] if self.docs.pages else "docs/index.html"
		shutil.copytree(repo.path("site", "static"), os.path.join(self.out, "static"))
		self.version_imports(os.path.join(self.out, "static", "js"))
		shutil.rmtree(os.path.join(self.out, "static", "img", "radios", "src"), ignore_errors=True)
		# the drawings with the boot screen in them follow the pages: its copy's scale depends on where they show it
		for b in self.boards:
			img = device.render(b, b["name"])
			self.write("static/img/radios/%s-frame.svg" % b["id"], img["frame"])
			b["frame_geometry"] = img["geometry"]
			b["render"] = img
			b["look_renders"] = {lk["id"]: device.render(b, lk["name"], lk["id"]) for lk in b["looks"]}
		with open(os.path.join(self.out, "static", "img", "social.png"), "wb") as f:
			f.write(social.png(social.card(self.boards)))
		self.tool = toolzip.write(os.path.join(self.out, "downloads"))
		data = self.json_data()
		for name, obj in data.items():
			self.write("data/" + name, json.dumps(obj, indent=1, ensure_ascii=False) + "\n")
		self.copy_firmware()
		for lang in self.i18n.codes:
			self.docs_assets(lang)
			self.home(lang)
			self.features_page(lang)
			self.flash_page(lang)
			self.support_pages(lang)
			self.codeplug_page(lang)
			self.btmodule_page(lang)
			self.docs_pages(lang)
			self.not_found(lang)
		for b in self.boards:
			# the drawing with the boot screen in its display; a radio without one: the bare frame
			boot = self.shots.scaled(b["gallery"], "boot") if device.has_display(b) else None
			drawn = lambda img: device.boot(img, boot) if boot is not None else img["frame"]
			self.write("static/img/radios/%s.svg" % b["id"], drawn(b["render"]))
			for look, img in b["look_renders"].items():
				self.write("static/img/radios/%s-%s.svg" % (b["id"], look), drawn(img))
		scales = self.shots.write(self.out)
		self.log("screenshots: " + ", ".join("%s x%d" % gk for gk in scales.items()))
		self.write(".nojekyll", "")
		self.check_links()
		for problem in i18n.check(self.i18n_dir):
			self.warn(problem)
		missing = self.i18n.unused_check()
		if missing:
			self.warn("keys missing from the %s catalog: %s" % (self.i18n.default, ", ".join(missing)))
		return self.warnings


	LINK = re.compile(r'(?:href|src)="([^"]*)"')

	def check_links(self):
		"""Every relative href and src in the pages names a file the build wrote (a directory: its index.html).
		The templates' own links are checked nowhere else (docs links: tools/check_doc_links.py)."""
		broken = {}
		for dirpath, _, files in os.walk(self.out):
			for f in files:
				if not f.endswith(".html"):
					continue
				page = os.path.join(dirpath, f)
				with open(page, encoding="utf-8") as fh:
					text = fh.read()
				for url in self.LINK.findall(text):
					url = html.unescape(url).split("#")[0].split("?")[0]
					if not url or re.match(r"[a-z][a-z0-9+.-]*:|//|\{\{", url):
						continue
					target = os.path.normpath(os.path.join(dirpath, url))
					if os.path.isdir(target):
						target = os.path.join(target, "index.html")
					if not os.path.exists(target):
						broken.setdefault(url, os.path.relpath(page, self.out))
		for url, page in sorted(broken.items()):
			self.warn("broken link %s (first in %s)" % (url, page))

	def version_imports(self, js_dir):
		"""Stamp the build into the scripts' relative imports (./x.js -> ./x.js?v=<git>), so a browser that cached
		one module of an earlier build doesn't mix it with the new ones (the pages stamp the entry scripts)."""
		for dirpath, _, files in os.walk(js_dir):
			for f in files:
				if f.endswith(".js"):
					p = os.path.join(dirpath, f)
					with open(p, encoding="utf-8") as fh:
						text = fh.read()
					text = re.sub(r'((?:from|import)\s+"\.{1,2}/[^"?]+\.js)"', r'\1?v=%s"' % self.asset_version, text)
					with open(p, "w", encoding="utf-8") as fh:
						fh.write(text)

	def copy_firmware(self):
		for m, img in self.releases:
			d = os.path.join(self.out, "firmware", m["board"])
			os.makedirs(d, exist_ok=True)
			shutil.copy2(img, d)
			shutil.copy2(img[:-4] + ".json", d)
			with open(img, "rb") as f:
				if hashlib.sha256(f.read()).hexdigest() != m["image"]["sha256"]:
					raise repo.SourceError("%s doesn't match its manifest" % img)
		if self.releases:
			self.log("firmware: %d image(s) from %s" % (len(self.releases), self.firmware))

	def docs_assets(self, lang):
		n = self.docs.copy_assets(os.path.join(self.out, self.i18n.prefix(lang)))
		if lang == self.i18n.default:
			self.log("docs: %d pages, %d other files" % (len(self.docs.pages), n))

	def home(self, lang):
		flagship = self.boards[0]
		ctx = {"flagship_id": flagship["id"], "flagship_name": flagship["name"]}
		content = self.tpl.render("home", ctx, lang)
		# the carousel's screens, all one height (site.css --shot-h)
		shot_h = shots.css_px(".carousel", "--shot-h")
		for g in set(re.findall(r'<figure class="carousel-slide"><img src="[^"]*static/img/screens/([^/"]+)/', content)):
			w, h = shots.size(g)
			self.shots.use(g, w * shot_h / h)
		# the drawing with the boot screen in the hero
		hero_h = shots.css_px(".hero-device img", "max-height")
		self.drawn(flagship, flagship["frame_geometry"], hero_h * flagship["frame_geometry"]["aspect"])
		self.page(lang, "index.html", self.t(lang, "home.title"), content, "home")

	def drawn(self, b, geometry, frame_w):
		"""A page shows b's drawing frame_w CSS pixels wide (at most), a screenshot in its display (if it has one)."""
		if geometry["screen_pct"] is None:
			return
		self.shots.use(b["gallery"], frame_w * geometry["screen_pct"]["width"] / 100)

	def state_cell(self, lang, state):
		return '<td class="st st-%s"><span aria-hidden="true">%s</span><span class="sr">%s</span></td>' % (
			state, {"on": "●", "off": "○", "nw": "…", "na": "✕"}[state], html.escape(self.t(lang, "state." + state)))

	def group_title(self, lang, g):
		key = "group." + docsmod.slug(g)
		return self.i18n.opt(lang, key, g)

	def board_title(self, lang, b, field="model"):
		"""A radio's name or model for a page, with PACKET/P's beta label (source/repo.json beta, tools/snapshot.py BETA), or
		"In development" for a radio RadioFoundry's board.toml [status] has below supported"""
		if b["status"] != "supported":
			return html.escape(b[field]) + ' <span class="badge badge-testing">%s</span>' % html.escape(
				self.t(lang, "status." + b["status"]))
		chip = ' <span class="chip chip-beta">%s</span>' % html.escape(self.t(lang, "status.beta")) if b.get("beta") else ""
		return html.escape(b[field]) + chip

	def modes_group(self, lang):
		"""The packet modes as a group of the PACKET/P features table: a row per NinoTNC mode, carried (●) or not (✕) on
		each radio (source/packet-modes.json, from DM32-packet's tools/packet_modes.py)"""
		modes = repo.packet_modes()
		boards = [b for b in self.boards if b["id"] in modes]
		if not boards:
			return ""
		rows = []
		for m in modes[boards[0]["id"]]:
			cells = []
			for b in self.boards:
				x = next((y for y in modes.get(b["id"], []) if y["nino"] == m["nino"]), None)
				cells.append(self.state_cell(lang, "on" if x and x["carried"] else "na"))
			name = self.i18n.opt(lang, "features.mode." + m["short"], m["name"])
			rows.append('<tr id="mode-%s" data-search="%s"><th scope="row"><span class="ftitle">%s</span></th>%s</tr>'
				    % (m["short"].lower(), html.escape(name), html.escape(name), "".join(cells)))
		return ('<tbody><tr class="group"><th colspan="%d" scope="rowgroup" id="packet-modes">%s</th></tr>%s</tbody>'
			% (len(self.boards) + 1, html.escape(self.t(lang, "features.modes_title")), "".join(rows)))

	def features_page(self, lang):
		bhead = "".join('<th scope="col">%s</th>' % self.board_title(lang, b) for b in self.boards)
		# PACKET/P: the groups of our own feature rows (site/data/feature-rows.md: Packet) get a table of their own
		# above RadioFoundry's
		self.caps = repo.capabilities()
		ours = ({f["group"] for name, f in repo.feature_rows().items()} | {c["group"] for c in self.caps}) - BENCH_ONLY
		groups, packet = [], []
		for g in self.groups:
			if g in BENCH_ONLY:
				continue
			rows = []
			for f in self.features:
				if f["group"] != g:
					continue
				cells = "".join(self.state_cell(lang, self.feature_state(b, f["name"])) for b in self.boards)
				chips = []
				for v in self.variants[1:]:
					if not any(f["name"] in b["config"][v["id"]] for b in self.boards
						   if f["name"] in b["config"]["full"]) and any(
							f["name"] in b["config"]["full"] for b in self.boards):
						chips.append('<span class="chip chip-out">%s</span>'
							     % html.escape(self.t(lang, "features.not_in", variant=self.vtitle(lang, v))))
				needs = f["needs"]["all"] + (["(%s)" % " | ".join(f["needs"]["any"])] if f["needs"]["any"] else [])
				size = " · ".join("%s %s B" % (k, v) for k, v in f["bytes"].items())
				rows.append(self.tpl.partial("feature_row", {
					"name": f["name"], "title": self.ftitle(lang, f), "help": self.fhelp(lang, f),
					"notes": f["notes"], "needs": ", ".join(needs) or "—", "size": size or "—",
					"cells": cells, "chips": "".join(chips), "anchor": f["name"].lower()}, lang))
			# PACKET/P: what the build does without a switch of its own (repo.capabilities), on when it has every
			# switch the capability needs
			for i, c in enumerate(x for x in self.caps if x["group"] == g):
				state = "on" if all(n in b["config"]["full"] for b in self.boards for n in c["needs"]) else "off"
				rows.append(self.tpl.partial("feature_row", {
					"name": " ".join(c["needs"]), "title": c["title"], "help": c["help"], "notes": "",
					"needs": ", ".join(c["needs"]), "size": "—",
					"cells": "".join(self.state_cell(lang, state) for b in self.boards), "chips": "",
					"anchor": "%s-%d" % (docsmod.slug(g), i + 1)}, lang))
			body = ('<tbody><tr class="group"><th colspan="%d" scope="rowgroup" id="%s">%s</th></tr>%s</tbody>'
				% (len(self.boards) + 1, docsmod.slug(g), html.escape(self.group_title(lang, g)), "".join(rows)))
			(packet if g in ours else groups).append(body)
		# the packet modes right after the Packet group, in the same table
		packet.insert(1 if packet else 0, self.modes_group(lang))
		ctx = {"board_head": bhead, "groups": "".join(groups), "packet_groups": "".join(packet),
		       "toc": "".join('<a href="#%s">%s</a>' % (docsmod.slug(g), html.escape(self.group_title(lang, g)))
				      for g in self.groups if g not in BENCH_ONLY and g not in ours)}
		self.page(lang, "features/index.html", self.t(lang, "features.title"),
			  self.tpl.render("features", ctx, lang), "features", nav="features")

	def flash_page(self, lang):
		# the radio's picture with its screen laid over it (static/js/flasher/radiotop.js)
		for b in self.boards:
			self.drawn(b, b["frame_geometry"], shots.css_px(".rt-pic", "max-width"))
		# the beta notice's text is in the page itself (beta_notice.html), not needed by the scripts
		subset = {k: v for k, v in self.i18n.subset(lang, ("flash.", "state.", "status.", "variant.", "group.", "feature.", "report.", "editor.qdmr.note.")).items()
			  if not k.startswith("flash.beta.")}
		strings = json.dumps(subset, ensure_ascii=False).replace("</", "<\\/")
		scripts = ('<script type="application/json" id="i18n">%s</script>'
			   '<script type="module" src="{{root}}static/js/flasher/app.js?v=%s"></script>' % (strings, self.asset_version))
		# the beta notice, opened once per browser session (static/js/flasher/beta.js)
		beta = self.tpl.partial("beta_notice", {"repo": self.repo_url, "home": "{{home}}"}, lang)	# page() fills in home
		self.page(lang, "flash/index.html", self.t(lang, "flash.title"), self.tpl.render("flash", {"beta": beta}, lang),
			  "flash", scripts=scripts, nav="flash")	# no flash log (flash_log.html): app.js API is null

	def support_pages(self, lang):
		"""Support: opening an issue, the reminder to update, and the support download (static/js/supportpage.js) with the About
		page as the way without a computer (docs/spec/support-info.md)."""
		strings = json.dumps(self.i18n.subset(lang, ("support.dl.", "flash.err.", "flash.net.", "flash.part.incomplete", "flash.progress.", "flash.stay_on_page")),
				     ensure_ascii=False).replace("</", "<\\/")
		scripts = ('<script type="application/json" id="i18n">%s</script>'
			   '<script type="module" src="{{root}}static/js/supportpage.js?v=%s"></script>' % (strings, self.asset_version))
		self.page(lang, "support/index.html", self.t(lang, "support.title"),
			  self.tpl.render("support", {"issues": self.repo_url + "/issues/new/choose"}, lang), "support",
			  scripts=scripts, nav="support")

	def btmodule_page(self, lang):
		"""The DM-36's Bluetooth module (static/js/btmodule, BT-PATCHER-PLAN.md): a task of the Install page
		(startView in static/js/flasher/app.js) with an address of its own"""
		strings = json.dumps(self.i18n.subset(lang, ("btmodule.", "flash.err.")), ensure_ascii=False).replace("</", "<\\/")
		scripts = ('<script type="application/json" id="i18n">%s</script>'
			   '<script type="module" src="{{root}}static/js/btmodule/app.js?v=%s"></script>' % (strings, self.asset_version))
		self.page(lang, "bluetooth/index.html", self.t(lang, "btmodule.title"), self.tpl.render("btmodule", {}, lang),
			  "bluetooth", scripts=scripts, nav="flash")

	def codeplug_page(self, lang):
		strings = json.dumps(self.i18n.subset(lang, ("editor.", "flash.part.", "flash.net.", "report.", "flash.progress.", "flash.stay_on_page")), ensure_ascii=False).replace("</", "<\\/")
		scripts = ('<script type="application/json" id="i18n">%s</script>'
			   # the searchable lists (editor/combo.js): a classic script, ahead of the editor's module
			   '<script src="{{root}}static/vendor/tom-select/tom-select.complete.min.js?v=%s"></script>'
			   '<script type="module" src="{{root}}static/js/editor/app.js?v=%s"></script>' % (strings, self.asset_version, self.asset_version))
		# ahead of site.css, whose rules give the lists the site's look
		styles = '<link rel="stylesheet" href="{{root}}static/vendor/tom-select/tom-select.default.css?v=%s">\n' % self.asset_version
		self.page(lang, "codeplug/index.html", self.t(lang, "editor.title"), self.tpl.render("codeplug", {}, lang),
			  "codeplug", description=self.t(lang, "editor.lead"), scripts=scripts, styles=styles, nav="codeplug", footer=self.reports_footer(lang))

	def errors_paragraph(self, lang):
		"""The error tracker's note, folded into the flasher's one privacy note: only when the build has an address."""
		return "<p>%s</p>" % html.escape(self.t(lang, "report.privacy_text")) if self.sentry_dsn else ""

	def reports_footer(self, lang):
		"""The privacy note on automatic error reports, on the pages that send them: only when the build has an address."""
		return self.tpl.partial("error_reports", {}, lang) if self.sentry_dsn else ""

	def docs_pages(self, lang):
		prefix = self.i18n.prefix(lang)
		sections = []
		for sec in docsmod.SECTIONS:
			pages = self.docs.section_pages(sec)
			if not pages:
				continue
			links = "".join('<li><a href="{{home}}%s">%s</a></li>' % (p["out"], html.escape(self.docs.title_for(p, lang)))
					for p in pages)
			sections.append(self.tpl.partial("docs_section", {
				"title": self.t(lang, "docs.section." + sec), "blurb": self.t(lang, "docs.blurb." + sec),
				"links": links}, lang))
		# PACKET/P: no docs home page; docs/index.html sends the visitor to the first page (Getting started), as the
		# nav's Docs link does (self.docs_start)
		start = posixpath.relpath(self.docs_start, "docs")
		self.write(prefix + "docs/index.html",
			   '<!doctype html>\n<html lang="%s"><head><meta charset="utf-8"><title>%s</title>'
			   '<meta http-equiv="refresh" content="0; url=%s"><link rel="canonical" href="%s"></head>'
			   '<body><p><a href="%s">%s</a></p></body></html>\n'
			   % (lang, html.escape(self.t(lang, "docs.title")), start, html.escape(SITE_URL + self.docs_start), start,
			      html.escape(self.t(lang, "docs.title"))))
		for sec in docsmod.SECTIONS:
			pages = self.docs.section_pages(sec)
			for i, p in enumerate(pages):
				if p["out"] == "docs/index.html":
					continue	# docs/README.md, if one appears, would shadow the docs home
				body, toc, fallback = self.docs.render(p, lang)
				here = posixpath.dirname(p["out"])
				side = self.doc_side(pages, p, here, lang)
				toc_html = "".join('<li class="l%d"><a href="#%s">%s</a></li>' % (lvl, hid, html.escape(text))
						   for lvl, hid, text in toc)
				prev_next = ""
				if sec == "user":
					prev = pages[i - 1] if i > 0 else None
					nxt = pages[i + 1] if i + 1 < len(pages) else None
					prev_next = "".join('<a class="%s" href="%s">%s</a>' % (cls, docsmod.relpath(q["out"], here),
										 html.escape(self.docs.title_for(q, lang)))
						    for cls, q in (("prev", prev), ("next", nxt)) if q)
				ctx = {"body": body, "side": side, "toc": toc_html, "section": self.t(lang, "docs.section." + sec),
				       "source": "%s/blob/%s/%s" % (self.repo_url, self.ref, p["src"]), "prev_next": prev_next,
				       "fallback": ('<p class="notice">%s</p>' % html.escape(self.t(lang, "docs.fallback")))
				       if fallback else ""}
				if fallback:	# the default language's text on another language's page: say so to browsers and readers
					ctx["body"] = '<div lang="%s">%s</div>' % (self.i18n.default, body)
				self.page(lang, p["out"], self.docs.title_for(p, lang), self.tpl.render("doc", ctx, lang), "doc",
					  nav="docs")

	def doc_side(self, pages, current, here, lang):
		"""The side bar's list of a section's pages. A chapter's sub pages (docs/user/03-packet/*.md beside
		docs/user/03-packet.md) nest under it."""
		def item(q):
			return '<a href="%s"%s>%s</a>' % (docsmod.relpath(q["out"], here),
							   ' aria-current="page"' if q is current else "",
							   html.escape(self.docs.title_for(q, lang)))
		out, i = [], 0
		while i < len(pages):
			q = pages[i]
			folder = q["src"][:-len(".md")] + "/"
			kids = []
			while i + 1 < len(pages) and pages[i + 1]["src"].startswith(folder):
				i += 1
				kids.append(pages[i])
			sub = '<ul class="sub">%s</ul>' % "".join("<li>%s</li>" % item(k) for k in kids) if kids else ""
			out.append("<li>%s%s</li>" % (item(q), sub))
			i += 1
		return "".join(out)

	def not_found(self, lang):
		"""404.html in each language's tree: Pages serves the one nearest the missing address (/es/x: es/404.html)."""
		self.page(lang, "404.html", self.t(lang, "notfound.title"), self.tpl.render("notfound", {}, lang), "404")
