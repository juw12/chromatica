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

        # ---------- desktop: full flow
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base + "?test&mute&autoplay")
        page.wait_for_timeout(600)
        page.click("#b-begin")
        page.wait_for_timeout(500)
        st = page.evaluate("CH.debug.state()")
        check("G1 desktop boots to the title", st["state"] == "title" and page.is_visible("#s-title"), st)

        texts = page.evaluate("""() => { const en = CH.UI_TEXT.en, id = CH.UI_TEXT.id;
            const missingId = Object.keys(en).filter(k => !(k in id)); const missingEn = Object.keys(id).filter(k => !(k in en));
            const lore = []; Object.keys(CH.LORE).forEach(r => ['epithet','intro','speech','question','aura','traits'].forEach(f => { const v = CH.LORE[r][f]; if (!v || !v.en || !v.id) lore.push(r + '.' + f); }));
            Object.keys(CH.LORE).forEach(r => CH.LORE[r].answers.forEach((a, i) => { if (!a[0].en || !a[0].id) lore.push(r + '.answer' + i); }));
            const used = Array.from(document.querySelectorAll('[data-t]')).map(e => e.getAttribute('data-t')).filter(k => !(k in en));
            return { missingId, missingEn, lore, used, realms: Object.keys(CH.LORE).length }; }""")
        check("G8 every interface string exists in English and Bahasa Indonesia", not texts["missingId"] and not texts["missingEn"] and not texts["used"], texts)
        check("G8 all twelve archetypes have lore in both languages", texts["realms"] == 12 and not texts["lore"], texts["lore"][:5])

        page.click("#b-wheel")
        page.wait_for_timeout(500)
        check("G1 the Wheel opens on realm I", page.is_visible("#s-wheel") and page.inner_text("#rc-name").strip().upper() == "RAY")
        page.click("#b-play")
        ok = wait_for(page, "CH.Game.state === 'play' && CH.Enemies.spawned > 0", 30000)
        st = page.evaluate("CH.debug.state()")
        check("G2 realm I starts and spawns enemies", ok and st["realm"] == "ray", st)

        # sharpness, and the cost of one frame on this machine's GPU (gl.finish, so browser frame pacing does not count)
        page.wait_for_timeout(2500)
        st = page.evaluate("CH.debug.state()")
        check("G4 desktop draws at least 1 pixel per CSS pixel with MSAA", st["dpr"] >= 1 and st["samples"] >= 2, st)
        page.evaluate("CH.Save.settings.quality = 'balanced'; CH.R.dyn = 1; CH.R.setLevel('balanced'); CH.R.resize()")
        page.wait_for_timeout(500)
        bench = page.evaluate("CH.debug.bench(90)")
        check("G5 one frame of realm play costs 16.7 ms or less at the median (balanced, this GPU)", bench["p50"] <= 16.7, bench)
        print("      bench:", bench, flush=True)
        page.evaluate("CH.Save.settings.quality = 'auto'")
        if shots:
            page.screenshot(path=str(Path(shots) / "desktop-play.jpg"), type="jpeg", quality=80)

        # pause and settings
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        check("G1 Escape pauses", page.evaluate("CH.Game.state") == "paused" and page.is_visible("#s-pause"))
        page.click("#b-pz-settings")
        page.wait_for_timeout(300)
        page.click("#set-lang button[data-k='1']")
        page.wait_for_timeout(200)
        check("G8 switching to Bahasa Indonesia relabels the interface", page.inner_text("#b-set-back").strip().upper() == "SELESAI")
        page.click("#set-lang button[data-k='0']")
        page.click("#b-set-back")
        page.wait_for_timeout(200)
        page.click("#b-resume")
        page.wait_for_timeout(300)
        check("G1 resume returns to play", page.evaluate("CH.Game.state") == "play")

        # win the realm: jump to the Hollow, defeat it, answer, results, unlock
        page.evaluate("CH.debug.jump(50)")
        ok = wait_for(page, "CH.Boss.active && CH.Boss.t > 3.2", 40000)
        st = page.evaluate("CH.debug.state()")
        check("G2 the Hollow of realm I appears", ok, st)
        page.evaluate("CH.debug.winBoss()")
        check("G3 after the Hollow, Ray asks its question", wait_for(page, "CH.UI.current === 's-reflect'", 30000))
        page.click("#s-reflect .speech")
        page.wait_for_timeout(400)
        page.click("#rf-answers button >> nth=0")
        page.wait_for_timeout(500)
        check("G3 results screen with a rank", page.is_visible("#s-results") and page.inner_text("#rs-rank").strip() in ("S", "A", "B", "C", "D"))
        saved = page.evaluate("JSON.parse(localStorage.getItem('chromatica.save.v1'))")
        check("G3 progress is saved: realm I cleared, realm II unlocked, answer kept", saved["realms"]["ray"]["cleared"] and saved["unlocked"] >= 2 and saved["answers"].get("ray") == 0, saved)
        page.click("#b-rs-next")
        page.wait_for_timeout(800)
        check("G3 continue goes to the Wheel on realm II", page.is_visible("#s-wheel") and page.inner_text("#rc-name").strip().upper() == "CITRINE")
        page.reload()
        page.wait_for_timeout(600)
        page.click("#b-begin")
        page.wait_for_timeout(400)
        check("G3 after a reload, Continue offers realm II", page.is_visible("#b-continue") and "Citrine" in page.inner_text("#continue-meta"))

        # faded: lose every layer, retry from the movement
        page.evaluate("CH.debug.start(1, 20)")
        page.wait_for_timeout(1500)
        page.evaluate("CH.Player.invuln = 0; CH.debug.hurt(); CH.Player.invuln = 0; CH.debug.hurt(); CH.Player.invuln = 0; CH.debug.hurt()")
        check("G3 losing every layer fades the realm", wait_for(page, "CH.UI.current === 's-faded'", 15000))
        page.click("#b-fd-retry")
        wait_for(page, "CH.Game.state === 'play'", 10000)
        page.wait_for_timeout(300)
        st = page.evaluate("CH.debug.state()")
        check("G3 retry resumes from the second movement", st["state"] == "play" and 19.5 <= st["bar"] <= 23, st)

        # every realm: builds, plays, its Hollow appears and falls
        realms = [0, 5, 11] if quick else list(range(12))
        bad = []
        for i in realms:
            page.evaluate(f"CH.debug.start({i}, 51)")
            ok_boss = wait_for(page, "CH.Game.state === 'play' && CH.Boss.active && CH.Boss.t > 3.2", 40000)
            st = page.evaluate("CH.debug.state()")
            page.evaluate("CH.debug.winBoss()")
            ok_won = wait_for(page, "CH.Game.state === 'won'", 5000)
            if not (ok_boss and ok_won):
                bad.append((i, st["state"], st["boss"], page.evaluate("CH.Game.state")))
        check(f"G2 {len(realms)} realms reach and defeat their Hollow", not bad, bad)

        # the Aura after twelve clears
        page.evaluate("""() => { const d = CH.Save.data; CH.REALMS.forEach((r, i) => { d.realms[r.id] = { best: 1000 + i, rank: 'A', cleared: true, plays: 1 }; d.answers[r.id] = i % 3; }); d.unlocked = 12; CH.Save.save(); CH.Game.showAura(true); }""")
        page.wait_for_timeout(1200)
        aura = page.evaluate("(() => { const c = document.getElementById('aura-card'); const d = c.getContext('2d').getImageData(540, 330, 1, 1).data; return { name: document.getElementById('au-name').textContent, px: Array.from(d), saved: CH.Save.data.aura }; })()")
        check("G3 the Aura card is drawn and saved", page.is_visible("#s-aura") and aura["name"] and aura["saved"] and sum(aura["px"][:3]) > 0, aura)
        if shots:
            page.screenshot(path=str(Path(shots) / "desktop-aura.jpg"), type="jpeg", quality=80)

        # version history
        page.evaluate("CH.Game.title()")
        page.wait_for_timeout(300)
        page.click("#b-versions")
        page.wait_for_timeout(500)
        check("G9 version history opens with the running version", page.is_visible("#s-versions") and page.locator("#versions-list details").count() >= 1)
        check("G1 no errors on desktop", not errors, errors[:5])
        ctx.close()

        # ---------- phone: touch, layout, sharpness
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
                                  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        page = ctx.new_page()
        perrors = []
        page.on("console", lambda m: perrors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: perrors.append(str(e)))
        page.goto(base + "?test&mute")
        page.wait_for_timeout(600)
        page.tap("#b-begin")
        page.wait_for_timeout(500)

        def layout_audit():
            return page.evaluate("""() => { const out = { overflow: document.documentElement.scrollWidth > window.innerWidth + 1, small: [], tiny: [] };
                document.querySelectorAll('#ui .screen.on button, #ui .screen.on input').forEach(el => { const r = el.getBoundingClientRect(); if (getComputedStyle(el).pointerEvents === 'none' || getComputedStyle(el.parentElement).pointerEvents === 'none') return; if (r.width && r.height && (r.height < 44 || r.width < 44)) out.small.push((el.id || el.textContent.trim().slice(0, 20)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
                document.querySelectorAll('#ui .screen.on *').forEach(el => { if (!el.childNodes.length || !Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) return; const fs = parseFloat(getComputedStyle(el).fontSize); const r = el.getBoundingClientRect(); if (r.width && fs < 12) out.tiny.push((el.id || el.className) + ' ' + fs); });
                return out; }""")

        audits = {}
        audits["title"] = layout_audit()
        page.tap("#b-wheel")
        page.wait_for_timeout(500)
        audits["wheel"] = layout_audit()
        page.evaluate("CH.Game.openSettings('title')")
        page.wait_for_timeout(300)
        audits["settings"] = layout_audit()
        page.evaluate("CH.Game.title()")
        problems = {k: v for k, v in audits.items() if v["overflow"] or v["small"] or v["tiny"]}
        check("G7 phone menus: no overflow, tap targets 44 px, no text under 12 px", not problems, problems)

        page.evaluate("CH.debug.start(0, 4)")
        wait_for(page, "CH.Game.state === 'play' && CH.Player.lockables().length > 0", 30000)
        st = page.evaluate("CH.debug.state()")
        check("G4 phone draws at least 1.5 pixels per CSS pixel with MSAA", st["dpr"] >= 1.5 and st["samples"] >= 2, st)
        # a touch lock-and-fire: press on a target, lift, a volley flies
        target = page.evaluate("""() => { const e = CH.Player.lockables()[0]; if (!e) return null; const s = CH.Player.screenOf(e.world, {}); return { x: s.x, y: s.y + 70 }; }""")
        fired = False
        if target:
            page.evaluate("CH.Player.device = 'touch'")
            cdp = ctx.new_cdp_session(page)
            pt = [{"x": target["x"], "y": target["y"]}]
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": pt})
            page.wait_for_timeout(250)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": pt})
            page.wait_for_timeout(250)
            locks = page.evaluate("CH.Player.locks.length")
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            page.wait_for_timeout(200)
            fired = locks > 0 and page.evaluate("CH.Game.stats.volleys") > 0
        check("G1 touch: press locks a target, lifting fires", fired, target)
        if shots:
            page.screenshot(path=str(Path(shots) / "phone-play.jpg"), type="jpeg", quality=80)
        check("G1 no errors on the phone", not perrors, perrors[:5])
        ctx.close()
        browser.close()
    httpd.shutdown()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true", help="three realms instead of twelve")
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
