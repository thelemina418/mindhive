# 09: Look and feel

The first run of the game (specs 01–08) is built. This chunk turns that working foundation into one cohesive screen. It keeps the visual world, the **Engraved Plate** (gold line on a near-black ground, where hue means element), and rebuilds the structure around it: what sits where, what ranks above what, and how the map reads.

Settled in a design interview on 2026-11-28. The old header and session briefs from Flowsynth were the reference for the session bar. Before this chunk, the screen was one left-aligned column. On a 1440px screen the map used 576px, and a 120-hour tending screen was about 1,800px tall, with Begin flow at the bottom.

## Fixed

### The world stays

- The Engraved Plate stays: one gold, one ground, hue only for elements, square corners, no fills, shadows or glows. This is a change of structure and hierarchy, not of world.

### Session bar

- A **session bar** with a fixed height sits at the top of every view except the Finale (the Finale keeps the whole screen).
- **Left:** the mode as a status word: `Tending`, `In flow`, `Paused`, `Breather`. The bar *reports* state, and its buttons *name* the action they perform. Mode is never shown by colour or by dimming a button.
- **Centre:** the clock, the largest text on the screen, in tabular numerals.
  - It counts down a planned flow session.
  - It counts down a breather.
  - It is empty or quiet in tending.
- **Right:** Pause/Resume (flow only), then the main action:
  - `Begin flow` in tending, with `Take breather · N min` beside it while a breather is banked.
  - `End` in flow.
  - `Return early` in a breather.
  
  After those come the view buttons `Hive`, `Almanac` and `Grimoire`, each shown once disclosed, with Grimoire's unseen dot. Controls keep fixed sizes so the bar never reflows.
- **Progress line:** a gold hairline along the bar's bottom edge.
  - It fills left to right as a planned flow session runs, and holds still while paused.
  - It runs down as a breather passes.
  - It is empty in tending.
- **Begin flow** opens a sheet that drops down from the bar, holding the habit, `+ New habit`, the length (25 · 50 · 90 · custom) and `Cancel` / `Begin`. The map stays visible behind it.
- **The honesty question** (`Away N min — Working · Not working`) takes over the bar's centre and right until it is answered, since nothing else can happen first.
- **On phones** the bar keeps the status, the clock and the main action. Pause and the view buttons move to a second row. The bar sticks to the top. Phones drop the extras, never the controls.

### Ledger

- The **ledger** is a strip directly beneath the bar, laid out as `name · number`:
  - Honey
  - Royal jelly
  - Spirit (qi/s at the Heart)
  - the Goal
  - `Swarm · N jelly` and the Auto-swarm control
  
  Each appears when it is disclosed. Production is read here and never in the bar.

### Desktop layout

- At 1280×720 and up the **page never scrolls**. The map takes the left and centre and fills the height left under the bar and ledger. The 36rem cap on the map is lifted. A side column on the right scrolls inside itself.
- **The side column**, top to bottom:
  1. The **Inspector**, docked, at a fixed minimum height. With nothing selected it shows the Heart's readout.
  2. In tending, the **tending panel**. In flow, the **flow panel**. In a breather, the calm line `Step away. The hive is working.`, with the flow panel's readouts beneath it.
- **On phones**, one column: bar, ledger, map, Inspector, then the panel. The page scrolls.

### Tending panel

- It starts with a **Last session** card, the session or breather summary that today is a line near the bottom. The card stays until the next session starts.
- Below that are tabs, each appearing when the game discloses its contents:
  - **Glyphs:** tiles grouped by planet. Each tile shows the glyph, the variety name and `N left`, and can be picked up or dragged onto the map as today. A fully placed variety's tile is muted but stays in place, so the grid never shifts. Sigils (Conduit and others) have their own row. Dropping a glyph from the hive anywhere on this tab returns it, as the allowance does today.
  - **Zodiac:** the signs and decans in one table of 12 rows.
    - Each row shows the sign glyph and name, its level and its cost.
    - Each row also has three decan cells (I, II, III), each showing its ruler glyph, level and cost.
    - Auto-buy sits in the tab's header.
    - A cell you can afford has a full stroke; one you can't is muted. A rectified sign and a sealed sign keep their existing treatments, redrawn in the outline grammar.
  - **Queen:** the Queen row's items as rows in the new type scale.
  - **Planets:** the planet level lines as rows in the new type scale.
- On phones the tabs scroll sideways rather than wrap.

### Flow panel

- During flow, the side column holds only what the session is moving:
  - the attuned planet's level progress
  - the Conquest bar for the target
  - the Stone bar, once disclosed
  - `Ready to tend · N`
- It only reads; nothing in it can be acted on. During flow the screen reads live and changes nothing.

### The map

- **The outline carries state:** dashed for sealed, solid for open, heavier for the target, and the existing weights for the Heart, available, picked and inspected cells.
- **One mark at a cell's centre.**
  - Priority for the centre: a sanctum's planet glyph, then a shell's averse glyph, then an element lock.
  - **When a cell is element-locked, the lock keeps the centre.** It decides what can conquer the cell. The sanctum or averse glyph then moves to a small mark at the cell's top corner, so the two never overlap.
- **The dashed inner triangle goes.** The dashed outline already says sealed.
- **Unmapped cells** are drawn as a single dot at each hex corner, so the field beyond the hive reads as a faint lattice, fading further toward the map's edge.
- **Every symbol is a line glyph.** A bundled symbol font (Noto Sans Symbols 2) draws the planet, sign, element and alchemical glyphs. Each sign is followed by U+FE0E (text presentation) so no system falls back to colour emoji. Before this chunk, the page asked only for Georgia, so browsers drew ♈–♓ from Noto Color Emoji as filled coloured discs. That was the "planet logos overlapping the shells" on the map, and the coloured discs in the zodiac chips.
- Averse and sign glyphs stay gold, under the Reagent Rule.
- Placed glyphs keep their variety caption (`Sol`). Routes, paths and qi in flow are unchanged.

### Type

- **EB Garamond**, bundled with the build so the game works offline, replaces Georgia. It is one family at one weight, in three sizes:
  - **Clock:** the largest.
  - **Labels:** small caps, for tab names, the bar's status word, and the ledger's names.
  - **Body:** readouts and controls.
- Every changing number keeps tabular numerals.

### Motion

- Motion only where something is actually changing:
  - qi moving along routes in flow (as now)
  - the bar's progress line
  - a 150ms fade when a cell or tab changes state
  - the Inspector cross-fading its contents
- No bounces, no entrance choreography.
- `prefers-reduced-motion` keeps the progress line and stops everything else.

## Improvise within

- Exact sizes: the bar's height, the clock's size, the side column's width (about 22–26rem), and the breakpoints where the layout changes.
- How the top-corner mark is placed and sized on a locked cell, provided it reads at phone width.
- How the lattice fades.
- The Inspector's Heart readout lines, within its existing five-line limit.

## Delivery

One branch from `master`, built as four tickets in order:

1. **Session bar, ledger and the one-screen layout.**
2. **The tending panel's tabs and the flow panel** (the Zodiac table, glyph tiles, the Last session card).
3. **Map legibility** (the symbol font, mark placement, the lattice, the inner triangle removed).
4. **Type and motion polish**, then a review against the before screenshots at 1440×900 and 390×844, for saves at 3h, 30h and 120h.

Existing tests that pin the old layout's order or copy change with it. The game's behaviour does not change: nothing in `src/engine` is touched.
