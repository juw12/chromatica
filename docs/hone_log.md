# Chromatica /hone log

Request (19 Dec 2026): "my chromatica, can u make that into aa grade game". Chromatica is the earlier working
name of the colour-archetype idea (twelve archetypes: Ray, Citrine, Ember, Rose, Bloom, Violet, Indigo, Cerulean,
Teal, Jade, Stone, Dusk; colour archetypes and self-reflection).

## Run queue · Keepsakes (21 Dec, Mac)

Intent: the first difficult choice on a road leaves a place and a sound a player can recognise later. Assumed: optional, no right answer, no new personality points; the main ending stays the same length. Preserve build 15 on its previous branch and in its release archive. Use the same frozen E1 rubric below (8.2 self-judged baseline; no new independent judge available).

- [x] Three short, authored roadside scenes, four materially different outcomes on each; eligible legacy saves work without replay.
- [x] Carry one memory by choice. Revisit, exchange or put it back. A personal chime and terrain-safe footlights guide without rotating the camera. Muting, reduced motion, both languages and score invariance are gates.
- [x] Journal and saved Aura card reflect the same actual choice. Keyboard/touch affordances must remain usable on a small screen.
- [x] Remove avoidable HUD layout churn and ineffective adaptive resolution changes. Compare actual measurements at the same settings; never lower the sharpness floor or the fixed GPU target.
- [x] Preserve all 111 earlier checks, run full controls, new branch/persistence and fair baseline comparisons; package the exact tested bytes with editable source. Check the existing public versions and discoverability; publication and related profile/portfolio/landing updates must respect the selected account. Update Cairn's local record. Human response is not an automated gate we can claim to pass.

The night sampler completed 24 of 24 functional cases in two browser engines, with no missing slots. Some frame samples exceeded 180 ms; not evidence of smooth phone play.

### Keepsakes verdict (frozen E1 rubric, local build 17)

| Round | Change | Checks | Score / comparison | Kept? |
|---|---|---|---|---|
| Baseline | 3.8.0 (build 15) | Last full suite 111/111. Night sampler finished 24/24 functional cases. | 8.2, self-judged | rollback commit bff5bc7 |
| K1 | Twelve sculptures, witness writing, chimes and a pin; first scene inspection | Initial framing hid some of the objects behind the avatar. Back did not leave the prototype close-up. | Not scored; hard failure | no |
| K2 | Voluntary framed views, slope-fit masonry, open cups/bowls, reversible Back and compact field notes. Retained compass nodes and more economical resizing. | 126/126 with all legacy checks. Three offline control runs, each with 21 main decisions; two sampled every new witness and one skipped them. Touch WebKit in Indonesian kept a pin after reload. UI audit, version history and audio mute passed. | 8.5, self-judged. Functional comparison preferred 3.9 in both label orders. | local release |

Discovery 8.6: chimes show the safe first stretch, need no sound and leave the camera alone. Consequence 9.2: the first action changes what stands on the road, what a witness remembers, what the player can wear and what can appear on the final card. Presentation 8.6: twelve purpose-built silhouettes and calls, plus individually framed bilingual close-ups on desktop and phone layouts. Reliability 7.4: strong save/input evidence, but uneven frame times. The fixed Balanced desktop check reported a best median of 14.2 ms; the last full sample's 90th percentile was 149.6 ms. A best median and a tail sample are not a steady 60 fps. No new player or physical phone has rated this release.

The order-swapped comparison used the same water-and-shade action, location, 60 turns of the compass and three unchanged-size requests. Each version retained its personality reading. The 3.9 build kept the mark in the Journal and share text and preserved the original compass node on all 60 rotations, versus none in 3.8. No compass child replacements versus 60. No resize notifications versus three. This is a functional comparison and not an independent artistic judgement.

Stop: local target for this pass met. Publication remains blocked by the selected identity, not the code. Game, profile, portfolio and landing page are unchanged publicly. Existing four public platform links and two discoverable pages checked; new marketing patches remain local. Before release, the owner must select the authorised write account in Cairn and re-run `python3 ~/.vector/skills/hone/push_as.py check --dir .` from the game checkout. Then PR the branch, verify the deployed version, and only then apply the staged public updates. First-time observation and real phone frame pacing remain open. No ASUS work.

## Run queue · exploration release (continues run 5)

Intent: a player can find a road, make choices there, and see them change the Wheel. No combat, analytics or AI service.

- [x] Navigation, camera, reachable choices on touch and keyboard, stable progress.
- [x] The quiet regions have playable decisions after waking, with individual consequences.
- [x] Performance, audio, scoped offline updates and round-trip saves. Keep watching long frames.
- [x] Source and one-file checks, small-screen and visual review. See the E1 results below.
- [x] Check existing published Windows, Mac, iPhone, Android links and two discoverable pages (not native execution).
- [x] Prepare and check compatible page, profile and portfolio patches against their current public files.
- [ ] Checked public PR and release pages for this build: needs the owner's approved write account.
- [ ] Observe fresh players, especially at the towers and on interpreting their Aura. No player scores inferred.

### Assumptions

Assumed: keep the three existing story roads central. Optional content must not lengthen the path to a first Aura. All personalities are fiction. Test on the Mac, not the other computer.

### Rubric E1 (frozen separately from the retired shooter and previous self-scores)

Required: keep every previous check including Balanced frame cost, no bypass of a road, no regressions to the saved journey, keyboard and narrow-screen access, EN/ID parity. A failed gate trumps a score. Verify published artifacts separately.

| Weight | Dimension | 4 | 7 | 10 |
|---|---|---|---|---|
|30%|Discovery|guess where to go|understand one road|unprompted new players can navigate, revisit and finish|
|30%|Consequence|pick a label|multiple ways to affect a reading|distinct local and lasting effects the player recognises without help|
|20%|Presentation|illegible or cut off|readable and consistent|every scene expressive across input types with player evidence|
|20%|Reliability|progress is lost|resumable, some device issues|offline, smooth and interruption-tested including real target devices|

3.7 baseline: 5 / 7 / 7 / 6, weighted 6.2, self-judged. The first path ignores the chosen bridge; optional landmarks are props; dialogues have two timers and no bounded scroll; a new GPU check also missed the fixed target. This is a different rubric, not an upgrade of the previous estimate.

## Historical queue (early prototype, superseded)

- [x] Build the game: 12 realms, 12 Hollows, live-synthesised score, interface, saves, EN and ID
- [x] Gate suite `tests/run_tests.py`, every gate passing
- [x] Quality loop under the frozen rubric below (2 rounds)
- [x] One-file offline build `Chromatica.html`
- [x] README, design.md, versions.json and CHANGELOG, LICENSE
- [x] Git repository and push to GitHub (private, see Assumptions)
- [ ] Public web version, then the four versions (Windows, Mac, Android, iPhone), the findable gate, profile and
      portfolio: they all need the repository or a page to be public first (see the final message)

## Assumptions

- Assumed: genre is a rhythm rail shooter in the line of Rez and Child of Eden, because "AA grade" in a browser is
  reachable through abstract, synthesised art and sound, and the twelve archetypes map onto twelve keys.
- Assumed: the archetypes' personalities, questions and Aura texts are new writing; the notes name the twelve but
  do not describe them.
- Assumed: the archetype colours follow their names around the colour wheel; keys follow the circle of fifths.
- Assumed: the game never names the product the archetypes came from (its guide is marked confidential).
- Assumed: the repository is created private (ship.md: public only when the request says so).

## Rubric (frozen before the loop)

Hard gates, checked by `tests/run_tests.py`: G1 no errors on desktop or phone; G2 every realm starts and its Hollow
appears and falls; G3 full flow (reflection, results, unlock, save across reload, fade and retry, Aura card);
G4 pixel ratio at least 1 on a computer and 1.5 on a phone, MSAA on; G5 one frame of play at most 16.7 ms on this
Mac at Balanced; G6 offline shell and install files; G7 phone tap targets 44 px, text at least 12 px, no overflow,
one h1, title and description; G8 every string in both languages; G9 versions; G10 no emoji, no BOM.

Soft criteria, anchored at 4 / 7 / 10:
- C1 Visual craft (0.30): 4 flat programmer art; 7 cohesive glowing style, readable targets, a palette per realm;
  10 every realm memorable at a glance, bosses are set pieces, nothing blocks play.
- C2 Feel and sound (0.25): 4 actions feel disconnected; 7 locks and hits on the beat, in key, punchy feedback,
  music grows; 10 synaesthetic flow, climactic bosses.
- C3 Content and structure (0.20): 4 one level loop; 7 twelve realms, bosses, progression, saves; 10 signature
  mechanics per realm, a difficulty curve, replay value.
- C4 Interface and polish (0.15): 4 raw menus; 7 full menus, settings, pause, tutorial; 10 premium, accessible,
  bilingual, no rough edges on a phone.
- C5 True to Chromatica (0.10): 4 names pasted on; 7 the archetypes drive colour and music; 10 reflection ends in
  a personal Aura that feels earned.

Judge: self-judged (no second model was available within free tools). Checker: `tests/run_tests.py`.

| Round | Change | Gates | Score | Pairwise vs best | Kept? |
|---|---|---|---|---|---|
| v0 | First playable build | not run | 6.25 (C1 5.5, C2 6, C3 7, C4 6, C5 8) | - | baseline |
| v1 | Interface hidden-attribute bug; Wheel card moved below the ring; darker skies, smaller sun; canyon floor under the rail; larger enemies; Hollows 1.6x larger with a halo, more HP and a core that closes every third bar (bot kill time 12 s to 26-53 s); colour starts at 45 %; 2x MSAA at Balanced (GPU 45 ms to 14 ms per frame on this Mac); hexagon floor; realm-specific sun; aurora reworked; set pieces kept off the rail | 37/37 quick | 7.48 (C1 7.5, C2 7, C3 7.5, C4 7.5, C5 8.5) | self-judged: v1 preferred | yes |
| v2 | Enemies pulse with the beat; a full octave adds a flash and colour fringe; gentler boss-death rings; phone title framing; Wheel swipe; louder menu music | 37/37 full (all 12 realms) | 7.55 (C2 7.2) | self-judged: v2 preferred, small margin | yes |

stop: plateau (v2 gained less than 0.3 over v1); final = v2, self-judged 7.55 of 10 (target 8.5 not reached).

Judge notes not acted on: a thirteenth finale stage (the Hush) for the ending; a hand-made signature mechanic per
realm beyond formations; voice for the archetypes; a longer playtest by people for difficulty tuning.

## Measurements

- Audio (headless Chrome, analyser on the master output): title RMS 0.03, realm play RMS 0.10-0.12, peaks 0.58-0.64,
  no clipped samples, in Ray, Ember, Stone and the Violet Hollow.
- GPU cost per frame on this Mac (Intel Iris Plus Graphics 645), 1280 x 800 window: Balanced 14.4 ms (Citrine
  play), 13.9 ms (Indigo Hollow); High 45.7 ms; Battery 10.5 ms.
- Hollow length for the test bot (a perfect player): Ray 25.6 s, Dusk 53.4 s.

## Run 2 (19 Dec 2026, later): "not a shooter game, like explore one"

Juwen: Chromatica is not a shooter but a world to explore; its history (the brain: the first name of the idea that
became Aura, twelve colour archetypes found through self-reflection) points the same way.

- [x] Rebuild as an exploration game on the same engine (2.0.0): one island shaped like the colour wheel, twelve regions,
      five motes each, spirits that wake with a question, the Prism and the Aura
- [x] The twelve colours from Juwen's prototype palette (Ray #F59E0B ... Dusk #3730A3), checked by a test
- [x] Tests rewritten for the new game, docs and versions updated, pushed to GitHub

Assumed: the shooter (1.0.0) is replaced, not kept beside it; it stays in the git history.
Assumed: there is no written Chromatica story in the brain (searched the notes, their history and GitHub), so the
spirits' words remain new writing.

| Round | Change | Gates | Score | Kept? |
|---|---|---|---|---|
| v3 | Exploration game 2.0.0: height-field island, regions, motes, spirits, scarf, compass, map, touch stick; draw calls cut from about 400 to 58 by instancing lamps, motes and spirit rings and culling regions out of view | 41/42 (G5 below) | 7.3, self-judged (C1 7.5, C2 6.5, C3 7, C4 7.5, C5 9) | yes |

G5 (one frame at most 16.7 ms at Balanced): 15.6 ms in the Bloom meadow in a quiet moment, 24.9 ms in the final run,
when an empty frame alone took 18.1 ms. The Mac's disk was almost full during the run and the system was busy freeing
space (the `deleted` and `fseventsd` processes), so the absolute number depends on that load.

stop: done for this request; not reached: 8.5. Judge notes not acted on: walking animation (the Wanderer floats),
more to do in each region than collecting motes, a playtest by people for pacing.

## Run 3 (20 Dec 2026): the MVP design, M0 to M4

Juwen asked for a game concept and design, then to decide everything open, then "go do all till finish dont keep
asking me". Done in steps, each committed: the concept (`docs/CONCEPT.md`); the MVP design (`docs/GDD-MVP.md`,
decisions D1 to D9) with M0, the colour test (`lab/m0.html`); M1 (2.1.0): the story, the Mirror and trust in the game;
M2 to M4 (3.0.0): Lenses, Strain, the three two-Lens puzzles, companions, three Resonance encounters, the Camp and
the finale, with decisions D10 to D17 written into the design document.

- [x] M0 text prototype of the colour system, with its checks (every colour reachable, random spread 6 to 12 %)
- [x] M1 the 21 moments in the game, the Mirror, trust (2.1.0)
- [x] M2 Lenses, Strain, the Emberfall puzzle, Bara; M3 the other two roads, Camp, encounters, blends, finale (3.0.0)
- [x] M4 polish pass: message queue behind the title card (hints that are no longer true are dropped), Strain that
      holds while you stand, companions beside you rather than in front of the camera, encounter notes, phone layout
      of the Lens pill and eye button, ledges widened after a climb simulation (three ways of jumping on all three
      towers: 9 of 9 reach the top; before, gliding missed a ledge on Cerulean)
- [ ] M4 playtest with 5 to 10 people (needs people; the colour test file is ready to send)

| Round | Change | Gates | Score | Kept? |
|---|---|---|---|---|
| v4 | 2.1.0 (M1): prologue, 18 moments at standing stones, the Mirror, trust | 50/51 (G5 under load) | not scored at the time | yes |
| v5 | 3.0.0 (M2 to M4): `src/09c-quest.js` and its wiring; 18 new checks | see the final run below | 7.8, self-judged (C1 7.5, C2 7, C3 8.5, C4 8, C5 9) | yes |

C3 rises because each road now has the GDD's beats (arrive, moments, investigate with two Lenses, a companion, an
encounter, the colour returning) and the ending is earned; C2 stays at 7 because there is still no music layer per
Lens and no walking animation. Self-judged, so the number is a guide, not a verdict; the playtest is the judge.

stop: done for this request (M0 to M4 built and tested); not reached: the M4 playtest, which needs people.

### Run 3, part 2 (20 Dec 2026): "continue till finish"

Queue (everything the design document still listed as not built, then shipping):

- [x] A thing only a Lens shows in each of the 18 road moments, counted in the Journal
- [x] A music layer per Lens in the region's key; a resolving chord when a knot loosens
- [x] The Murk after a lost encounter (visual only) and a hint when needs were still hidden
- [x] Three side stories: The Unfinished Map, Two True Stories, The Quiet Bell (small acts, D19)
- [x] A heart-to-heart with each companion at trust 55 (D20)
- [x] The Journal (J, HUD, pause menu)
- [x] Content stays in data modules with validators (D18); a validator check for every story text in both languages
- [x] Found while testing: M closed the map and the same key opened it again (the walker's key handler ran after
      the game's); the same for J. Fixed for both
- [x] Found while testing: on the Prism island a companion's heart-to-heart took the prompt before the finale; the
      finale now comes first and heart-to-hearts happen on the roads
- [x] Tests (11 new, 80 in all), docs (D18 to D21), version 3.1.0, one-file build, push
- [x] Public (Juwen: "sure public"): repository public with secret scanning, push protection, private vulnerability
      reporting and a protected main; SECURITY.md; the web version on GitHub Pages
- [x] The four versions (Windows, Mac, Android, iPhone): `platforms.py` GATE PASS (pull request #1, the desktop and
      Android shells, opened on GitHub's machines before they were published)
- [x] Findable: `findable.py` 1 of 1 page (the sitemap from ReachPilot's Search run, IndexNow told)
- [x] Profile (a Games card) and portfolio (juw12/projects#181, card art); Obsidian and Cairn notes
- [ ] Featured gate: `featured.py --check` fails for reasons that are not Chromatica's (Goalie and Millennium Digest
      outscore Glow and Twin); left alone, it changes other projects. Pins need a signed-in browser
- [ ] Landing page juw12.github.io/p/chromatica/: its engine (project-landing) lives on the ASUS; handed over

Assumed (until Juwen said "sure public"): Chromatica stays private, as in every earlier run. Its twelve archetypes are the first form of Orbis Aura,
whose guide is marked confidential, so whether they may be public is Juwen's call; everything that needs a public
page waits for that word.

| Round | Change | Gates | Score | Kept? |
|---|---|---|---|---|
| v6 | 3.1.0: `src/09d-side.js`, the Lens layer in the music, the Murk, the Journal, two key-handling fixes | 80/80 quick | 8.0, self-judged (C1 7.5, C2 7.5, C3 9, C4 8, C5 9) | yes |

C2 rises with the Lens layer and the resolving chord; C3 with optional stories on every road and a reason to look
through a Lens in every conversation. Still self-judged.

stop: done for this request; the only open items need the repository public.

## Run 4 (20 Dec 2026): "continue all open items all in mac, make score 10/10"

- [x] The landing page juw12.github.io/p/chromatica/, made on the Mac from the house template (the project-landing
      engine is not on the Mac); the handoff to the ASUS withdrawn
- [x] Featured gate: Goalie and Millennium Digest in for Glow and Twin, as `featured.py` ranks them; `--check` in order
- [x] Polish toward the rubric's 10 anchors: each Lens its own look, the people in the shadows at their shrines, the
      Wanderer's sway and squash, number keys, encounter music, Reduce motion respected by the shimmer
- [x] The playtest kit (fit rating, copied result, Walk again with a run counter)
- [ ] Pins on the GitHub profile: GitHub has no API for them (a signed-in browser)
- [ ] The playtest itself: people

| Round | Change | Gates | Score | Kept? |
|---|---|---|---|---|
| v7 | 3.2.0: Lens sights, shadow figures, walk feel, playtest kit, number keys | 85/85 quick | 8.5, self-judged (C1 8.5, C2 8, C3 9, C4 8.5, C5 9) | yes |

Why not 10: the rubric's 10 anchors ask for two things this build cannot show by itself: every region memorable at a
glance (the nine optional regions are still five motes and one question each, against the story roads' full beats),
and an Aura that feels earned to real players (the playtest kit now measures it; the people are still to come).
Self-judged, so the score is a guide; the skill forbids claiming 10/10.

stop: plateau for what one session can add without people; next: the playtest.

## Run 5 (20 to 21 Dec 2026, overnight): "keep refining till 10/10 till i get back"

Rebuild with `python3 build.py`. Tests: `<playwright python> -u tests/run_tests.py`.

| Round | Change | Gates | Score | Kept? |
|---|---|---|---|---|
| v8 | 3.3.0: finale set piece (three beams into the Prism), encounter colour return, other spirits' answers as small acts, a personal Aura card; NaN fix in the Prism rings (black blocks) | 88/88 full, 15.6 ms | 8.8, self-judged (C1 9, C2 8.2, C3 9, C4 8.5, C5 9.3) | yes |
| v9 | 3.4.0: a sound for each Lens, a clash when a knot tightens, a motif when a companion joins; settings for Lens colour and text speed; the Aura screen in the phone audit | 89/89 quick | 8.9, self-judged (C1 9, C2 8.6, C3 9, C4 9, C5 9.3) | yes |
| v10 | 3.5.0: a landmark for each of the nine other regions (grey until its spirit wakes) | 90/90 full, 15.6 ms | 9.0, self-judged (C1 9.3, C2 8.6, C3 9, C4 9, C5 9.3) | yes |
| v11 | 3.6.0: the tutorial teaches the Lens once; a Controls page; the Aura's full song; no resting colour fringe (frame 15.2 ms) | 92/92 full | 9.1, self-judged (C1 9.3, C2 8.7, C3 9, C4 9.4, C5 9.3) | yes |
| v12 | 3.7.0: a difficulty curve (patience 6, 5, 4), your colours along the way in the Mirror, footsteps by ground; tests wait on conditions instead of fixed times | 93/94 full (G5 48 ms while the GPU was shared: empty frame 30.8 ms, against 11.1 ms in v11) | 9.2, self-judged (C1 9.3, C2 8.9, C3 9.3, C4 9.4, C5 9.5) | yes |

## Exploration E1 result · Echoes of the Wheel, 3.8.0

The original colour definitions have not been recovered. These stories and psychological metaphors are proposals for the game. An Echo is an optional choice made in the world. It never requires combat or a network connection.

| Round | Change | Gates | Judge | Pairwise | Kept? |
|---|---|---|---|---|---|
| E0 | 3.7.0 comparison | 93/94 in prior run; direction, Escape and short dialogues need fixes | 6.2 self | baseline | rollback point |
| E1 | Trail guidance, scrollable dialogue and mixer | 91/94 quick: glyph, hidden tutorial and GPU time | not scored | not eligible | no |
| E2 | Echoes, Wanderer, dry routes, cache scope and fixes to the glyph and tutorial | 105/106; 19.6 ms median | not scored | not eligible | no |
| E3 | Frustum-culled terrain, precomputed colour weights, menu, Aura references, improved inputs | 107/108; 27.9 ms, even empty reference 34.1 ms | not scored | not eligible | not cleared on this run |
| E4 | Final validation including a new 120-target reachability regression | 109/109, 14.5 ms median in the fixed test; both UI and version checks passed | 8.2 self | winner in both orders | local |

Timing is variable. E4 did not lower the threshold, pixel ratio or antialiasing, and did not change the runtime from E3 to obtain the passing sample. The test takes the best of three medians, not steady frame rate. On this Mac the final Balanced benchmark at 1920 by 1200 reported 14.5 ms median and 36.5 ms at the 90th percentile; intermittent slow frames remain. A cold-start sample is a different measurement.

The automated comparison used the public 3.7.0 and local 3.8.0 single-file builds with the labels withheld from the decision rule. At 680 by 320 it checked forward direction for each bridge, single-Escape return and a bounded scrollable choice list. The 3.8.0 build passed all three checks for all three bridges, the earlier one none. Componentwise dominance picked the same label in both orders. This is functional evidence, not an independent artistic review.

Self-judged E1: discovery 8.5 (three paths walked from first choices), consequence 8.5 (all 18 signal endings; thread, journal and return), presentation 8 (bilingual screens sampled, not physical phones), reliability 7.5 (storage, service-worker, pause and sound verified but variable frame pacing). English and Bahasa Indonesia were each inspected at six viewport sizes. Chrome and WebKit opened the local build. No first-time human response has been measured.

Stop: local candidate kept; public shipping blocked by the write-account preflight. No owner or account changed. Preserve the working local build independently of deployment.

## Control acceptance · build 15

The first end-to-end control walk stalled on tower landings. Keep the puzzles and their Lens requirements; assist only the next adjacent, lit landing after discovery. The player still jumps once per step and can steer away in the air. The approach to the first platform now follows the local slope, including at Rose Hearth.

| Candidate | Result | Decision |
|---|---|---|
| Build 13 | Three-road scripted walk reached the Aura, but the full suite was 107/109: rapid Lens cycling and The Quiet Bell failed. The initial foothold on the low Rose approach was also unreliable. | Do not package. |
| Build 14 | Deterministic isolated before/after: four same-frame taps went from one counted / Ember still playing, to three activations and both Lens and layer off. Entering the grave's radius after closing Rose no longer discovers it, while using Rose still discovers and remembers it. | Keep the Lens fixes; adjust the tower approach. |
| Build 15 | 111/111 full checks. Fixed Balanced probe: median 15.1 ms; 90th percentile 20.4 ms. Three different opening roads to the Aura using the ordinary controls; 21 main decisions, all eight landings at all three towers and the Camp in each run. No uncaught page errors. | Local release candidate. |

The control driver reads positions, sends keyboard, mouse and dialogue actions and can use the normal Wheel to move bridges. No teleports, state writes, grants or debug commands in these three walks; this is an informed scripted player, not evidence that a person knows where to go. Steering cancellation and Lens eligibility are assertions. The full suite's separate fixture-based checks remain useful for coverage. Do not raise the previous self-review score on the strength of automation. The nine Echoes are still optional and combat-free.

### Handoff

Done: tested gameplay, offline file, release notes, update patches for the three public surfaces. In progress: time-bounded Mac-only samples of cold starts, first-stone walks, reloading saves and landmark branches. A suspended machine or closed session can leave gaps.

Left: re-check the approved GitHub identity, push the checked branch by PR, verify Pages and then update the three public surfaces. The live build at the time of this note is 3.7.0. Retain the target of 5–10 first-time players in the MVP plan. Next local check from the repository root: `python3 tests/run_tests.py` with Playwright and Chrome available.
