# Albedo mechanics

The second arc, built by spec 06 (`docs/spec/06-albedo.md`, issue #60). Every improvised number and effect of Albedo is recorded here; `mechanics-nigredo.md` still holds everything Albedo leaves as it was. All numbers can be tuned through the pace runner.

## Second varieties

- In Albedo (`swarms ≥ 1`), a planet at its first variety level (`TUNING.varietyLevels[0]`, level 3) or above has its second variety available (`availableVarieties`).
- The variety comes **alongside** the level's +1 allowance, never instead of it. A planet's allowance is shared by its varieties: placing either draws from the same count, so no placed glyph is ever orphaned (ADR 0002). Levels 7 and 12 still grant +1 allowance until spec 07 adds their varieties.
- The drag source shows one readout per available variety, each counting the planet's shared allowance (`☿ Thoth · 1 of 4 placed`). Placing a variety that is not available is refused.
- Each second variety's Grimoire entry appears when it is granted.

| Planet | Variety | Principle | Tint | Effect |
|---|---|---|---|---|
| ☿ | Thoth | Mercury | Air | Conducts in a straight line across one empty cell |
| ☽ | Selene | Salt | Water | Fixes 30% (`TUNING.salt`) of each route beside it into Tide; no drain beside it in a breather |

### Thoth (☿)

- A Thoth glyph links to the cell two steps away along any of the six directions when the cell between is **free**: open, empty and within the arc's radius. A qliphah, an occupied cell, the Heart or an unmapped cell cannot be jumped, and only one cell is ever jumped.
- The link runs both ways (Thoth may be either end) and is one step long: the jumped cell counts as distance 0. It is not on the route, so it has no drain and diverts nothing.
- Routing and path reach step by the same rule (`src/engine/reach.ts`), so a chain joined across the gap counts as one component for paths.
- Among equal routes, adjacent steps are tried before jumps, each in E, NE, NW, W, SW, SE order.
- Thoth is otherwise Hermes: Mercury passes qi without loss.
- Inspector line: `Conducts across one empty cell in a straight line`.

### Selene (☽)

- **In flow**, Selene fixes Salt's share (`TUNING.salt`, 30%) from every route that passes an occupied cell beside her, as well as from her own route. A route beside her is fixed at the first such cell, from the qi **leaving** it (after that glyph's principle, tint and ruler multiplier, before its drain and diversion). On her own cell she fixes from the qi entering her, as Luna does.
- **Once per route walk.** A route that passes beside her and then through her is fixed once. Two Selenes beside one route each fix once. A Nun decay walk counts as a walk of its own.
- **The Heart does not count** as a cell beside her: only occupied cells (glyphs and Conduits). Otherwise a ring-1 Selene would fix from every route in the hive.
- She need not be on a route herself: a Selene with no qi through her still fixes from the routes beside her. Her `byCell` entry exists only when qi passes through her; the Tide fixed beside her is recorded on the cell it was fixed from.
- **In a breather** (the breather-only effect) she fixes nothing, and the glyphs on her cell and beside it are not drained. A glyph on the same route that is not beside her is drained as usual. In flow every glyph is drained as usual. Undrained qi also raises what a glyph beside the target diverts during a breather.
- Her tint (Water) applies only to qi passing through her; she does not tint the routes beside her.
- Inspector line: `Fixes 30% of each route beside it into Tide; no drain beside it in a breather`.
