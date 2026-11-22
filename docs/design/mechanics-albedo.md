# Albedo mechanics

The second arc, built by spec 06 (`docs/spec/06-albedo.md`, issue #60). Every improvised number and effect of Albedo is recorded here; `mechanics-nigredo.md` still holds everything Albedo leaves as it was. All numbers can be tuned through the pace runner.

## Second varieties

- In Albedo (`swarms ≥ 1`), a planet at its first variety level (`TUNING.varietyLevels[0]`, level 3) or above has its second variety available (`availableVarieties`).
- The variety comes **alongside** the level's +1 allowance, never instead of it. A planet's allowance is shared by its varieties: placing either draws from the same count, so no placed glyph is ever orphaned (ADR 0002). Levels 7 and 12 still grant +1 allowance until spec 07 adds their varieties.
- The drag source shows one readout per available variety, each counting the planet's shared allowance (`☿ Thoth · 1 of 4 placed`). Placing a variety that is not available is refused.
- Each second variety's Grimoire entry appears when it is granted.

| Planet | Variety | Principle | Tint | Effect |
|---|---|---|---|---|
| ☉ | Helios | Sulphur | raw | A source whose qi shines in a straight line across empty cells |
| ☿ | Thoth | Mercury | Air | Conducts in a straight line across one empty cell |
| ♀ | Ishtar | Mercury | Water | Diverts into the target from up to 2 cells away |

### Thoth (☿)

- A Thoth glyph links to the cell two steps away along any of the six directions when the cell between is **free**: open, empty and within the arc's radius. A qliphah, an occupied cell, the Heart or an unmapped cell cannot be jumped, and only one cell is ever jumped.
- The link runs both ways (Thoth may be either end) and is one step long: the jumped cell counts as distance 0. It is not on the route, so it has no drain and diverts nothing.
- Routing and path reach step by the same rule (`src/engine/reach.ts`), so a chain joined across the gap counts as one component for paths.
- Among equal routes, adjacent steps are tried before jumps, each in E, NE, NW, W, SW, SE order.
- Thoth is otherwise Hermes: Mercury passes qi without loss.
- Inspector line: `Conducts across one empty cell in a straight line`.

### Helios (☉)

- A Helios glyph links along each of the six directions to the first cell past a straight run of one or more **free** cells (open, empty, within the arc's radius): a glyph, a sigil or the Heart. A qliphah, an unmapped cell or the radius ends the run without a link a route can use.
- The link runs both ways (Helios may be either end) and is one step long: the cells crossed count as distance 0, are not on the route, and drain and divert nothing.
- Routing and path reach step by the same rule as Thoth (`stepsOn` in `src/engine/reach.ts`). Among equal routes, adjacent steps come before lines, each in E, NE, NW, W, SW, SE order.
- Helios is otherwise Sol: emits `TUNING.solEmission` raw qi/s, multiplies passing qi ×`TUNING.sulphur`, and Ayin boosts its emission. It takes ☉'s ruler multiplier once per route like every glyph (ADR 0004). It adds no multiplier of its own, so nothing compounds with route length.
- Inspector line: `Shines straight across empty cells to the next glyph or the Heart`.

### Ishtar (♀)

- An Ishtar glyph diverts into the target when the target is within `TUNING.ishtarReach` (2) cells of it, in any direction; every other glyph must border the target. `reachesTarget` (`src/engine/target.ts`, formerly `bordersTarget`) reads each variety's `reach`, 1 when absent.
- She diverts the same share as any glyph (`TUNING.conquest.divertShare` plus Tzaddi) of the qi leaving her, after her drain. Set two cells back she borders no qliphah, so she has no drain. The geometry is the trade: a conquest fed from behind the frontier.
- Targetability is unchanged: the target must still border the hive.
- Ishtar is otherwise a ♀ conductor: Mercury passes qi without loss, and she tints Water (♀'s other native element; Aphrodite tints Earth). She does not pull sources.
- The reach is a fixed layout distance, never scaled by a level (ADR 0004).
- Inspector line: `Diverts into a target up to 2 cells away`.

## Swarm and royal jelly

- **Availability** (`canSwarm`): ☿ and ♀ unsealed, in tending, with no honesty report owed. The `Swarm · N jelly` button stands beside the Goal only while it holds; the confirmation lists *Resets* and *Keeps* and the jelly to be gained, and only its `Swarm` dispatches `swarm { at }`.
- **Resets and Keeps** are one engine table, `SWARM` (`src/engine/swarm.ts`). Each line is a label in the words of `progression-map.md` and the part of the state it names; the confirmation renders the labels and the swarm tests check the action against the selectors.
  - Resets: Honey, Tide, Placement, Conquests, except sanctums, Zodiac purchases, Sigil allowance.
  - Keeps: Planet levels, Attunements, Lifetime flow time, Unsealed planets, Royal jelly. The Queen row adds its purchases here.
  - Also cleared, not listed: hive honey, absorbed qi, the target and the shown report. Also kept, not listed: habits' intentions, the history (the swarm is appended), the Grimoire, a banked breather and the last habit.
- **The banked breather is kept.** It was banked by real flow time, and the lists name neither way; resetting it would take away something a real session earned.
- **The next seed** is `nextSeed(seed, swarms)`: mulberry32 seeded by `seed XOR (swarms × 0x9e3779b9)`, its first draw as a 32-bit integer. The new hive is `generateHive(nextSeed, swarms, unsealed)`, so a run is reproducible from its first seed, and resistance scales by `swarmFactor^swarms` as before.
- **Royal jelly** = `floor((conquests + 5 × sanctums) × (1 + log10(hive honey) / 10))`; the weights and divisor are `TUNING.jelly`. `log10` of hive honey below 1 counts as 0. A hair (10⁻⁹) is added before rounding down, so a whole product the float arithmetic misses by an ulp still counts.
  - *Conquests* is `hive.conquered.length` (the starting kit's cells will be left out when the Queen row adds them).
  - *Sanctums* are the conquered cells that are a sanctum's cell. **`hive.sanctums`** records, for each planet the generator placed, its cell, whether or not the planet was already unsealed. So an already-unsealed planet's cell, an ordinary qliphah at its ring's resistance, still counts as a sanctum, and a sanctum conquered this hive still counts once it is open.
  - *Hive honey* is **`hiveHoney`** on state: honey made since the hive was founded, in visible flow, breathers (released Tide included) and hidden flow once answered Working. Spending never lowers it; a swarm resets it. Every honey-making site goes through one `earn` helper.
- **The history** gains a `swarm` entry: `{ kind: 'swarm', at, jelly, swarms }`. The Almanac lists it as `Swarm · — · +N jelly`; it credits no time to any habit.
- **Disclosure** gains `swarm` (once ☿ and ♀ are unsealed) and `jelly` (the `Royal jelly · N` readout beside honey, from the first swarm on). A fresh state still discloses seven things. The Queen row's `queen` is its own ticket's.
- **Grimoire**: `Swarm` appears once ☿ and ♀ are unsealed, `Royal jelly` at the first swarm.
