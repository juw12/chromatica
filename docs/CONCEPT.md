# CHROMATICA: Game Concept Document v0.1

Date: 20 December 2026. Status: a proposal for Juwen to review, not decided.

Every statement carries one of four labels:

- **[CONFIRMED]**: in Juwen's own notes or prototype (the Cairn brain, the Orbis Master Guide v0.4 and the Orbis prototype).
- **[BUILT]**: made in this project on 19 December (the playable prototypes). Working code, but not canon.
- **[PROVISIONAL]**: Juwen's starting framework from the master prompt.
- **[PROPOSED]**: new in this document.

---

## 0. What we know, and what we do not

**[CONFIRMED]**
- Chromatica and System.GPT are earlier working names. The Orbis Master Guide (v0.4, October 2026) says: "Their essence lives in Aura (color archetypes and self-reflection) and Culture (practical rules and systems). Used in brand storytelling only."
- There are "twelve archetypes from the Chromatica world". Names and colours come from the Orbis prototype:

| Ray | Citrine | Ember | Rose | Bloom | Violet | Indigo | Cerulean | Teal | Jade | Stone | Dusk |
|---|---|---|---|---|---|---|---|---|---|---|---|
| #F59E0B | #EAB308 | #EA580C | #E11D48 | #DB2777 | #7C3AED | #4F46E5 | #0284C7 | #0D9488 | #16A34A | #64748B | #3730A3 |

- The rules for an Aura in Orbis: a person creates it "through a short self-reflection quiz or by hand". It is "never inferred from messages", private by default, and never used for "ranking, filtering, rejecting or scoring any person".
- Open decision D-08 in the guide: "Aura color palette and Ray and Citrine separation". Ray and Citrine are two similar yellows.
- **Not recovered:** what each colour means, any game mechanics, any story, and what System.GPT did beyond "practical rules and systems".

**[BUILT]** In the repository `juw12/chromatica` (private):
- 1.0.0 was a rhythm shooter, now retired.
- 2.0.0 is an exploration prototype: an island shaped like the colour wheel, twelve regions, five light motes per region, spirits that each ask one question, and an Aura card at the end.
- The trait words, questions and lore in 2.0.0 are new writing from 19 December and can all be replaced.

**[PROVISIONAL]** Your framework: Red, Orange, Yellow, Green, Blue and Purple, plus White, Black, Pink and Cyan.

**The one conflict to settle first:** the recovered list (twelve names) and your provisional list (ten colours) are different. Section 4 proposes keeping the twelve names as canon and mapping your meanings onto them, so nothing you wrote is lost.

---

## 1. The vision [PROPOSED]

**Logline.** A colourful fantasy RPG where you don't pick a class; your choices reveal one. Explore a world split into twelve colours, see it through the eyes of people unlike you, and find out that the brightest light is every colour together.

**Pillars** (every feature must serve at least one):

1. **You are revealed, not selected.** Your colours come from what you do, and the game shows its evidence. You can disagree with it.
2. **Every colour is a way of seeing.** Understanding another personality is the main verb of the game, not a menu.
3. **Light, not paint.** Colours combined through trust get brighter; colours forced together turn to mud.
4. **No colour is the best one.** Every colour has gifts and a shadow. The goal is the whole spectrum, not the strongest hue.

**What the player should feel:**
- *Seen*: the game read me fairly.
- *Curious*: looking from a new angle pays off.
- *Connected*: other characters matter to how I play.

**Tone:** warm, hopeful and thoughtful, with light humour. No grimdark.

**Central line:** "Understanding yourself is the beginning of an adventure."

---

## 2. Three possible directions [PROPOSED]

| | A. The Wanderer | B. The Spectrum Party | C. The Collector |
|---|---|---|---|
| Genre | Narrative exploration RPG | Party tactics and social RPG | Spirit collection and strategy |
| Feels like (high level only) | Journey's quiet travel, Undertale's choices that matter, a small Persona-style bond system | Fire Emblem synergies, Persona relationships | Pokémon-style discovery, deck synergies |
| Personality is... | read from how you explore, talk and solve | a party stat sheet you build and balance | a trait of the spirits you collect |
| Strength | Closest to the original essence (self-reflection). Original. Small enough for one person. | Deep systems. Personality conflicts become mechanics. | Strong loop, easy to explain, monetises well |
| Risk | Can feel slow without challenge | Combat and balance dominate; personality becomes numbers | Theme turns cosmetic; crowded genre; "collecting personalities" sits badly with the Aura rule against ranking people |
| Scope for a beginner | Medium-small | Large | Large (art for many creatures) |

---

## 3. Recommended direction [PROPOSED]

**A, The Wanderer, as the core, with one idea from B: companions whose colours combine.** C waits until the core is proven, and then only as collecting Lenses and memories, never people.

Why:
1. **It fits what is confirmed.** The recovered essence is colour archetypes and self-reflection, so a game about understanding beats a game about defeating.
2. **One person can build it.** It is mostly dialogue, light puzzles and a small world. B and C need combat systems, balancing and a lot of art.
3. **It reuses what exists.** The 2.0.0 prototype already has the world shape, the twelve colours, saving, two languages, offline play and the Aura card.
4. **It is original.** Very few games make "see it the way someone else does" the core action.
5. **It can grow.** Tactics or collection layers can come later, once the core is fun.

**Honest pushback on the master prompt:**
- *Combat:* not needed and likely to fight the theme. I propose **Resonance encounters** instead (section 5): non-violent challenges with real stakes.
- *Character collection:* I propose **bonds** instead. Characters are people to understand, not items to own. This keeps faith with the Aura rule against scoring people.
- *Twelve colours on day one* is too many to learn. Reveal them in steps: 3, then 6, then 12.

---

## 4. The personality and colour system [PROPOSED; names and hex codes CONFIRMED]

### 4.1 Twelve archetypes with your meanings mapped on

| Archetype | Colour | Your colour | Gifts | Shadow (overuse) | The Lens shows (section 7) |
|---|---|---|---|---|---|
| Ember | #EA580C | Red | courage, initiative, determination | recklessness, burnout | dares: paths and moments that need nerve |
| Ray | #F59E0B | Orange | curiosity, exploration, adventure | restlessness, never finishing | the unexplored: hidden paths, secrets |
| Citrine | #EAB308 | Yellow | optimism, enthusiasm, communication, joy | glossing over problems | hope: who can be lifted, what could spark |
| Jade | #16A34A | Green | harmony, growth, empathy, cooperation | avoiding conflict, self-neglect | needs: who or what needs care |
| Teal | #0D9488 | Cyan | adaptability, bridging, responsiveness | losing yourself in others | currents: how people and things move together |
| Cerulean | #0284C7 | Blue | logic, knowledge, precision, analysis | coldness, overthinking | structure: causes, mechanisms, contradictions |
| Stone | #64748B | *(new)* | steadiness, discipline, reliability, rules | rigidity | agreements: promises, rules, what bears weight |
| Indigo | #4F46E5 | *(new: Blue and Purple)* | focus, insight, depth | isolation | meaning: the reason behind things |
| Dusk | #3730A3 | Black | reflection, transformation, acceptance | withdrawal, gloom | endings: memories, what must be let go |
| Violet | #7C3AED | Purple | imagination, vision, intuition, abstract thought | escapism | possibilities: what could be |
| Bloom | #DB2777 | *(new)* | creativity, play, self-expression | needing attention, inconsistency | voice: what wants to be said or made |
| Rose | #E11D48 | Pink | affection, connection, sensitivity, loyalty | clinging, jealousy | bonds: feelings and ties between people |

**White** is not an archetype. It is the Prism, all twelve together, and the goal of the game. **Stone** echoes System.GPT's "practical rules and systems", which is a pleasant link to the history.

This is a fictional system for a game. It is not validated psychology and never claims to be.

### 4.2 The wheel

Ordered by hue, neighbours are related and opposites complete each other. With the confirmed colours, this gives six clean opposite pairs:

| Pair | Tension |
|---|---|
| Ember and Stone | Impulse and structure |
| Ray and Indigo | Breadth and depth |
| Citrine and Dusk | Light and shadow |
| Jade and Violet | What is and what could be |
| Teal and Bloom | Fitting in and standing out |
| Cerulean and Rose | Head and heart |

The Orbis prototype lists the twelve in a different order (Stone and Dusk last). The list is confirmed, but not whether it was meant as a wheel. For D-08, the game would separate Ray (amber, sunrise) from Citrine (lemon and lime, noon) by colour, land and glyph.

### 4.3 How decisions become a personality

- **Acts.** Each meaningful choice is an *act* tagged with one or two archetypes, weight 1 to 3. Every option is valid; none is the "good" colour.
- **Big and small acts.** Big acts are story decisions. Small acts are behaviours: rushing or waiting, asking a companion first or going alone, which Lens you look through, who you spend time with.
- **The score.** Twelve numbers. Recent acts count a little more, so people can change. Below about 15 acts the readout says "still forming".
- **What the game calculates:**

| Output | How |
|---|---|
| Primary and secondary | the two highest scores |
| Composition | each colour's share, drawn as a shape on the wheel |
| Strengths | gifts of your top colours |
| Weaknesses | shadows of your top colours (overuse) and blind spots (your lowest colours, especially the opposite of your primary) |
| Tendencies | patterns across acts, such as "you act before you ask", "you look for causes before feelings" |
| Compatibility with a character | two numbers, not one verdict: **Ease** (how alike you are) and **Growth** (how much each of you covers the other's blind spots) |
| Development paths | which regions, companions and Lenses train your blind spots |

- **Two palettes, the twist.**
  - **Declared** is who you say you are. You pick it at the start and can change it any time, which keeps the confirmed Aura rule: self-chosen.
  - **Shown** is what your choices reveal.
  - The gap between them drives scenes: companions notice it, and "Mirror" moments ask you about it. You are never forced to match. The final Aura card shows both.
- **Evidence, always.** Every readout names the acts behind it, for example "Shown: Ember, because you charged the bridge, volunteered first and skipped the map". This defeats horoscope-style vagueness and lets players argue with it.
- **Replay.** Different choices really give different palettes, companions' reactions, blends and endings.

---

## 5. The core gameplay loop [PROPOSED]

```
MOMENT  (30 s - 2 min)    explore -> notice (switch Lens) -> choose your response -> the world reacts
                                                                     |          (palette shifts, bonds change)
REGION  (30 - 60 min)     arrive -> learn its way of seeing -> a Dissonance (its shadow is out of balance)
                          -> investigate with Lenses and companions -> Resonance encounter -> colour returns
JOURNEY (whole game)      Awakening -> Exploration -> Understanding -> Integration -> Mastery
```

**The five stages from your prompt, each unlocking a layer:**
1. **Awakening:** the palette readout.
2. **Exploration:** Lenses.
3. **Understanding:** companion conflicts.
4. **Integration:** blends and secondary-colour abilities.
5. **Mastery:** the Prism.

**How the systems feed each other:**
- Choices feed the personality engine.
- Your palette sets which Lenses are cheap, how people react to you and which blends come easily.
- Bonds unlock companions' Lenses and blends.
- Quests need Lenses and blends.
- Resolving a quest restores a region and grows your palette.

**Resonance encounters (instead of combat).** A turn-based confrontation with someone caught in a colour's shadow, for example an Ember forge-captain who will not let anyone rest.
- You read their state with Lenses, then respond with colour-tagged actions.
- A complementary colour calms them; the same colour amplifies them; a well-timed blend resolves the knot.
- Winning means understanding, not defeating. Failing makes the region harder (the Murk spreads) but is never game over.
- It is cheap to build: interface and writing, no combat animation.

---

## 6. World and story [PROPOSED]

**The world.** Chromatica is an island-world shaped like the colour wheel around the Prism. This keeps the 2.0.0 layout.

**Myth.**
- In the beginning there was white light, alone. To understand itself, it passed through the Prism and split into twelve colours, each a way of seeing.
- Each colour settled a region and raised a people in its way.
- For an age they traded light. Then each began to believe its colour was the whole truth.
- Where colours stopped meeting, **the Murk** grew: a dull grey-brown that drains colour, feeling and will. The secret: the Murk is made of the colours people suppressed to fit in.

**Factions.**
- **The Pure** keep every colour separate: walls between regions, one way per people.
- **The Blend** fold everyone into one colour "for peace", forcing the mix like paint, which makes mud.
- Both feed the Murk. The third way is light: each colour stays itself and shines with the others.

**The player** is **the Unhued**, someone who wakes at the dark Prism with no colour. Neither faction can read you, which is why you are the only one who can go everywhere.

**Main story in five acts** (the five progression stages):
1. **Awakening:** a prologue at the Prism. First choices, your Declared palette and the first readout of your Shown one, and your first Lens.
2. **Exploration:** the regions and their philosophies; meeting companions.
3. **Understanding:** companions clash, for example Ember and Stone fighting over a failing dam. You mediate or take sides. Both factions try to recruit you.
4. **Integration:** blends with companions; finding the Murk's source.
5. **Mastery:** the Prism trial. You relight it by bringing the colours together. Success depends on your bonds across the spectrum, not on your strongest colour. The ending gives your Aura.

**Mysteries to pull players along:**
- Who were the Unhued before you?
- Why did the Prism go dark?
- What is the Murk made of?

**The three MVP regions:**

| Region | Colour | Its way | Its Dissonance |
|---|---|---|---|
| Emberfall | Ember | a forge town that builds fast and never stops | its people are burning out; the captain will not rest |
| Cerulean Spires | Cerulean | an observatory city that measures everything | they have modelled the coming flood for years and never acted |
| Rose Hearth | Rose | a valley of close families | two families who love their own too fiercely are feuding |

They cover act, think and feel; Cerulean and Rose are an opposite pair, which tests compatibility. Later regions could be Ray's dawn port, Citrine's festival city, Jade's terraces, Teal's delta, Stone's bastion, Indigo's deep, Violet's sky gardens, Bloom's carnival and Dusk's twilight marsh.

**Side-quest examples:**
- *The Unfinished Map* (Ray): a cartographer who never finishes anything; help her finish one map.
- *Two True Stories* (Cerulean and Rose): a witness and a mourner tell different truths, and both are right.
- *The Quiet Bell* (Dusk): help a town ring the bell for someone it never mourned.

---

## 7. The most distinctive mechanic: Lenses, "see it the way they do" [PROPOSED]

**What it is.** Hold a button and pick a colour from a ring. The world recolours and reveals that colour's layer (the right-hand column of the table in 4.1).
- Rose shows who cares about whom.
- Cerulean shows causes and contradictions.
- Ember shows the climbable dare.
- Dusk shows the memory still lingering.
- People also gain a line: what they feel, what is true, what they hope.

**Why it matters.** It turns "understanding other personalities" into play. Exploration, puzzles, dialogue and personality all run through one action.

**Rules:**
- Lenses of your strong colours are free. Weak ones cost **Strain**, which recovers over time. Using them grows them, so you become more balanced by practising.
- Companions lend their Lens when trust is high: you see through a friend's eyes.
- The best puzzles need two Lenses. For example, Rose shows the miller is grieving and Cerulean shows the crack in the dam. Only together do you see that he hid the crack because the dam was his late wife's work.

**Second pillar: blending, light not paint.**
- With a trusted companion, two colours combine into a hybrid ability. Example: Cerulean and Rose give *Candour*, the truth told with care, which opens locked conversations.
- Opposite pairs make the strongest blends but need the most trust.
- Forcing a blend at low trust gives a muddy, unreliable result.

**Implementation:**
- Each object carries per-Lens layers (meshes and markers shown or hidden).
- A full-screen recolour runs per Lens.
- Dialogue lines are tagged with a Lens id.
- Strain is a simple meter. Trust is a number per companion.

---

## 8. A realistic MVP [PROPOSED]

**It must answer three questions:**
1. Do players feel fairly read?
2. Is seeing through Lenses fun?
3. Do they replay to see a different palette?

**Content:**
- Prologue at the Prism.
- 3 regions (Emberfall, Cerulean Spires, Rose Hearth) with 3 companions, one from each region.
- 3 Lenses and 2 blends.
- About 30 tagged acts.
- 3 Resonance encounters.
- The readout (Declared and Shown, evidence, Ease and Growth) and the Aura card.
- Length: 60 to 90 minutes.

**Left out on purpose:** combat, inventory, economy, voice acting, online features and AI.

**Engine choice:**

| | Web (three.js, what exists) | Godot 4 | Unity | Unreal |
|---|---|---|---|---|
| Cost | free | free, open source (MIT) | free tier | free to start, royalty on larger revenue |
| Fit for dialogue and systems | good, but you build your own tools | good (dialogue add-ons exist) | good (many assets) | overkill |
| Beginner friendliness | you already know it | high, a gentle scripting language | medium | low |
| Platforms | any browser; your existing PWA, Android and desktop shells | desktop, mobile and web exports | all | all, heavy builds |
| What you already have | the world, colours, saves, two languages, the Aura card | nothing yet | nothing yet | nothing yet |

**Recommendation: build the MVP on the existing web code.**
- Write the personality engine and the dialogue and quest content as engine-independent data (JSON) plus small pure functions.
- If the MVP proves itself and grows, moving to Godot then is cheap.
- The MVP is mostly systems and writing, which suits the web stack; the heavy 3D is already done.

**Before any code: test the system on paper.** Spend a week writing 15 to 20 situations with tagged choices and run them with 5 to 10 friends as a text prototype. Ask whether the result fits them. That is the cheapest test of the whole idea.

**Milestones** (rough guesses for a beginner working part-time; not commitments):

| | What | Done when |
|---|---|---|
| M0 | Paper or text prototype of acts and the readout | 5 to 10 people tried it and said whether it fits |
| M1 | Personality engine, a data-driven dialogue system and the readout screen | a scripted test player gets a stable, explainable palette |
| M2 | One region in grey boxes with three Lenses and Strain | a two-Lens puzzle is solvable and understood by testers |
| M3 | Three regions, companions, encounters and two blends | the whole MVP can be played start to finish |
| M4 | Playtest, fix, polish | the three questions above have answers |

**First data shapes:**

```
Act       { id, text, tags: { ember: 2, stone: 1 }, kind: "big" | "small" }
Player    { declared: [12], shown: [12], acts: [{ id, at }], trust: { companionId: 0..100 },
            lenses: ["rose", "cerulean"], strain: 0..100, region, flags: {} }
Character { id, palette: [12], home, lensLine: { rose: "...", cerulean: "..." } }

readout(player):
  composition = shown normalised (recent acts weighted more)
  primary, secondary = top two
  blindSpots = lowest colours, plus the opposite of primary
  ease(c) = similarity(composition, c.palette); growth(c) = how much c covers your blind spots
```

---

## Risks and honest criticism

| Risk | What goes wrong | The fix |
|---|---|---|
| A quiz in disguise | players spot the "Ember answer" and game it | tag behaviour as well as answers; hide tags; give every option a cost |
| The horoscope effect | vague descriptions fit everyone | cite evidence; name weaknesses; let players disagree |
| Moralising | one colour's options are always the kind ones | every option has a gift and a cost |
| Twelve is a lot | players cannot hold twelve meanings | reveal 3, then 6, then 12 |
| Scope | 12 regions, 12 companions and 66 blends is years of work | MVP: 3 regions, 3 companions, 2 blends |
| Art cost | characters and animation for one person | keep the abstract glowing style; show character through colour, light and silhouette |
| No combat | fewer action players | accepted on purpose; Resonance encounters give challenge |
| Psychology claims | people read it as a real test | label it fiction; never use it to judge anyone (the Aura rule) |

## System.GPT, later and optional [CONFIRMED name and essence; the rest PROPOSED]

Keep it a separate module. The game must work fully offline without it. Possible roles:
1. A **reflection journal** that explains your palette from your acts. Rules-based first, with optional AI wording.
2. **Personalised side quests** from templates aimed at your blind spots.
3. **Character banter** that remembers your choices.
4. Later, **adaptive storytelling** within fixed story rails.

Its in-world echo could be Stone: the rules that hold the world together. It stays transparent, local and owned by the player.

## Decisions for you

1. Keep the twelve recovered names as canon, with your meanings mapped as in 4.1, or switch to your ten colours?
2. Direction A (the Wanderer) with B's companion blends?
3. Web for the MVP (recommended), or learn Godot now?
4. MVP regions: Ember, Cerulean and Rose?

Next, once these are settled: the game design document for the MVP. That means the system specifications, the 30 acts, the three regions' quests and the readout screen.
