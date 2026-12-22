# CHROMATICA: MVP Game Design Document v0.2

Date: 20 December 2026, updated the same day with what M1 to M4 built (game 3.0.0; decisions D10 to D17 and section 11).
Follows `docs/CONCEPT.md`. Labels as there: [CONFIRMED], [BUILT], [PROVISIONAL], [PROPOSED].
Juwen asked me to decide everything open, so the decisions in section 1 are made. Each can still be reversed.

---

## 1. Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The twelve recovered names and colours are canon** (Ray #F59E0B ... Dusk #3730A3). Your provisional meanings are mapped onto them: Ember Red, Ray Orange, Citrine Yellow, Jade Green, Teal Cyan, Cerulean Blue, Violet Purple, Rose Pink, Dusk Black. Stone, Indigo and Bloom are new. White is the Prism, not a type. | They are the only recovered canon. The mapping keeps all of your meanings. Names like Ember and Jade read better than "Red" and are easier to own. |
| D2 | **Direction A, The Wanderer**: a narrative exploration RPG with companions whose colours combine. No combat; **Resonance encounters** instead. | Fits the confirmed essence (self-reflection). One person can build it. |
| D3 | **The MVP is built on the existing web code** (three.js, `src/`). The personality engine and all story content are engine-independent data and pure functions. | The world, the colours, saves, two languages and the release path already exist. Moving to Godot later stays cheap. |
| D4 | **MVP content**: a prologue plus three regions (Emberfall, Cerulean Spires, Rose Hearth), three companions (Cinder, Kestrel, Briar), three Lenses, two blends, three encounters, 60 to 90 minutes. | Act, think and feel make an easy first triangle. Cerulean and Rose are an opposite pair, which tests compatibility. |
| D5 | **The colour system is tested on paper before the MVP**: M0, `lab/m0.html` (built). | It is the cheapest way to learn whether players feel read fairly. |
| D6 | **English and Bahasa Indonesia** from the first build. | Your audience, and both of your recent games. |
| D7 | **Ray and Citrine are kept apart** (the open D-08): Ray is amber and sunrise, Citrine is lemon, lime and noon, and each has its own glyph. | Closes the confirmed open decision with what the game already does. |
| D8 | **Names**: the player is the Unhued; the grey is the Murk; the factions are the Pure and the Blend. The companions are Cinder (Indonesian for embers), Kestrel (water) and Briar (love), names that work in both languages. | They read as fantasy names in English and carry meaning in Indonesian. |
| D9 | **Not in the MVP**: combat, inventory, economy, voice acting, online features, System.GPT and monetisation. | Scope. Each comes back only if the MVP proves the core. |
| D10 | **Lenses arrive with the story.** The bridge you choose in the prologue gives the first Lens; the first stone of each story road gives every Lens that road's puzzle needs (Emberfall: Ember and Cerulean; Cerulean Spires: Cerulean and Rose; Rose Hearth: Rose and Cerulean). | Every road's puzzle can be solved on that road, in any order. All three puzzles need Cerulean, so a fixed set of starting Lenses would have locked some orders out. |
| D11 | **Trust thresholds scaled to what the MVP can give:** a companion walks with you at 20, shares their Lens free at 40, and can blend with you at 55 (section 4.3 said 20 / 60 / 80). | The 18 moments move one companion by at most +26 to +30. With the puzzle (+10), the Camp (+15 or +8) and walking together (+1 a minute, up to +8), 40 is reachable by caring about someone and 55 by investing in them; 60 and 80 were out of reach. |
| D12 | **Strain costs 5 per second, and only while you move** through a Lens that is not free; standing still holds it, a closed Lens recovers 12 per second, and at 100 the Lens closes until Strain is back to 50. | A calm game: climbing a puzzle tower with pauses must not fail on a timer. Personality still matters: your three strongest colours, or a trusted friend of that colour, make a Lens free. |
| D13 | **The Lens picker is a cycle** (Q, or 1 2 3; LB on a gamepad; the eye button on touch; or tap the Lens in the HUD), not a hold-and-release ring. | One press on every device, no aiming on a phone. The ring can come back after the M4 playtest if testers miss it. |
| D14 | **Encounters can always be won.** Any need you have seen can be answered as a stretch (+20 Strain) even if it is not one of your colours; your four strongest colours and a trusted friend's colour (trust 40) are free; blends are once per encounter (Resolve loosens any one knot, Candour two). Losing costs a retry, and needs you saw stay seen. The forced, muddy blend is not built. | No player can be locked out of the finale by their own personality; looking closer is rewarded with a way to answer. |
| D15 | **The finale needs the three story spirits, not all twelve.** The other nine regions stay as optional exploration (motes, spirits, their questions). | The MVP is the three roads (D4); waking all twelve is still there for those who want it. |
| D16 | **A story spirit stirs only when its road is walked and its puzzle solved.** | The Investigate beat cannot be skipped, so every player meets the two-Lens mechanic. |
| D17 | **Lens time counts only away from unsolved puzzles,** as small acts of half a point: every 10 seconds, up to 3 per Lens. | A puzzle forces a Lens, so it is not a choice; the cap stops Lens time from outweighing the moments. |
| D18 | **Content stays in JavaScript data modules, not JSON files** (`src/02b-colours.js`, `src/09c-quest.js`, `src/09d-side.js`), each with a validator for both languages. | The one-file build `Chromatica.html` must open by double-click, from `file://`, where a browser blocks loading JSON files. The data is still plain objects that could be moved to JSON later. |
| D19 | **Side stories are optional and count as small acts** (half a point each, at most 2 per colour): the map for Ray, the bell for Dusk, and the two stories for the colour you choose (Teal, Cerulean or Rose). | Helping when nobody asks is behaviour (4.1); keeping it small stops optional content from steering the reading. |
| D20 | **A heart-to-heart with each companion** at trust 55, once their road is walked; it moves trust (+3 to +6) but carries no colour tags. | The 21 moments stay the only big acts, so the game and the colour test keep reading choices the same way. |
| D21 | **The Murk is visual only:** each lost encounter thickens and darkens the fog on that road (up to three steps) until its spirit wakes, and the panel says when some needs were still hidden. | Losing should teach, not punish. |

---

## 2. The MVP at a glance

- **Player**: 16 and up, curious about themselves, likes Journey-style calm games, story games or personality quizzes. Plays in short sessions.
- **Platforms**: any browser on phone or computer; installable app; offline.
- **Length**: 60 to 90 minutes, replayable (different choices give a different palette, different lines and a different ending card).
- **Success means three things:**
  1. 7 of 10 testers rate "how well does this fit you" at 4 or 5 out of 5.
  2. Testers use at least two Lenses without being told twice.
  3. 4 of 10 start a second run.

---

## 3. The flow

```
Prologue at the dark Prism (10 min)
    you wake, Declared colour, first acts, first Lens
        |
        v
The three bridges, in any order (each region 20-25 min)
    Emberfall     -> Ember Lens,    Cinder joins,  encounter: Captain Varr
    Cerulean Sp.  -> Cerulean Lens, Kestrel joins, encounter: the Chief Measurer
    Rose Hearth   -> Rose Lens,     Briar joins, encounter: Grandmother Elowen
        |
        |   after the second region: Camp, where two companions clash (choice of sides, trust changes)
        v
Finale at the Prism (10 min)
    the Murk gathers; light three facets with your bonds; the Mirror (Declared and Shown); your Aura card
```

Each region follows the same beats:
1. **Arrive.**
2. **The region's way.** People show their philosophy through what they do.
3. **The Dissonance.** The colour's shadow is running the place.
4. **Investigate.** A two-Lens puzzle.
5. **Companion moment.**
6. **Resonance encounter.**
7. **Colour returns** (the 2.0.0 colour wave).
8. **A side quest**, optional.

---

## 4. Systems

Each system below covers what it does, why it exists, how players use it, what it connects to and how to build it.

### 4.1 The personality engine [BUILT in M0, shared by the game since 2.1.0]

**What it does.** It turns acts into a colour reading.

**Why it exists.** Pillar 1: you are revealed, not selected.

**How players meet it:**
- They choose at moments.
- Small behaviours also count: which Lens you look through, who you bring, whether you wait.
- The **Mirror** screen shows the reading at any time.

**Data:**
- An **act** is `{ id, options: [{ text, tags: { colour: 1..2 } }] }`. Every option is meant to be equally valid. Most options tag a main colour (2) and a second colour (1).
- Behaviour acts tag 1 per event, capped per region so they cannot flood the reading.

**The maths** (as built in `lab/m0.html`, function `affinity`):

| Quantity | Definition |
|---|---|
| got[c] | the weight you gave colour c, summed over your choices (each weight divided by 2) |
| could[c] | the most you could have given c, summed over every act where c was offered |
| affinity[c] | (got[c] + 2 × 0.25) ÷ (could[c] + 2), between 0 and 1 |
| composition[c] | affinity[c] divided by the sum of all twelve affinities |
| primary, secondary | the two highest affinities |
| blind spots | the two lowest, plus the opposite of your primary when it is low |
| leanings | for each of the six opposite pairs, affinity of one side minus the other; the three largest become sentences |
| Ease with a character | cosine similarity of your composition and their palette, 0 to 100 |
| Growth with a character | how much of their palette falls in your blind spots, scaled so a perfect match for your widest gap scores 100 |

**Why "could"**: the story offers some colours more often than others. Dividing by the chances fixes that, so a region full of Ember choices does not make everyone Ember.

**Why the prior** (+2 virtual chances at the base rate): colours with few chances would otherwise swing wildly.

**Checks in the test suite:**
- All twelve colours can come out on top.
- In 4,000 random runs no colour is on top more than 20 % of the time. M0 measures 6 % to 12 %, against a perfectly even 8.3 %.

**Declared and Shown:**
- *Declared* is the colour you pick at the start, editable any time. This keeps the confirmed Aura rule, "self-chosen".
- *Shown* comes from the engine.
- The gap between them drives two Mirror scenes and the finale's lines. You are never forced to match.

**Evidence.** Every reading lists the choices behind the primary colour.

**It connects to:** Lens cost (4.2), companion reactions and trust (4.3), blends (4.4), encounter options (4.5) and the Aura card.

### 4.2 Lenses [BUILT in 3.0.0; changed by D10, D12, D13]

**What it does.** You see the world through a colour, and each colour reveals its layer.

**Why it exists.** Pillar 2. It is the signature mechanic.

**How players use it:**
- Hold the Lens button (mouse: right button or Q; touch: an eye button; gamepad: LB). A ring of unlocked Lenses appears.
- Release on a colour. The world recolours, hidden objects appear, and people get a Lens line.

**The three MVP Lenses:**

| Lens | Shows | In the world |
|---|---|---|
| Ember | dares | climbable ledges, a moment someone is about to give up, a door that only needs a push |
| Cerulean | structure | cracks, mechanisms, numbers that do not add up, contradictions in what people say |
| Rose | bonds | threads of feeling between people, who someone is protecting, grief and love |

**Strain:**
- A meter from 0 to 100. Your three highest colours' Lenses cost nothing. Others cost 8 per second.
- Strain recovers 12 per second when no Lens is on.
- Every 10 seconds spent in a Lens counts as a small act for that colour, so practising a weak colour grows it.

**Companion Lens:** at trust 60 or more, a companion's Lens costs nothing while they travel with you. You see through a friend's eyes.

**Two-Lens puzzles** (one per region):
- **Emberfall:** Cerulean shows the forge's pressure valve is jammed. Ember shows the ledge to reach it.
- **Cerulean Spires:** Cerulean shows the levee crack. Rose shows the archivist is hiding the old record out of grief.
- **Rose Hearth:** Rose shows Grandmother Elowen still loves the other family's elder. Cerulean shows the boundary stone was moved by hand.

**How to build it:**
- Each object has an optional `lens` field. Objects with one are shown only while that Lens is on.
- A per-Lens colour grade goes in the existing post-processing pass.
- Dialogue lines carry an optional `lens` id.
- One state value holds the current Lens.

### 4.3 Bonds and trust [BUILT in 3.0.0; thresholds in D11]

**What it does.** Each companion has trust from 0 to 100.

**What moves it:**
- Acts the companion cares about (+3 to +10, or −3 to −10).
- Time spent together, from +1 per minute up to a cap.
- Siding with or against them in the Camp clash (±15).

**Thresholds:**

| Trust | Unlocks |
|---|---|
| 20 | they travel with you |
| 60 | their Lens is free |
| 80 | blends with them, and their last personal scene |

**Why it exists.** It gives relationships mechanical weight, which is Persona's lesson used at small scale.

**What makes it interesting.** Companions react to your *Shown* palette, not your words: Cinder warms to Ember choices but respects Stone; Kestrel trusts Cerulean and Indigo; Briar trusts Rose and Jade. Opposites start lower but give the biggest Growth, and that is the tension of the game.

### 4.4 Blends: light, not paint [BUILT in 3.0.0, simplified by D14]

**What it does.** Your colour and a companion's combine into a one-off ability, used in puzzles and encounters.

| Blend | Colours | Needs | Effect |
|---|---|---|---|
| Resolve | Ember and Cerulean | Cinder or Kestrel at trust 80, and you have used both Lenses | Act on a clear plan: in an encounter it clears a "frozen" knot; in the world it opens a timed path (cross the failing levee) |
| Candour | Cerulean and Rose (opposites) | Kestrel or Briar at trust 80 | The truth told with care: opens a conversation that is locked, and resolves the Rose Hearth encounter without anyone losing face |

**Forcing a blend.** You can blend at trust 50 to 79, but the result is muddy: the effect works half the time and costs trust. That is the lesson of light and paint, felt rather than told.

### 4.5 Resonance encounters [BUILT in 3.0.0; D14]

**What it does.** A turn-based confrontation of 3 to 5 turns with someone caught in a colour's shadow.

**How it works:**
- The opponent has **knots**: two or three needs in colours, for example Captain Varr's knots are *Dusk* (permission to rest) and *Stone* (a plan that keeps the fire).
- Each turn you may first look with a Lens (free) to reveal a knot, then answer with one colour from your top four, a companion's colour (trust 60 or more) or a blend.
- A matching colour loosens a knot.
- Their own shadow colour tightens it: answering Varr with Ember makes him dig in.
- Win by loosening all knots before the patience track runs out. Losing sends you back to the region's beat 4 with a hint, and the Murk spreads a little (a visual cost only).

**Why it exists.** Challenge without violence; it rewards understanding.

**How to build it:**
- Encounter data: `{ knots: [{ colour, hidden }], shadow, patience, lines }`.
- The interface reuses the dialogue panel.

### 4.6 Dialogue, acts and quests [BUILT in 3.1.0 as data modules with validators; D18]

- **Content lives in JSON.** One file per region.
- Nodes look like `{ id, speaker, text: {en, id}, lens?, options?: [{ text, tags, trust?, set?, goto }], if?: condition }`.
- Quests are small state machines: `{ id, steps: [{ id, done: condition }], reward }`.
- Conditions are tiny expressions over flags, trust and Lens state, such as `trust.bara >= 60 && flags.valve`.
- A validator script checks every reference, both languages and tag balance. It is the same check as M0's `validate()`.

### 4.7 Save and state [BUILT in 2.0.0, extended]

One JSON object in localStorage, autosaved every 5 seconds and on every act:

```
{ v: 3, declared, acts: [{ id, option, at }], affinity cache, trust: { bara, tirta, kasih },
  lenses: [...], strain, flags: {}, region, pos, settings }
```

Acts are stored raw, so a better engine later can re-read old saves.

---

## 5. Content

### Companions

| | Cinder | Kestrel | Briar |
|---|---|---|---|
| From | Emberfall | Cerulean Spires | Rose Hearth |
| Palette | Ember 5, Stone 2, Citrine 1, Rose 1 | Cerulean 5, Indigo 2, Stone 1, Jade 1 | Rose 5, Jade 2, Bloom 1, Teal 1 |
| Wants | one day of rest without guilt | to be believed at 80 % | to love without choosing sides |
| Shadow | works until she breaks | waits for certainty | holds on too tight |
| Clashes with | Kestrel (act or test) | Briar (facts or feelings) | Cinder (blunt or careful) |

### The 21 moments

The moments are written and tagged in `lab/m0.html`: 3 in the prologue and 6 in each region, each in English and Bahasa Indonesia. In the MVP they become the big acts, placed at the matching story beats. About 10 behaviour acts are added: Lens time, who you bring, whether you take the side path, and whether you help in the side quest.

### Side quests (one per region)

- **The Unfinished Map** (Emberfall, Ray): help a cartographer finish one map.
- **Two True Stories** (Cerulean Spires): a witness and a mourner both tell the truth.
- **The Quiet Bell** (Rose Hearth, Dusk): ring the bell for someone the valley never mourned.

---

## 6. Interface and UX

**Screens:**
- **Mirror:** the reading from M0, available any time from the pause menu.
- **Lens ring:** a radial picker with the Strain arc.
- **Dialogue:** the existing panel with options and Lens lines.
- **Bonds:** three companions with trust and Ease and Growth.
- **Journal:** quests and evidence.
- **Aura card:** existing.

**Rules:**
- Touch first: tap targets 44 px, text 12 px or larger.
- Colour is never the only cue: every colour has a glyph.
- Show the reasons: every number on screen can be tapped to see what produced it.

---

## 7. Art and sound

- **Art.** Keep the 2.0.0 language: dark land with glowing contour lines, edge-lit geometry, colour flooding back. Characters are luminous figures with a colour aura and a signature silhouette (Cinder a broad cloak and hammer, Kestrel a tall scroll-staff, Briar a lantern), so no faces or complex animation are needed.
- **Sound.** The existing live score. Each region plays in its key (Emberfall D harmonic minor, Cerulean C# major, Rose Hearth A major). Each Lens adds a filtered layer. An encounter tightens the rhythm, and loosening a knot resolves a chord.

---

## 8. Playtests

| When | What | Measure |
|---|---|---|
| M0 (now) | `lab/m0.html` with 5 to 10 people, sent as a file | fit score, Declared against Shown, which colours come out on top across people, the median time per moment, comments on unclear options |
| M2 | one region with Lenses | do they find and use Lenses unprompted; is the two-Lens puzzle solvable without hints |
| M4 | the full MVP | the three success criteria in section 2 |

Results come back as the "copy my result" text, so no server and no tracking are needed.

For the first full walk, avoid steering the player toward a particular bridge or colour. Note the last thing they
saw before they asked for help, whether they switched Lenses without a second hint, and whether the tower's
landing felt like their own jump. Keep voluntary restarts separate from continuing the same save. Include
unfinished sessions and skipped fit ratings in the denominator notes; do not rate them on the player's behalf.


---

## 9. Milestones

| | Contents | Done when |
|---|---|---|
| M0 | Text prototype of the colour system | **built**: twelve colours reachable, random spread 6-12 %, a full run in both languages; waiting on testers |
| M1 | Engine and content pipeline in the game: act data, validator, Mirror screen, trust | **built in 2.1.0**: the 21 moments play inside the 3D game and the Mirror matches M0 for the same choices (a test) |
| M2 | Emberfall in grey boxes: Lenses, Strain, one two-Lens puzzle, Cinder | **built in 3.0.0** (beyond grey boxes); the M2 playtest is waiting on testers |
| M3 | Cerulean Spires, Rose Hearth, Camp, three encounters, two blends, finale | **built in 3.0.0**: the MVP plays start to finish in the test suite |
| M4 | Polish and playtest | **built in 3.0.0 and 3.1.0**: everything in this design is in the game; the playtest with 5 to 10 people is next, against the three success criteria |

---

## 10. Risks for this stage

| Risk | Mitigation |
|---|---|
| Testers game the moments ("the Ember answer") | options are shuffled; tags are hidden; behaviour acts join in M1 |
| Readings feel vague | evidence, blind spots and Declared against Shown are all on the first reading screen |
| The spread is too even, so everyone looks average | M0 shows 0 to 100 affinities, not only shares; if testers say "meh", lower the prior and sharpen the tags |
| Writing load in two languages | content as JSON with a validator; Indonesian written alongside, not afterwards |
| Scope creep beyond three regions | nothing new enters before M4 is done |

---

## 11. What 3.0.0 built, and what it did not

**Built** (code in `src/09c-quest.js`, wired into the game flow):

- **Lenses and Strain** as in 4.2 with D10, D12 and D13: a colour grade in the final pass, a HUD pill with the
  Lens, the reason it is free or the Strain bar, and an eye button on touch.
- **Three two-Lens puzzles**, one tower per road about 20 units off the road: Emberfall's jammed valve (seen through
  Cerulean, reached by Ember ledges), Cerulean Spires' hidden record (seen through Rose, Cerulean ledges) and Rose
  Hearth's moved boundary stone (seen through Cerulean, Rose ledges). Seven ledges, 2 units apart, exist and carry
  you only while their Lens is open; a full climb costs about 35 Strain when the Lens is not free. Solving one gives its companion +10 trust.
- **Companions** Cinder, Kestrel and Briar: luminous figures (a hammer, a scroll-staff, a lantern) who join after their
  meeting moment and walk beside you.
- **Three Resonance encounters** with knots, patience 5, look closer, shadow colours that cost two patience, stretch
  answers, friend colours and the two blends (D14).
- **The Camp** after the first two roads, with a different argument for each pair (act or test, facts or feelings,
  blunt or careful), and **the finale** (D15): the Light names the companions you trusted, says whether your
  choices agreed with the colour you picked, then shows the Aura.
- **Lens time** as behaviour acts (D17), shown in the Mirror.
- **Tests:** 18 new checks drive all of it in Chrome (see `tests/run_tests.py`, the story-systems section), including a
  climb of every tower with the real jump physics.

**Added in 3.1.0** (`src/09d-side.js` and a Lens layer in `src/03-audio.js`):

- **Lens lines:** each of the 18 road moments hides one thing that only one Lens shows (4.2); looking does not
  answer for you, and the Journal counts what you have seen.
- **Sound:** each Lens adds a held, filtered chord in the key of the region (Ember a pulsing saw, Cerulean clear
  sines, Rose a soft triangle); loosening a knot plays a suspended chord that resolves (section 7).
- **Side stories** (section 5, D19): The Unfinished Map (Quill, three blank places in Emberfall), Two True Stories (Flint and
  Wren in Cerulean Spires, each truth seen through a different Lens), The Quiet Bell (a grave only the Rose Lens
  shows, then the bell in Rose Hearth).
- **Heart-to-hearts** with Cinder, Kestrel and Briar (D20), **the Murk** (D21) and **the Journal** (section 6): the
  roads, the side stories, the companions, the Camp and the Lens lines, from J, a HUD button or the pause menu.
- **Tests:** 11 more checks, 80 in all.

**Added in 3.2.0:** each Lens its own look (Ember heat shimmer and sparks, Cerulean blueprint grid, Rose threads to the
people near you; the shimmer is off with Reduce motion); Captain Varr, the Chief Measurer and Grandmother Elowen
standing at their shrines; the Wanderer's sway, squash and stretch; number keys in every dialogue; and the playtest
kit for section 8: a 1 to 5 fit rating on the Aura screen, a copied result (shown and picked colour, fit, Lenses used
and opened, roads, side stories, trust, minutes) and Walk again with a run counter, which measures success criteria
1, 2 and 3 of section 2 without a server.

**Added in 3.3.0:** set pieces: the finale's three beams meeting in the Prism, the shadow figure's colour returning
knot by knot in an encounter, the nine other spirits' answers as small acts (D19, the same cap), and an Aura card that
names the colour you picked and your companions. Fixed a NaN in the Prism's grey rings that the bloom spread into
black blocks.

**Not built, by D9 or by choice:** combat, inventory, economy, voice, online features; a hold-and-release Lens ring
(D13). The next step is the M4 playtest with people.

## What remains (3.9, a new game-design proposal)

The first choice on each story road now leaves a physical memento beyond the stone, not a second personality score. In Emberfall a place in the shift, water and shade, a question or a joke can leave a spare apron, a shelter with cups, a broken clock or a set of wind chimes. Cerulean and Rose have their own four outcomes. The objects are fictional narrative proposals, not recovered definitions of the twelve colours. A witness remembers something specific that happened, not a moral judgement on the player.

The player walks to inspect the object, can pin or return it, and can carry only one at once. Pinning changes the cloak, chime and the seal on the shareable card. It does not change affinities, compatibility, trust or finale eligibility. The actual story answer controls the object, including when continuing from 3.8; the only new save field is the chosen road and option for the pin. The Journal keeps all outcomes from this journey. Always test the path without accepting the optional interaction.

Accessibility: the twelve objects have distinct geometry, a readable name, a witness line in both supported languages and individual four-note contours. A short trail of non-solid footlights works even without sound. It stops before unsafe terrain; it is an orientation aid, not a claim that a straight line reaches every goal. A close-up is voluntary; Back or Keep walking restores the camera. On a first-time playtest ask, without naming the feature, what changed as a result of the first road decision.
