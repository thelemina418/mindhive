# Design philosophy, the rewrite

How the rewrite looks, speaks and reveals itself. It is binding on every screen. Where a spec is silent, these rules decide, never defaults. Above it sits the bible (`thelemina418/focus-kit`, `BIBLE.md`): this document may add rules, never break the bible's.

## Cadence is the product

| Phase | The player | The hive |
|---|---|---|
| Focus session | Works in real life. Glances if they want to. Nothing asks for input. | Plays itself out: bees hatch, train, harvest, raise cells and take ground. The shell pushes back. |
| Tending | Raises buildings, says which bees are wanted, takes abilities, aims. | Frozen. Nothing hatches, moves or falls. |
| Breather | Steps away from the screen, or watches: the map stays on. | Plays on, harder than in focus. |
| Return | Reads the return report, tends, begins again. | — |

A finished focus session banks one breather, and at most one is held. One left early pays only the time already elapsed. Away time is held until the honesty report is answered.

The focus screen's job is to be **meaningful background noise**: something working in the corner of the eye that can be read in two seconds and rewards nothing longer. The payoff is coming back, so the return report is the most important screen in the game.

## Look: the dance floor

Adopted by [ADR 0024](../adr/0024-the-look-is-the-dance-floor.md) on 2026-12-18, replacing "the living hive", and written here from the game as the redraw (#365) built it. This section holds the principles; `DESIGN.md` holds the tokens, every mark and every rule's detail.

- **A diagram of a hive at work.** The game is drawn the way bee researchers drew a hive: a plain matte sheet, dark ink rules, every bee a dot of paint, every reading a ruled line or a ring, a dotted path for whatever travels, a loose pencil ring for whatever is pointed at. No shadow, no gradient, no glow.
- **Light by default, dark by choice.** The sheet is pale paper with dark ink, chosen from where the game is played: a side window in a lit room through a working day. The dark sheet is the same drawing on dark ground. A new game starts on the light one; the Settings, behind the gear on the top strip from the first screen, take the dark one or the system's setting *(#543)*, and every mark must read on both.
- **Hue means side, and nothing else.** Honey and paint are the hive's. Each shell has her own cold hue and her own **sigil**, an original drawing for the game, never copied from an occult source. Only one shell is ever on the map, so a hue a shell still means side. Nothing else takes a hue, but for the honey on the session's control and under the open screen, and, off the map, a planet's own hue on its caste and its focus time. Colour is never the only signal: every hued thing also differs in shape or mark, and the side is said in words wherever it is named.
- **One reading, one mark, one place.** Every reading on the map has its own mark with its own shape and its own place in the cell, the same in tending, focus and a breather:

  | Reading | Mark |
  |---|---|
  | Side | Flat honey for the hive, her hue for the shell, darker with depth |
  | A cell's level | Marks at its foot, counted like change: a dot, a pill for five, a hexagon for ten |
  | A wall | A side of the hexagon inked thick |
  | A deposit's yield | Small hexagons at its head |
  | A building | One ink mark a kind, bars under it for its level, a long bar for each five |
  | A stopped building | The same mark, faint |
  | Bees | Paint marks, caste by shape, counted in tiers |
  | The contest | Lines along a struck cell's hexagon; her bite in a cell that would not stand; a husk on a dotted path |

- **The map writes three numbers and no words**: the time left in a cell that is falling, soldiers striking against how many may across an edge, and the time to her next husk. Everything else it says with a mark; the Inspector and the panel give the exact figures.
- **Bees are counted in tiers.** A small mark stands for one bee, a large one for ten, a ringed one for a hundred, and on up without end, a bead on the ring for each nought more, so a hive of a billion draws as few marks as one of a thousand, three to a row at the post like coins in change; a worker is a dot, a builder a diamond, a soldier a dart pointing where it strikes, a nurse a square, and the chandler, melissa and scout a shape each of their own (not drawn yet). A crowded post draws its marks smaller together before any covers another, and leaves out its small change before any is too small to read. A mark is never re-placed: it travels between posts along held ground and never jumps.
- **Motion, in three layers, and nothing idles.** *Simulation*: bee marks travel, and stand still at their posts. *Flourish*: one short mark (under 600 ms, never looping) for a change on the map: a cell taken waggles once, a building rises or is lost, a shell's heart falls. *Response*: the map answering the pointer. Nothing else moves: no shimmer, breathing or idle animation. With reduced motion, flourishes and responses become instant swaps.
- **Every contest shows its balance from the first second.** A cell on the front shows how hard it holds against how hard it is struck, long before it falls.
- **Pointing previews.** On desktop, pointing at a cell draws a loose pencil ring round it, previews it in the Inspector, and rings more lightly the cells it acts on, as a struck cell's attackers. A click selects it, in a full ink outline. A touch selects and never points. The panel and the map point at each other: a row shows its cells, a selected cell the rows that act on it. **A plain click on the map selects; it never spends or places** (spec 09).
- **Playful stops short of characters.** The play is in the paint, the pencil rings and the waggle. No mascots, no scenery, and no face on the map. One exception (ADR 0039): a Hero may have a minimal portrait on its own page, and its relic's emblem leads everywhere.
- **One sans serif** sets every word, at three weights; figures are lining and tabular. Planets are known by symbol.
- **Rules divide; boxes don't.** Groups sit under a ruled line and a caption. The one box on the sheet is the Inspector, which sits with the map and covers no cell.
- **The map fills its space** and opens fitted to the shell's whole ground, her heart in view. Zoom and pan are never locked by the mode of play, and the map does not move or resize between tending, focus and a breather.
- **Nothing shifts.** Nothing on the hive screen changes size or position when a number, mode or selection changes: fixed slots, not rows that come and go.
- **A control's state differs by more than colour**: a dashed outline in soft ink = unavailable, the solid ink outline = available, a pencil ring = pointed at, **filled with ink = selected or on**, filled with honey = the session's one control.
- **Shells differ by formation.** A named shell's formation is drawn by hand and echoes its sigil; numbered shells' are generated by rule. A shell's size is what the map can show at a glance with every cell's marks readable, never more.
- Desktop browser first. On a phone nothing may break (a readable focus screen, no overflow) until a dedicated pass.

## Words

*A shell has no will and is "it": the player pushes against entropy, not against someone (ADR 0038). Where this document says "her", read the shell's.*

1. **Glossary terms or plain words only.** A new noun may not appear in copy until it is in the glossary.
2. **A readout is name · number · effect**, e.g. `Soldiers · 38 · strike 52/s`. Never use a sentence where a readout will do.
3. **No tooltips.** Pointing previews in the fixed Inspector and a click pins it; nothing floats over the map, and no explanation appears on hover.
4. **Banned in UI copy**: unlock, boost, enhance, powerful, synergy, seamless, journey, unleash, harness, empower, optimize, "level up" (as a verb), amazing, and exclamation marks.
5. **Removal test**: if deleting a word would not let a player make a materially wrong choice, delete it.
6. **The mystical voice belongs to names, not sentences**, but for the story's, which are Hekate's (ADR 0042). Shells, planets and Queen powers may have Hebrew, Latin or alchemical names; instructions are dry and plain.
7. **Symbolism names things and never adds a system.** Knowing what Propylaia, Lilith or Malkuth means is never needed to play. One place says more: the session planner gives the chosen planet one line of its mythology, and the player's own line for it or the practices it suits (spec 10).
8. Concept teaching lives in the **Grimoire**: voluntary, with quiet unseen dots, no tours and no locked entries. One exception: the tutorial's **cards**, plain notes on what to do next, each where a thing first matters and gone once it is done (#507, #675). The story teaches nothing (ADR 0042).

## The Grimoire

Settled in a design grilling on 2026-12-14, after the author found the Grimoire disconnected from what it describes and far too granular. Not yet built: as built it holds a page per glossary term, 53 in all, twelve of them single shells, and nothing on the hive screen leads to it. Its pages are rebuilt to these rules once the redesign of tending and the swarm layer settles, since their words change with it.

- **The fewest pages that teach the concepts.** A page per idea, never per glossary term: one page for shells, not twelve.
- **A page teaches from an example**, drawn as the map draws it, before it says anything in words. The pages that matter most are marked.
- **A page is reached from the thing it describes.** The Inspector, on a pinned thing, offers that thing's page. It gives the way to the page, never the explanation itself, so "no tooltips" holds.
- **What the map can't show isn't taught by a page instead.** A rule the player meets only by reading is a defect in the map (the bible's principle 7), not a page owed. As built, two fail it: hold growing with depth, and what a planet's level gives.

## Disclosure

- The title page comes first and says what the game is in a line; the Opening follows it, once *(#674)*.
- **A new game's screen comes in stages** *(the author, 2026-12-29, #668; before it the whole screen was there at once, seven things as first built and nine in the deeper hive)*:
  1. **Before the first session**: the map, the Goal, the way to the Settings, `Begin focus`, and the first card beside it, pointing at it. Nothing else.
  2. **In it**: the honey and the bees, in the strip and in the panel, the front's word and the session's line, as they begin to move; the block under the map and the map's own line.
  3. **From its end**: the Buildings, with the second card under them, the aim, the Almanac and the Grimoire. The Works come with the first the Lodge allows.
- Each comes in its own place and at its turn in the order, and what isn't there yet keeps its room, so nothing moves. A hive that has raised anything itself, or stands on another shell, has the whole screen (`stageOf`).
- **A control appears when the thing it acts on exists**: the wax, her alarm and the Chandlery on the first shell whose heart sends husks, never on Propylaia; the Shrine, magic and classes on Gamaliel; the Dance floor, pollen and abilities on Samael. Once met, each is there from the start in every later hive (spec 09). Built by #346: once shown, a control stays where it is while the page is open, even when its thing goes.
- Everything else appears the first time it matters (a section appears once and never moves after): the Tree at the first defeat (from the start, once spec 10's third part is built).
- Signposting comes from the single Goal line, the visible map and, until each is done once, the tutorial's cards: in ink on the paper sheet, with a ring round what they name. The shell's heart is always in view: the player can see what they are reaching for from the first second.
