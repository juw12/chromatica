# Chromatica design system (design.md)

The world carries the colour; the interface stays quiet. References: Rez and Child of Eden (locks and hits
quantised to the music, abstract glowing geometry), Tetris Effect (a soundtrack that grows with play), and
Juwen's Chromatica colour archetypes (twelve colours as twelve ways of being).

## The twelve colours (one per realm; the interface accent follows the realm)
| realm | key (circle of fifths) | main | accent |
|---|---|---|---|
| I Ray | C lydian, 116 BPM | #ffd36e | #ff8a3d |
| II Citrine | G major, 124 | #f7e03c | #a8e05a |
| III Ember | D harmonic minor, 132 | #ff5a1f | #ffb020 |
| IV Rose | A major, 104 | #ff5c8a | #ffb3c7 |
| V Bloom | E lydian, 120 | #f04bd0 | #ff9df0 |
| VI Violet | B dorian, 128 | #a066ff | #e0c8ff |
| VII Indigo | F# minor, 110 | #5b5bff | #9fa8ff |
| VIII Cerulean | C# major, 112 | #38b6ff | #bdebff |
| IX Teal | Ab dorian, 108 | #1ed8c0 | #9cfff0 |
| X Jade | Eb major, 100 | #3be08a | #c8ffb0 |
| XI Stone | Bb phrygian, 96 | #cfc6ba | #ffe2b8 |
| XII Dusk | F minor, 104 | #7f8fd9 | #ff9e7a |

Every colour also has a glyph (sun, hexagon, flame, heart, flower, star, eye, waves, drop, leaf, stone, moon),
so colour is never the only cue.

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
- In the world: dark fills, bright edges, bloom, a beat pulse. Colour returns as you play: a realm starts muted and
  is fully saturated when its Hollow falls.
- Reduce motion removes camera shake; reduce flashing dims lightning and white flashes.

## Voice
Plain, calm, second person. The archetypes speak in short sentences. No hype words, no emoji,
no exclamation marks.
