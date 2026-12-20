# Chromatica

**A calm 3D exploration game in a world of twelve colours.** Walk, jump and glide across an island shaped like a
colour wheel. Each of its twelve regions is one of the Chromatica colour archetypes (Ray, Citrine, Ember, Rose,
Bloom, Violet, Indigo, Cerulean, Teal, Jade, Stone and Dusk), asleep and drained of colour. Find the five motes of
light in a region, wake its spirit, answer its question honestly, and the colour comes back. When all twelve are
awake, the Prism at the centre shows you the colour that is yours: your Aura.

There is nothing to fight and nothing to lose. Plain HTML and JavaScript on three.js; every sound is synthesised
live in the browser with Web Audio, so there are no audio files. No account, no server, no tracking; the journey
is saved on the device. Works offline.

## Play it

| How | What to do |
|---|---|
| One file, any computer | Open `Chromatica.html` (built by `python build.py`). Double-click works; no server needed. |
| From this folder | `python3 -m http.server` in this folder, then open `http://localhost:8000/`. Installable as an app from Chrome or Edge, and offline after the first visit. |

The phone, Windows, Mac and Android apps need the web version online first; it is not published yet.

## The world

- **The Wheel.** One island: the Prism stands on a small island in a central lake, twelve bridges lead out to the
  twelve regions, and a sea surrounds it all. A dry causeway runs from every bridge to its region's shrine.
- **Twelve regions,** each with its own land (dunes, terraces, ridges, rolling hills, meadow, peaks, craters, coast,
  shallows, hills, mesas, plain), set pieces, weather, sky and music. The colours are the twelve from the Chromatica
  palette, from Ray `#F59E0B` to Dusk `#3730A3`.
- **Motes.** Five in every region, placed on high ground, between set pieces and far apart. Chime and the motes
  within 120 units answer with a column of light; the compass marks them.
- **Spirits.** Each region's spirit sleeps above its shrine, grey and still. With all five motes found it stirs and
  its column of light turns to its colour. Wake it and it speaks and asks one question with three answers. A wave of
  colour then spreads over the region, the bridge lanterns light, and your scarf gains a band of that colour.
- **The Aura.** With all twelve awake, step into the Prism. Your answers choose your Aura: the archetype you answered
  closest to, with a thread of the second. It is drawn as a 1080 x 1350 card you can save as a PNG.
- **Music.** Each region plays in its own key around the circle of fifths, so the twelve together cover every note of
  the chromatic scale. The music grows as you find motes and is full once the spirit is awake.

| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Walk | WASD or the arrow keys (Shift to run) | the stick on the left | left stick |
| Look | drag with the mouse, wheel to zoom | drag anywhere else | right stick |
| Jump, glide | Space; hold it in the air | the arrow button; hold it | A; hold it |
| Chime | F | the bell button | X |
| Wake a spirit, enter the Prism | E | tap the prompt | A |
| Map of the Wheel | M | the map button | Y |
| Pause | Esc or P | the pause button | Start |

Settings: music and effects volume, English or Bahasa Indonesia, graphics (Auto, High, Balanced, Battery), look speed,
invert looking up and down, reduce motion, reduce flashing (dims lightning) and colour glyphs (a symbol for every
colour, so colour is never the only cue).

## The twelve regions

| | Region | Key | Land | Spirit |
|---|---|---|---|---|
| I | Ray, The First Light | C lydian | dunes and light pillars under a dawn sun | a sun ringed with rays |
| II | Citrine, The Bright Mind | G major | honeycomb terraces and columns | a hive |
| III | Ember, The Steady Fire | D harmonic minor | ridges and spires, rising embers | a flame with two horns |
| IV | Rose, The Open Heart | A major | rolling hills, petal arches, falling petals | a rose knot |
| V | Bloom, The Unfolding | E lydian | a meadow of giant flowers | a flower |
| VI | Violet, The Dreamer | B dorian | peaks and shards under storm clouds and lightning | a storm crystal |
| VII | Indigo, The Deep | F# minor | craters, floating halos and cubes, a nebula | an eye |
| VIII | Cerulean, The Clear Sky | C# major | coast and floating islands | a wave |
| IX | Teal, The Current | Ab dorian | shallows and a kelp forest, bubbles | a jellyfish |
| X | Jade, The Grove | Eb major | hills of leaning crystals, fireflies | a crystal tree |
| XI | Stone, The Foundation | Bb phrygian | mesas, monoliths and gates | a golem |
| XII | Dusk, The Reflection | F minor | a calm plain under a crescent moon and an aurora | an eclipse |

## Graphics and performance

Auto quality starts at Balanced on integrated and phone GPUs and at High elsewhere, then steps down if frames run slow.
It never draws below one pixel per CSS pixel on a computer or 1.5 on a phone, and multisample antialiasing stays on at
every level. The whole island is one height field, about 1,100 instanced set pieces and a bloom pass.

## Design and the next version

The game is being developed further as a narrative exploration RPG (see `docs/CONCEPT.md` and `docs/GDD-MVP.md`):
the player's colours come from their choices, every colour is a way of seeing (Lenses), and companions' colours
combine. The first step is `lab/m0.html`: a one-file text prototype of the colour system with 21 moments in English
and Bahasa Indonesia, a reading of the colours your choices showed, and a "copy my result" button so testers can
send their results back. Open it in any browser; it needs no server and nothing leaves the device.

## Tests

```
pip install playwright
python tests/run_tests.py          # wakes all twelve; add --quick for four
```

Static checks (offline shell, manifest, text in both languages, versions), the M0 colour system (every colour can
come out on top, random answers spread out, a full run in Indonesian) and the game driven in Chrome: the world
(twelve spirits, sixty motes on dry land, a dry bridge to every region, the twelve palette colours), walking, jumping,
chiming, collecting motes, waking spirits, the map, pause and settings, saving across a reload, the Prism and the
Aura card, touch walking on a phone viewport, the pixel-ratio rule, phone tap targets and text sizes, and the GPU
cost the world adds to a frame.

## Files

| Path | What |
|---|---|
| `index.html`, `css/style.css` | the page and the interface |
| `src/00-core.js` ... `src/11-main.js` | the game, in load order: helpers and saves, text (EN/ID), regions, audio, rendering and bloom, the island, effects and weather, spirits and motes, the walker and input, interface, game flow, boot |
| `vendor/three.min.js` | three.js r149 (MIT) |
| `fonts/` | Unbounded and Figtree (SIL Open Font License 1.1) |
| `sw.js`, `manifest.webmanifest`, `icons/` | offline worker and app install |
| `versions.json` | the version history shown in the game; `CHANGELOG.md` is generated from it |
| `build.py` | builds `Chromatica.html`, everything in one file |
| `design.md` | colours, type and voice |
| `tests/run_tests.py` | the test suite |

Version 1.0.0 was a rhythm rail shooter; 2.0.0 replaced it with this exploration game. The shooter is in the git
history.

## Credits

Game, code and the Chromatica archetypes by Juwen Lie. three.js by its authors (MIT). Unbounded and Figtree from
Google Fonts (SIL Open Font License 1.1). Licensed under MIT; see `LICENSE`.
