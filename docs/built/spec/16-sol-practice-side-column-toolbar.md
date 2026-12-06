# 16: ☉'s practice, the side column at half screen, and the map-edge toolbar

This spec comes from the feedback round of 2026-12-02 (round 16), played into Albedo at half a laptop screen.
- **☉ has no practice:** the Hour (ADR 0012) took levelling off the habit, so the reason ☉ held none is gone.
- **The Inspector is a keyhole:** it is fixed at 6.5rem (120px) while the Heart's readout runs 556–949px and royal jelly's 328–373px, in a column with 360–670px empty beneath the zodiac. Shrinking the zodiac cells made it worse.
- **The tithe sits on the upgrade column**, where it doesn't belong.
- **The jelly Goal is long:** `Swarm until 615 royal jelly has been paid in all · 142 / 615`.
- **The ledger's numbers float away from their labels**, a side effect of the fixed-width values (spec 14).
- **Clicking a glyph to read it picks it up.**
- **Nothing shows progress toward the swarm's next jelly.**
- **A session begun with no target diverts nothing:** the hive chooses a target only when a conquest completes.

Settled in a design interview on 2026-12-02, with an Impeccable critique of the side column (`.impeccable/critique/`, 22/40) and a shaped brief. docs/built/GLOSSARY.md was amended in the same interview:
- **Changed:** **Attunement**, **Dignity**, **Planet row**, **Target**, **Tithe**, **Auto-buy** and **Tending panel**.

ADR 0013 records ☉'s practice and amends ADRs 0011 and 0012.

Viewports this spec is judged at: 848×1068 (half screen at 100%) and 1074×1353 (at 80%), alongside the existing matrix.

## Fixed

### ☉ holds a practice (ADR 0013)

- **☉ holds at most one habit, like every planet,** and that habit builds ☉'s Dignity at the same rate as any planet's.
- **☉'s level still comes from all credited focus time.** ☉ is still never an Hour.
- **Creating a habit** in the Begin sheet or the Almanac offers ☉ when it holds no habit. A new player has two slots from the start, ☉ and ☽.
- **No save migrates.** A planet with no habit takes one at any time; an existing habit moves to ☉ only in the bivouac.
- **The planet row and the planet Inspector show ☉'s Dignity** as they do every planet's. The Grimoire's Dignity and Attunement entries lose their "☉ has none" lines.
- **Pacing:** the plain player rotates across a ☉ habit too. ☉ Dignity reaches nearly every route, since nearly every route starts at a Sol, so the tables are re-derived against it (ADR 0005) and the runs recorded in the build log.

### The hive always has a target

- **Whenever the hive has no target and some glyph would divert into a bordering qliphah, the hive chooses one:** the least resistance left, by the existing rule. In practice this happens:
  - after a placement or move in tending
  - when a focus session or breather begins
  - after a conquest, as now
- **`Clear target` is removed.** The player changes the target only by targeting another qliphah.
- A target the player chose stays until it is conquered or replaced, as now.
- The pace runs confirm the plain player's times don't move; if they do, the tables follow.

### A click inspects a glyph

- **Clicking a glyph or sigil on the map inspects it and nothing else.**
- **Double-clicking picks it up,** as double-clicking a qliphah targets it (spec 15). On touch, a second tap on the selected glyph picks it up.
- **Dragging still moves it.** A held glyph clicked onto another still swaps.
- **The planet row is unchanged:** a click there still picks up the planet's variety.

### The ledger

- **Numbers sit against their labels:** `Royal jelly · 142`, `Swarm · 89 jelly`. The spare width moves to the end of each entry, so a number gaining a digit moves nothing beside it and leaves no gap inside the entry. The Swarm button gets a minimum width.
- **The jelly Goal is short:** `Earn royal jelly · 142 / 615`, and the Stone's waiting Goal likewise. The Inspector's full readouts (♄ sanctum, Supernals, the Stone's stages) keep "paid in all".
- **Progress to the next jelly:** a thin fill under `Swarm · N jelly` shows the fraction toward the swarm's next whole jelly (the part of `(conquests + 5 × sanctums) × (1 + log₁₀(hive honey)/10)` below its floor). With no conquests it stays empty.

### The map-edge toolbar

- **The tithe, auto-buy and auto-swarm leave the side column** for a toolbar at the map's lower edge, beside the zoom cluster.
- **Each keeps its words,** at label size: `Tithe · Light Even Heavy`, `Auto-buy · on`, `Auto-swarm at 191 jelly`. Icons may sit beside the words, never in their place. The chosen tithe takes the double rule.
- **Each appears when the game discloses it**, and is shown in every mode, disabled outside tending, as now.

### The side column

- **The column holds the Inspector over the tending panel, nothing else.**
- **The Inspector takes all the height the panel leaves.** Its height depends on the window, never on its content, so the zodiac never moves. It keeps 6.5rem as a minimum, snaps to whole lines, and scrolls only when its content truly overflows.
- **The zodiac goes back to body size.** Decan cells show the level only (`♄ 33`); the cost is in the Inspector. Rectified sign cells drop `×1.5`; the mark and the Inspector carry it. All three decan columns fit at 848 wide.
- **Buying a sign or decan:** a click buys, and shift-click buys as many as honey allows, as now. Hover or keyboard focus previews it in the Inspector, as now. The sign and decan readout gains a `Buy · <cost>` button. On touch, the first tap selects and the second, or the button, buys.

### The Heart readout

- **Heart and honey/s lead, once.** The breakdown no longer repeats honey/s as its last line.
- **Groups under small-caps heads:** Sources, Routes, Along, Lost, At Heart, Paths, with a hairline between them.
- **Routes is a table** (`<table>`): one row per planet that reaches a route, with columns for signs, decans, rectified, Dignity and the routes reached. A decan factor reaching fewer routes than its planet carries its own count. Planets that reach no route fold into one dim line.
- **Lost lists only the rows that are present** (Tide, Stranded, Drain, Diverted, into the Stone).
- **Element bonuses are written as factors** (`🜂 ×21.7`), like every other factor.
- **Paths are their Hebrew letters,** each a button that opens that path's readout, which already holds its effect sentence.
- **No doubled spaces** (`Honey  6.85e6  ·`).
- Albedo's Heart fits in about 12 lines and Citrinitas's in about 17, with no scroll at either target viewport.

### The royal jelly readout

- **The head line:** jelly held and paid in all.
- **The Queen row is a grid** of item, level and effect, bought items only.
- **Standing in this hive** loses the lines that repeat the Queen row. Dignity takes one line for every planet that has it.
- **Next jelly:** `Next jelly · at N hive honey, or one more conquest`, or `Next jelly · one more conquest` when nothing is conquered yet.
- At most about 10 lines.

### Smaller fixes

- The report banner no longer covers the path letters by the map.
- The layout tests gain 848×1068, 720×900 and 960×1000.

## Improvise within

- The toolbar's icons, if any, and its exact placement along the map's lower edge.
- The Heart table's column heads and widths, within the type scale and the Tabular Rule.
- How the swarm's next-jelly fill is drawn, in the outline grammar.

## Not doing

- No sheet over the map for the Heart.
- No tooltips; the Inspector stays the one place to inspect.
- No change to how honey is computed. The readouts stay pure functions of the state.

## Delivery

One parent issue, then seven tickets:

1. **☉'s practice:** engine, habit creation, planet row and Inspector, Grimoire, pace re-derivation.
2. **The hive always has a target:** engine, `Clear target` removed, Grimoire and Inspector copy, pace check.
3. **A click inspects a glyph:** click, double-click, second tap.
4. **The ledger:** spacing, the short jelly Goal, the next-jelly fill.
5. **The map-edge toolbar:** tithe, auto-buy, auto-swarm.
6. **The side column:** the flexed Inspector, the zodiac at body size with level-only decans, the Buy button and touch taps, the banner, the layout matrix.
7. **The Heart and royal jelly readouts:** the grouped Heart with its Routes table, the jelly grid and its Next jelly line.

Tickets 1 to 5 and 7 can start at once. Ticket 6 needs ticket 5. Tickets 6 and 7 both touch the Inspector, so merge 6 first.

Pacing changes only in tickets 1 and 2.
