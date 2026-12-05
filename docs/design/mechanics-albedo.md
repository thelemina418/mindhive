# Albedo mechanics

The second arc, built by spec 06 (`docs/spec/06-albedo.md`, issue #60). Every improvised number and effect of Albedo is recorded here; `mechanics-nigredo.md` still holds everything Albedo leaves as it was. All numbers can be tuned through the pace runner.

## Resistance

The current values of `TUNING.resistance.Albedo`, each × `swarmFactor`^swarms. `src/engine/tuning-docs.test.ts` checks this table against `TUNING`, so a change to either must change both. Any other resistance table in this doc records how the values were derived, and is history.

<!-- tuning:resistance -->
| Cell | Multiple | Resistance |
|---|---|---|
| Ring 1 | | 1 000 |
| Ring 2 | | 53 500 |
| Ring 3 | | 43 000 |
| ☿ sanctum | ×48/107 of ring 2 | 24 000 |
| ♀ sanctum | ×36/107 of ring 2 | 18 000 |
| ♂ sanctum | ×16 of ring 3 | 688 000 |
| ♃ sanctum | ×72 of ring 3 | 3 096 000 |
| ♄ sanctum | ×200 of ring 3 | 8 600 000 |
| Swarm factor | ×1.05 per swarm | |

## Second varieties

- In Albedo (`swarms ≥ 1`), a planet at its first variety level (`TUNING.varietyLevels[0]`, level 3) or above has its second variety available (`availableVarieties`).
- The variety comes **alongside** the level's +1 allowance, never instead of it. A planet's allowance is shared by its varieties: placing either draws from the same count, so no placed glyph is ever orphaned (ADR 0002). Levels 7 and 12 still grant +1 allowance until spec 07 adds their varieties.
- The drag source shows one readout per available variety, each counting the planet's shared allowance (`☿ Thoth · 1 of 4 placed`). Placing a variety that is not available is refused.
- Each second variety's Grimoire entry appears when it is granted.

| Planet | Variety | Principle | Tint | Effect |
|---|---|---|---|---|
| ☉ | Helios | Sulphur | raw | A source whose qi shines in a straight line across empty cells |
| ☿ | Thoth | Mercury | Air | Conducts in a straight line across one empty cell |
| ☽ | Selene | Salt | Water | Fixes 30% (`TUNING.salt`) of each route beside it into Tide; no drain beside it in a breather |
| ♀ | Ishtar | Mercury | Water | Diverts into the target from up to 2 cells away |

### Thoth (☿)

- A Thoth glyph links to the cell two steps away along any of the six directions when the cell between is **free**: open, empty and within the arc's radius. A qliphah, an occupied cell, the Heart or an unmapped cell cannot be jumped, and only one cell is ever jumped.
- The link runs both ways (Thoth may be either end) and is one step long: the jumped cell counts as distance 0. It is not on the route, so it has no drain and diverts nothing.
- A Thoth jump counts as bordering for paths (spec 15): the glyphs at its two ends touch, as if side by side. Routing steps by the same rule (`src/engine/reach.ts`).
- Among equal routes, the one past the target comes first, then the least drained, as in Nigredo (`mechanics-nigredo.md`, #186); after those, adjacent steps are tried before jumps, each in E, NE, NW, W, SW, SE order.
- Thoth is otherwise Hermes: Mercury passes qi without loss.
- Inspector line: `Conducts across one empty cell in a straight line`.

### Selene (☽)

- **In focus**, Selene fixes Salt's share (`TUNING.salt`, 30%) from every route that passes an occupied cell beside her, as well as from her own route. A route beside her is fixed at the first such cell, from the qi **leaving** it (after that glyph's principle, tint and ruler multiplier, before its drain and diversion). On her own cell she fixes from the qi entering her, as Luna does.
- **Once per route walk.** A route that passes beside her and then through her is fixed once. Two Selenes beside one route each fix once. A Nun decay walk counts as a walk of its own.
- **The Heart does not count** as a cell beside her: only occupied cells (glyphs and Conduits). Otherwise a ring-1 Selene would fix from every route in the hive.
- She need not be on a route herself: a Selene with no qi through her still fixes from the routes beside her. Her `byCell` entry exists only when qi passes through her; the Tide fixed beside her is recorded on the cell it was fixed from.
- **In a breather** (the breather-only effect) she fixes nothing, and the glyphs on her cell and beside it are not drained. A glyph on the same route that is not beside her is drained as usual. In focus every glyph is drained as usual. Undrained qi also raises what a glyph beside the target diverts during a breather.
- Her tint (Water) applies only to qi passing through her; she does not tint the routes beside her.
- Inspector line: `Fixes 30% of each route beside it into Tide; no drain beside it in a breather`.

### Helios (☉)

- A Helios glyph links along each of the six directions to the first cell past a straight run of one or more **free** cells (open, empty, within the arc's radius): a glyph, a sigil or the Heart. A qliphah, an unmapped cell or the radius ends the run without a link a route can use.
- The link runs both ways (Helios may be either end) and is one step long: the cells crossed count as distance 0, are not on the route, and drain and divert nothing.
- Routing and path reach step by the same rule as Thoth (`stepsOn` in `src/engine/reach.ts`). Among equal routes, the one past the target comes first, then the least drained (#186); after those, adjacent steps come before lines, each in E, NE, NW, W, SW, SE order.
- Helios is otherwise Sol: emits `TUNING.solEmission` raw qi/s, multiplies passing qi ×`TUNING.sulphur`, and Ayin boosts its emission. It takes ☉'s ruler multiplier once per route like every glyph (ADR 0004). It adds no multiplier of its own, so nothing compounds with route length.
- Inspector line: `Shines straight across empty cells to the next glyph or the Heart`.

### Ishtar (♀)

- An Ishtar glyph diverts into the target when the target is within `TUNING.ishtarReach` (2) cells of it, in any direction; every other glyph must border the target. `reachesTarget` (`src/engine/target.ts`, formerly `bordersTarget`) reads each variety's `reach`, 1 when absent.
- She diverts the same share as any glyph (the tithe's share, `TUNING.tithe`, plus Tzaddi) of the qi leaving her, after her drain. Set two cells back she borders no qliphah, so she has no drain. The geometry is the trade: a conquest fed from behind the frontier.
- Targetability is unchanged: the target must still border the hive.
- Ishtar is otherwise a ♀ conductor: Mercury passes qi without loss, and she tints Water (♀'s other native element; Aphrodite tints Earth). She does not pull sources.
- The reach is a fixed layout distance, never scaled by a level (ADR 0004).
- Inspector line: `Diverts into a target up to 2 cells away`.

## Swarm and royal jelly

- **Availability** (`canSwarm`): ☿ and ♀ unsealed, in tending, with no honesty report owed. The `Swarm · N jelly` button stands beside the Goal only while it holds; the confirmation lists *Resets* and *Keeps* and the jelly to be gained, and only its `Swarm` dispatches `swarm { at }`.
- **Resets and Keeps** are one engine table, `SWARM` (`src/engine/swarm.ts`). Each line is a label in the words of `progression-map.md` and the part of the state it names; the confirmation renders the labels and the swarm tests check the action against the selectors.
  - Resets: Honey, Tide, Placement, Conquests, except sanctums, Zodiac purchases. (The Conduit ☿ grants is kept for good, spec 13.)
  - Keeps: Planet levels, Attunements, Lifetime focus time, Unsealed planets, Royal jelly, Queen row purchases.
  - Also cleared, not listed: hive honey, absorbed qi, the target and the shown report. Also kept, not listed: habits' intentions, the history (the swarm is appended), the Grimoire, a banked breather and the last habit.
- **The banked breather is kept.** It was banked by real focus time, and the lists name neither way; resetting it would take away something a real session earned.
- **The next seed** is `nextSeed(seed, swarms)`: mulberry32 seeded by `seed XOR (swarms × 0x9e3779b9)`, its first draw as a 32-bit integer. The new hive is `generateHive(nextSeed, swarms, unsealed)`, so a run is reproducible from its first seed, and resistance scales by `swarmFactor^swarms` as before.
- **Royal jelly** = `floor((conquests + 5 × sanctums) × (1 + log10(hive honey) / 10))`; the weights and divisor are `TUNING.jelly`. `log10` of hive honey below 1 counts as 0. A hair (10⁻⁹) is added before rounding down, so a whole product the float arithmetic misses by an ulp still counts.
  - *Conquests* is `hive.conquered.length`. The starting kit's cells are opened by the swarm but never entered in `hive.conquered`, so they count toward neither conquests nor jelly.
  - *Sanctums* are the conquered cells that are a sanctum's cell. **`hive.sanctums`** records, for each planet the generator placed, its cell, whether or not the planet was already unsealed. So an already-unsealed planet's cell, an ordinary qliphah at its ring's resistance, still counts as a sanctum, and a sanctum conquered this hive still counts once it is open.
  - *Hive honey* is **`hiveHoney`** on state: honey made since the hive was founded, in visible focus, breathers (released Tide included) and hidden focus once answered Working. Spending never lowers it; a swarm resets it. Every honey-making site goes through one `earn` helper.
- **The history** gains a `swarm` entry: `{ kind: 'swarm', at, jelly, swarms }`. The Almanac lists it as `Swarm · — · +N jelly`; it credits no time to any habit.
- **Disclosure** gains `swarm` (once ☿ and ♀ are unsealed) and `jelly` (the `Royal jelly · N` readout beside honey, from the first swarm on). A fresh state still discloses seven things. `queen` (the Queen row) joins from the first swarm on (#64).
- **Grimoire**: `Swarm` appears once ☿ and ♀ are unsealed, `Royal jelly` at the first swarm.

## The Queen row

Five permanent items bought with royal jelly (`buyQueen { item, max, at }`, mirroring `buySign`: tending only, no honesty owed, refused on an unaffordable or capped item, spends exactly the cost; `max` buys as many as jelly covers, paid one level at a time). Each level costs `base × growth^level` jelly (`TUNING.queen`). Queries: `queenCost` (null at the cap), `queenMaxBuy`, `queenEffect`.

| Item | Effect at level L | Base | Growth | Cap | When it acts |
|---|---|---|---|---|---|
| Starting honey | the new hive opens with `100 × L²` honey | 5 | ×1.6 | none | at each swarm |
| Honey multiplier | honey at the Heart ×`(1 + 0.25 × L)` | 2 | ×1.3 | none | at once (`hiveRates`) |
| Conquest multiplier | diverted qi counts ×`(1 + 4 × L)` against resistance | 2 | ×1.3 | none | at once (`hiveRates`) |
| Conduit | +L permanent Conduit allowance | 8 | ×2 | 3 | at each founding |
| Starting kit | L ring-1 cells open as conquered | 5 | ×1.8 | 5 | at each swarm |

- **The multiplier** applies in `honeyOf`, only to qi arriving at the Heart, beside its element level's worth (ADR 0001); the Tide rate and diversion are untouched. Tide released in a breather arrives at the Heart, so it takes the multiplier beside the 🜄 level's worth (`breathe`). `hiveRates` is cached per hive, element-levels object and Queen object, so a purchase misses and an unchanged state hits.
- **The conquest multiplier** (#75, `queenConquest`) is a counting factor like Ares' and Teth's: it multiplies what a glyph beside the target diverts, for every target, and the route loses only the qi itself, so honey, Tide and `forgone` are unchanged (ADR 0001). It is linear in its level (ADR 0004). It is the one Queen item that raises conquest across hives, which #73 found missing.
- **Conduit**: bought in the bivouac (ADR 0010); founding sets the new hive's Conduit allowance to L, plus the one ☿ grants for good once unsealed (spec 13, *The Conduit stays*). The ☿ sanctum is conquered once, and from then every hive has its Conduit.
- **Starting kit cells** are the first L ring-1 cells in `DIRECTIONS` order, skipping the opening cell A (and any sanctum cell), opened empty by the swarm. They are not entered in `hive.conquered`, so they count toward neither conquests nor jelly. The Goal's `Conquer the shell beside the Heart` counts any open ring-1 cell but A, so a kit cell satisfies it.
- **Cap 5, not 6** (improvised): ring 1 has six cells, but the opening cell A is always open, so five kit cells open the whole ring.
- **UI**: `QueenRow` in tending once disclosed (`queen`, from `swarms ≥ 1`), after the zodiac row, gold and ground only. Readout `Starting kit · 2 · 17` (level, next cost rounded up); an item at its cap reads `Starting kit · 5`, drawn owned. Click buys one, shift-click max. The Inspector shows the readout and one effect line: `each new hive opens with 400 honey`, `honey at the Heart ×1.5`, `diverted qi counts ×9 against resistance`, `+1 Conduit in every hive`, `2 ring-1 cells open in each new hive`.
- **Grimoire**: `Queen row` appears at the first swarm.
- **Save**: still v15. The v14 migration adds `queen: {}`; the shape check holds Queen levels to known items, whole, non-negative and within caps, and each history entry to its kind's fields: a swarm entry's `at` a number, `jelly` a `Num` and `swarms` a whole number, a session's and a breather's as their types say.

## Vows

Spec 17 (#194). The framework is `src/engine/vows.ts`; each vow is its own module, `vow-<name>.ts`, listed once in `VOWS`. Vocabulary: GLOSSARY's **Vow** and **Fulfilled**.

- **State** (`state.vows`, `vow-state.ts`): `taken` (binding the hive, in the order taken), `fulfilled` (for good, in the order fulfilled) and `rewards` (the fulfilled vows whose rewards act in this hive). Kept by every swarm; save v30, whose migration gives an older save none of each.
- **Taking and setting aside**: `setVow { vow, taken, at }`, in the bivouac only (`vowSettable`); taking one already taken or setting aside one not taken is refused. Auto-swarm founds through the same `found`, so vows stay taken across its swarms too.
- **Royal jelly**: each vow multiplies the jelly sum by `TUNING.vows[id].jelly`; stacked vows multiply (`vowJelly`), applied to the weight before the honey term, so `jellyGain`, `jellyProgress` and `nextJellyHoney` all read it.

| Vow | Jelly | Hardship | Fulfilled reward |
|---|---|---|---|
| Regrowth | ×2 | every qliphah regrows a share of its resistance while the hive produces | qi beyond a resistance carries into the next target |
| Hardening | ×1.75 | each conquest hardens the qliphoth bordering it | each conquest weakens the qliphoth bordering it |
| Wards | ×1.75 | one qliphah per ring takes diverted qi only from two glyphs at once | +1 permanent Conduit |
| Weight | ×1.5 | every resistance ×2 | diverted qi counts ×1.5 against every target |

- **Weight** (#198, `vow-weight.ts`; `TUNING.vows.Weight`): its `founded` hook multiplies every qliphah's resistance by `resistance` (×2), in the hive founded and in the bivouac's preview. Fulfilled, `weightConquest` gives `conquest` (×1.5), which the router multiplies into every target's `counts` beside the Queen row's conquest multiplier (`hiveRates` reads `state.vows.rewards`, and keys its cache by the factor); honey and Tide are untouched. The reward lives in the router, not a hook, as no hook reaches conquest.

- **Disclosure**: the Grimoire's `Vows` appears the first time a founded hive has conquered every cell it maps (`everyCellConquered`: no qliphah on a mapped cell, `isMapped`), and `disclosure` gains `vows` with it. The vow row then stands under the Queen row in the bivouac, and the swarm confirmation lists *Vows taken and fulfilled* among what it keeps.
- **Fulfilled**: whenever the hive has conquered every cell it maps, each vow taken and not yet fulfilled is fulfilled (`fulfil`, in the engine's `settle` after every action and clock step). The Grimoire's `Fulfilled` appears with the first. Each vow is fulfilled once ever. Its reward acts from the next hive founded: `found` sets `rewards` to `fulfilled`, and stays whether the vow is taken or not.
- **Hooks** (`VowHooks`): each vow gives its hardship (`effect`) and its reward (`fulfilled`) as hooks. `founded` runs on the hive founding deploys and the bivouac draws (`foundedHive`), after the Queen row furnished it; `conquered` runs in `conquer` after the fall, before the hive targets afresh; `actsOn` says whether the hardship acts on a qliphah, for its Inspector line (every qliphah when absent).
- **UI**: `VowRow` in the bivouac, each vow a toggle reading `Weight · ×1.5`, pressed while taken, ` · fulfilled` once it is. A click selects it in the Inspector (`inspectVow`: its multiplier, hardship, whether fulfilled, and reward) and takes it or sets it aside. A qliphah's resistance line ends ` · bound by Regrowth, Weight` with the vows acting on it.
- **Wards** (#197, `vow-wards.ts`): its `founded` hook wards one qliphah in each ring out to the radius, an ordinary one (no sanctum or shell) picked from the ring's sealed cells (`cellsWithin` order) by the hive's seed; a ring with none has no ward. The ward is a flag on the sealed cell (`ward`), so it survives saves and every other vow's edits, and the map draws it as an unbroken inner hex. The router (`compute` in `routing.ts`) counts the glyphs diverting into the target; a warded target with fewer than `TUNING.vows.Wards.glyphs` (2) takes nothing, and the hive's rates are those with no target (the qi flows on to the Heart, nothing forgone). So auto-targeting, which needs qi diverted, passes it by. `actsOn` names Wards on the warded only. Its reward is counted by `conduitAllowance` from `rewards` (`TUNING.vows.Wards.conduit`, 1), so `withConduit` keeps it at founding and at every conquest; its `fulfilled` hooks stay empty.
- **Regrowth** (#195, `vow-regrowth.ts`): bound by it, every qliphah regrows `TUNING.vows.Regrowth.share` (0.1) of its resistance per hour the hive produces, targeted or not: its absorbed qi falls by `regrowing` qi/s, never below none (never past its full resistance). It regrows in visible focus and in breathers, at that rate whatever the breather's speed; never in tending or while paused. Hidden focus regrows when its held time is applied (answered Working, or a short stretch closing), before the held diversion is absorbed, and the hold's cap rises by what the target regrows over the held time; answered Not working, nothing regrows. The target falls at its net rate (diverted − regrowing), so `advance` conquers it at `left / net`; when the hive diverts no more than it regrows, the target is a wall and loses what it held. The Inspector's target line reads `Diverting 1.2k qi/s · −300/s regrowing · −… honey/s`, and any other qliphah holding qi `Regrowing 300 qi/s`.
- **Regrowth fulfilled**: qi beyond a resistance carries into the next target. Visible time is continuous, so the qi after a conquest already flows to the next target; what carries is the held diversion of hidden focus: `absorb` passes the qi beyond the target's resistance to the target chosen next (which it may conquer too), and the hold is not capped at the target's resistance.
- **Not pace-moving**: the plain player takes no vow (ADR 0005).

### Hardening

Spec 17 (#196), `src/engine/vow-hardening.ts`, through the `conquered` hook (after the fall and Mem's share, before the hive targets afresh).

- **Hardship**: each conquest multiplies the resistance of every mapped qliphah bordering the fallen cell, sanctums included, by `TUNING.vows.Hardening.harden` (×1.2). It compounds: a qliphah beside three conquests is ×1.728, so the order of conquest matters. Qi it has already absorbed is kept.
- **Fulfilled reward**, the inverse: the factor is `weaken` (×0.9). Qi a weakened qliphah holds is capped at its new resistance. Taken and rewarding at once, both act: ×1.08.
- The changed resistance is the cell's own, so the map, the Inspector's resistance line and auto-targeting's least-resistance pick all read it.

## Automated targeting

- **When**: a conquest completes, in every arc (spec 11, #89; it was Albedo onward before). It is applied inside `conquer`, so it covers every conquest: during `advance` in visible focus and breathers, and when an honesty report is answered Working. Since spec 16 it also runs whenever the hive has no target: after each placement or move in tending (`layout` in `engine.ts`) and as focus or a breather begins. The engine applies `autoTargeted`, which returns the routed hive, so its rates stay cached.
- **The rule** is one pure query, `nextAutoTarget(state)` (`src/engine/conquest.ts`): of the qliphoth the hive may target (`isTargetable`), those some bordering glyph would divert qi into, the one with the least resistance left (resistance − absorbed). Ties go by `cellsWithin` order (ring, then q, then r). With none, the target stays empty.
- **"Would divert into"** is read from the router: the cell's focus diversion, were it the target, is above zero. So element locks are honoured through the tint qi leaves each bordering glyph with, a stranded glyph or one fully drained counts for nothing, and a qliphah beside no glyph is skipped. Focus, not a breather, is the mode asked; the two divert into the same cells.
- **The pick continues the step**: `advance` runs the rest of a step after a conquest with the new layout, so the picked qliphah starts absorbing at once, and a step long enough can conquer it too.
- **Overrides**: `target` works in tending as before; there is no `clearTarget` (spec 16). The hive picks whenever it has no target: after a conquest, after a placement or move in tending, and as focus or a breather begins. A target the player chose stays until it is conquered or replaced.
- **Hidden focus** never conquers mid-gap (held diversion is capped at the target's remaining resistance), so the pick happens only when the report is answered Working and conquers; Not working drops the diversion and leaves the old target.
- **The spec's `nextAutoTarget(hive, state)`** is `nextAutoTarget(state)`: it reads `hive`, `zodiac` and `absorbed` from the one argument, as `hiveRates` does.

## Radius 3 and ♂

- **Radius**: Albedo hives map rings 1–3; ring 4 and beyond are unmapped (`arcRules('Albedo').radius`). Existing Nigredo hives keep radius 2 until they swarm.
- **Sanctum cells**: the generator places each sanctum whose ring is within the arc's radius, in a fixed order: ☿ (ring 2, edge, two inward neighbours), ♀ (ring 2, corner, one), ♂ (ring 3, edge, two ring-2 neighbours). Like ☿ and ♀, ♂ is never on or beside an opening cell or beside another sanctum, and its cell is recorded in `hive.sanctums` whether or not ♂ is already unsealed. Because ♂ is drawn after ☿ and ♀, a Nigredo hive draws exactly as before.
- **Resistance**: `TUNING.resistance.Albedo` is rings `[1 000, 53 500, 43 000]` with ♂ at ×16 and ♃ at ×72 of ring 3 (re-derived by #186's pace fixes; #186 had ring 2 56 000, ring 3 41 500, ♂ ×17, ♃ ×79; by #136, ring 2 above ring 3: see Albedo's resistance table; #136 had ring 2 48 000, ring 3 32 000, ♂ ×25, ♃ ×60; #135 had ♂ ×20; #133 ring 2 18 000, ring 3 35 000, ♂ ×16, ♃ ×80; #89 ring 3 45 000, ♂ ×30; #75 ring 3 40 000, ♂ ×45, ♃ ×60), × `swarmFactor^swarms` (1.05). Derived in #75 (below, Albedo's resistance table).
- **Lock elements**: `lockElements(arc, unsealed)` (`src/engine/arc.ts`) is the arc's own list plus the tint each unsealed planet adds. Only ♂ adds one, Fire. It is read when a hive is generated, so Fire locks appear only in hives founded after ♂ is unsealed, in every ring from `lockFromRing` (ring 2) outward, ring 3 included. Sanctums are never locked.
- **Unsealing ♂** goes through the existing sanctum rules: allowance 1, attunement, and its signs ♈ and ♏ open. Their base costs are `Aries 60 000` and `Scorpio 90 000` (Taurus's and Libra's ×10, priced for a planet that arrives in the second or third hive; provisional with ring 3).

| Planet | Variety | Principle | Tint | Effect |
|---|---|---|---|---|
| ♂ | Ares | Sulphur | Fire | Qi it diverts counts ×2 against resistance |

### Ares (♂)

- Ares passes the qi entering it on unchanged and tints it Fire. Its Sulphur acts only on conquest: the qi it diverts into the target counts ×`TUNING.ares` (2) against resistance (`VarietyInfo.conquest`).
- The route loses only the qi itself: what flows on, and so honey and `forgone`, is the same as for any glyph diverting the same share (ADR 0001, ADR 0004: it never compounds into honey). `hiveRates().diversion` and the Inspector's diverted rate show the counted (doubled) qi.
- The doubling applies once, at the Ares glyph's own diversion, with Tzaddi and Peh as for any glyph.
- Ares is the only glyph that tints Fire (Helios is raw), so it is the glyph that can conquer a Fire-locked qliphah.
- Inspector line: `Qi it diverts counts ×2 against resistance`.
- **Grimoire**: `Mars` appears once a hive has a ♂ sanctum (`hive.sanctums.Mars`), i.e. in the first Albedo hive; `Ares` once ♂ is unsealed.
- **Pace runner**: the `♂ unsealed` milestone, target 15–60h, recorded with the hive it fell in (`inHive`; the report prints `· hive N`, the first hive being 1). The players swarm from #63, but under the provisional table neither reaches ♂ in 60h on seeds 1, 4, 5, 7 or 42.

## ♃

- **Sanctum cell**: ♃ is drawn after ♂, on a ring-3 corner cell bordering one ring-2 cell (as ♀ in ring 2), never on or beside an opening cell or beside another sanctum, and recorded in `hive.sanctums` whether or not ♃ is already unsealed. Nigredo hives and ♂'s cell draw as before; an Albedo hive's locks, drawn after the sanctums, change.
- **Resistance**: ♃'s multiple in `TUNING.resistance.Albedo` is ×60 of ring 3 (**Resistance** above), derived by #75 and re-derived since (Albedo's resistance table). It began provisional at 1, the ♀ multiple, since both sit on corners a single glyph can divert into, and #73 could not derive it (below).
- **Unsealing ♃** goes through the existing sanctum rules: allowance 1, attunement, and its signs ♐ and ♓ open, at base costs `Sagittarius 120 000` and `Pisces 180 000` (♈'s and ♏'s ×2, provisional). ♑ and ♒ stay without a cost (spec 07). ♃ adds no lock element: Air is already in every arc's list.

| Planet | Variety | Principle | Tint | Effect |
|---|---|---|---|---|
| ♃ | Zeus | Sulphur | Air | Each route through or beside him: qi ×1.5 |

### Zeus (♃)

- Zeus passes the qi entering him on unchanged and tints it Air. His Sulphur acts on the routes around him: a walk takes `TUNING.zeus` (1.5) at the first glyph on it that is a Zeus or borders one (`VarietyInfo.amplifies`), after that glyph's ruler multiplier, and never again on that walk, however many Zeuses or glyphs beside them it passes (ADR 0004).
- **"Beside Zeus" includes Zeus himself**: a route through a Zeus takes the factor even when no other glyph on it borders him (a Thoth or Helios link into him, or Zeus beside the Heart). The spec says "a glyph beside Zeus"; reading it to exclude Zeus would make a route through him sometimes miss his own factor.
- It is a geometry factor: read from the layout alone, never from a sign or planet level. ♃'s ruler multiplier (♐ ♓) applies separately, only to routes that pass a Zeus glyph.
- The factor multiplies the qi travelling on, so everything downstream of it scales: diversion, Tide fixed by a later Luna, honey. Qi already fixed or diverted before it does not.
- A Nun decay stretch is its own walk and can take the factor once more, as it takes ruler multipliers afresh.
- Inspector line: `Each route through or beside him: qi ×1.5`.
- **Grimoire**: `Jupiter` appears once a hive has a ♃ sanctum (`hive.sanctums.Jupiter`); `Zeus` once ♃ is unsealed.
- **Pace runner**: the `♃ unsealed` milestone, target 15–60h, recorded with its hive as ♂. Under the provisional table the default `npm run pace` reports it unreached in 60h, as ♂.

## Albedo's Goal line and the ♄ sanctum

- **Goal list** (`GOALS.Albedo`, `src/engine/goal.ts`): `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart`, `Reach the ♂ sanctum`, `Unseal ♂`, `Reach the ♃ sanctum`, `Unseal ♃`, `Swarm until 395 royal jelly has been paid in all`, `Reach the ♄ sanctum`, `Swarm`. The first two are per hive; `Unseal ♂` and `Unseal ♃` read `unsealed`, so they and their `Reach` items stay done in every later hive. `Swarm` is always done in Albedo (`swarms ≥ 1`), so it shows only once ♄'s sanctum is reached; before that, a hive with ♂ and ♃ unsealed shows the jelly Goal until the swarms have paid `TUNING.saturnJelly` (`jellyPaid`, the sum of the history's swarm entries), then `Reach the ♄ sanctum`.
- **Reached** (`sanctumReached(state, planet)`, exported for the pace runner): the planet is unsealed, or a sealed cell holding its sanctum borders an open cell or the Heart. Before #68 it also asked that the cell be targetable; for ☿, ♀, ♂ and ♃, always within the radius, the two agree.
- **The ♄ sanctum** (the spec's one framework gap; ADR 0006 records it as an arc reading). Once ♂ and ♃ are both in `unsealed` and the swarms have paid `TUNING.saturnJelly` (395; 500 at #75) royal jelly in all, the founding swarm's included (#75), a newly generated Albedo hive maps one cell of ring 4 for ♄; the rest of ring 4 stays unmapped. The current hive is never changed: the cell appears in the next hive a swarm founds.
  - **Cell**: a ring-4 edge cell (two ring-3 neighbours), drawn last in `SANCTUM_CELLS`, after ♃, never beside an opening cell or another sanctum, recorded in `hive.sanctums.Saturn`. ☿, ♀, ♂ and ♃ keep their cells; locks, drawn after the sanctums, change in those hives only.
  - **Mapped, not targetable**: `isMapped(hive, cell)` (`src/engine/arc.ts`, beside the arc's rules) is the radius plus this cell. The map draws it as a sealed sanctum with a dim ♄; the Inspector reads only `♄ sanctum · sealed`, and offers no `Target`. Targeting still requires the radius (`isTargetable`), so `target` is refused and automated targeting never picks it.
  - **Resistance**: spec 07's. The cell holds ring 3's ordinary resistance (×`swarmFactor^swarms`) as a placeholder, never read, since it cannot be targeted.
- **Pace runner**: `♄ sanctum reached` (`reach-saturn-sanctum`, target 50–60h) reads `sanctumReached(s, 'Saturn')`. The players' Goal-first step (`goalSanctum`, `GOAL_SANCTUMS` in `src/engine/goal.ts`) follows the lists: ☿, ♀, then ♂, ♃, ♄, the first still sealed. In Albedo it now aims at ♂'s sanctum, where before it named none.

## Paths

Five new paths by the Golden Dawn attributions (#72). Each is active, and scaled by strength (`1 + 0.5·ln links`), exactly as the six Nigredo paths (`mechanics-nigredo.md`, Paths); each base is in `TUNING.paths`. Conquest effects sit on the paths with ♂ (Teth, Lamed, Mem), reach and ring effects on the paths with ♃ (Teth, Yod, Kaph). Teth has both.

| Path | Planets | Trump | Effect | Base |
|---|---|---|---|---|
| Teth ט | ♃–♂ | Strength | Qi diverted into the outer ring counts +50% | 0.5 |
| Lamed ל | ♂–☉ | Justice | Locked qliphoth take other qi at 25% | 0.25 |
| Yod י | ♃–☉ | Hermit | Sources emit +10% per ring from the Heart | 0.1 |
| Kaph כ | ♃–♀ | Wheel of Fortune | Qliphoth in the outer ring drain 50% less | 0.5 |
| Mem מ | ♂–☿ | Hanged Man | A conquest weakens each qliphah beside it by 10% | 0.1 |

- **The outer ring** is the arc's radius (`hive.maxRadius`): ring 3 in Albedo, so Teth and Kaph move outward with spec 07's radius 4.
- **Teth**: qi diverted into a target in the outer ring counts ×(1 + 0.5 × strength) against its resistance, multiplying with Ares' ×2. A counting factor, as Ares': the route loses only the qi itself, so honey and `forgone` are unchanged (ADR 0001).
- **Lamed**: an element-locked target takes qi of another tint, raw included, and counts 25% × strength of it (capped at all of it). The route loses the diverted share **in full**: what Justice weighs is what the qliphah counts, not what the hive gives. Qi of the lock's own element is taken in full as before. So with Lamed a locked qliphah beside the hive's glyphs is "diverted into", and the automated pick may choose it when it has the least resistance left.
- **Yod**: every source's emission ×(1 + 0.1 × strength × its ring), after Ayin's boost. A layout factor, linear in the ring (ADR 0004). A Zeus in a component with a Sol always brings Yod, so no ♃-free reference isolates Zeus's ×1.5: the Zeus tests' ratios carry Yod's factor.
- **Kaph**: each sealed cell of the outer ring bordering a glyph drains 5% × (1 − 0.5 × strength) of the qi leaving it, never below none; other qliphoth drain as before. Undrained qi also raises what a glyph diverts.
- **Mem**: when a target is conquered, each sealed cell within the radius beside it counts 10% × strength of its own resistance as absorbed, added to what it holds and never past its resistance. Mem is read from the layout at the conquest. In Albedo the automated pick, made just after, sees their lower remaining resistance.
- **Inspector**: a path's letter is clickable, in the Paths strip or on the map while the path is highlighted and drawn (spec 13), and inspects the path: `ט Teth · ♃–♂ · Strength`, its effect sentence, and `Active · ×1.34` (strength floored to hundredths) or `Not active`. This applies to all eleven paths.
- **Grimoire**: the Paths entry says where ♂'s and ♃'s paths act and that the letter can be clicked.

## Pace runner

- **Both players swarm on a stall** (`swarmOnStall`, `src/pace/moves.ts`), as the first move of every tending, through `apply`: when `canSwarm` holds, the hive conquered nothing since the last tending (one whole cycle), and `jellyGain` is above 0. Never at the opening tending.
  - **A hive with nothing left to target has stalled already** (#75, improvised): it swarms at the tending after its last conquest, not a cycle later. That cycle could conquer nothing, and it was one of the nine or ten a fully conquered hive takes.
  - **The jelly guard** is improvised: without it the stall rule swarms every hive just founded, whose first conquest takes more than a cycle, for 0 jelly, every cycle. A hive that has conquered nothing has not stalled; it has not started.
  - Tending moves receive `previous`, the state the last tending ended with, to read what the cycle did.
- **An empty hive is laid out as the tutorial shows** by the plain player: one non-source on A, then the sources (Sol on B), then the rest. A hive a swarm founds has the planet levels' allowance but only A and B open; laying out non-sources first put Lunas on both and the hive made nothing.
- **The plain player leaves a sanctum it cannot finish** (#75, `stallsOn`): in a hive that can swarm, a sanctum is put first (the Goal's) or kept as the target (one the hive picked itself after a conquest) only when one focus session's diversion, as laid out, covers the resistance it has left (`fallsThisSession`). Otherwise it goes on by ring, and takes the sanctum when its turn comes, after the rings inside it. Without this it targets ♂ as soon as ♂ borders the hive, conquers nothing for a cycle and is swarmed by the stall rule after two or three cycles. A hive that cannot swarm (the first, before ☿ and ♀) targets as before. The searching player does not have this rule.
- **Both players buy Queen row levels** (`applyQueenCheapest`, #64) right after `swarm-on-stall` and before the sign buys: one level at a time of the item whose next level costs least, the row's order on a tie, until none is affordable.
- **Milestone** `First swarm`, target 8–10h, at the first tending that swarms.
- **Checks**:
  - `swarmInterval` (both players): each gap between consecutive swarms, after the first, outside 4–8h. Swarm hours come from the tendings' swarm counts.
  - `worthwhileSwarm` (both players, #64): the first swarm is worthwhile when the second hive's honey/s (each tending's focus rate as the tending leaves the layout) reaches the first hive's peak within half the first hive's credited time. Flags otherwise; nothing before the first swarm.
  - **Flat stretches per hive**: each hive from its founding (0h or the swarm that founded it) to the swarm that ended it, the last hive to the end of the run. A milestone reached at a swarm counts toward the hive the swarm ends. The 0–10h cut is gone; `JUDGED_HOURS` now bounds only the allowance check.
- `npm run pace` plays **60h** by default.

## Albedo's resistance table (#75)

**Derived** (`docs/build-log.md`, #75), together with the Queen row's conquest multiplier and `saturnJelly`; **re-derived** by #89 (`docs/build-log.md`, 11), once the hive targets for itself after every conquest, by #133 (`docs/build-log.md`, #133), once paths light by contact, and by #135 and #136 (`docs/build-log.md`, #135 and #136), once the plain player works a ☉ habit and the hive always has a target, and by #186 (`docs/build-log.md`, #186), once equal routes prefer the one past the target, then again in #186's pace fixes, so seed 4's ♄ is not unsealed a cycle early:

| Cell | Resistance (× 1.05^swarms) |
|---|---|
| Ring 1 | 1 000 (Nigredo's) |
| Ring 2 | 53 500 (#186's pace fixes; #186: 56 000; #136: 48 000; Nigredo's 18 000 until #89, which lowered Nigredo's to 10 000, #133 to 7 000, #135 to 8 000) |
| ♀ sanctum (×36/107; #186: ×9/28; #136: ×3/8; ×1 before), ☿ sanctum (×48/107; #186: ×3/7; #136: ×1/2; ×4/3 before) | 18 000, 24 000 |
| Ring 3 | 43 000 (#75: 40 000; #89: 45 000; #133: 35 000; #136: 32 000; #186: 41 500) |
| ♂ sanctum (×16; #75: ×45; #89: ×30; #133: ×16; #135: ×20; #136: ×25; #186: ×17) | 688 000 |
| ♃ sanctum (×72; #133: ×80; #136: ×60; #186: ×79) | 3 096 000 |
| ♄ sanctum (×200; #75: ×80; #89: ×40; ×60 from #133 to #186) | 8 600 000 |

- **Ring 3 is low, the sanctums are high.** Every ring-3 qliphah asks about the same, so a hive either conquers all of ring 3 or none of it. With ring 3 high, which of the two happened turned on one target's diversion, which varies tenfold with the layout, and no table held across seeds. With ring 3 at 40 000 every hive after the first conquers it, and the ♂ and ♃ sanctums are the cells a hive must grow strong enough for. Their multiples are far above ☿'s and ♀'s because the conquest multiplier is already ×17 (level 4) in the second hive and rises from there, and a target beside a busy route then takes hundreds of qi/s. ♂ is the lower of the two so that the plain player unseals it within a hive of the searching player.
- **Ring 2 above ring 3 (#136).** Once the hive chooses a target during the plain player's own placement, seed 4's second hive targeted ♃ as soon as it bordered the hive, through a layout already diverting about 900 qi/s into it, four times what a ring-3 cell gets. ♃ fell at 13.3–15.0h in hive 2 at any multiple from ×20 to ×300; only ×400 moved it to hive 3, and from ×90 up seed 5 took ♃ in hive 14 at 70h, so ♃'s multiple could not meet both. Ring 2 was the lever: at 40 000 or more a second hive takes longer to open the ring-2 cells around ♃, and seed 4's ♃ moved to hive 5–6. A grid of ring 2 at 35 000–50 000 against ring 3 at 28 000–55 000 found ring 2 45 000–48 000 with ring 3 30 000–35 000 putting ♂ and ♃ inside 15–60h on every seed. Ring 3 is still the ring a hive must conquer to reach the sanctums, and a cheaper ring 3 is what lets every seed reach them in time. ☿'s and ♀'s multiples fell only to keep their absolute values: both are unsealed before any swarm, so their Albedo cells take ring 2's ordinary value in play.
- **Routes past the target (#186).** Once equal routes prefer the one past the target, more of a hive's qi passes a glyph diverting into it, and hives conquer faster: on #136's table seed 42 unsealed ♂ at 12.5h in its second hive, and seeds 1, 5 and 42 unsealed ♄ before 57h. ♂'s multiple did not move seed 42's ♂ from ×25 to ×40; ring 3 at 38 000 or more did. ♂ at ×17 keeps seed 7's ♂ in hive 2, within a hive of the searching player's; at ×19 or more it fell in hive 4. Seed 4 then unseals ♄ at 56.7h, a cycle before the window, on every table #186 found that holds the rest.
- **♄'s multiple holds the fastest hive back (#186's pace fixes).** Every seed maps ♄ in a hive founded at 49–54h, but seed 4's takes it within 6h and seed 5's needs nearly 12h. With ♄ at ×60 no `saturnJelly` separates them; ×200 holds seed 4's hive to 60.8h while seed 5's still takes it at 57.5h. It needs ring 2 53 500 and ring 3 43 000, ♂ ×16 and ♃ ×72 around it: at 56 000 and 41 500 seed 1's hive 8 ends before ♄ falls and seed 1 takes it a hive later, at 63.3–64.2h. ×220 or more pushes seed 4 a hive late.
- **`swarmFactor` 1.05**: the conquest multiplier grows with the log of royal jelly, so anything much above 1 outruns it within a few hives (#73's ×1.5 stalled hives on ring 1 by the tenth).
- **The ♄ sanctum waits for royal jelly, not for strength.** A hive with ♂ and ♃ unsealed conquers ring 3 anyway, so without the wait the sanctum would be reached in the hive after ♃, well before 50h. Royal jelly paid per hour is steadier across seeds than swarms per hour: a hive that conquers everything pays about 100 in 7–10h, a short one 15–80 in 2.5–7h. A swarm count was tried first and let a seed with four short hives reach the sanctum at 35h. 500 royal jelly in all put the reach at 51.7–56.7h on the five seeds; #89 raised it to 615, which put the reach at 57.5–61.7h and ♄ unsealed at 58.3–62.5h. #133 lowered it to 555 with ring 3 and the multiples: the reach at 53.3–59.2h and ♄ unsealed at 58.3–61.7h. #136 lowered it to 480 with the re-derived table: the reach at 55.0–60.0h and ♄ unsealed at 58.3–62.5h. #186 lowered it to 410 with the re-derived table: the reach at 54.2–59.2h and ♄ unsealed at 56.7–60.8h. #186's pace fixes lowered it to 395 with ♄ ×200: the reach at 53.3–59.2h and ♄ unsealed at 57.5–62.5h.
- **What the plain player does with it**: the first hive is Nigredo's. Until both sanctums have fallen, a hive conquers rings 1 and 2 and part of ring 3, then stalls on a sanctum after 4–8h, each hive a little stronger. ♂ falls at 15.8–25.8h in hives 2 to 4, ♃ at 19.2–37.5h in hives 3 to 6. From then on each hive conquers every qliphah, or nearly, in 5.8–10.8h.
- **Pinned**: `registry.albedo.test.ts` pins both players' First swarm, ♂, ♃ and ♄ sanctum hours over 60h on seeds 1, 4, 5, 7 and 42, and that the searching player unseals ♂ no more than one hive before the plain player.
