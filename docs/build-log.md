# Build log

## 01: Foundation

**Built**: the Vite + TS + Vitest + Preact project; `src/engine/num.ts` over break_eternity.js with `fmt` (ADR-0003); a pure engine (`initialState`, `apply`, `advance(state, seconds, mode)`) with placeholder production rates; trust accounting (visible flow and breathers are trusted, hidden flow is provisional until the honesty report); a clock-owning host with Begin flow / End flow; a versioned save store with autosave, export and import; the pace runner (`src/pace/`, `npm run pace -- --hours N`) and a stale-tab guard (monotonic `revision`; a stale tab shows `Newer save in another tab · Reload`).

**Improvised**:
- The pace runner's breather is a placeholder 10 minutes, so each cycle credits exactly 1 hour (50 min flow + 10 min breather). Spec 03 sets the real breather.
- The baseline tending strategy (buy cheapest, place all allowance, target nearest qliphah) is registered as three no-op moves until the chunks that build what they act on.
- The only milestone is a placeholder, `First flow session`, with no target. Later chunks register theirs in `src/pace/registry.ts`.
- Gaps are measured from 0h and up to the end of the run as well as between milestones, so a flat tail is flagged too.
- `GameState` carries its `clock` (the last clock event). A reopened tab brings the loaded state up to now with `advanceTo`, so the gap since the save passes by the presence it was saved with: saved on hiding, it is provisional. Saves are version 2; a version-1 save migrates, taking its clock from `savedAt`.
- An import keeps credited time at the higher of the current and imported values.
- Begin flow is ignored while an honesty report is owed (the UI already hides it); End flow adds to an owed report rather than replacing it.

**Pace runner reported** (default span, 15 credited hours, under a second):

```
Pace · 15 cycles · 15.0h credited · honey 63 000

Milestones (milestone · credited hours · target)
  First flow session (placeholder) · 0.8h · target —

FLAG: 14.2h with no new milestone (First flow session (placeholder) 0.8h → end of run 15.0h)
```

The flag is expected: chunk 01 has no progression to reach.

## 02: Hive

**Built (#10, opening hive on screen)**: axial hex geometry in `src/engine/hive.ts`, re-exported from the engine (neighbours in the order E, NE, NW, W, SW, SE; ring; cells within a radius; `keyOf` cell keys). `GameState` gains `hive` (a `CellState` for each of the 91 cells, `contents` of occupied open cells, the arc's `maxRadius`, and the `allowance` per planet and per sigil kind) and a `tide` store at zero. `initialState()` builds the opening hive. The UI draws it as an SVG of flat-top hexes (`HiveMap`) with an allowance readout (`☉ Sol · 0 of 1 placed`). Saves are version 3.

**Improvised**:
- **A lies E of the Heart.** A is axial (1, 0) and B is (2, 0), one and two steps along `DIRECTIONS[0]` (E). The direction names follow the conventional axial labelling. On the flat-top drawing, axial E sits down and to the right of the Heart.
- The Heart is stored as a cell of kind `heart`, so `hive.cells` covers all 91 cells. A sealed cell carries `sanctum: Planet | null`, and an empty open cell has no entry in `contents`.
- Planets are named in code by their planet names (`Sun`, `Moon`, …), with symbols in `PLANET_SYMBOL`. `VARIETIES` lists each planet's varieties by name only. The principle, tint and rate numbers are left to the placement and routing ticket.
- The opening `maxRadius` is 2, Nigredo's max hive radius in `progression-map.md`. The renderer draws every cell beyond `maxRadius` as unmapped, whatever its stored state.
- Qliphoth are drawn dashed (broken) at 40% opacity (dim), each with a point-down triangle (inverted). Unmapped cells are an outline at 8% opacity. A test checks that the hive's CSS rules use only `--gold` and `--ground`, and that the SVG markup carries no colour of its own.
- Cells carry an `aria-label` (`Heart`, `Open cell`, `Qliphah`, `Unmapped`) rather than an SVG `<title>`, which browsers would show as a hover tooltip.
- The copy test now also reads the fixed text of template literals.
- A v2 save migrates by adding the opening hive and zero Tide. Production is still the foundation's placeholder rate until routing lands.
