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

### Thoth (☿)

- A Thoth glyph links to the cell two steps away along any of the six directions when the cell between is **free**: open, empty and within the arc's radius. A qliphah, an occupied cell, the Heart or an unmapped cell cannot be jumped, and only one cell is ever jumped.
- The link runs both ways (Thoth may be either end) and is one step long: the jumped cell counts as distance 0. It is not on the route, so it has no drain and diverts nothing.
- Routing and path reach step by the same rule (`src/engine/reach.ts`), so a chain joined across the gap counts as one component for paths.
- Among equal routes, adjacent steps are tried before jumps, each in E, NE, NW, W, SW, SE order.
- Thoth is otherwise Hermes: Mercury passes qi without loss.
- Inspector line: `Conducts across one empty cell in a straight line`.
