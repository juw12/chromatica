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


# Steps the real physics with scripted input: jump from the ground on to every ledge of a puzzle tower, then its top.
CLIMB_JS = """(args) => {
  const [STRATEGY, TOWER] = args;
  const P = CH.Player;
  const t = CH.debug.tower(TOWER);
  const climb = CH.Quest.PUZZLES[TOWER].climb;
  CH.Quest.debugCost = false;
  CH.Save.data.strain = 0;
  CH.Quest.setLens(climb);
  const step = () => { P.lastLook = CH.G.uTime.value; CH.Game.update(1 / 60); CH.G.uTime.value += 1 / 60; };
  for (let i = 0; i < 40; i++) step();
  const targets = t.ledges.map((l) => ({ x: l.x, z: l.z, top: l.top })).concat([{ x: t.x, z: t.z, top: t.top }]);
  const L0 = targets[0];
  P.place(L0.x + ((L0.x - t.x) / 5.6) * 2.6, L0.z + ((L0.z - t.z) / 5.6) * 2.6);
  for (let i = 0; i < 20; i++) step();
  const log = [];
  for (let k = 0; k < targets.length; k++) {
    const g = targets[k];
    P.yaw = Math.atan2(g.x - P.pos.x, g.z - P.pos.z);
    P.jumpPress = true;
    P.touchJump = STRATEGY === 'glide';
    P.touchMove = { x: 0, y: 1 };
    let wasAir = false;
    let f = 0;
    for (f = 0; f < 240; f++) {
      const d = Math.hypot(g.x - P.pos.x, g.z - P.pos.z);
      if (STRATEGY === 'release' && d < 1.2) P.touchMove = null;
      if (STRATEGY !== 'release') P.yaw = Math.atan2(g.x - P.pos.x, g.z - P.pos.z);
      step();
      if (!P.grounded) wasAir = true;
      if (wasAir && P.grounded) break;
    }
    P.touchMove = null;
    P.touchJump = false;
    for (let i = 0; i < 30; i++) step();
    const ok = Math.abs(P.pos.y - g.top) < 0.15;
    log.push({ k, ok, y: +P.pos.y.toFixed(2), top: +g.top.toFixed(2), off: +Math.hypot(g.x - P.pos.x, g.z - P.pos.z).toFixed(2), frames: f });
    if (!ok) break;
  }
  return { strategy: STRATEGY, tower: TOWER, strain: Math.round(CH.Save.data.strain), log };
}"""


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


# The unbundled sources come from a local server; on a busy host loading them can take over 30 s.
NAV_MS = 90000
# Scene changes run on game time, which slows when frames are starved; allow for a saturated host.
SLOW_MS = 15000


def serve():
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


# CHROMATICA_PATIENCE=4 waits up to four times as long, for a PC that other work keeps busy. A wait ends as soon
# as its condition holds, so this changes no result on a free machine.
PATIENCE = float(os.environ.get("CHROMATICA_PATIENCE", "1"))


def wait_for(page, expr, timeout):
    try:
        page.wait_for_function(expr, timeout=timeout * PATIENCE, polling=200)
        return True
    except Exception:
        return False


def finish_panels(page, limit=8, pick=0, patience=3000):
    """Answer every dialogue panel in a row (the prologue, a moment, a spirit), always the same option.
    Where the number of panels is certain, give more patience: a saturated host can stall for many seconds."""
    n = 0
    while n < limit and wait_for(page, "CH.UI.current === 's-reflect'", patience):
        page.click("#s-reflect .speech")
        wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", patience)
        count = page.locator("#rf-answers button").count()
        page.click(f"#rf-answers button >> nth={min(pick, count - 1)}")
        page.wait_for_timeout(250)
        n += 1
    return n


def launch(p):
    args = ["--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]
    # Metal is a Mac backend. On Windows it sends the same test to the software renderer.
    if sys.platform == "darwin":
        args.append("--use-angle=metal")
    # CHROMATICA_GL=swiftshader draws in software, for a machine without a graphics card (GitHub's runners).
    elif os.environ.get("CHROMATICA_GL"):
        args += ["--use-angle=" + os.environ["CHROMATICA_GL"], "--enable-unsafe-swiftshader"]
    # CHROMATICA_BROWSER=msedge runs the same checks in Edge.
    channel = os.environ.get("CHROMATICA_BROWSER", "chrome")
    try:
        return p.chromium.launch(channel=channel, headless=True, args=args)
    except Exception:
        return p.chromium.launch(headless=True, args=args)


def exploration_checks(browser, base, shots):
    """Regression paths for the traveller, signal gates, dialogue and real worker cache."""
    ctx = browser.new_context(viewport={"width": 960, "height": 600}, device_scale_factor=1)
    ctx.set_default_navigation_timeout(NAV_MS)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "?test&mute")
    page.click("#b-begin")
    # Emulate a save from a build before the newer settings and companion fields.
    migration = page.evaluate("""() => {
      localStorage.setItem('chromatica.save.v2', JSON.stringify({
        settings: { lang: 'en', music: 0.28 }, trust: { bara: 46 }, started: true,
        acts: [0, 1, 2].map(i => ({ i, k: 0, at: 1 })), declared: 'jade'
      }));
      const d = CH.Save.load();
      return [d.settings.music, typeof d.settings.lookSpeed, d.trust.bara, d.trust.tirta, d.acts.length];
    }""")
    check("X1 legacy save keeps settings, acts and trust while filling new defaults",
          migration == [0.28, "number", 46, 20, 3], migration)
    page.evaluate("CH.Game.start(false)")
    ok = wait_for(page, "CH.Game.state === 'explore' && CH.Save.data.prologue", SLOW_MS)
    check("X1 an interruption after the last prologue answer resumes without replay", ok)
    routes = page.evaluate("""() => {
      const d = CH.Save.data;
      const P = CH.Player;
      const errors = [];
      for (const [i, id] of ['ember', 'cerulean', 'rose'].entries()) {
        d.acts[2].k = i;
        // As a player does it: the bridge is picked on the map. Without that the boat song leads first.
        CH.Game.openMap();
        CH.Game.travel(CH.Quest.firstRoad());
        const g = CH.Game.target();
        const realm = CH.realmById(id);
        if (d.trail !== id || Math.abs(Math.sin(P.yaw - realm.angle)) > 0.00001 || !g.text.includes(realm.name)) errors.push(id);
        for (let radius = 19; radius < 318; radius++) {
          const x = Math.sin(P.yaw) * radius;
          const z = Math.cos(P.yaw) * radius;
          const y = CH.World.height(x, z);
          if (y < CH.WORLD.sea || CH.World.blocked(x, z, y + 1)) errors.push(id + '@' + radius);
        }
      }
      for (const m of CH.Spirits.motes) {
        const point = m.mesh.position;
        if (CH.WORLD.sector(point.x, point.z) !== m.i) errors.push('mote:' + m.i);
      }
      return errors;
    }""")
    check("X2 each bridge choice faces the correct clear road, every mote belongs to its sector", not routes, routes)
    # Sample the avatar's own walkable surface from each bridge. This catches
    # a dry but isolated mote or a solid prop in front of a story route.
    connected = page.evaluate("""() => {
  const { World: W, WORLD, REALMS, Spirits, Story, Quest, Side } = CH;
  const result = [];
  for (const r of REALMS) {
    const start = 110, end = 560, hw = 150, width = 2 * hw + 1;
    const n = (end - start + 1) * width;
    const dry = new Uint8Array(n);
    const stack = new Int32Array(n);
    const sin = Math.sin(r.angle), cos = Math.cos(r.angle);
    const ix = (v, u) => (v - start) * width + (u + hw);
    for (let v = start; v <= end; v++) {
      const limit = Math.floor(Math.tan(Math.PI / 12) * v) - 1;
      for (let u = -limit; u <= limit; u++) {
        const x = v * sin + u * cos;
        const z = v * cos - u * sin;
        const h = W.height(x, z);
        if (h < WORLD.sea || W.blocked(x, z, h + 0.05)) continue;
        dry[ix(v,u)] = 1;
      }
    }
    let read = 0, count = 1;
    stack[0] = ix(start, 0);
    dry[stack[0]] = 2;
    const dirs = [-1,1,-width,width];
    while (read < count) {
      const here = stack[read++];
      for (const dir of dirs) {
        const there = here + dir;
        if (dry[there] === 1) {
          dry[there] = 2;
          stack[count++] = there;
        }
      }
    }
    function reachable(p, radius, name) {
      const v = Math.round(p.x * sin + p.z * cos);
      const u = Math.round(p.x * cos - p.z * sin);
      let min = Infinity;
      for (let dv = -radius; dv <= radius; dv++) {
        for (let du = -radius; du <= radius; du++) {
          const dd = Math.hypot(dv, du);
          if (dd >= radius || dry[ix(v+dv,u+du)] !== 2) continue;
          min = Math.min(dd,min);
        }
      }
      if (!Number.isFinite(min)) return { name, v, u };
      return null;
    }
    const checks = Spirits.motes.filter(m => m.i === r.index).map(m => reachable(m.mesh.position,3,'mote'+m.k));
    for (const s of Story.stones.filter(s=>s.ch === r.id)) checks.push(reachable(s,6,'stone'+s.n));
    if (Quest.towers[r.id]) checks.push(reachable(Quest.towers[r.id].ledges[0],4,'ledge'));
    checks.push(reachable(Spirits.list[r.index].sh,14,'shrine'));
    for (const l of Side.landmarks.filter(l=>l.id===r.id)) {
      checks.push(reachable(l,6,'signal'));
      for (const g of l.gates) checks.push(reachable(g,4,'gate'+g.index));
    }
    result.push({ name: r.name, areas: count, checks: checks.length, missed: checks.filter(Boolean) });
  }
  return result;
}""")
    unreachable = {row["name"]: row["missed"] for row in connected if row["missed"]}
    check("X2 a ground route reaches the approach of all 120 objectives from their bridges",
          sum(row["checks"] for row in connected) == 120 and not unreachable, unreachable)
    page.keyboard.down("w")
    page.wait_for_timeout(520)
    page.keyboard.press("Escape")
    here = page.evaluate("CH.Player.pos.toArray()")
    page.wait_for_timeout(300)
    still = page.evaluate("CH.Player.pos.toArray()")
    page.keyboard.up("w")
    page.keyboard.press("Escape")
    check("X3 Escape resumes exactly once with no movement during pause",
          still == here and page.evaluate("CH.Game.state") == "explore")
    page.keyboard.press("m")
    page.wait_for_selector("#b-home")
    page.locator("[data-road=cerulean]").click()
    check("X4 a map journey is a bridge start, never a solved puzzle or a shrine",
          page.evaluate("CH.Save.data.trail === 'cerulean' && CH.Player.pos.length() < 24 && !CH.Quest.solved('cerulean')"))
    # Leave one speech timer pending, replace it with a second voice and verify no stale answer can fire.
    page.evaluate("""() => {
      CH.Save.settings.textSpeed = 1;
      CH.Game.scene(done => {
        CH.UI.panel({ speaker: 'One', text: 'Short', choices: [{ value: 0, text: 'Next' }],
          onChoose: () => CH.UI.panel({ speaker: 'Two', text: 'Second voice', instant: true,
            choices: [{ value: 1, text: 'Stay' }], onChoose: done }) });
      });
    }""")
    page.wait_for_timeout(195)
    page.keyboard.press("Enter")
    page.keyboard.press("1")
    page.wait_for_timeout(550)
    clean = page.inner_text("#rf-speech") == "Second voice" and page.locator("#rf-answers button").count() == 1
    page.keyboard.press("1")
    page.wait_for_timeout(300)
    check("X5 skipping dialogue cannot overwrite the next speaker or cast a Lens", clean and page.evaluate("CH.Game.state === 'explore' && !CH.Quest.lens"))
    page.evaluate("CH.Save.settings.textSpeed = 0")
    # Place fixtures, but use the game's real prompts and handlers. Test each option on a separate save.
    for side in [0, 1]:
        coverage = page.evaluate("""side => {
          const { Side: S, UI, Game, Quest, Player: P, Save, World } = CH;
          const d = Save.data;
          d.settings.lang = side ? 'id' : 'en';
          d.echoes = {};
          d.listening = {};
          const errors = [];
          let complete = 0;
          const choose = () => document.querySelector('#rf-answers button').click();
          const move = at => {
            P.place(at.x, at.z);
            Game.update(1 / 60);
            if (!Game.prompt?.action) throw new Error('no prompt at ' + at.x + ' / ' + at.z);
            Game.prompt.action();
          };
          for (const l of S.landmarks) {
            const { id, gates, event } = l;
            const gate = gates[side];
            d.restored[id] = true;
            const n = Quest.smallActs()[gate.note.hue] || 0;
            if (!S.echoTarget(id)) errors.push(id + ': missed start');
            move(l);
            choose();
            if (!d.listening[id] || S.outcome(id)) errors.push(id + ': auto-picked');
            for (let step = 0; step <= 12; step++) {
              const x = l.x + (gate.x - l.x) * step / 12;
              const z = l.z + (gate.z - l.z) * step / 12;
              const y = World.height(x, z);
              if (y < CH.WORLD.sea || World.blocked(x, z, y + 1)) errors.push(id + ': blocked');
            }
            move(gate);
            const text = document.getElementById('rf-reader').textContent;
            if (text !== event.notes[side].after[CH.lang()]) errors.push(id + ': wrong consequence');
            choose();
            Game.update(1 / 60);
            if (S.outcome(id) !== gate.note || !gate.ring.visible || gates[1 - side].ring.visible) errors.push(id + ': signal');
            if ((Quest.smallActs()[gate.note.hue] || 0) !== n + 1 || S.near() || S.echoTarget(id)) errors.push(id + ': repeat');
            if (!S.journalHtml().includes(event.name)) errors.push(id + ': journal');
            complete++;
          }
          Game.saveNow();
          return { errors, complete, count: S.echoCount() };
        }""", side)
        check(f"X6 all nine {['diamond', 'ring'][side]} choices: reachable, localised, visible, journalled and counted once",
              not coverage["errors"] and coverage["complete"] == coverage["count"] == 9, coverage)
    memory = page.evaluate("""() => {
      const d = CH.Save.data;
      const { Game, Colours, Story } = CH;
      for (const i of [3, 4, 5]) d.acts.push({ i, k: 0, at: 2 });
      d.aura = { top: 'ray', second: 'jade' };
      Game.wasExploring = true;
      Game.showAura(null, false);
      const text = document.getElementById('au-why').textContent;
      const alternate = document.getElementById('au-try').textContent;
      const real = d.acts.some(({ i, k }) => {
        const m = Colours.MOMENTS[i];
        const answer = m.o[k];
        return text.includes(answer.t[CH.lang()]) && answer.tags[d.aura.top] &&
          m.o.some(o => o !== answer && o.t[CH.lang()] === alternate);
      });
      const ok = real && d.aura.top === Story.reading().primary;
      Game.leaveAura();
      return ok;
    }""")
    check("X7 the Aura cites a real decision and an unchosen alternative from the same moment", memory)
    page.reload()
    page.click("#b-begin")
    page.click("#b-continue")
    ok = wait_for(page, "CH.Game.state === 'explore'", 5200)
    page.keyboard.press("m")
    page.locator("[data-road=ray]").click()
    check("X7 nine Echoes survive reload and unlock a return beyond the shrine", ok and page.evaluate(
        "CH.Side.echoCount() === 9 && CH.Side.outcome('ray').hue === 'rose' && CH.Player.pos.z > 340"))
    page.evaluate("""() => {
      CH.Save.data.settings.lang = 'en';
      CH.Save.data.echoes = {};
      CH.Save.data.listening = { ray: true };
      const l = CH.Side.landmarks[0];
      CH.Player.place(l.x, l.z, 0);
      CH.Game.tut = null;
      CH.UI.tutorial(null);
    }""")
    page.wait_for_timeout(800)
    if shots:
        page.screenshot(path=str(Path(shots) / "signal-choice.jpg"), type="jpeg", quality=90)
    blocked = page.evaluate("""() => {
      const descriptor = Object.getOwnPropertyDescriptor(Storage.prototype, 'setItem');
      const note = document.getElementById('save-warning');
      Storage.prototype.setItem = () => { throw new Error('unavailable'); };
      CH.Save.save();
      const warned = !note.hidden;
      Object.defineProperty(Storage.prototype, 'setItem', descriptor);
      CH.Save.save();
      return warned && note.hidden;
    }""")
    check("X7 a failed browser save shows a warning until the next successful save", blocked)
    cycle = page.evaluate("""() => {
      const P = CH.Player;
      const Q = CH.Quest;
      for (const id of ['ember', 'cerulean', 'rose']) CH.debug.grant(id);
      Q.setLens(null);
      const count = CH.Save.data.lensSwitches || 0;
      for (let i = 0; i < 4; i++) {
        window.dispatchEvent(new KeyboardEvent('keydown', {code:'KeyQ',key:'q',bubbles:true,cancelable:true}));
        window.dispatchEvent(new KeyboardEvent('keyup', {code:'KeyQ',key:'q',bubbles:true}));
      }
      CH.Game.update(1 / 60);
      return { taps: (CH.Save.data.lensSwitches || 0) - count, lens: Q.lens, layer: CH.Audio.lensState };
    }""")
    check("X9 four Lens taps in one frame open three Lenses and stop the music", cycle == {"taps": 3, "lens": None, "layer": None}, cycle)
    fade = page.evaluate("""() => {
      const {Quest: Q, Side: S, Player: P, Game: G} = CH;
      CH.Save.data.side.bell = {step: 1};
      G.landAt('rose');
      Q.setLens('rose');
      for (let i = 0; i < 30; i++) G.update(1 / 60);
      Q.setLens(null);
      P.place(S.grave.x + 12, S.grave.z);
      G.update(1 / 60);
      const hidden = !S.grave.g.visible && CH.Save.data.side.bell.step === 1;
      Q.setLens('rose');
      for (let i = 0; i < 30; i++) G.update(1 / 60);
      const found = CH.Save.data.side.bell.step === 2;
      Q.setLens(null);
      G.update(1 / 60);
      return {hidden, found, remembered: S.grave.g.visible};
    }""")
    check("X9 a fading Lens cannot reveal a new grave; a remembered grave stays visible", all(fade.values()), fade)
    check("X7 navigation and signals have no uncaught errors", not errors, errors[:3])
    ctx.close()

    # Real first install on localhost with another application's unrelated sentinel cache.
    ctx = browser.new_context(viewport={"width": 675, "height": 380}, device_scale_factor=1)
    ctx.set_default_navigation_timeout(NAV_MS)
    page = ctx.new_page()
    page.goto(base + "?test&mute")
    page.evaluate("async () => { await caches.open('other-app-fixture'); await caches.open('chromatica-0'); }")
    page.goto(base + "?mute")
    ready = wait_for(page, "navigator.serviceWorker.controller !== null", NAV_MS)
    names = page.evaluate("caches.keys()")
    check("X8 worker updates only its own numbered caches", ready and "other-app-fixture" in names and "chromatica-0" not in names, names)
    if ready:
        ctx.set_offline(True)
        page.goto(base + "?mute&from=wheel")
        page.click("#b-begin")
    check("X8 offline cold navigation with a new query can open the title", ready and page.is_visible("#b-new"))
    ctx.close()


def keepsake_checks(browser, base, shots):
    """Branch coverage uses isolated saves. Real-input full walks are a separate check."""
    ctx = browser.new_context(viewport={"width": 1100, "height": 680}, device_scale_factor=1)
    ctx.set_default_navigation_timeout(NAV_MS)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "?test&mute")
    page.click("#b-begin")
    page.evaluate("CH.Save.settings.textSpeed=0; CH.debug.skipPrologue(); CH.Game.start(false)")
    wait_for(page, "CH.Game.state === 'explore'", 8000)
    unopened = page.evaluate("""() => {
      CH.Save.data.keepsake = {road:'rose',k:3};
      const clean = CH.Keepsakes.sites.every(s => !CH.Keepsakes.memory(s.id));
      return clean && !CH.Keepsakes.worn();
    }""")
    check("W1 an unearned or stale keepsake cannot be worn", unopened)
    for language in ["en", "id"]:
        result = page.evaluate("""lang => {
          const {Keepsakes: K, Game:G, Story:S, Player:P, Save, UI, R} = CH;
          const d=Save.data, issues=[], signatures=new Set(), heard=new Set();
          d.settings.lang=lang; d.settings.reduceMotion=true;
          UI.applyText();
          for (const site of K.sites) {
            const i=CH.Colours.CHAPTERS[site.id][0];
            const stone=S.stones.find(s=>s.mi===i);
            for (let k=0;k<4;k++) {
              d.acts=d.acts.filter(a=>a.i!==i);
              const pick=value=>document.querySelector('#rf-answers [data-v="'+value+'"]').click();
              G.moment(stone);
              pick(k);
              P.place(site.x+1,site.z+2);
              G.update(1/60);
              const memory=K.memory(site.id);
              const geo=site.body?.children.map(m=>{
                const p=m.geometry.attributes.position;
                let sum=0;
                for (let j=0;j<p.count;j++) sum+=(p.getX(j)*.19+p.getY(j)*.53+p.getZ(j)*.31)*(j%13+1);
                return p.count+':'+sum.toFixed(3);
              }).join(',');
              signatures.add(geo);
              heard.add(memory.notes.join(','));
              if (!site.g.visible || !geo || Math.abs(site.body.scale.x-1.16)>.0001) issues.push('scene '+site.id+k);
              if (!memory.title[lang] || !memory.voice[lang] || memory.voice.en===memory.voice.id) issues.push('translation');
              if (!CH.World.free(site.x,site.z,1) || Math.abs(CH.WORLD.sector(site.x,site.z)-CH.realmById(site.id).index)>0) issues.push('site');
              const score=JSON.stringify(S.reading());
              const camera=R.camera.position.clone(), pose=R.camera.quaternion.clone();
              if (G.prompt?.text!==CH.t('ksListen',{item:memory.title[lang]})) { issues.push('prompt'); continue; }
              G.prompt.action();
              if (!K.view || !document.querySelector('#s-reflect.field-view') || !R.camera.view.enabled || P.av.g.visible ||
                  document.getElementById('rf-reader').textContent!==memory.voice[lang]) issues.push('close-up');
              if (K.worn()?.road===site.id) pick('put-back'); else pick('carry');
              if (!K.worn()) { G.update(1/60); G.prompt.action(); pick('carry'); }
              if (K.worn()?.memory!==memory || !P.av.pin || !P.av.g.visible || K.view || R.camera.view.enabled ||
                  camera.distanceTo(R.camera.position)>.00001 || 1-Math.abs(pose.dot(R.camera.quaternion))>.00001) issues.push('pin or return');
              if (JSON.stringify(S.reading())!==score || CH.Game.state!=='explore') issues.push('reading or mode');
              if (!CH.Side.journalHtml().includes(memory.voice[lang]) && !CH.Side.journalHtml().includes(memory.title[lang])) issues.push('journal');
            }
          }
          return {issues, shapes:signatures.size, melodies:heard.size};
        }""", language)
        check(f"W2 {language}: 12 actual answers yield distinct reachable sculptures, localised witness lines and melodies", not result["issues"] and result["shapes"] == 12 and result["melodies"] == 12, result)
    safe = page.evaluate("""() => {
      const K=CH.Keepsakes, W=CH.World, P=CH.Player;
      const oldHeight=W.height, oldBlocked=W.blocked;
      const origin={x:0,z:0,y:12}, goal={x:0,z:18,color:'#fed879'};
      const output={};
      try {
        W.height=()=>12; W.blocked=()=>false;
        output.full=K.footlights(origin,goal)===6;
        W.blocked=(x,z)=>z>10.2 && z<11.0;
        output.fence=K.footlights(origin,goal)===3 && K.lights.every(l=>!l.visible || l.position.z<10.2);
        W.blocked=()=>false; W.height=(x,z)=>z>4?CH.WORLD.sea-3:12;
        output.water=K.footlights(origin,goal)===1 && K.lights[0].position.z===3;
        output.menu=K.footlights(origin,{wheel:true})===0 && !K.lights.some(l=>l.visible);
      } finally { W.height=oldHeight; W.blocked=oldBlocked; }
      const r=CH.realmById('ember'); P.place(Math.sin(r.angle)*79,Math.cos(r.angle)*79,r.angle);
      const yaw=P.yaw,cam=CH.R.camera.quaternion.clone();
      const goal2=CH.Game.target();
      const real=K.footlights(P.pos,goal2);
      output.real=real>0 && yaw===P.yaw && Math.abs(cam.dot(CH.R.camera.quaternion))>.99999 && K.lights.every(l=>!l.visible || W.height(l.position.x,l.position.z)>=CH.WORLD.sea-.19);
      K.update(5,true);
      output.gone=K.life===0 && !K.lights.some(l=>l.visible);
      return output;
    }""")
    check("W3 chime lights mark solid nearby ground, stop before barriers/water, expire, and never steer", all(safe.values()), safe)
    page.evaluate("CH.Game.saveNow()")
    page.reload()
    page.click("#b-begin")
    page.click("#b-continue")
    wait_for(page, "CH.Game.state==='explore'", 7000)
    kept = page.evaluate("CH.Keepsakes.worn()?.memory.title.id")
    check("W4 continue restores the exact chosen pin and a valid cloak mark", kept == 'Dua mangkuk' and page.evaluate("!!CH.Player.av.pin"), kept)
    card = page.evaluate("""() => {
      const {Save,Game,UI,Keepsakes:K}=CH;
      Save.settings.lang='en'; UI.applyText();
      const reading=Game.computeAura();
      Game.showAura(reading,false);
      const cv=document.getElementById('aura-card');
      UI.drawAura(reading);
      const included=cv.toDataURL();
      const pin=Save.data.keepsake;
      Save.data.keepsake=null; UI.drawAura(reading);
      const blank=cv.toDataURL();
      Save.data.keepsake=pin; UI.drawAura(reading);
      return included!==blank && included===cv.toDataURL() && document.getElementById('au-kept').textContent.includes('Two bowls') && CH.Side.resultText().includes('Two bowls');
    }""")
    check("W5 the shareable Aura gains the chosen engraving, its accessible caption and copied result agree", card)
    if shots:
        import struct
        with page.expect_download() as pending:
            page.click("#b-au-save")
        raster = Path(shots) / "keepsake-aura.png"
        pending.value.save_as(str(raster))
        data = raster.read_bytes()
        check("W5 the saved card is a real full-size PNG", data.startswith(b"\x89PNG") and struct.unpack(">II",data[16:24])==(1080,1350))
    page.evaluate("CH.Game.wasExploring=true; CH.Game.leaveAura(); CH.Save.settings.textSpeed=0; CH.Save.data.keepsake=null; CH.Player.refreshScarf()")
    for width, height, lang, road, option in [(1100,680,'en','ember',1),(390,844,'id','rose',3),(670,335,'en','cerulean',1)]:
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("""([lang,road,choice])=>{
          const s=CH.Keepsakes.sites.find(s=>s.id===road);
          const i=CH.Colours.CHAPTERS[road][0];
          CH.Save.settings.lang=lang; CH.UI.applyText();
          CH.Save.data.acts=CH.Story.acts().filter(a=>a.i!==i).concat([{i,k:choice,at:1}]);
          CH.Player.place(s.x+1,s.z+1); CH.Game.update(1/60); CH.Game.prompt.action();
        }""", [lang,road,option])
        page.wait_for_timeout(300)
        layout=page.evaluate("""() => {
          const panel=document.querySelector('#s-reflect .dialog'), box=panel.getBoundingClientRect();
          const s=CH.Keepsakes.view.site;
          const world=new THREE.Vector3(s.x,s.y+1.66,s.z).project(CH.R.camera);
          const x=(1+world.x)*innerWidth*.5,y=(1-world.y)*innerHeight*.5;
          return {fits:document.documentElement.scrollWidth<=innerWidth+1 && panel.scrollWidth<=panel.clientWidth+1,
              clear:x>0 && x<innerWidth && y>0 && y<innerHeight && (x>box.right || x<box.left || y<box.top || y>box.bottom),
              touch:Array.from(panel.querySelectorAll('button')).every(el=>el.getBoundingClientRect().height>=44)};
        }""")
        check(f"W6 the field note stays scrollable and leaves the sculpture in view at {width} by {height}",all(layout.values()),layout)
        if shots:
            page.screenshot(path=str(Path(shots)/f"witness-{road}-{width}.jpg"),type="jpeg",quality=92)
        page.keyboard.press("Escape")
        closed=wait_for(page,"CH.Game.state==='explore' && !CH.Keepsakes.view",4000)
        check(f"W6 Back closes only the keepsake view at {width} by {height}",closed)
    page.evaluate("CH.Save.data.keepsake={road:'rose',k:3}; CH.Game.start(true)")
    wait_for(page,"CH.UI.current==='s-reflect'",6000)
    check("W7 a fresh journey clears the last pin and its ability, without changing the previous reading",page.evaluate("CH.Keepsakes.worn()===null && CH.Save.data.keepsake===null && !CH.Player.av.pin"))
    check("W7 no uncaught errors during keepsake choices, camera cuts, restarts or card export",not errors,errors[:3])
    ctx.close()


def browser_checks(quick, shots):
    from playwright.sync_api import sync_playwright

    httpd = serve()
    base = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    with sync_playwright() as p:
        browser = launch(p)

        # ---------- desktop: the whole journey
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
        ctx.set_default_navigation_timeout(NAV_MS)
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
        lm = page.evaluate("CH.Side.landmarks.map(l => l.id)")
        check("G2 each of the nine other regions has its own landmark", sorted(lm) == sorted(r for r in ["ray", "citrine", "bloom", "violet", "indigo", "teal", "jade", "stone", "dusk"]), lm)

        page.click("#b-new")
        ok = wait_for(page, "CH.UI.current === 's-reflect'", 10000)
        page.click("#s-reflect .speech")
        page.click("#rf-answers button:has-text('Jade')")
        check("S1 a new journey opens with the Light asking which colour you think you are", ok and page.evaluate("CH.Save.data.declared") == "jade")
        done = finish_panels(page, limit=3, pick=1, patience=4 * SLOW_MS)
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
        # A slanted run into the water's edge follows it, on the causeway, a jetty, a pier, a bank and in the corners between them.
        edge = page.evaluate("""() => {
            const P = CH.Player, W = CH.WORLD, home = P.pos.toArray(), yaw = P.yaw, t = CH.Harbours.towns[0], out = [];
            const at = (x, z) => [t.x + x * t.cos + z * t.sin, t.z - x * t.sin + z * t.cos];
            const key = type => ['KeyW', 'ShiftLeft'].forEach(code => dispatchEvent(new KeyboardEvent(type, { code })));
            const walk = (name, [x, z], way, least) => {
                P.place(x, z, way);
                key('keydown');
                let path = 0, wet = 0;
                for (let i = 0; i < 120; i++) {
                    const a = P.pos.x, b = P.pos.z;
                    P.update(1 / 60, true);
                    path += Math.hypot(P.pos.x - a, P.pos.z - b);
                    if (CH.World.height(P.pos.x, P.pos.z) < W.sea - 0.2) wet++;
                }
                key('keyup');
                if (path < least || wet) out.push([name, Math.round(path * 10) / 10, wet]);
            };
            for (const a of [-0.8, -0.35, -0.15, 0.15, 0.35, 0.8]) walk('causeway ' + a, [a < 0 ? -7.5 : 7.5, 60], a, 12);
            for (const a of [-0.6, -0.2, 0.2, 0.6]) walk('jetty ' + a, at(a < 0 ? -1.6 : 1.6, -15), t.yaw + a, 12);
            for (const x of [7.6, 8, 8.4]) for (const a of [0, 0.1, 0.3, 0.6]) walk('corner ' + x + ' ' + a, [x, 62], a, 18);
            for (const a of [-2.4, -2, -1.6]) walk('bank ' + a, [-13.7, 130], a, 12);
            P.place(home[0], home[2], yaw);
            return out;
        }""")
        check("G3 nobody gets stuck at the water's edge, or walks into deep water", edge == [], edge)
        # Observe the jump at its source. On a busy host the 250 ms sample can arrive after landing.
        page.wait_for_function("CH.Player.grounded")
        page.evaluate("""() => {
            const y = CH.Player.pos.y;
            window.jumpObserved = false;
            const observe = () => {
                if (CH.Player.airTime > 0 && !CH.Player.grounded && CH.Player.pos.y > y + 0.2) {
                    window.jumpObserved = true;
                } else if (performance.now() < stop) requestAnimationFrame(observe);
            };
            const stop = performance.now() + 5000;
            requestAnimationFrame(observe);
        }""")
        page.keyboard.press("Space")
        check("G3 Space jumps", wait_for(page, "window.jumpObserved === true", 5000))
        px = page.evaluate("""(() => { CH.Player.camHold = true; CH.R.camera.position.set(47, 28, 54); CH.R.camera.lookAt(0, 20, 0); CH.R.render();
            const gl = CH.R.renderer.getContext(); const p = new Uint8Array(4); gl.readPixels(Math.floor(CH.R.post.w / 2), Math.floor(CH.R.post.h / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
            CH.Player.camHold = false; CH.Player.camInit = false; return Array.from(p); })()""")
        check("G11 the Prism and its rings render without NaN black blocks (seen from across the island)", sum(px[:3]) > 0, px)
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
        small = page.evaluate("CH.Quest.smallActs()")
        check("S4 the answer to Ray's question counts a little in your reading, like a side story", sum(small.values()) == 1, small)

        # map and pause
        page.keyboard.press("KeyM")
        page.wait_for_timeout(300)
        check("G1 M opens the map of the Wheel", page.is_visible("#s-map") and "1" in page.inner_text("#mp-title"))
        page.click("#b-map-back")
        page.wait_for_timeout(200)
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("G1 Escape pauses", page.evaluate("CH.Game.state") == "paused")
        page.click("#b-pz-help")
        page.wait_for_timeout(200)
        helptext = page.inner_text("#help-list")
        check("U2 the pause menu lists the controls for your device (Q for the Lens, J for the Journal)", page.is_visible("#s-help") and "Q" in helptext and "Journal" in helptext, helptext[:120])
        page.click("#b-help-back")
        page.wait_for_timeout(200)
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
            if not wait_for(page, f"!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf(CH.REALMS[{i}].name) >= 0)", SLOW_MS):
                bad.append((i, "no prompt", page.evaluate("CH.debug.state()"), errors[:1]))
                continue
            page.evaluate("CH.Game.prompt.action()")
            if not wait_for(page, "CH.UI.current === 's-reflect'", SLOW_MS):
                bad.append((i, "no dialogue"))
                continue
            if page.evaluate("!!CH.Quest.enc"):
                # a story spirit: its encounter is played in full in the story-systems checks below
                page.evaluate("CH.debug.winEncounter()")
                finish_panels(page, limit=3, pick=0)
            else:
                page.click("#s-reflect .speech")
                wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", 5000)
                count = page.locator("#rf-answers button").count()
                page.click(f"#rf-answers button >> nth={min(i % 3, count - 1)}")
            if not wait_for(page, f"CH.Game.state === 'explore' && CH.Spirits.list[{i}].state === 'awake'", 3 * SLOW_MS):
                bad.append((i, "not awake"))
        check(f"G2 {len(realms)} more regions wake through their spirits", not bad, bad)
        if quick:
            page.evaluate("CH.REALMS.forEach((r, i) => { if (!CH.Save.data.restored[r.id]) { CH.Save.data.restored[r.id] = true; CH.Save.data.answers[r.id] = i % 3; CH.Spirits.list[i].state = 'awake'; } })")
        page.evaluate("CH.debug.teleport(0, 10, Math.PI)")
        if wait_for(page, "CH.UI.current === 's-reflect'", 2500):
            finish_panels(page, limit=1, pick=2)  # the Camp, after two story roads
        ok = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action)", 5000)
        check("G3 with all twelve awake, the Prism calls", ok and page.evaluate("CH.Spirits.allAwake()"))
        page.keyboard.press("KeyE")
        wait_for(page, "CH.UI.current === 's-reflect'", 9000)  # after the beams meet in the Prism
        finish_panels(page, limit=1, pick=0)  # the Light speaks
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
        # The source build loads its version history asynchronously. Verify the actual running
        # version rather than counting whatever happened to render in the first 400 ms.
        loaded = wait_for(page, "document.querySelector('#versions-list details[open] summary b')?.textContent === CH.VERSION", 10000)
        check("G9 version history opens with the running version", loaded and page.is_visible("#s-versions") and page.locator("#versions-list details").count() >= 1)
        check("G1 no errors on desktop", not errors, errors[:5])
        ctx.close()

        # ---------- the MVP story systems: Lenses, Strain, a two-Lens puzzle, Cinder, an encounter, the Camp, the finale
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        ctx.set_default_navigation_timeout(NAV_MS)
        page = ctx.new_page()
        qerrors = []
        page.on("console", lambda m: qerrors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: qerrors.append(str(e)))
        page.goto(base + "?test&mute")
        page.wait_for_timeout(800)
        page.click("#b-begin")
        page.wait_for_timeout(400)
        page.click("#b-new")
        wait_for(page, "CH.UI.current === 's-reflect'", 10000)
        page.click("#s-reflect .speech")
        page.click("#rf-answers button:has-text('Rose')")
        finish_panels(page, limit=3, pick=0, patience=4 * SLOW_MS)
        wait_for(page, "CH.Game.state === 'explore'", 4 * SLOW_MS)
        page.evaluate("CH.Game.tut = null; CH.UI.tutorial(null)")
        bridge = page.evaluate("(() => { const a = CH.Save.data.acts.find(x => x.i === 2); return ['ember', 'cerulean', 'rose'].find(l => (CH.Colours.MOMENTS[2].o[a.k].tags[l] || 0) >= 2); })()")
        ok = wait_for(page, "CH.Save.data.lenses.length === 1", 3000)
        q = page.evaluate("CH.debug.quest()")
        check("L1 the bridge you choose in the prologue gives your first Lens", ok and q["lenses"] == [bridge] and page.is_visible("#b-lens"), {"bridge": bridge, "lenses": q["lenses"]})
        # On the Ray bridge the three notes have the floor. Away from it the chime is followed by the Lens.
        lesson = """([x, z]) => {
          const P = CH.Player.pos, was = P.clone();
          P.set(x, P.y, z);
          CH.Game.tut = { step: 2, t: 0, chimed: true };
          CH.Game.tutorialTick(0.016); CH.Game.tutorialTick(0.016);
          const said = document.getElementById('h-tut').textContent;
          P.copy(was); CH.Game.tut = null; CH.UI.tutorial(null);
          return said;
        }"""
        led = page.evaluate(lesson, [0, 34])
        tut = page.evaluate(lesson, [100, 100])
        check("U3 while the three notes lead to the boat, no other lesson talks over them", "three notes" in led and "Lens" not in led, led)
        check("U3 right after the chime, the tutorial teaches the Lens once", "Lens" in tut and "Q" in tut, tut)

        page.keyboard.press("KeyQ")
        page.wait_for_timeout(700)
        q = page.evaluate("CH.debug.quest()")
        name = page.inner_text("#h-lens-name")
        check("L2 Q looks through the Lens: the world takes its colour and the HUD names it", q["lens"] == bridge and q["amt"] > 0.9 and bridge in name.lower(), {"lens": q["lens"], "amt": q["amt"], "name": name})
        if shots:
            page.screenshot(path=str(Path(shots) / "desktop-lens.jpg"), type="jpeg", quality=80)

        page.evaluate("CH.Quest.debugCost = true; CH.Save.data.strain = 90")
        page.wait_for_timeout(500)
        held = page.evaluate("CH.Save.data.strain")
        page.keyboard.down("KeyW")
        wait_for(page, "CH.Quest.locked", 9000)  # moving: Strain climbs to 100 and the Lens closes (slower when the machine is busy)
        page.keyboard.up("KeyW")
        q = page.evaluate("CH.debug.quest()")
        q["held"] = held
        closed = q["lens"] is None and q["locked"]
        page.keyboard.press("KeyQ")
        page.wait_for_timeout(200)
        stays_shut = page.evaluate("CH.Quest.lens") is None
        page.evaluate("CH.Quest.debugCost = false")
        ok = wait_for(page, "!CH.Quest.locked && CH.Save.data.strain <= 50", 9000)
        check("L3 Strain: moving through a Lens that is not free tires the eyes (standing still holds), it closes at 100 and opens again after a rest",
              89.9 <= held <= 90.1 and closed and stays_shut and ok, q)

        lt = page.evaluate("""(() => { const acts = CH.Save.data.acts;
            const a = CH.Colours.reading(acts, null).aff.indigo, b = CH.Colours.reading(acts, null, { lens: { indigo: 30 } }).aff.indigo, c = CH.Colours.reading(acts, null, { lens: { indigo: 300 } }).aff.indigo;
            return { a, b, c }; })()""")
        check("L4 time you choose to spend in a Lens counts a little in your reading, up to 30 seconds", lt["b"] > lt["a"] and abs(lt["c"] - lt["b"]) < 1e-9, lt)

        # Emberfall: the first stone gives the Lenses its puzzle needs, the second brings Cinder
        page.evaluate("(() => { const s = CH.Story.stones.find(x => x.mi === CH.Story.next('ember')); CH.debug.teleport(s.x + 2, s.z, 0); })()")
        wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf('Ember') >= 0)", 5000)
        page.keyboard.press("KeyE")
        finish_panels(page, limit=1, pick=0)
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        ok = wait_for(page, "CH.Save.data.lenses.includes('ember') && CH.Save.data.lenses.includes('cerulean')", 3000)
        check("P1 the first stone of Emberfall gives the two Lenses its puzzle needs", ok, page.evaluate("CH.Save.data.lenses"))

        page.evaluate("(() => { const s = CH.Story.stones.find(x => x.mi === 4); CH.debug.teleport(s.x + 2, s.z, 0); })()")
        wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action)", 5000)
        page.keyboard.press("KeyE")
        wait_for(page, "CH.UI.current === 's-reflect'", 5000)
        page.click("#s-reflect .speech")
        page.click("#rf-answers button[data-v='0']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        ok = wait_for(page, "CH.Save.data.joined.bara === true", 3000)
        page.keyboard.down("KeyW")
        page.wait_for_timeout(1500)
        page.keyboard.up("KeyW")
        page.wait_for_timeout(1800)
        q = page.evaluate("CH.debug.quest()")
        me = page.evaluate("CH.Player.pos.toArray()")
        bara = q["figures"]["bara"]
        gap = ((bara["x"] - me[0]) ** 2 + (bara["z"] - me[2]) ** 2) ** 0.5
        check("C1 Cinder joins after you meet her, and walks with you", ok and bara["visible"] and gap < 10, {"gap": round(gap, 1), "trust": q["trust"]})

        # the two-Lens puzzle: Cerulean shows the jammed valve, Ember shows the ledges up to it
        t = page.evaluate("CH.debug.tower('ember')")
        page.evaluate(f"CH.Quest.setLens(null); CH.debug.teleport({t['x']} + 13, {t['z']}, -Math.PI / 2)")
        page.wait_for_timeout(1400)
        hidden_first = not page.evaluate("CH.debug.tower('ember').itemVisible") and not page.evaluate("CH.Quest.found('ember')")
        page.keyboard.press("Digit2")
        ok = wait_for(page, "CH.Quest.found('ember')", SLOW_MS)
        check("P2 the valve is hidden until you look through the Cerulean Lens, and stays found", hidden_first and ok and page.evaluate("CH.debug.tower('ember').itemVisible"))
        if shots:
            page.wait_for_timeout(400)
            page.screenshot(path=str(Path(shots) / "desktop-puzzle.jpg"), type="jpeg", quality=80)
        page.keyboard.press("Digit1")
        page.wait_for_timeout(600)
        ledge = t["ledges"][0]
        page.evaluate(f"(() => {{ const P = CH.Player; P.place({ledge['x']}, {ledge['z']}); P.pos.y = {ledge['top']} + 0.6; P.vel.set(0, 0, 0); }})()")
        wait_for(page, f"CH.Player.grounded && Math.abs(CH.Player.pos.y - {ledge['top']}) < 0.2", 4000)
        y_on = page.evaluate("CH.Player.pos.y")
        stood = abs(y_on - ledge["top"]) < 0.2 and page.evaluate("CH.Player.grounded")
        page.keyboard.press("Digit1")
        wait_for(page, f"CH.Player.grounded && CH.Player.pos.y < {ledge['top']} - 1", 6000)
        y_off = page.evaluate("CH.Player.pos.y")
        check("P3 the Ember Lens shows ledges you can stand on; close it and they are gone", stood and y_off < ledge["top"] - 1, {"top": round(ledge["top"], 2), "on": round(y_on, 2), "off": round(y_off, 2)})
        page.evaluate(f"(() => {{ const P = CH.Player; P.place({t['x']}, {t['z']}); P.pos.y = {t['top']} + 0.6; P.vel.set(0, 0, 0); }})()")
        ok = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action && CH.Quest.near(CH.Player.pos))", 4000)
        trust0 = page.evaluate("CH.Save.data.trust.bara")
        page.keyboard.press("KeyE")
        page.wait_for_timeout(300)
        q = page.evaluate("CH.debug.quest()")
        # (+1 a minute of walking together can land in the same moment)
        check("P4 on top of the tower, E frees the valve and Cinder trusts you more", ok and q["puzzles"].get("ember", {}).get("solved") and q["trust"]["bara"] - trust0 in (10, 11), {"puzzles": q["puzzles"], "trust": q["trust"]})

        # the Resonance encounter with Captain Varr
        page.evaluate("[5, 6, 7, 8].forEach(m => CH.debug.answer(m, 0))")
        ok = wait_for(page, "CH.Spirits.list[2].state === 'stirring'", 4000)
        page.evaluate("CH.debug.toShrine(2)")
        ok2 = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf('Varr') >= 0)", 5000)
        check("E1 a walked road and a solved puzzle stir Emberfall's spirit, and Captain Varr stands in the way", ok and ok2)
        page.keyboard.press("KeyE")
        wait_for(page, "CH.UI.current === 's-reflect'", 5000)
        page.click("#s-reflect .speech")
        status = page.inner_text("#rf-question")
        e = page.evaluate("CH.debug.quest().encounter")
        check("E2 the encounter shows his patience and what he needs, two needs still hidden", bool(e) and e["patience"] == 6 and sum(1 for k in e["knots"] if k["hidden"]) == 2 and "rest" in status.lower(), {"enc": e, "status": status[:160]})
        page.click("#rf-answers button[data-v='look']")
        page.wait_for_timeout(300)
        revealed = sum(1 for k in page.evaluate("CH.debug.quest().encounter")["knots"] if not k["hidden"])
        for _ in range(10):
            if not page.evaluate("!!CH.Quest.enc"):
                break
            page.click("#s-reflect .speech")
            wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", 3000)
            e = page.evaluate("CH.debug.quest().encounter")
            need = next((k["c"] for k in e["knots"] if not k["hidden"] and not k["loose"]), None)
            if page.locator("#rf-answers button[data-v='look']").count():
                page.click("#rf-answers button[data-v='look']")
            elif need and page.locator(f"#rf-answers button[data-v='c:{need}']").count():
                page.click(f"#rf-answers button[data-v='c:{need}']")
            else:
                break
            page.wait_for_timeout(250)
        won = page.evaluate("CH.Save.data.enc.ember")
        finish_panels(page, limit=3, pick=0)
        ok = wait_for(page, "CH.Game.state === 'explore' && CH.Spirits.list[2].state === 'awake'", 15000)
        check("E3 looking closer reveals a need; answering each need with its colour wins, and Emberfall wakes", revealed == 2 and won == "won" and ok, {"revealed": revealed, "won": won})
        check("E6 Captain Varr's colour comes back knot by knot, and flares when he is reached", page.evaluate("CH.Quest.shadows.ember.warm") == 1)
        tight = page.evaluate("(() => { const st = CH.Quest.start('ember'); const r = CH.Quest.act(st, { key: 'c:ember', c: 'ember', kind: 'mine' }); return { patience: st.patience, max: st.max, line: r.line }; })()")
        check("E4 answering Varr with his own shadow, Ember, makes him dig in: two patience lost", tight["patience"] == tight["max"] - 2, tight)
        blend = page.evaluate("""(() => { const d = CH.Save.data; const keep = d.trust.bara; d.trust.bara = 60;
            const st = CH.Quest.start('cerulean'); const opt = CH.Quest.options(st).find(o => o.value.key === 'b:resolve');
            const r = opt ? CH.Quest.act(st, opt.value) : null; d.trust.bara = keep;
            return { offered: !!opt, loose: st.knots.filter(k => k.loose).length, hidden: st.knots.filter(k => k.hidden).length }; })()""")
        check("E5 at trust 55 Cinder can blend with you: Resolve loosens a knot, even a hidden one", blend["offered"] and blend["loose"] == 1 and blend["hidden"] == 1, blend)

        # the Camp after the second road, then the finale with the three story spirits awake
        page.evaluate("CH.debug.collect(7); CH.debug.toShrine(7)")
        wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf('Cerulean') >= 0)", 5000)
        page.evaluate("CH.Game.prompt.action()")
        wait_for(page, "CH.UI.current === 's-reflect'", 5000)
        page.evaluate("CH.debug.winEncounter()")
        finish_panels(page, limit=3, pick=0)
        ok = wait_for(page, "CH.Game.state === 'explore' && CH.Spirits.list[7].state === 'awake'", 15000)
        trust0 = page.evaluate("Object.assign({}, CH.Save.data.trust)")
        page.evaluate("CH.debug.teleport(0, 12, Math.PI)")
        ok2 = wait_for(page, "CH.UI.current === 's-reflect'", 5000)
        page.click("#s-reflect .speech")
        camp = page.inner_text("#rf-speech")
        page.click("#rf-answers button[data-v='a']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        t1 = page.evaluate("CH.Save.data.trust")
        check("E7 a difficulty curve: the first person you reach has 6 patience, the third 4", page.evaluate("CH.Quest.patienceFor('rose')") == 4)
        page.click("#b-mirror")
        wait_for(page, "CH.UI.current === 's-mirror'", 3000)
        along = page.inner_text("#mirror-body")
        page.click("#b-mirror-back")
        wait_for(page, "CH.Game.state === 'explore'", 3000)
        check("M1 the Mirror shows how your strongest colour moved, road by road", "along the way" in along.lower() and "Prologue" in along and "Emberfall" in along, along[:120])
        check("K1 after two roads the Camp opens on the Prism island; siding with Cinder costs Kestrel trust",
              ok and ok2 and "Cinder" in camp and "Kestrel" in camp and t1["bara"] - trust0["bara"] in (15, 16) and t1["tirta"] - trust0["tirta"] in (-5, -4),
              {"before": trust0, "after": t1, "camp": camp[:80]})
        page.evaluate("CH.debug.collect(3); CH.debug.toShrine(3)")
        wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf('Rose') >= 0)", 5000)
        page.evaluate("CH.Game.prompt.action()")
        wait_for(page, "CH.UI.current === 's-reflect'", 5000)
        page.evaluate("CH.debug.winEncounter()")
        finish_panels(page, limit=3, pick=0)
        wait_for(page, "CH.Game.state === 'explore' && CH.Spirits.list[3].state === 'awake'", 15000)
        page.evaluate("CH.debug.teleport(0, 10, Math.PI)")
        ok = wait_for(page, "!!(CH.Game.prompt && CH.Game.prompt.action) && CH.Quest.finaleReady() && !CH.Spirits.allAwake()", 5000)
        page.keyboard.press("KeyE")
        cine = wait_for(page, "!!CH.Quest.cine", SLOW_MS)
        wait_for(page, "CH.UI.current === 's-reflect'", 9000)
        page.click("#s-reflect .speech")
        light = page.inner_text("#rf-speech")
        page.click("#rf-answers button >> nth=0")
        ok2 = wait_for(page, "CH.UI.current === 's-aura'", 5000)
        check("F1 with the three story spirits awake, beams from the three roads meet in the Prism, the Light names who you listened to, then your Aura", ok and cine and ok2 and "Cinder" in light, {"light": light[:160], "cine": cine})
        page.click("#b-au-done")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        # (the ledges vanish once a tower is solved, so the towers are unsolved for this climb and restored after)
        page.evaluate("window.__puzzles = JSON.stringify(CH.Save.data.puzzles); CH.Save.data.puzzles = {}")
        climbs = {tw: page.evaluate(CLIMB_JS, ["hold", tw]) for tw in ("ember", "cerulean", "rose")}
        page.evaluate("CH.Save.data.puzzles = JSON.parse(window.__puzzles); CH.Quest.setLens(null)")
        ok = all(len(c["log"]) == 8 and all(x["ok"] for x in c["log"]) for c in climbs.values())
        check("P5 every puzzle tower can be climbed with real jumps, ledge by ledge to the top", ok, {k: [x["ok"] for x in v["log"]] for k, v in climbs.items()})
        page.evaluate("CH.Game.wasExploring = true; CH.Game.showAura(null, false)")
        wait_for(page, "CH.UI.current === 's-aura'", 3000)
        page.click("#au-fit-seg button >> nth=3")
        page.click("#b-au-copy")
        page.wait_for_timeout(400)
        result = page.evaluate("CH.Side.resultText()")
        note = page.inner_text("#au-note")
        check("PK1 the Aura asks how well it fits (1 to 5) and copies a result to send back",
              page.evaluate("CH.Save.data.fit") == 4 and "Fit: 4/5" in result and "Chromatica " + page.evaluate("CH.VERSION") in result and "Copied" in note, result)
        page.click("#b-au-again")
        page.click("#cf-yes")
        ok = wait_for(page, "CH.UI.current === 's-reflect'", 10000)
        page.click("#s-reflect .speech")
        again = page.inner_text("#rf-question")
        check("PK2 Walk again starts a new journey; the Light remembers your last colours", ok and page.evaluate("CH.Save.data.runs") == 2 and "Last time" in again, {"runs": page.evaluate("CH.Save.data.runs"), "note": again[:120]})
        check("G1 no errors in the story systems", not qerrors, qerrors[:5])
        ctx.close()

        # ---------- the rest of the MVP: Lens lines, Lens music, side stories, a heart-to-heart, the Murk, the Journal
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        ctx.set_default_navigation_timeout(NAV_MS)
        page = ctx.new_page()
        serrors = []
        page.on("console", lambda m: serrors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: serrors.append(str(e)))
        page.goto(base + "?test&mute")
        page.wait_for_timeout(800)
        page.click("#b-begin")
        page.wait_for_timeout(400)
        page.evaluate("(() => { CH.Save.reset(); CH.debug.skipPrologue(); CH.Save.data.declared = 'dusk'; ['ember', 'cerulean', 'rose'].forEach(l => CH.debug.grant(l)); CH.Game.start(false); })()")
        wait_for(page, "CH.Game.state === 'explore'", 10000)
        page.evaluate("CH.Game.tut = null; CH.UI.tutorial(null)")
        bad_text = page.evaluate("CH.Side.validate()")
        check("G8 the story systems' texts (18 Lens lines, side stories, heart-to-hearts, encounters) exist in both languages", not bad_text, bad_text[:5])

        def go(x, z, yaw=0):
            page.evaluate(f"CH.debug.teleport({x}, {z}, {yaw})")

        def prompt_has(word, timeout=5000):
            return wait_for(page, f"!!(CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.text.indexOf({word!r}) >= 0)", timeout)

        def open_panel():
            page.keyboard.press("KeyE")
            wait_for(page, "CH.UI.current === 's-reflect'", 5000)
            page.click("#s-reflect .speech")
            wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", 3000)

        page.keyboard.press("KeyQ")
        page.wait_for_timeout(300)
        layer_on = page.evaluate("CH.Audio.lensState")
        for _ in range(3):
            page.keyboard.press("KeyQ")
            page.wait_for_timeout(150)
        page.wait_for_timeout(200)
        check("AU1 each Lens adds its own layer to the music, and it stops when the Lens closes", layer_on == "ember" and page.evaluate("CH.Audio.lensState") is None, layer_on)

        stone = page.evaluate("(() => { const s = CH.Story.stones.find(x => x.mi === 3); return [s.x, s.z]; })()")
        go(stone[0] + 2, stone[1])
        prompt_has("Ember")
        open_panel()
        chip = page.locator("#rf-answers button[data-v='lens']").count() == 1
        page.click("#rf-answers button[data-v='lens']")
        page.wait_for_timeout(250)
        line = page.inner_text("#rf-question")
        unanswered = not page.evaluate("CH.Story.done(3)") and page.locator("#rf-answers button[data-v='lens']").count() == 0
        page.keyboard.press("1")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        check("LL1 a story moment offers the thing only a Lens shows; looking does not answer for you", chip and "Rose Lens" in line and unanswered and page.evaluate("CH.Story.done(3) && CH.Save.data.lensSeen.includes(3)"), {"line": line[:90]})
        check("K1 number keys answer a dialogue (1 is the first answer)", page.evaluate("CH.Save.data.acts.some(a => a.i === 3)"))

        # The Unfinished Map
        sena = page.evaluate("CH.debug.person('sena')")
        ray0 = page.evaluate("CH.Quest.read().aff.ray")
        go(sena["x"] + 3, sena["z"])
        ok = prompt_has("Quill")
        open_panel()
        page.click("#rf-answers button[data-v='yes']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        for x, z in page.evaluate("CH.Side.marks.map(m => [m.x, m.z])"):
            go(x + 1, z)
            page.wait_for_timeout(400)
        go(sena["x"] + 3, sena["z"])
        ok2 = prompt_has("map")
        open_panel()
        page.click("#rf-answers button >> nth=0")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        side = page.evaluate("CH.debug.side()")
        check("SQ1 The Unfinished Map: three blank places, back to Quill, and helping counts a little for Ray",
              ok and ok2 and side["side"]["map"].get("done") == "ray" and side["small"].get("ray") == 1 and page.evaluate("CH.Quest.read().aff.ray") > ray0, side["side"].get("map"))

        # Two True Stories
        arka = page.evaluate("CH.debug.person('arka')")
        laras = page.evaluate("CH.debug.person('laras')")
        go(arka["x"] + 2.5, arka["z"])
        ok = prompt_has("Flint")
        open_panel()
        page.click("#rf-answers button[data-v='lens']")
        page.wait_for_timeout(250)
        arka_truth = page.inner_text("#rf-question")
        page.click("#rf-answers button[data-v='ok']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        go(laras["x"] + 2.5, laras["z"])
        ok2 = prompt_has("Wren")
        open_panel()
        page.click("#rf-answers button[data-v='ok']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        ok3 = prompt_has("record")
        open_panel()
        page.click("#rf-answers button[data-v='teal']")
        finish_panels(page, limit=1, pick=0)
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        side = page.evaluate("CH.debug.side()")
        check("SQ2 Two True Stories: hear both, see a truth through a Lens, and choose what the record keeps",
              ok and ok2 and ok3 and "Cerulean Lens" in arka_truth and side["side"]["stories"].get("done") == "teal" and side["small"].get("teal") == 1, side["side"].get("stories"))

        # The Quiet Bell
        keeper = page.evaluate("CH.debug.person('keeper')")
        go(keeper["x"] + 2.5, keeper["z"] + 1)
        ok = prompt_has("bell keeper")
        open_panel()
        page.click("#rf-answers button[data-v='yes']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        grave = page.evaluate("[CH.Side.grave.x, CH.Side.grave.z]")
        page.evaluate("CH.Quest.setLens(null)")
        go(grave[0] + 12, grave[1])
        page.wait_for_timeout(1500)
        hidden_first = not page.evaluate("CH.Side.grave.g.visible") and page.evaluate("CH.debug.side().side.bell.step") == 1
        page.keyboard.press("Digit3")
        ok2 = wait_for(page, "CH.debug.side().side.bell.step === 2", 3000)
        page.keyboard.press("Digit3")
        bell = page.evaluate("[CH.Side.bell.x, CH.Side.bell.z]")
        go(bell[0] + 3, bell[1])
        ok3 = prompt_has("Ring")
        open_panel()
        page.click("#rf-answers button >> nth=0")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        side = page.evaluate("CH.debug.side()")
        check("SQ3 The Quiet Bell: only the Rose Lens shows the forgotten grave; ringing the bell ends it, a little Dusk",
              ok and hidden_first and ok2 and ok3 and side["side"]["bell"].get("done") == "dusk" and side["small"].get("dusk") == 1,
              {"talk": ok, "hidden before Lens": hidden_first, "found with Lens": ok2, "ring prompt": ok3,
               "story": side["side"].get("bell"), "small act": side["small"].get("dusk")})

        # a heart-to-heart with Cinder, once her road is walked and she trusts you
        page.evaluate("[4, 5, 6, 7, 8].forEach(m => CH.debug.answer(m, 0)); CH.Save.data.trust.bara = 60")
        page.evaluate("CH.debug.teleport(Math.sin(CH.REALMS[2].angle) * 118, Math.cos(CH.REALMS[2].angle) * 118, CH.REALMS[2].angle)")
        ok = prompt_has("Cinder", 8000)
        open_panel()
        page.click("#rf-answers button[data-v='2']")
        finish_panels(page, limit=1, pick=0)
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        d = page.evaluate("({ scene: CH.Save.data.scenes.bara, trust: CH.Save.data.trust.bara })")
        check("CS1 a companion who trusts you (55) asks for a heart-to-heart once their road is walked", ok and d["scene"] == 3 and d["trust"] in (66, 67), d)
        page.keyboard.press("Digit3")
        page.wait_for_timeout(700)
        rose = page.evaluate("({ kind: CH.R.post.comp.uniforms.uLensKind.value, bonds: CH.Side.bonds, threads: CH.Side.threads.visible })")
        page.keyboard.press("Digit2")
        page.wait_for_timeout(900)
        blue = page.evaluate("CH.R.post.comp.uniforms.uLensKind.value")
        page.keyboard.press("Digit2")
        page.wait_for_timeout(1200)
        check("V1 each Lens has its own look: Rose draws threads to the people near you, Cerulean a blueprint grid",
              rose["kind"] == 3 and rose["bonds"] >= 1 and rose["threads"] and blue == 2 and not page.evaluate("CH.Side.threads.visible"), {"rose": rose, "cerulean": blue})

        # the Murk: a lost encounter darkens its road until the spirit wakes
        page.evaluate("CH.Save.data.puzzles.ember = { found: true, solved: true }")
        wait_for(page, "CH.Spirits.list[2].state === 'stirring'", 4000)
        page.evaluate("CH.debug.toShrine(2)")
        prompt_has("Varr")
        varr_seen = page.evaluate("CH.Quest.shadows.ember.g.visible")
        page.keyboard.press("KeyE")
        lost = False
        for _ in range(8):
            wait_for(page, "CH.UI.current === 's-reflect'", 4000)
            page.click("#s-reflect .speech")
            wait_for(page, "document.querySelectorAll('#rf-answers button').length > 0", 3000)
            if page.locator("#rf-answers button[data-v='leave']").count():
                lost = True
                break
            miss = page.evaluate("""(() => { const vs = Array.from(document.querySelectorAll('#rf-answers button')).map(b => b.dataset.v || '');
                return vs.find(v => v.startsWith('c:') && !['dusk', 'stone', 'jade'].includes(v.slice(2))) || null; })()""")
            if not miss:
                break
            page.click(f"#rf-answers button[data-v='{miss}']")
            page.wait_for_timeout(200)
        lost_text = page.inner_text("#rf-speech")
        if lost:
            page.click("#rf-answers button[data-v='leave']")
        wait_for(page, "CH.Game.state === 'explore'", 5000)
        page.wait_for_timeout(2200)
        murk = page.evaluate("[CH.Save.data.murk.ember, CH.World.murk, CH.G.uFogDensity.value]")
        check("MU1 losing an encounter costs only a retry and a little Murk on that road (thicker, darker fog), with a hint",
              lost and murk[0] == 1 and murk[1] > 0.1 and murk[2] > 0.0043 and "hidden" in lost_text.lower(), {"murk": murk, "text": lost_text[-120:]})
        page.evaluate("CH.Game.prompt && CH.Game.prompt.action && CH.Game.prompt.action()")
        wait_for(page, "CH.UI.current === 's-reflect'", 5000)
        page.evaluate("CH.debug.winEncounter()")
        finish_panels(page, limit=3, pick=0)
        ok = wait_for(page, "CH.Game.state === 'explore' && CH.Spirits.list[2].state === 'awake'", 15000)
        page.wait_for_timeout(1500)
        after = page.evaluate("[CH.Save.data.murk.ember, CH.World.murk]")
        check("MU2 reaching them clears the Murk", ok and after[0] == 0 and after[1] < murk[1], after)
        check("V2 Captain Varr stands at the shrine while the road waits for him, and is gone once he is reached", varr_seen and not page.evaluate("CH.Quest.shadows.ember.g.visible"))

        # the Journal
        page.keyboard.press("KeyJ")
        ok = wait_for(page, "CH.UI.current === 's-journal'", 3000)
        journal = page.inner_text("#journal-body")
        if shots:
            page.screenshot(path=str(Path(shots) / "desktop-journal.jpg"), type="jpeg", quality=80)
        page.keyboard.press("KeyJ")
        closed = wait_for(page, "CH.Game.state === 'explore'", 3000)
        page.wait_for_timeout(400)
        check("J1 J opens the Journal (roads, side stories, companions, Lens lines) and J closes it",
              ok and closed and page.evaluate("CH.Game.state") == "explore" and "The Quiet Bell" in journal and "heart-to-heart" in journal and "Emberfall" in journal, journal[:200])
        page.evaluate("CH.Save.settings.lensStrength = 0.5; CH.Quest.setLens('cerulean')")
        wait_for(page, "CH.Quest.vis.cerulean >= 1 && CH.Quest.vis.rose <= 0 && CH.Quest.vis.ember <= 0", 5000)
        page.wait_for_timeout(100)
        soft = page.evaluate("CH.R.post.comp.uniforms.uLensAmt.value")
        page.evaluate("CH.Quest.setLens(null); CH.Save.settings.lensStrength = 1; CH.Save.settings.textSpeed = 0")
        page.evaluate("CH.Game.state = 'story'; CH.UI.panel({ speaker: 'Test', text: 'A line that would take a while to type out word by word.', choices: [{ text: 'Fine', value: 1 }], onChoose: () => { CH.Game.toWorld(); } })")
        instant = page.evaluate("document.querySelectorAll('#rf-answers button').length") == 1 and "word by word" in page.inner_text("#rf-speech")
        page.click("#rf-answers button >> nth=0")
        page.evaluate("CH.Save.settings.textSpeed = 1")
        check("U1 settings: Lens colour can be softened, and text can appear at once", 0.4 < soft <= 0.5 and instant, {"soft": soft, "instant": instant})
        check("G1 no errors in the side stories", not serrors, serrors[:5])
        ctx.close()

        # ---------- phone: touch walking, layout, sharpness
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
                                  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        ctx.set_default_navigation_timeout(NAV_MS)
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
        finish_panels(page, limit=3, patience=4 * SLOW_MS)
        wait_for(page, "CH.Game.state === 'explore'", 4 * SLOW_MS)
        page.evaluate("CH.Game.tut = null; CH.UI.tutorial(null); CH.Player.device = 'touch'")
        page.wait_for_timeout(300)
        audits["explore"] = layout_audit()
        page.evaluate("CH.Game.openMap()")
        page.wait_for_timeout(300)
        audits["map"] = layout_audit()
        page.evaluate("CH.Game.resume()")
        page.wait_for_timeout(200)
        page.evaluate("CH.Game.openJournal('explore')")
        page.wait_for_timeout(300)
        audits["journal"] = layout_audit()
        page.evaluate("CH.Game.closeJournal()")
        page.wait_for_timeout(200)
        page.evaluate("CH.Game.wasExploring = true; CH.Game.showAura(null, false)")
        page.wait_for_timeout(500)
        audits["aura"] = layout_audit()
        page.evaluate("CH.Game.leaveAura()")
        page.wait_for_timeout(300)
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
        ctx.set_default_navigation_timeout(NAV_MS)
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
        exploration_checks(browser, base, shots)
        keepsake_checks(browser, base, shots)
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
