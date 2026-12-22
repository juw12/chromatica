# Chromatica design system (design.md)

The world carries the colour; the interface stays quiet. References: Journey and Sky (a quiet walk with a scarf and light),
Gris (colour returning as the story moves), Tetris Effect (music that grows as you play), and
Juwen's Chromatica colour archetypes (twelve colours as twelve ways of being, found through self-reflection).

## The twelve colours (Juwen's Chromatica palette; the interface accent follows the region you stand in)
| region | key (circle of fifths) | colour | accent |
|---|---|---|---|
| I Ray | C lydian | #F59E0B | #ffd27a |
| II Citrine | G major | #EAB308 | #b5e35a |
| III Ember | D harmonic minor | #EA580C | #ffb020 |
| IV Rose | A major | #E11D48 | #ffb3c7 |
| V Bloom | E lydian | #DB2777 | #ff9df0 |
| VI Violet | B dorian | #7C3AED | #e0c8ff |
| VII Indigo | F# minor | #4F46E5 | #a5adff |
| VIII Cerulean | C# major | #0284C7 | #bdebff |
| IX Teal | Ab dorian | #0D9488 | #9cfff0 |
| X Jade | Eb major | #16A34A | #c8ffb0 |
| XI Stone | Bb phrygian | #64748B | #ffe2b8 |
| XII Dusk | F minor | #3730A3 | #ff9e7a |

The interface uses each colour lightened by a third (so text and buttons stay readable on the dark panels); the
world uses it lightened by a fifth for glowing edges. Ray and Citrine sit close together, so Ray's land is dawn and
amber light, Citrine's is lime and noon. Every colour also has a glyph (sun, hexagon, flame, heart, flower, star,
eye, waves, drop, leaf, stone, moon), so colour is never the only cue.

## Interface tokens
| token | value | use |
|---|---|---|
| bg | #07070c | page, panels at 88 % |
| ink | #f3f0ea | text (18:1 on bg) |
| muted | #b9b4c4 | secondary text (10:1 on bg) |
| dim | #8f8a9c | hints, labels (6:1 on bg) |
| line | white at 16 % | hairlines, button borders |
| --rc | the realm's main colour | the only accent: primary button, focus bar, progress, lock marks |

## Type
- Display: Unbounded 300-600 (bundled woff2): the logo, realm names, numbers, small caps labels.
- Body: Figtree 400-700 (bundled woff2): sentences, settings, dialogue.
- Labels: 12 px, 600, letter-spacing .16-.24em, uppercase. Nothing under 12 px.

## Shape and motion
- Hairline panels with a 2 px top rule in the realm colour; 2 px corner radius; no glass, no gradients on panels.
- Buttons 46 px tall (44 px minimum on phones); focus shows a 3 px bar in the realm colour.
- In the world: dark land with glowing contour lines, set pieces with bright edges, bloom. A sleeping region is grey;
  its colour floods back from the shrine when its spirit wakes.
- Reduce motion removes camera shake; reduce flashing dims lightning and white flashes.
- A Lens grades the whole frame towards its colour and adds a faint rim; it never hides the HUD. The HUD shows the
  open Lens as a pill (a dot, the Lens name, then why it is free or a Strain bar), 44 px tall; on touch an eye button
  sits above the bell. Things that exist only through a Lens (ledges, the hidden thing) fade in and out with it.
- Companions are luminous figures in their colour with one signature object each (Cinder a hammer, Kestrel a
  scroll-staff, Briar a lantern). No faces.
- Encounters reuse the dialogue panel. Under the line: patience as dots, then each need as a chip with its colour's
  dot, its name in words and the colour's name (a hidden need is a dashed chip). Loosened needs are struck through.
- Long messages (a new Lens, a found thing) are a calm card under the compass, in sentence case, and wait for the
  region's title card to finish.
- What a Lens shows in a story moment is a quote under the question with a 3 px bar in the Lens colour; the choice
  that opens it has a dashed border, so it never reads as an answer.
- People in side stories are the same luminous figures as the companions, in their own colour, with one object
  each (a map roll, a ledger, a staff); one stands with a bowed head.
- Each Lens has one signature beyond its colour grade: Ember a faint heat shimmer (off with Reduce motion) and sparks,
  Cerulean a blueprint grid of 1 px lines every 30 px, Rose glowing threads with beads to the people near you.
- The people caught in a shadow stand at their shrine in a greyed version of their colour, larger than a companion
  (Varr) or smaller and bowed (Elowen); they turn to face you.
- The Journal is a panel like the Mirror: small-caps kickers, then a row per road, side story and companion, a
  dot in the region colour on the rows that are finished.

## Voice
Plain, calm, second person. The archetypes speak in short sentences. No hype words, no emoji,
no exclamation marks. Nothing to fight, nothing to lose.


## Echoes of the Wheel

Traces of choice belong in the landscape. Diamond and ring are silhouettes as well as hues. Use the same two
names in the prompt and the HUD. Crossing a trigger only offers the action; interaction confirms it. The selected
shape remains, the other disappears. Restored regions offer return travel only after the branch is complete.
A folded mantle, pair of gliding panels and open crest replace the old cone silhouette. Light is concentrated on
wearable edges and the wayfinding signals; keep the centre of the image clear for walking.
