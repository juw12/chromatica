# CHROMATICA: MVP Game Design Document v0.1

Date: 20 December 2026. Follows `docs/CONCEPT.md`. Labels as there: [CONFIRMED], [BUILT], [PROVISIONAL], [PROPOSED].
Juwen asked me to decide everything open, so the decisions in section 1 are made. Each can still be reversed.

---

## 1. Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The twelve recovered names and colours are canon** (Ray #F59E0B ... Dusk #3730A3). Your provisional meanings are mapped onto them: Ember Red, Ray Orange, Citrine Yellow, Jade Green, Teal Cyan, Cerulean Blue, Violet Purple, Rose Pink, Dusk Black. Stone, Indigo and Bloom are new. White is the Prism, not a type. | They are the only recovered canon. The mapping keeps all of your meanings. Names like Ember and Jade read better than "Red" and are easier to own. |
| D2 | **Direction A, The Wanderer**: a narrative exploration RPG with companions whose colours combine. No combat; **Resonance encounters** instead. | Fits the confirmed essence (self-reflection). One person can build it. |
| D3 | **The MVP is built on the existing web code** (three.js, `src/`). The personality engine and all story content are engine-independent data and pure functions. | The world, the colours, saves, two languages and the release path already exist. Moving to Godot later stays cheap. |
| D4 | **MVP content**: a prologue plus three regions (Emberfall, Cerulean Spires, Rose Hearth), three companions (Bara, Tirta, Kasih), three Lenses, two blends, three encounters, 60 to 90 minutes. | Act, think and feel make an easy first triangle. Cerulean and Rose are an opposite pair, which tests compatibility. |
| D5 | **The colour system is tested on paper before the MVP**: M0, `lab/m0.html` (built). | It is the cheapest way to learn whether players feel read fairly. |
| D6 | **English and Bahasa Indonesia** from the first build. | Your audience, and both of your recent games. |
| D7 | **Ray and Citrine are kept apart** (the open D-08): Ray is amber and sunrise, Citrine is lemon, lime and noon, and each has its own glyph. | Closes the confirmed open decision with what the game already does. |
| D8 | **Names**: the player is the Unhued; the grey is the Murk; the factions are the Pure and the Blend. The companions are Bara (Indonesian for embers), Tirta (water) and Kasih (love), names that work in both languages. | They read as fantasy names in English and carry meaning in Indonesian. |
| D9 | **Not in the MVP**: combat, inventory, economy, voice acting, online features, System.GPT and monetisation. | Scope. Each comes back only if the MVP proves the core. |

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
    Emberfall     -> Ember Lens,    Bara joins,  encounter: Captain Varr
    Cerulean Sp.  -> Cerulean Lens, Tirta joins, encounter: the Chief Measurer
    Rose Hearth   -> Rose Lens,     Kasih joins, encounter: Grandmother Melati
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

### 4.1 The personality engine [PROPOSED; built in M0]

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

### 4.2 Lenses [PROPOSED]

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
- **Rose Hearth:** Rose shows Grandmother Melati still loves the other family's elder. Cerulean shows the boundary stone was moved by hand.

**How to build it:**
- Each object has an optional `lens` field. Objects with one are shown only while that Lens is on.
- A per-Lens colour grade goes in the existing post-processing pass.
- Dialogue lines carry an optional `lens` id.
- One state value holds the current Lens.

### 4.3 Bonds and trust [PROPOSED]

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

**What makes it interesting.** Companions react to your *Shown* palette, not your words: Bara warms to Ember choices but respects Stone; Tirta trusts Cerulean and Indigo; Kasih trusts Rose and Jade. Opposites start lower but give the biggest Growth, and that is the tension of the game.

### 4.4 Blends: light, not paint [PROPOSED]

**What it does.** Your colour and a companion's combine into a one-off ability, used in puzzles and encounters.

| Blend | Colours | Needs | Effect |
|---|---|---|---|
| Resolve | Ember and Cerulean | Bara or Tirta at trust 80, and you have used both Lenses | Act on a clear plan: in an encounter it clears a "frozen" knot; in the world it opens a timed path (cross the failing levee) |
| Candour | Cerulean and Rose (opposites) | Tirta or Kasih at trust 80 | The truth told with care: opens a conversation that is locked, and resolves the Rose Hearth encounter without anyone losing face |

**Forcing a blend.** You can blend at trust 50 to 79, but the result is muddy: the effect works half the time and costs trust. That is the lesson of light and paint, felt rather than told.

### 4.5 Resonance encounters [PROPOSED]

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

### 4.6 Dialogue, acts and quests [PROPOSED]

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

| | Bara | Tirta | Kasih |
|---|---|---|---|
| From | Emberfall | Cerulean Spires | Rose Hearth |
| Palette | Ember 5, Stone 2, Citrine 1, Rose 1 | Cerulean 5, Indigo 2, Stone 1, Jade 1 | Rose 5, Jade 2, Bloom 1, Teal 1 |
| Wants | one day of rest without guilt | to be believed at 80 % | to love without choosing sides |
| Shadow | works until she breaks | waits for certainty | holds on too tight |
| Clashes with | Tirta (act or test) | Kasih (facts or feelings) | Bara (blunt or careful) |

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

- **Art.** Keep the 2.0.0 language: dark land with glowing contour lines, edge-lit geometry, colour flooding back. Characters are luminous figures with a colour aura and a signature silhouette (Bara a broad cloak and hammer, Tirta a tall scroll-staff, Kasih a lantern), so no faces or complex animation are needed.
- **Sound.** The existing live score. Each region plays in its key (Emberfall D harmonic minor, Cerulean C# major, Rose Hearth A major). Each Lens adds a filtered layer. An encounter tightens the rhythm, and loosening a knot resolves a chord.

---

## 8. Playtests

| When | What | Measure |
|---|---|---|
| M0 (now) | `lab/m0.html` with 5 to 10 people, sent as a file | fit score, Declared against Shown, which colours come out on top across people, the median time per moment, comments on unclear options |
| M2 | one region with Lenses | do they find and use Lenses unprompted; is the two-Lens puzzle solvable without hints |
| M4 | the full MVP | the three success criteria in section 2 |

Results come back as the "copy my result" text, so no server and no tracking are needed.

---

## 9. Milestones

| | Contents | Done when |
|---|---|---|
| M0 | Text prototype of the colour system | **built**: twelve colours reachable, random spread 6-12 %, a full run in both languages; waiting on testers |
| M1 | Engine and content pipeline in the game: act data, validator, Mirror screen, trust | the 21 moments play inside the 3D game and the Mirror matches M0 for the same choices |
| M2 | Emberfall in grey boxes: Lenses, Strain, one two-Lens puzzle, Bara | M2 playtest passes |
| M3 | Cerulean Spires, Rose Hearth, Camp, three encounters, two blends, finale | the MVP plays start to finish |
| M4 | Polish and playtest | the success criteria are met, or we know why not |

---

## 10. Risks for this stage

| Risk | Mitigation |
|---|---|
| Testers game the moments ("the Ember answer") | options are shuffled; tags are hidden; behaviour acts join in M1 |
| Readings feel vague | evidence, blind spots and Declared against Shown are all on the first reading screen |
| The spread is too even, so everyone looks average | M0 shows 0 to 100 affinities, not only shares; if testers say "meh", lower the prior and sharpen the tags |
| Writing load in two languages | content as JSON with a validator; Indonesian written alongside, not afterwards |
| Scope creep beyond three regions | nothing new enters before M4 is done |
