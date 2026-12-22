# Chromatica

> **Lanternwake · 4.0.0-preview.7.** This tree is a Windows-built standalone preview based on 3.7.0, not an update to the separate Mac builds. Open the bundled `Chromatica.html` in a current WebGL browser to try the preview. Public links below are for the earlier release.
>
> **Sail Nightjar** at the title or **Take the helm** during a crossing. Pick a port and Set sail. Arrows, A/D, the left stick or the two touch controls steer. Centre the diamond in the band and press Space (controller A or the bell) when it glows. The gate lights the water while you are lined up, and a miss tells you which side and how far. On Kilnwick, Windmere and Thornwake a current pushes the skiff sideways for a few arches; chevrons on the water show its direction. Each harbour stages one moment at the halfway arch. If you miss a bell, the result names the arches you missed and what cost them; **Practise from arch N** replays just that stretch on the same timing without changing your records. Every route has a target, and each route chip shows your best. Meet it to hang a bell on the forestay. Light every gate with at least half as many echoes to gild its rim. Pause with Escape or Start. Go ashore at any time on a story crossing. Quick play never moves your traveller or changes your answers. Sailing results are local, persist across journeys and are erased with a full reset. The two play modes have no shared score.
>
> **Follow the first song** along the Ray bridge. Walk through each note or call it with F. Turn to Starwell for the harbour stories, or open the Journal (J) and choose a road. The pin follows that road's conversations, two-Lens puzzle and spirit. Follow all three story roads to find your Aura. You do not need all twelve spirits.
>
> **Inspect the Nightjar** without starting a journey: My Atlas → Harbours → View Nightjar. Drag or use the arrow keys to turn the boat. Back returns to the same page. During a journey the compass star and pennant reflect your two colours, and each answered letter lights a cabin lamp. Take a skiff at Starwell or use Sail in Harbours. Skip or Escape lands immediately; reduced motion keeps instant travel.
>
> **Local Windows preview.** The offline Windows player is built from this same HTML. It requires x64 Windows, .NET Framework 4.8, WebView2 and WebGL. Extract the complete Windows archive before running it. It has its own save profile, separate from browser saves. This is an unsigned playtest, not the public site or the unreleased Mac branch.
>
> Start a journey, answer the prologue and open **My Atlas** with **T** or the pause menu. Track a Waystar and follow the arrow to a glowing ring just beyond a bridge. Each of twelve optional shore stories leaves a mark in the world. Waystar tendencies are separate from the 21 story choices used in the Aura. **My colours** shows evidence and a reversible “What if?” experiment. It is a story about choices, not a clinical personality test.
>
> **Real-life practice.** From My Atlas, open Growth. Choose any colour to use a strength, practise its other side or do something for someone else. Pick a cue and save the optional pocket card. Come back to reflect privately. Rest and a harder day grow the same flower as a helpful result. The flowers appear at Starwell; the game does not verify your activities or claim an effect. There is no daily penalty, leaderboard or payment. One active plan and your check-ins are stored on the device, separately from your story. Export and erase them in Growth → Privacy & data. New journeys keep the garden, but full reset deletes it. Don't use a shared browser profile if you want your check-ins to remain private.
>
> **Hidden Harbours.** On the first walk out, follow the Ray bridge. When the prompt says “Turn to Starwell”, press **E** (or tap the prompt), then walk forward onto the pier. Talk to the lamp in the square. The skiff leads to Kilnwick, Windmere and Thornwake. Each has two neighbours to hear, a permanent choice and a reply that comes back on the ferry. Use **T → Harbours** for tracking and return journeys. A new journey clears the towns and guest light, not your merit badges.
>
> **Friends.** After the three opening answers, **T → Friends** displays your current two colours. Type another pair or tap two different swatches. Comparing and saving a card never change your story. Light Starwell stores only the guest's two colours in your local save; remove the light on the same page. The artwork follows your emerging colours and settles on your final Aura. The comparison invites a conversation, not a compatibility score.
>
> Every three of the twelve achievements add a visible star to your traveller, up to four. A new journey keeps the achievements; resetting the game in Settings clears them. After the Aura, take Cinder, Kestrel or Briar on **The Last Ferry**. The chapter can also run alone when WebGL cannot start. In that case it does not edit your 3D journey.
>
> Rebuild with `python build.py`. Run `python tests/run_tests.py`, `python tests/test_atlas.py`, `python tests/test_harbours.py`, `python tests/test_garden.py` and `python lab/ferry/test_ferry.py` with Python, Playwright and Chromium installed. Third-party notices are in `vendor/notices.txt` and in the offline build. No purchase, tracking or remote resource is needed.

**A calm 3D story game in a world of twelve colours.** Walk, jump and glide across an island shaped like a colour
wheel, where each of the twelve regions is one of the Chromatica colour archetypes (Ray, Citrine, Ember, Rose, Bloom,
Violet, Indigo, Cerulean, Teal, Jade, Stone and Dusk), asleep and drained of colour. Three story roads (Emberfall,
Cerulean Spires and Rose Hearth) ask you to choose, to look at the world through colour Lenses, to walk with
companions and to reach people caught in their colour's shadow. Your choices, not a quiz, show your colours; when the
three story spirits are awake, the Prism at the centre shows you the colour that is yours: your Aura.

There is nothing to fight and nothing to lose. Plain HTML and JavaScript on three.js; every sound is synthesised
live in the browser with Web Audio, so there are no audio files. No account, no server, no tracking; the journey
is saved on the device. Works offline.

**Play it now: [juw12.github.io/chromatica](https://juw12.github.io/chromatica/)** (any browser, phone or computer;
best with headphones).

## What remains · 3.9

At the first story stone, pay attention to what you choose. A few steps further on, someone has left a place changed by it. Give a worker shade and there are two cups under a little shelter. Give two families a place to eat and two different bowls stand on the same table. There are twelve distinct keepsakes across the three roads; each playthrough shows only the ones that follow from your answers.

Approach one and listen. **Pin** it to carry its four-note call, or leave it there. **Chime** (F, the touch chime, or X on a controller) lights a short stretch of safe ground without turning the camera. A pin changes the sound and the mark engraved on the Aura card, never the personality calculation. Return to exchange it or put it back. No keepsake is required for the ending; old story answers work, too.

![A cup in the shade: a witness beside the shelter your action left on the road.](docs/media/keepsake.jpg)

## Your first walk

Choose whichever bridge sounds right. Walk straight ahead to the first stone, then listen with **E** or tap its
prompt. The arrow on the trail turns with you; **R** faces the next step. **M** opens the Wheel. Choose any bridge
to start at its foot, or go home to the Prism. Story roads count six stones each, not motes. When the trail asks
you to look, use the named Lens; the climb may need a different one. When the trail says **Jump**, release the
stick and jump once per step. You can steer away to leave the guided arc. Your declared colour is a guess, not a class.

**Echoes are optional.** Wake any of the other nine spirits with five motes, then walk beyond the shrine. Listen,
carry the note, and walk to the diamond or the ring. Interacting there decides which story remains. The Wheel now
returns you to this place, a second colour enters your scarf, and your Journal remembers the result. The action can
count toward your Aura, within the same small-act cap as other side stories. There is no correct personality.

![At Sunrise Gate, the Wanderer can carry a note to a diamond or a ring.](docs/media/echoes.jpg)

## Get it on your device

- **Windows:** [`Chromatica-Windows-Setup.exe`](https://github.com/juw12/chromatica/releases/download/desktop/Chromatica-Windows-Setup.exe) (no admin needed; if Windows says it protected your PC, choose *More info → Run anyway*), or without installing [`Chromatica-Windows-Portable.zip`](https://github.com/juw12/chromatica/releases/download/desktop/Chromatica-Windows-Portable.zip).
- **Mac:** [`Chromatica-macOS-AppleSilicon.dmg`](https://github.com/juw12/chromatica/releases/download/desktop/Chromatica-macOS-AppleSilicon.dmg) (M1 and newer) or [`Chromatica-macOS-Intel.dmg`](https://github.com/juw12/chromatica/releases/download/desktop/Chromatica-macOS-Intel.dmg). The first time, macOS blocks it because it is not notarized: **System Settings → Privacy & Security → Open Anyway**.
- **Android:** [`Chromatica-android.apk`](https://github.com/juw12/chromatica/releases/download/android/Chromatica-android.apk): open the file on the phone and allow your browser to install apps once.
- **iPhone:** open https://juw12.github.io/chromatica/ in Safari, tap Share, then **Add to Home Screen**.

The Windows, Mac and Android apps are the web app in its own window ([`desktop/`](desktop/README.md), [`android/`](android/README.md)) and change with it. Each build is opened on GitHub's machines before it is published: on Windows and on a Mac the page loads, the app starts and can store data; on an Android emulator it installs, opens and stays up. They are not code-signed or notarised, and no real phone or PC has run them yet.

## Play it

| How | What to do |
|---|---|
| In the browser | [juw12.github.io/chromatica](https://juw12.github.io/chromatica/): installable as an app from Chrome, Edge or Safari, and offline after the first visit. |
| One file, any computer | Open `Chromatica.html` (built by `python build.py`). Double-click works; no server needed. |
| From this folder | `python3 -m http.server` in this folder, then open `http://localhost:8000/`. Installable as an app from Chrome or Edge, and offline after the first visit. |

## The story (3.0.0, the MVP in `docs/GDD-MVP.md`)

- **The prologue.** The Light asks which colour you think you are, then three first choices. The bridge you choose
  gives your first **Lens**.
- **Three story roads.** Six standing stones on each road hold the story's moments; every choice is tagged with
  colours, and the **Mirror** (HUD or pause menu) shows what your choices show, why, your blind spots and the colour
  you picked beside it.
- **Lenses.** Ember shows dares, Cerulean structure, Rose bonds. The world takes the Lens's colour and hidden things
  appear. **Strain** rises while you move through a Lens that is not one of your three strongest colours; stand
  still or close it to rest. A companion of that colour who trusts you (40) makes it free.
- **A two-Lens puzzle on every road:** one Lens shows something hidden high on an old tower, another shows the
  ledges up to it.
- **Companions.** Cinder (Emberfall), Kestrel (Cerulean Spires) and Briar (Rose Hearth) join after you meet them and walk
  beside you. Trust grows with what you choose, what you solve and time together.
- **Resonance encounters** at the three story shrines: Captain Varr, the Chief Measurer and Grandmother Elowen.
  Look closer through a Lens to see what they need, answer with one of your colours, a friend's, a stretch or a
  blend (Resolve, Candour), and avoid their own shadow colour. Win and the region's spirit wakes.
- **The Camp** after two roads: two companions disagree and you take a side, or both. **The finale** at the Prism:
  a beam rises from each road you walked and they meet in the Prism; the Light names who you listened to, then your
  Aura card says what your choices showed, the colour you named and who walked with you.
- **Look before you choose:** every road moment hides one thing that only one Lens shows. Each Lens also has its own
  look and sound: Ember a heat shimmer and sparks, Cerulean a blueprint grid, Rose glowing threads to the people near
  you, each with its own layer in the music.
- **Side stories,** one per road and all optional: The Unfinished Map (Emberfall), Two True Stories (Cerulean
  Spires) and The Quiet Bell (Rose Hearth). A companion who trusts you asks for a heart-to-heart once their road is
  walked. Lose an encounter and the Murk thickens on that road until you reach them.
- **The Journal** (J) keeps the roads, the side stories, your companions and what you have seen through a Lens.
- **For playtests:** the Aura screen asks how well it fits you (1 to 5) and copies a short result to send back;
  **Walk again** starts a new journey, and the Light remembers what your choices showed last time.

![Through the Ember Lens: ledges up the old forge tower, the jammed valve on top, Cinder beside you](docs/media/lens-puzzle.jpg)

![Captain Varr's encounter: his patience, what he needs, and the colours you can answer with](docs/media/encounter.jpg)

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
- **The Aura.** With the three story spirits awake, step into the Prism. Your choices on the roads choose your Aura:
  your strongest colour, with a thread of the second. It is drawn as a 1080 x 1350 card you can save as a PNG. The
  other nine regions are optional: wake them with their motes and questions.
- **Music.** Each region plays in its own key around the circle of fifths, so the twelve together cover every note of
  the chromatic scale. The music grows as you find motes and is full once the spirit is awake.

| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Walk | WASD or the arrow keys (Shift to run) | the stick on the left | left stick |
| Look | drag with the mouse, wheel to zoom | drag anywhere else | right stick |
| Jump, glide | Space; hold it in the air | the arrow button; hold it | A; hold it |
| Face the next step | R | tap the trail above | RB |
| Chime | F | the bell button | X |
| Lens: next, or one by number | Q, or 1 2 3 (or click the Lens in the HUD) | the eye button | LB |
| Journal | J | the book button | View |
| Listen, speak, solve, wake, enter the Prism | E | tap the prompt | A |
| Map of the Wheel | M | the map button | Y |
| My Atlas | T | the pause button, then My Atlas | from the pause menu |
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

## Design and the next step

Chromatica is a narrative exploration RPG (see `docs/CONCEPT.md` and `docs/GDD-MVP.md`): the player's colours come
from their choices, every colour is a way of seeing (Lenses), and companions' colours combine. Milestones M0 to M4 of
the MVP are built (3.0.0). The next step is a playtest with 5 to 10 people against the three success criteria in the
design document. `lab/chromatica-colour-test.html` is the colour system on its own as one file to send to testers:
21 moments in English and Bahasa Indonesia, a reading of the colours your choices showed, and a "copy my result"
button so results come back without a server.

## Tests

The regression paths include all 18 Echo outcomes, continuing a legacy save, map and pause input, and the real
service worker after an offline reload. Automated coverage uses fixtures and is not a substitute for observing a
first-time player. A measured frame time is specific to that machine, resolution and workload.

```
pip install playwright
python tests/run_tests.py          # wakes all twelve; add --quick for four
python tests/walk_story.py --first rose --pin  # an optional control-only walk with three keepsake visits
```

Static checks (offline shell, manifest, text in both languages, versions), the M0 colour system (every colour can
come out on top, random answers spread out, a full run in Indonesian) and the game driven in Chrome: the world
(twelve spirits, sixty motes on dry land, a dry bridge to every region, the twelve palette colours), walking, jumping,
chiming, collecting motes, waking spirits, the prologue, story moments and the Mirror, the map, pause and settings,
saving across a reload, the Prism and the Aura card, touch walking on a phone viewport, the pixel-ratio rule, phone
tap targets and text sizes, and the GPU cost the world adds to a frame. The story systems are played through in a
journey of their own: the first Lens, the grade, Strain, Lens time in the reading, the Lenses a road gives, Cinder
joining and following, the two-Lens puzzle (hidden, found, ledges that hold you only through their Lens, solved),
Captain Varr's encounter played to the end, the shadow colour, a blend, the Camp, the finale and a climb of every
tower with the real jump physics. A third journey plays the rest: a Lens line in a moment, the Lens layer in the
music, all three side stories, a heart-to-heart with Cinder, the Murk after a lost encounter, and the Journal.

## Files

| Path | What |
|---|---|
| `index.html`, `css/style.css` | the page and the interface |
| `src/00-core.js` ... `src/11-main.js` | the game, in load order: helpers and saves, text (EN/ID), regions, the colour engine and story moments (`02b-colours.js`, shared with the colour test), audio, rendering and bloom, the island, effects and weather, spirits and motes, the walker and input, interface, the story and the Mirror (`09b-story.js`), Lenses, puzzles, companions, encounters, the Camp and the finale (`09c-quest.js`), Lens lines, side stories, heart-to-hearts, the Murk and the Journal (`09d-side.js`), game flow, boot |
| `vendor/three.min.js` | three.js r149 (MIT) |
| `fonts/` | Unbounded and Figtree (SIL Open Font License 1.1) |
| `sw.js`, `manifest.webmanifest`, `icons/` | offline worker and app install |
| `versions.json` | the version history shown in the game; `CHANGELOG.md` is generated from it |
| `build.py` | builds `Chromatica.html`, everything in one file |
| `design.md` | colours, type and voice |
| `docs/CONCEPT.md`, `docs/GDD-MVP.md` | the concept and the MVP design, with every decision (D1 to D21) |
| `lab/m0.html`, `lab/chromatica-colour-test.html` | the text prototype of the colour system; the second is one file to send to testers |
| `src/09e-keepsakes.js` | branching roadside miniatures, witness voices, chime guide and wearable seals |
| `tests/run_tests.py` | the test suite |
| `tests/walk_story.py` | a fresh offline journey using only the player controls, with no grants or debug travel |

Version 1.0.0 was a rhythm rail shooter; 2.0.0 replaced it with this exploration game. The shooter is in the git
history.

## Credits

Game, code and the Chromatica archetypes by Juwen Lie. three.js by its authors (MIT). Unbounded and Figtree from
Google Fonts (SIL Open Font License 1.1). Licensed under MIT; see `LICENSE`.
