"""Chromatica test suite: static checks, then the game driven in Chrome with Playwright.

Usage:  python tests/run_tests.py [--quick] [--shots DIR]
Exit code 0 means every check passed. Needs Playwright (pip install playwright) and Google Chrome,
or Playwright's own Chromium (python -m playwright install chromium).
"""
import argparse
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
for key in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy"):
    os.environ.pop(key, None)
os.environ["NO_PROXY"] = "localhost,127.0.0.1"

results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    tail = f"  -- {detail}" if detail and not ok else ""
    print(f"{'PASS' if ok else 'FAIL'}  {name}{tail}", flush=True)


# ---------------------------------------------------------------- static
def static_checks():
    sources = {p.relative_to(ROOT).as_posix(): p.read_text(encoding="utf-8") for p in list((ROOT / "src").glob("*.js")) + [ROOT / "index.html", ROOT / "css" / "style.css", ROOT / "sw.js"]}

    emoji = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF]")
    hits = [name for name, text in sources.items() if emoji.search(text)]
    check("G10 no emoji in the interface sources", not hits, hits)

    bad = []
    for path in list(ROOT.rglob("*.js")) + list(ROOT.rglob("*.css")) + list(ROOT.rglob("*.html")) + list(ROOT.rglob("*.md")) + list(ROOT.rglob("*.json")):
        if "vendor" in path.parts or ".git" in path.parts:
            continue
        raw = path.read_bytes()
        if raw.startswith(b"\xef\xbb\xbf") or b"\xc3\xa2\xe2\x82\xac" in raw:
            bad.append(str(path.relative_to(ROOT)))
    check("G10 no BOM or mojibake in text files", not bad, bad)

    sw = sources["sw.js"]
    shell = re.findall(r"'([^']+)'", sw.split("const SHELL = [")[1].split("];")[0])
    missing = [f for f in shell if f != "./" and not (ROOT / f.split("?")[0]).exists()]
    check("G6 every offline shell file exists", not missing, missing)
    scripts = re.findall(r'<script src="([^"]+)"', sources["index.html"])
    not_cached = [s for s in scripts if s not in shell]
    check("G6 every script the page loads is in the offline shell", not not_cached, not_cached)

    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    icons_ok = all((ROOT / i["src"]).exists() for i in manifest.get("icons", []))
    check("G6 manifest: standalone, icons exist", manifest.get("display") == "standalone" and icons_ok and len(manifest.get("icons", [])) >= 2)
    check("G6 apple-touch-icon exists and is linked", (ROOT / "icons" / "apple-touch-icon.png").exists() and 'rel="apple-touch-icon"' in sources["index.html"])

    html = sources["index.html"]
    title = re.search(r"<title>(.*?)</title>", html, re.S)
    desc = re.search(r'<meta name="description" content="([^"]+)"', html)
    check("G7 title of at least 10 characters and a description of at least 25", title and len(title.group(1)) >= 10 and desc and len(desc.group(1)) >= 25)
    check("G7 exactly one h1", len(re.findall(r"<h1[\s>]", html)) == 1)
    check("G7 viewport meta", 'name="viewport"' in html)

    versions = json.loads((ROOT / "versions.json").read_text(encoding="utf-8"))
    core = sources["src/00-core.js"]
    v = re.search(r"CH.VERSION = '([^']+)'", core).group(1)
    newest = versions["releases"][0]
    check("G9 versions.json newest entry is the running version", newest.get("version") == v and newest.get("changes"), f"{newest.get('version')} vs {v}")
    sw_cache = re.search(r"const CACHE = 'chromatica-(\d+)'", sw)
    build = re.search(r"CH.BUILD = (\d+)", core)
    check("G9 the offline cache name follows the build number", sw_cache and build and sw_cache.group(1) == build.group(1))


# ---------------------------------------------------------------- browser
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def wait_for(page, expr, timeout):
    try:
        page.wait_for_function(expr, timeout=timeout, polling=200)
        return True
    except Exception:
        return False


def finish_panels(page, limit=8, pick=0):
    """Answer every dialogue panel in a row (the prologue, a moment, a spirit), always the same option."""
    n = 0
    while n < limit and wait_for(page, "CH.UI.current === 's-reflect'", 1500):
        page.click("#s-reflect .speech")
        wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", 3000)
        count = page.locator("#rf-answers button").count()
        page.click(f"#rf-answers button >> nth={min(pick, count - 1)}")
        page.wait_for_timeout(250)
        n += 1
    return n


def launch(p):
    args = ["--enable-gpu", "--use-angle=metal", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]
    try:
        return p.chromium.launch(channel="chrome", headless=True, args=args)
    except Exception:
        return p.chromium.launch(headless=True, args=args)


def browser_checks(quick, shots):
    from playwright.sync_api import sync_playwright

    httpd = serve()
    base = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    with sync_playwright() as p:
        browser = launch(p)

        # ---------- desktop: the whole journey
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base + "?test&mute")
        page.wait_for_timeout(800)
        page.click("#b-begin")
        page.wait_for_timeout(500)
        check("G1 desktop boots to the title", page.evaluate("CH.Game.state") == "title" and page.is_visible("#s-title"))

        texts = page.evaluate("""() => { const en = CH.UI_TEXT.en, id = CH.UI_TEXT.id;
            const missingId = Object.keys(en).filter(k => !(k in id)); const missingEn = Object.keys(id).filter(k => !(k in en));
            const lore = []; Object.keys(CH.LORE).forEach(r => ['epithet','intro','speech','question','aura','traits'].forEach(f => { const v = CH.LORE[r][f]; if (!v || !v.en || !v.id) lore.push(r + '.' + f); }));
            Object.keys(CH.LORE).forEach(r => CH.LORE[r].answers.forEach((a, i) => { if (!a[0].en || !a[0].id) lore.push(r + '.answer' + i); }));
            const used = Array.from(document.querySelectorAll('[data-t]')).map(e => e.getAttribute('data-t')).filter(k => !(k in en));
            return { missingId, missingEn, lore, used, realms: Object.keys(CH.LORE).length }; }""")
        check("G8 every interface string exists in English and Bahasa Indonesia", not texts["missingId"] and not texts["missingEn"] and not texts["used"], texts)
        check("G8 all twelve archetypes have their lore in both languages", texts["realms"] == 12 and not texts["lore"], texts["lore"][:5])

        world = page.evaluate("""() => { const W = CH.WORLD, out = { wet: [], bridges: [], colours: [] };
            CH.Spirits.motes.forEach(m => { if (CH.World.height(m.mesh.position.x, m.mesh.position.z) < W.sea + 1) out.wet.push(m.realm.id + m.k); });
            CH.REALMS.forEach(r => { for (let d = W.prismR - 2; d < W.lakeR + 40; d += 3) { const h = CH.World.height(Math.sin(r.angle) * d, Math.cos(r.angle) * d); if (h < W.sea + 0.5) { out.bridges.push(r.id + '@' + d); break; } } });
            const want = {ray:'#F59E0B',citrine:'#EAB308',ember:'#EA580C',rose:'#E11D48',bloom:'#DB2777',violet:'#7C3AED',indigo:'#4F46E5',cerulean:'#0284C7',teal:'#0D9488',jade:'#16A34A',stone:'#64748B',dusk:'#3730A3'};
            CH.REALMS.forEach(r => { if (r.main.toUpperCase() !== want[r.id]) out.colours.push(r.id); });
            return { motes: CH.Spirits.motes.length, spirits: CH.Spirits.list.length, ...out }; }""")
        check("G2 twelve spirits and sixty motes, every mote on dry land", world["spirits"] == 12 and world["motes"] == 60 and not world["wet"], world)
        check("G2 every region has a dry bridge from the Prism", not world["bridges"], world["bridges"])
        check("G2 the twelve colours are the Chromatica palette", not world["colours"], world["colours"])

        page.click("#b-new")
        ok = wait_for(page, "CH.UI.current === 's-reflect'", 10000)
        page.click("#s-reflect .speech")
        page.click("#rf-answers button:has-text('Jade')")
        check("S1 a new journey opens with the Light asking which colour you think you are", ok and page.evaluate("CH.Save.data.declared") == "jade")
        done = finish_panels(page, pick=1)
        ok = wait_for(page, "CH.Game.state === 'explore'", 10000)
        acts = page.evaluate("CH.Save.data.acts.map(a => a.i)")
        check("S1 the prologue plays three moments, then you stand on the Prism island", ok and page.is_visible("#s-hud") and sorted(acts) == [0, 1, 2], {"panels": done, "acts": acts})
        page.evaluate("CH.Game.tut = null; CH.UI.tutorial(null)")
        start = page.evaluate("CH.Player.pos.toArray()")
        page.keyboard.down("KeyW")
        page.wait_for_timeout(1800)
        page.keyboard.up("KeyW")
        moved = page.evaluate("CH.Player.pos.toArray()")
        dist = ((moved[0] - start[0]) ** 2 + (moved[2] - start[2]) ** 2) ** 0.5
        check("G3 W walks forward", dist > 5, {"start": start, "end": moved})
        page.keyboard.press("Space")
        page.wait_for_timeout(250)
        check("G3 Space jumps", page.evaluate("CH.Player.airTime > 0 || !CH.Player.grounded"))
        page.wait_for_timeout(900)

        # sharpness and the GPU cost of one frame in a dense region
        page.evaluate("CH.debug.teleport(Math.sin(CH.REALMS[4].angle) * 260, Math.cos(CH.REALMS[4].angle) * 260, CH.REALMS[4].angle)")
        page.wait_for_timeout(2000)
        st = page.evaluate("CH.debug.state()")
        check("G4 desktop draws at least 1 pixel per CSS pixel with MSAA", st["dpr"] >= 1 and st["samples"] >= 2, st)
        page.evaluate("CH.Save.settings.quality = 'balanced'; CH.R.dyn = 1; CH.R.setLevel('balanced'); CH.R.resize()")
        page.wait_for_timeout(500)
        runs = []
        for _ in range(3):
            full = page.evaluate("CH.debug.bench(60)")
            page.evaluate("CH.World.group.visible = false; CH.FX.points.visible = false")
            empty = page.evaluate("CH.debug.bench(60)")
            page.evaluate("CH.World.group.visible = true; CH.FX.points.visible = true")
            runs.append((full["p50"], empty["p50"]))
        bench = full
        bench["p50"] = min(r[0] for r in runs)
        bench["empty_p50"] = min(r[1] for r in runs)
        check("G5 one frame in the Bloom meadow costs 16.7 ms or less at Balanced on this GPU (best of three)", bench["p50"] <= 16.7, bench)
        print("      bench:", bench, "(absolute 16.7 ms target depends on machine load)", flush=True)
        page.evaluate("CH.Save.settings.quality = 'auto'")
        if shots:
            page.screenshot(path=str(Path(shots) / "desktop-explore.jpg"), type="jpeg", quality=80)

        # a story moment on the Emberfall road, then the Mirror
        page.evaluate("(() => { const s = CH.Story.stones.find(x => x.mi === CH.Story.next('ember')); CH.debug.teleport(s.x + 2, s.z, 0); })()")
        ok = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf('Ember') >= 0)", 5000)
        page.keyboard.press("KeyE")
        played = finish_panels(page, limit=1, pick=0)
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        check("S2 a standing stone on the Emberfall road plays its moment and records the choice", ok and played == 1 and page.evaluate("CH.Story.done(3)"))
        page.evaluate("CH.debug.answer(4, 0)")
        trust = page.evaluate("CH.Save.data.trust")
        page.click("#b-mirror")
        ok = wait_for(page, "CH.UI.current === 's-mirror'", 3000)
        shown = page.evaluate("document.getElementById('mirror-body').dataset.primary")
        expect = page.evaluate("CH.Colours.reading(CH.Save.data.acts, CH.Save.data.declared).primary")
        game_acts = page.evaluate("CH.Save.data.acts")
        check("S3 the Mirror shows the reading of your choices, with the colour you picked beside it", ok and shown == expect and "Jade" in page.inner_text("#mirror-body"), {"shown": shown, "expect": expect})
        page.click("#b-mirror-back")
        wait_for(page, "CH.Game.state === 'explore'", 3000)

        # chime, motes, waking Ray
        page.evaluate("(() => { const m = CH.Spirits.motes.find(x => x.i === 0 && !x.found); CH.debug.teleport(m.mesh.position.x + 30, m.mesh.position.z, 0); })()")
        page.wait_for_timeout(300)
        page.keyboard.press("KeyF")
        page.wait_for_timeout(300)
        check("G3 F chimes and nearby motes answer with light", page.evaluate("CH.Spirits.motes.some(x => x.revealed > 0)"))
        page.evaluate("""(() => { const P = CH.Player; window.__got = 0; CH.Spirits.motes.filter(x => x.i === 0).forEach(m => { P.place(m.mesh.position.x, m.mesh.position.z); P.pos.y = m.mesh.position.y - 1.2; CH.Game.update(1 / 60); }); })()""")
        found = page.evaluate("CH.Save.moteCount('ray')")
        check("G3 walking into motes collects them; five wake the spirit", found == 5 and page.evaluate("CH.Spirits.list[0].state") == "stirring", found)
        page.evaluate("CH.debug.toShrine(0)")
        ok = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action)", 5000)
        check("G3 at the shrine the prompt offers to wake Ray", ok)
        page.keyboard.press("KeyE")
        check("G3 Ray speaks and asks its question", wait_for(page, "CH.UI.current === 's-reflect'", 5000))
        page.click("#s-reflect .speech")
        wait_for(page, "document.querySelectorAll('#rf-answers button').length === 3", 5000)
        page.click("#rf-answers button >> nth=0")
        ok = wait_for(page, "CH.Game.state === 'explore' && CH.World.restoreU[0].value > 0.99", 12000)
        saved = page.evaluate("JSON.parse(localStorage.getItem('chromatica.save.v2'))")
        check("G3 Ray wakes, its colour returns, and the answer is saved", ok and saved["restored"].get("ray") and saved["answers"].get("ray") == 0, {k: saved.get(k) for k in ("restored", "answers")})

        # map and pause
        page.keyboard.press("KeyM")
        page.wait_for_timeout(300)
        check("G1 M opens the map of the Wheel", page.is_visible("#s-map") and "1" in page.inner_text("#mp-title"))
        page.click("#b-map-back")
        page.wait_for_timeout(200)
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("G1 Escape pauses", page.evaluate("CH.Game.state") == "paused")
        page.click("#b-pz-settings")
        page.wait_for_timeout(200)
        page.click("#set-lang button[data-k='1']")
        page.wait_for_timeout(200)
        check("G8 switching to Bahasa Indonesia relabels the interface", page.inner_text("#b-set-back").strip().upper() == "SELESAI")
        page.click("#set-lang button[data-k='0']")
        page.click("#b-set-back")
        page.click("#b-quit")
        page.wait_for_timeout(300)

        # saved across a reload
        page.reload()
        page.wait_for_timeout(800)
        page.click("#b-begin")
        page.wait_for_timeout(300)
        check("G3 after a reload, Continue is offered with one region awake", page.is_visible("#b-continue") and "1" in page.inner_text("#continue-meta"))
        page.click("#b-continue")
        ok = wait_for(page, "CH.Game.state === 'explore'", 10000)
        check("G3 Continue restores the journey (Ray awake, motes kept)", ok and page.evaluate("CH.Spirits.list[0].state === 'awake' && CH.Spirits.motes.filter(m => m.found).length === 5"))

        # every region can be woken, then the Prism shows the Aura
        realms = [1, 6, 11] if quick else list(range(1, 12))
        bad = []
        for i in realms:
            page.evaluate(f"CH.debug.collect({i}); CH.debug.toShrine({i})")
            if not wait_for(page, f"!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf(CH.REALMS[{i}].name) >= 0)", 5000):
                bad.append((i, "no prompt"))
                continue
            page.evaluate("CH.Game.prompt.action()")
            if not wait_for(page, "CH.UI.current === 's-reflect'", 5000):
                bad.append((i, "no dialogue"))
                continue
            page.click("#s-reflect .speech")
            wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", 5000)
            count = page.locator("#rf-answers button").count()
            page.click(f"#rf-answers button >> nth={min(i % 3, count - 1)}")
            if not wait_for(page, f"CH.Game.state === 'explore' && CH.Spirits.list[{i}].state === 'awake'", 15000):
                bad.append((i, "not awake"))
        check(f"G2 {len(realms)} more regions wake through their spirits", not bad, bad)
        if quick:
            page.evaluate("CH.REALMS.forEach((r, i) => { if (!CH.Save.data.restored[r.id]) { CH.Save.data.restored[r.id] = true; CH.Save.data.answers[r.id] = i % 3; CH.Spirits.list[i].state = 'awake'; } })")
        page.evaluate("CH.debug.teleport(0, 10, Math.PI)")
        ok = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action)", 5000)
        check("G3 with all twelve awake, the Prism calls", ok and page.evaluate("CH.Spirits.allAwake()"))
        page.keyboard.press("KeyE")
        ok = wait_for(page, "CH.UI.current === 's-aura'", 5000)
        page.wait_for_timeout(800)
        aura = page.evaluate("(() => { const c = document.getElementById('aura-card'); const d = c.getContext('2d').getImageData(540, 330, 1, 1).data; return { name: document.getElementById('au-name').textContent, px: Array.from(d), saved: CH.Save.data.aura }; })()")
        check("G3 the Prism shows the Aura card, drawn and saved", ok and aura["name"] and aura["saved"] and sum(aura["px"][:3]) > 0, aura)
        if shots:
            page.screenshot(path=str(Path(shots) / "desktop-aura.jpg"), type="jpeg", quality=80)
        page.click("#b-au-done")
        page.wait_for_timeout(500)
        check("G3 Keep walking returns to the world", page.evaluate("CH.Game.state") == "explore")

        page.evaluate("CH.Game.title()")
        page.click("#b-versions")
        page.wait_for_timeout(400)
        check("G9 version history opens with the running version", page.is_visible("#s-versions") and page.locator("#versions-list details").count() >= 1)
        check("G1 no errors on desktop", not errors, errors[:5])
        ctx.close()

        # ---------- phone: touch walking, layout, sharpness
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
                                  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        page = ctx.new_page()
        perrors = []
        page.on("console", lambda m: perrors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: perrors.append(str(e)))
        page.goto(base + "?test&mute")
        page.wait_for_timeout(800)
        page.tap("#b-begin")
        page.wait_for_timeout(500)

        def layout_audit():
            return page.evaluate("""() => { const out = { overflow: document.documentElement.scrollWidth > window.innerWidth + 1, small: [], tiny: [] };
                document.querySelectorAll('#ui .screen.on button, #ui .screen.on input').forEach(el => { const r = el.getBoundingClientRect(); if (getComputedStyle(el).pointerEvents === 'none') return; if (r.width && r.height && (r.height < 44 || r.width < 44)) out.small.push((el.id || el.textContent.trim().slice(0, 20)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
                document.querySelectorAll('#ui .screen.on *').forEach(el => { if (!Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) return; const fs = parseFloat(getComputedStyle(el).fontSize); const r = el.getBoundingClientRect(); if (r.width && fs < 12) out.tiny.push((el.id || el.className) + ' ' + fs); });
                return out; }""")

        audits = {"title": layout_audit()}
        page.evaluate("CH.Game.openSettings('title')")
        page.wait_for_timeout(300)
        audits["settings"] = layout_audit()
        page.evaluate("CH.Game.title()")
        page.tap("#b-new")
        wait_for(page, "CH.UI.current === 's-reflect'", 10000)
        audits["story panel"] = layout_audit()
        finish_panels(page)
        wait_for(page, "CH.Game.state === 'explore'", 10000)
        page.evaluate("CH.Game.tut = null; CH.UI.tutorial(null); CH.Player.device = 'touch'")
        page.wait_for_timeout(300)
        audits["explore"] = layout_audit()
        page.evaluate("CH.Game.openMap()")
        page.wait_for_timeout(300)
        audits["map"] = layout_audit()
        page.evaluate("CH.Game.resume()")
        problems = {k: v for k, v in audits.items() if v["overflow"] or v["small"] or v["tiny"]}
        check("G7 phone screens: no overflow, tap targets 44 px, no text under 12 px", not problems, problems)
        st = page.evaluate("CH.debug.state()")
        check("G4 phone draws at least 1.5 pixels per CSS pixel with MSAA", st["dpr"] >= 1.5 and st["samples"] >= 2, st)
        start = page.evaluate("CH.Player.pos.toArray()")
        cdp = ctx.new_cdp_session(page)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 90, "y": 700}]})
        page.wait_for_timeout(100)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 90, "y": 640}]})
        page.wait_for_timeout(1500)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        moved = page.evaluate("CH.Player.pos.toArray()")
        dist = ((moved[0] - start[0]) ** 2 + (moved[2] - start[2]) ** 2) ** 0.5
        check("G1 touch: the left stick walks", dist > 3, {"start": start, "end": moved})
        if shots:
            page.screenshot(path=str(Path(shots) / "phone-explore.jpg"), type="jpeg", quality=80)
        check("G1 no errors on the phone", not perrors, perrors[:5])
        ctx.close()

        # ---------- M0: the text prototype of the colour system (lab/m0.html)
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        merrors = []
        page.on("console", lambda m: merrors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: merrors.append(str(e)))
        page.goto(base.replace("index.html", "lab/m0.html"))
        page.wait_for_timeout(300)
        check("M0 data: every moment has 3 or 4 options, every tag is one of the twelve, English and Indonesian complete", page.evaluate("M0.validate()") == [], page.evaluate("M0.validate()"))
        reach = page.evaluate("M0.reachable()")
        check("M0 every one of the twelve colours can come out on top", all(r["c"] == r["primary"] for r in reach), reach)
        sim = page.evaluate("M0.simulate(4000, 11)")
        check("M0 random answers spread out: no colour is on top for more than 20 percent", max(sim.values()) < 0.2 and min(sim.values()) > 0.02, sim)
        page.click("#l-id")
        page.click("#go")
        page.click("#skip")
        for i in range(21):
            page.click(".opts button >> nth=%d" % (i % 4 if i % 4 < 3 else 0))
        page.wait_for_timeout(300)
        check("M0 a full run in Bahasa Indonesia ends in a reading with a wheel and three companions",
              page.is_visible("#wheel") and page.locator("#app .card").count() >= 8 and "pilihanmu" in page.inner_text("#app").lower())
        same = page.evaluate("(acts) => M0.reading(acts).primary", game_acts) == expect
        check("S3 the colour test and the game read the same choices the same way", same, {"game": expect})
        check("M0 no errors", not merrors, merrors[:5])
        ctx.close()
        browser.close()
    httpd.shutdown()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true", help="wake three more regions instead of all")
    ap.add_argument("--shots", help="folder for screenshots")
    ap.add_argument("--static", action="store_true", help="static checks only")
    a = ap.parse_args()
    if a.shots:
        Path(a.shots).mkdir(parents=True, exist_ok=True)
    static_checks()
    if not a.static:
        browser_checks(a.quick, a.shots)
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
