# Design philosophy, the rewrite

How the rewrite looks, speaks and reveals itself. It is binding on every screen. Where a spec is silent, these rules decide, never defaults. Above it sits the bible (`thelemina418/focus-kit`, `BIBLE.md`): this document may add rules, never break the bible's.

## Cadence is the product

| Phase | The player | The hive |
|---|---|---|
| Focus session | Works in real life. Glances if they want to. Nothing asks for input. | Plays itself out: bees hatch, harvest, take ground, deploy buildings. The shell pushes back. |
| Tending | Rewrites orders, buys strength, places and moves buildings and sites. | Frozen. Nothing hatches, moves or falls. |
| Breather | Steps away from the screen, or watches: the map stays on. | Plays on, harder than in focus. |
| Return | Reads the return report, tends, begins again. | — |

A finished focus session banks one breather, and at most one is held. One left early pays only the time already elapsed. Away time is held until the honesty report is answered.

The focus screen's job is to be **meaningful background noise**: something working in the corner of the eye that can be read in two seconds and rewards nothing longer. The payoff is coming back, so the return report is the most important screen in the game.

## Look: the living hive

**Replaced by [ADR 0024](../adr/0024-the-look-is-the-dance-floor.md) on 2026-12-18.** What follows describes the game as drawn until the redraw is built, when this section is rewritten from it. Where the two disagree, the ADR decides.

Settled in a design grilling on 2026-12-08, replacing "alchemical engraving". The map is the centrepiece and the only living thing on screen; everything around it keeps the engraver's restraint. The author chose the map's direction on 2026-12-09 (#306): C's front walls for the contest, with B's comb-walled hive fill and quieter worker marks. `DESIGN.md` and spec 02's "Drawing it" were rewritten to it (#307).

- **The hive against corruption.** The hive is warm and organic: wax, honey, brood. Each shell is a cold, wrong intrusion with its own hue and its own **sigil**, an original drawing for the game, never copied from an occult source. Restraint still holds: the map may be filled and textured, but nothing glows or flashes.
- **The chrome stays engraved.** The session bar, ledger, Inspector, tending panel, Grimoire and Almanac are gold line on near-black, one serif, no shadows, no rounded corners.
- **Hue means side, and nothing else.** Warm honey is the hive's life. The shell's hue is that shell's: only one shell is ever on the map, so a hue per shell still means side. Colour is never the only signal (every hued thing also differs in shape or mark).
- **One channel, one meaning.** On the map:

  | Channel | Means |
  |---|---|
  | Hue | Side |
  | Fill | Held ground: the hive's cells wax-filled; the shell's fill darkens with depth, where it holds harder |
  | Inner texture | A deposit's yield |
  | Walls and teeth | The contest: on each edge where the sides meet, a wall as long as the cell's hold, the other side's teeth biting in across it only where it is being struck (#319) |
  | Centre silhouette | A building, one shape per kind |
  | Outline only | A site |
  | Tiered marks | Bees, caste by shape |

- **Bees are counted in tiers.** A small mark stands for one bee, a larger for ten, a hollow one for a hundred, three to a row at the post like coins in change; a worker is a dot, a soldier a triangle, a nurse a diamond, the workers drawn quieter. A mark is never re-placed: it travels between posts along held ground and never jumps.
- **Motion, in three layers.** *Simulation*: bee marks travel and drift slightly at their posts. *Flourish*: one short mark (under 600 ms, never looping) for each change on the map: a cell changing side, a site raised, a building lost, a shell's heart falling. *Response*: the map answering the pointer. Nothing else moves: no shimmer, breathing or idle animation. With reduced motion, flourishes and responses become instant swaps.
- **Every contest shows its balance from the first second.** A cell on the front shows how hard it holds against how hard it is struck, long before it falls.
- **Pointing previews.** On desktop, pointing at a cell lifts it slightly (about 4–5%, over about 100 ms, its outline one step brighter and thicker, above its neighbours; never a shadow), previews it in the Inspector, and lightly marks the cells it affects: a nectary's held deposits beside it, or a struck cell's attackers, the held cells the soldiers strike it from (every other kind acts on its own cell alone, so marks none), or, with a nectary armed to place, the deposits it would affect from that cell. A click pins it. On touch, the tapped cell keeps the brighter outline without the lift.
- **The map fills its space** and opens fitted to the ground in play, the shell's heart in view. Zoom and pan are never locked by the mode of play.
- **Nothing shifts.** Nothing on the hive screen changes size or position when a number, mode or selection changes: fixed slots, not rows that come and go.
- **State grammar (chrome)**: muted outline = unavailable, clear outline = available, a faint gold wash = pointed at, **solid gold fill with near-black text = selected or on**, engraved = owned. The solid fill means only "this one is on".
- **Shells differ by formation.** A named shell's formation is drawn by hand and echoes its sigil; numbered shells' are generated by rule. A shell's size is what the map can show at a glance with every cell's marks readable, never more.
- Desktop browser first. On a phone nothing may break (a readable focus screen, no overflow) until a dedicated pass.

## Words

1. **Glossary terms or plain words only.** A new noun may not appear in copy until it is in the glossary.
2. **A readout is name · number · effect**, e.g. `Soldiers · 38 · strike 52/s`. Never use a sentence where a readout will do.
3. **No tooltips.** Pointing previews in the fixed Inspector and a click pins it; nothing floats over the map, and no explanation appears on hover.
4. **Banned in UI copy**: unlock, boost, enhance, powerful, synergy, seamless, journey, unleash, harness, empower, optimize, "level up" (as a verb), amazing, and exclamation marks.
5. **Removal test**: if deleting a word would not let a player make a materially wrong choice, delete it.
6. **The mystical voice belongs to names, not sentences.** Shells, planets and Queen powers may have Hebrew, Latin or alchemical names; instructions are dry and plain.
7. **Symbolism names things and never adds a system.** Knowing what Propylaia, Lilith or Malkuth means is never needed to play.
8. Concept teaching lives in the **Grimoire**: voluntary, with quiet unseen dots, no tours and no locked entries. Two exceptions: the **Opening**, a single plate shown once, and a line of **Hekate**'s, the guide, shown once when something is first met (ADR 0020; her lines are not written).

## The Grimoire

Settled in a design grilling on 2026-12-14, after the author found the Grimoire disconnected from what it describes and far too granular. Not yet built: as built it holds a page per glossary term, 53 in all, twelve of them single shells, and nothing on the hive screen leads to it. Its pages are rebuilt to these rules once the redesign of tending and the swarm layer settles, since their words change with it.

- **The fewest pages that teach the concepts.** A page per idea, never per glossary term: one page for shells, not twelve.
- **A page teaches from an example**, drawn as the map draws it, before it says anything in words. The pages that matter most are marked.
- **A page is reached from the thing it describes.** The Inspector, on a pinned thing, offers that thing's page. It gives the way to the page, never the explanation itself, so "no tooltips" holds.
- **What the map can't show isn't taught by a page instead.** A rule the player meets only by reading is a defect in the map (the bible's principle 7), not a page owed. As built, two fail it: hold growing with depth, and what a planet's level gives.

## Disclosure

- The Opening comes first, once: one quiet plate saying what the game is.
- The first screen shows exactly seven things: the map (the Heart and its first ground, the bees on it), Propylaia's ground and her heart, the front between them, the honey count, the Goal (`Take Propylaia's heart`), the orders, and `Begin focus`.
- **In the tended hive the first screen shows nine** *(author's decision, 2026-12-18; built by #346)*: those seven, the Buildings section, since there is a point to place, and Strength, since the honey in hand covers a level. Hekate's first line is hers and is not counted.
- **A control appears when the thing it acts on exists**, and Hekate's line names it then: the nurses' row when a nursery stands, the champions' line when the hive has room for one, the build-up order when a building stands, and the wax section, her alarm, wax processing and the chandlery on the first shell whose heart sends husks, never on Propylaia. Built by #346: once shown, a control stays where it is while the page is open, even when its thing goes (a nursery taken down keeps the nurses' rows).
- Everything else appears the first time it matters: the Buildings section when the first building can be afforded, Strength when the first purchase can (a section appears once and never moves after), the Almanac and Grimoire after the first session, planets when the first planet offers an option, the bivouac at the first swarm.
- Signposting comes only from the single Goal line and the visible map. The shell's heart is always in view: the player can see what they are reaching for from the first second.
