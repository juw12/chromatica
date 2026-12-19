# Chromatica

**A 3D rhythm rail shooter through twelve colour realms.** Hold to lock on to up to eight targets, let go,
and every hit lands on the beat as a note of the chord that is playing. Each realm is one of the twelve
Chromatica colour archetypes (Ray, Citrine, Ember, Rose, Bloom, Violet, Indigo, Cerulean, Teal, Jade, Stone and
Dusk), with its own key, tempo, world and Hollow to defeat. Answer one question from each archetype and the
game gives you your Aura at the end.

Plain HTML and JavaScript on three.js. All music and sound are synthesised live in the browser with Web Audio;
there are no audio files. No account, no server, no tracking; progress stays on the device. Works offline.

## Play it

| How | What to do |
|---|---|
| One file, any computer | Open `Chromatica.html` (built by `python build.py`). Double-click works; no server needed. |
| From this folder | `python3 -m http.server` in this folder, then open `http://localhost:8000/`. Installable as an app from Chrome or Edge, and offline after the first visit. |

The phone, Windows, Mac and Android apps need the web version online first; it is not published yet.

## How it plays

- **Lock and fire.** Hold the button (or your finger) and sweep the reticle across targets: up to eight locks,
  and a tough target can take several. Let go and the beams fly; they land on consecutive sixteenth notes, so a
  full volley plays an arpeggio in the realm's key.
- **A realm** is an intro, three movements of 16 bars each, then its Hollow: a boss in three phases (a shield of
  segments, the exposed core that closes every third bar, then the shield again; seven of the twelve also charge
  beams you must shoot down before they fire). Colour comes back as you play: the realm starts muted and is fully saturated when the
  Hollow falls.
- **Light** is your health: you start with two layers (three on Calm), a hit costs one, a white shard adds one,
  and every four full octaves (eight-lock volleys) add one, up to five. A hit with no layer left fades the realm;
  you pick it up again from the start of the last movement.
- **Overdrive**: rainbow orbs give a charge (up to three); it locks and fires on everything for five seconds.
- **Score**: the nth hit of a volley is worth n times the target's value, and a chain of volleys without being hit
  multiplies by up to four. Ranks: S for 95 % shot down with no hits, A for 85 % with at most one, then B (70 %),
  C (50 %) and D.
- **Reflection and Aura**: the first time you restore a realm, its archetype asks you one question with three
  answers. After all twelve, your answers choose your Aura: the archetype you answered closest to, with a thread
  of the second. It is drawn as a 1080 x 1350 card you can save as a PNG.

| | Mouse | Touch | Keyboard | Gamepad |
|---|---|---|---|---|
| Aim | move | drag (the reticle sits above your finger) | arrows or WASD | left stick |
| Lock, then fire | hold the left button, release | touch, lift | hold Space (or J, Z), release | hold A (or RT), release |
| Overdrive | right-click or Shift | tap with a second finger | Shift, X or K | Y, X or LT |
| Pause | Esc or P | the pause button | Esc or P | Start |

Settings: music and effects volume, English or Bahasa Indonesia, difficulty (Calm, Vivid, Prismatic), graphics
(Auto, High, Balanced, Battery), aim assist, fire at eight locks, reduce motion (no camera shake), reduce flashing
(dims lightning and white flashes) and colour glyphs (a symbol for every colour, so colour is never the only cue).

## The twelve realms

| | Realm | Key, tempo | World | Hollow |
|---|---|---|---|---|
| I | Ray, The First Light | C lydian, 116 BPM | light pillars and rings under a low sun | a sun core in a ring of rays |
| II | Citrine, The Bright Mind | G major, 124 | honeycomb columns and hexagon gates | a hive with a double ring |
| III | Ember, The Steady Fire | D harmonic minor, 132 | spires over lava ridges, rising embers | a flame with a crown |
| IV | Rose, The Open Heart | A major, 104 | petal arches over a rolling sea | a rose knot inside turning petals |
| V | Bloom, The Unfolding | E lydian, 120 | giant flowers that pulse with the beat | a flower whose shield opens and closes |
| VI | Violet, The Dreamer | B dorian, 128 | storm clouds and lightning on the off bars | a storm core with a crown |
| VII | Indigo, The Deep | F# minor, 110 | halos to fly through and a nebula | an eye with three orbits |
| VIII | Cerulean, The Clear Sky | C# major, 112 | open ocean and floating islands | a wave serpent |
| IX | Teal, The Current | Ab dorian, 108 | a kelp forest with rising bubbles | a jellyfish with four strands |
| X | Jade, The Grove | Eb major, 100 | a grove of leaning crystals | a crystal tree |
| XI | Stone, The Foundation | Bb phrygian, 96 | monoliths, gates and floating blocks | a golem of blocks |
| XII | Dusk, The Reflection | F minor, 104 | a crescent moon and an aurora | an eclipse with a halo |

The keys follow the circle of fifths around the colour wheel, so the twelve realms together cover all twelve notes
of the chromatic scale.

## Graphics and performance

Auto quality starts at Balanced on integrated and phone GPUs and at High elsewhere, then steps down if frames run
slow. It never draws below one pixel per CSS pixel on a computer or 1.5 on a phone, and multisample antialiasing
stays on at every level. On a 2019 13-inch MacBook Pro (Intel Iris Plus Graphics 645), one frame of realm play
measured 14 ms at Balanced (1920 x 1200, 2x MSAA, HDR bloom) with a GPU read-back after each frame.

## Tests

```
pip install playwright
python tests/run_tests.py          # every realm; add --quick for three
```

Static checks (offline shell, manifest, text in both languages, versions) and the game driven in Chrome:
the full flow from boot to the Aura, all twelve realms and their Hollows, pause, settings, fading and retrying,
saving across a reload, touch lock-and-fire on a phone viewport, the pixel-ratio rule, phone tap targets and text
sizes, and the GPU cost of a frame.

## Files

| Path | What |
|---|---|
| `index.html`, `css/style.css` | the page and the interface |
| `src/00-core.js` ... `src/12-main.js` | the game, in load order: helpers and saves, text (EN/ID), realms and wave scripts, audio, rendering and bloom, worlds, effects, enemies, bosses, player and input, interface, game flow, boot |
| `vendor/three.min.js` | three.js r149 (MIT) |
| `fonts/` | Unbounded and Figtree (SIL Open Font License 1.1) |
| `sw.js`, `manifest.webmanifest`, `icons/` | offline worker and app install |
| `versions.json` | the version history shown in the game; `CHANGELOG.md` is generated from it |
| `build.py` | builds `Chromatica.html`, everything in one file |
| `design.md` | colours, type and voice |
| `tests/run_tests.py` | the test suite |

## Credits

Game, code and Chromatica archetypes by Juwen Lie. three.js by its authors (MIT). Unbounded and Figtree from
Google Fonts (SIL Open Font License 1.1). Licensed under MIT; see `LICENSE`.
