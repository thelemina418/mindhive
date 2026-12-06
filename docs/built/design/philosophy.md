# Design philosophy

The rules for how Mindhive looks, speaks and reveals itself. They are binding on every screen. Where a brief is silent, these rules decide, never defaults.

## Cadence is the product

| Phase | The player | The hive |
|---|---|---|
| Focus session | Works in real life. Watches if they want to. No input needed. | Produces. Qi moves, honey rises, bars fill. |
| Tending | Spends, arranges, plans. This is where the excitement built up during work gets released. | Frozen. Produces nothing. |
| Breather | Steps away from the screen. | Progresses more strongly than in focus, with breather-only effects. |
| Return | Starts the next focus session. | — |

A finished focus session banks one breather, and at most one is held. It pays out only if taken in full. The focus screen never asks for anything. Its job is anticipation, and the focus panel's per-sign counts carry it (`♌ Leo · 3 · ×2`: what the honey would buy now).

## Look: alchemical engraving

- A near-black ground with thin honey-gold line art, in the manner of 17th-century emblem plates. Precise, restrained, never ornamental for its own sake.
- **Hue means element, and nothing else.** 🜂 Fire, 🜄 Water, 🜁 Air, 🜃 Earth and 🜀 Spirit each have one colour. Qi in motion is the only coloured thing on screen.
- **Planets are identified by glyph shape**, drawn in gold.
- **Qliphoth** are broken, dim, inverted line work.
- **State grammar**: muted outline = unavailable, clear outline = available, inset = selected, engraved = owned. Colour is never the only signal.
- Desktop browser first. On a phone, nothing may break (readable focus screen, no overflow) until a dedicated pass.

## Words

1. **Glossary terms or plain words only.** A new noun may not appear in copy until it is in `docs/built/GLOSSARY.md`.
2. **A readout is name · number · effect**, e.g. `♂ Mars · Lv 4 · 3 of 5 placed`. Never use a sentence where a readout will do.
3. **No hover tooltips by default.** Inspecting is a deliberate click into the fixed Inspector.
4. **Banned in UI copy**: unlock, boost, enhance, powerful, synergy, seamless, journey, unleash, harness, empower, optimize, "level up" (as a verb), amazing, and exclamation marks.
5. **Removal test**: if deleting a word would not let a player make a materially wrong choice, delete it.
6. **The mystical voice belongs to names, not sentences.** Names may be Hebrew, Latin or alchemical; instructions are dry and plain.
7. Concept teaching lives in the **Grimoire**: voluntary, with quiet unseen dots on the tab and on each unseen entry, no forced tours and no locked entries. The one exception is the **Opening**, a single plate shown once.

## Disclosure

- The Opening comes first, once: one quiet plate saying what the game is.
- The first screen shows the Heart, the planet row (☉ and ☽ with a glyph each to place, the other five dim), the dark hive with one qliphah bordering it, the honey count, one Goal (`Conquer the shell beside the Heart`), the Zodiac (Leo and Cancer priced, the rest sealed), and Begin focus. Nothing else. There must always be something to buy in view.
- An element appears the first time it is relevant. The Zodiac and the planet row are there from the first screen; decans, the Queen row and the rest are disclosed as they come.
- Signposting comes only from **the single Goal line** and **the visible map**: sanctums show the dim glyph of the planet they hold, and the rings beyond the current arc show under fog, inert. Qliphoth are hatched as held ground. Players crave what they can see.

## Process lessons from flowsynth

- "Letter passes, spirit fails": wherever a brief is silent, LLM defaults (verbose, defensive, system-speak) fill the gap. So briefs show the target with concrete examples (copy, numbers, mock screens) rather than lists of elements, which invite furniture.
- Build in sequence, never in parallel streams, until the baseline exists.
- One pace runner (a scripted reasonable player) checks builds against `progression-map.md`. It is consulted, not used as a gate on commits.
- Iterate the one-shot prompt rather than hand-patching drift.
