# 04: Orders and buildings (framework)

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: The beeline and the aim, which melissae follow too; a comb as a deposit's own build-up, paid in workers and kept when its cell is lost.
> - **Replaced by spec 09**: everything else. One building of each kind, bought at once for honey; training in place of the caste mix; no propolis, copies, sites, deployment, build-up order, nectary, champions or walls to keep; a comb's numbers.

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`). Revised by #303 for ADR 0018: the build plan is replaced by placement and sites; see **Placement and sites** below, which wins over anything earlier in this file.*

*Revised again on 2026-12-16, the author's decisions after six played rounds of the Naamah tending prototype (ADR 0019): **The tended hive** below changes the caste mix, the building kinds, what a building costs and two guardrails. It wins over anything else in this file where the two differ. It is not built: the code follows the rest of this file until its tickets are cut.*

*Revised again on 2026-12-18, the author's decisions after six played rounds of Lilith's tending prototype (ADRs 0019 and 0023): **The tended hive** below is changed in place. The caste mix splits workers and soldiers by a share; two orders are added, the walls to keep and the champions' training; champions are trained for honey; the chandlery is a building kind and the fort is left out; placing needs its points free. Each changed rule says so.*

*Revised on 2026-12-19, the author's decisions in the triage grilling of #399, #421 and #423 (ADR 0027): **Late buildings (#423)** below takes buildings past level 3 and prices each further copy of a kind, and spec 06's **Between shells** brings a kit to each attempt. Both win over anything else in this file where they differ. Late buildings built by #447 (save v30); what the build settled is under **Made exact by #447** at the end of that section.*

*Revised on 2026-12-19, the author's decisions in the triage grilling of #406: **Combs and propolis (#406)** below makes the comb a deposit's own build-up, raised with workers, and renames the allowance **propolis**. It wins over anything else in this file where the two differ; read "allowance" as propolis throughout. Built by #442 (save v26).*

Tending gets its first decisions: what the bees are told to pursue, and what the hive builds and where. After this chunk, tending is a balance of rewriting orders and moving buildings, with buying strength joining in chunk 05 (`docs/design/vision.md`, "Balance tending").

## Fixed

### Orders

Three dials, set only in tending, acting from the next played second:

- **Caste mix**: the share of soldiers among the hive's bees, in 5% steps. The hive hatches toward it. Bees already hatched don't change caste.
- **Aim**: `wide` (shallowest ground first), `deposits` (toward the nearest richest deposit), `heart` (toward the shell's heart). It ranks the cells soldiers strike, nothing else.
- **Rally marker**: one cell on the map, or none. Soldiers favour front cells near it. It steers soldiers only (ADR 0018).

The orders section is on the first screen (the seventh thing), the first of the tending panel's sections (#322; was a panel under a tab). Each dial shows its effect as a readout, e.g. `Soldiers · 35% · strike 21/s`.

### Buildings

- A building strengthens what happens on its own cell, and sometimes the cells beside it. It never acts: bees act, buildings strengthen.
- Two kinds to start: the **comb** (its cell holds more workers, and they make more honey) and the **fort** (its cell, and held cells beside it, recover hold faster). The prototype's values are the starting point: comb ×3 yield, +2 workers; fort ×4 recovery; points comb 1, fort 2.
- The **allowance** is a budget of points that standing buildings may cost in all. A rarer kind costs more points.
- In tending the player **places** buildings on the map. On held ground the hive can pay for, a building stands at once; anywhere else it is a **site**, which the hive raises during a session once the ground is held and it can pay (**deploys** it). The player moves standing buildings and sites, and takes them down; taking a building down frees its points but returns no honey.
- Ground lost to the shell loses its building, the points return, and the building becomes a site again.
- A deployment is shown as it happens: the building engraves itself onto its cell. The return report counts `Deployed · 2 · comb · fort`.

## Guardrails

- **The build carries itself out.** Nothing about buildings needs the player during a session. A hive with an empty plan still plays itself out on bees alone.
- **Each tending has a building decision worth revisiting.** As the front moves, the best cell for a fort moves with it, and a comb's best deposit changes as deposits are taken. If the pace runner's plain player never moves a building after the first hour, the kinds or the deployment rule are wrong.
- **Orders are small agency, not the pace lever.** Keep the aim even where its numbers matter little (the prototype's lesson).
- **No building kind is only a number.** Each must change where the player wants it to stand.
- The first screen gains exactly one thing (the orders). The buildings section appears, under the orders, when the first building can be afforded.

## Settled

Made exact by #244, then revised by #303 (ADR 0018): the bullets struck through below are replaced by **Placement and sites**. Where this file and #244 differ, this file wins.

- **Prices are flat** per kind in this chunk, in `TUNING`, starting at the prototype's: comb 150 honey, fort 400. Whether and how they scale with the shell is chunk 06's to settle when the next shell opens.
- **Moving a standing building is free**: no honey and no delay. It is a tending action, not a deployment.
- **The Goal** gains `Place a comb on a deposit` (#303; was `Deploy …`), ahead of `Take Lilith's heart`. It holds while no comb stands on a cell of yield above 1 and Lilith stands, derived from the map with no flag, so losing that comb's ground brings it back. *(#305, approved by the author on 2026-12-09: it holds only once the buildings section is disclosed, so a new game's first Goal is `Take Propylaia's heart`; spec 06, Propylaia, the threshold. #325, decided on 2026-12-10: and only until the first shell ever falls, since each swarm clears the buildings and the line would come back on every attempt; spec 06, Goal lines.)*
- **Two kinds until planets** (chunk 07). No third kind in this chunk.
- **Exact numbers** start at the prototype's: comb ×3 honey and +2 workers, 1 point; fort ×4 recovery, 2 points; allowance 3, one budget (categories and planet grants are chunk 07's); rally pull 2.5 per cell (the aim's key only, since #303). The pace-owning ticket re-derives them.
- **The caste mix** is a whole percent from 0 to 100 in steps of 5, 35 by default (`TUNING.castes.soldiers`). Each step's hatched bees go to the caste short of the share until it is reached, then split at it. Soldiers are the floor of the soldier brood, workers the floor of the rest.
- **The aim** ranks the strikable front by one key, then by depth, hold and key: `wide` depth; `deposits` the least, over the shell's deposits, of the distance to one less its yield ÷ 4; `heart` the distance to Lilith's heart. With a rally marker, `TUNING.rally.pull` × the cell's distance to it is added to the key. The shares (60/25/15) and Lilith's heart always being strikable are unchanged.
- **Buildings in play**: a comb cell's worth is its yield × `comb.yield` and it takes `perCell + comb.workers` workers; recovery is per cell, × `fort.recovery` on a fort's cell and the held cells beside it, and `judge` uses it; ground lost to the shell loses its building, counted as lost.
- ~~**Deployment** is checked each step, after taking and losing ground: the plan's next kind deploys when its honey and points are free and `deploySite(state, kind)` gives a cell, at most one a step. Otherwise the plan waits on that kind; it never skips, and it cycles. A comb goes to the richest free held cell, a fort to the free hive front cell with the most push back, cells no fort covers first; ties toward the rally marker, then by key; never the Heart.~~ Replaced by #303.
- **Every order and building action** (`setCastes`, `setPush`, `setRally`, `place`, `moveBuilding`, `takeDown`) waits for the end of focus and breathers, and is legal only when it changes something.
- **The readouts**: `Soldiers · 35% · strike 21/s` (the strike per second now), `Aim · heart · striking depth 4` (the depth of the cell taking the strike's largest share, or `nothing to strike`), `Rally · depth 5 · 2 front cells near` or `Rally · none`, and `Allowance · 3 of 3` (the points standing buildings cost; sites cost none until raised).
- **The buildings section** (was the build plan's) appears when honey reaches the cheapest kind's price, or once any building or site stands. The return report gains `Deployed · <n> · <kinds>` and `Buildings lost · <n> · <kinds>` after `Deposits`, each left out at zero.
- **Save v7** filled default orders, the default plan at its first kind, no buildings, zero totals, and a soldier brood that casts the bees as they were.

## Placement and sites

Made exact by #303 from ADR 0018, and approved by the author on 2026-12-09. It replaces the build plan.

### Placing

- **One action, `place`** (`{ kind, cell }`), in tending only (it `waitsFor` the end of focus and breathers like every building action). Legal when: the kind is held (`kindsHeld`) and not forbidden by a vow (Unwalled: no fort); the cell is on the map, not the Heart and not the shell's heart; no building or site is on it; a nectary's cell is not a deposit (yield 1). It may be held ground or the shell's.
- **It stands at once** when the cell is held, the hive can pay the kind's honey, and its points are free of the allowance: the honey is spent in tending, and the building counts toward the return report's `Deployed` only when raised by the hive, never when placed.
- **Otherwise it is a site**: `state.sites[cell] = kind`. A site costs nothing: no honey, no points, until it is raised. Sites are uncapped.
- **Moving** (`moveBuilding { from, to }`, unchanged name): a standing building moves to a free held cell (not the Heart), free of cost, staying standing; a site moves to any cell `place` would accept for its kind, staying a site. A standing building never moves onto the shell's ground.
- **Taking down** (`takeDown { cell }`): a standing building is removed, its points freed, no honey returned; a site is removed.
- **Temenos**: while the attempt's `temenos` mark is unspent (set when the attempt begins with Temenos held), the first `place` on held ground stands at once without paying honey, still costing its points, and spends the mark. A place on the shell's ground does not spend it. (Replaces "the plan's first kind on the Heart's ring".)

### Raising (deployment)

- Checked each step, after taking and losing ground, at most one a step. A site is **ready** when its cell is held, the hive can pay its honey, and its points are free. Of the ready sites, the one nearest the Heart deploys (lowest depth, then cell key): its honey is spent, it becomes `buildings[cell]`, it leaves `sites`, and `hive.deployed[kind]` counts it.
- **A site that can't be paid never holds the others back**: a cheaper site farther out rises while a dearer one nearer waits for honey. The author chose this over the nearest held site waiting for its honey while nothing farther rises, which would save honey for forts at the cost of a stalled build.
- **Ground lost** to the shell with a building on it: the building is lost (counted in `Buildings lost`), its points return, and its kind stays on the cell as a site. Ground lost with a site on it keeps the site.
- **A swarm clears sites** with the buildings: each shell has its own formation.
- `deploySite`, `siteOn` and the per-kind `RULES` leave the engine. Where buildings go is the player's; the per-kind rules move into `src/pace/` as the plain player's judgment.

### Seen on the map and in the Inspector

- A standing building keeps its mark. A site is the same mark, outline only, at reduced opacity (the redraw in #307 gives the final look).
- The Inspector on a site: its `Site` row, `fort · 400 honey · 2 points`, then why it waits, a `Waits for` row: `its ground`, `honey · 220 of 400`, or `points · 3 of 3 used` (#323: rows of label and value). A building's `Building` row reads `Comb · ×3 honey · +2 workers`. Its actions: `Move`, `Take down`.

### The buildings section

The build plan's panel becomes the **buildings section** of the tending panel (#322; was a panel under its own tab): one row per kind held, `comb · 150 honey · 1 point`, each a button that **arms** the kind (drawn selected while armed). While a kind is armed, each click on a legal cell places it; Esc, a second click on the kind, or a click on an illegal cell disarms it. The allowance readout stays (`Allowance · 1 of 3`) with the allowance point's price and button beside it (spec 05). Drag to move is #301's frame and #302's pointing; in this ticket `Move` in the Inspector arms the move as today.

### Disclosure and the Goal

- The buildings section appears when the build plan did: honey reaches the cheapest kind's price, or any building or site stands.
- The Goal reads `Place a comb on a deposit` while no comb stands on a deposit and the shell stands, derived as before, and only until the first shell ever falls (#325). A comb *site* on a deposit does not satisfy it; a raised one does.

### Save v13

- Drops `buildPlan`, adds `sites: Record<string, BuildingKind>` (empty) and the attempt's `temenos` mark (`'unspent' | 'spent' | 'none'`).
- Migration from v12: standing buildings stay; the plan is dropped and no site is made from it; `temenos` is `'none'` (an attempt in progress already had its Temenos building).
- A built save's import is unchanged (it carries no buildings).

### The plain player

- It keeps its old order as its own list (`comb · fort · comb`, with the spur and nectary added as spec 07 says) and, each tending, marks sites for the list's next kinds at the cells the old per-kind rules choose on held ground, as far as the allowance's free points go, so that its build rises much as the plan deployed. It moves each fort to the hardest-pressed free front cell, as before.
- This ticket is **pace-moving** and leaves the tables alone: it records in the build log which times moved. #308 re-derives.

### Elsewhere

- Spec 05: the allowance point's button sits beside the buildings section's allowance readout.
- Spec 06: the orders carry from one attempt to the next as written; sites and buildings do not. Unwalled: no fort can be placed or raised. Temenos as above.
- Spec 07: a granted kind is usable from the next tending in the buildings section; the plain player's rule for each kind is its list above.
- Spec 08: `rallyInEffect`'s readers lose deployment's tie-break.

### Acceptance

- `place` on held, affordable ground stands at once and spends honey; anywhere else it makes a site and spends nothing.
- A site on the shell's ground is raised the step after its ground is taken, if it can be paid and its points are free.
- With two ready sites, the one at the lower depth is raised first, then by key.
- Losing a building's ground leaves a site of its kind on the cell; retaking it raises it again, paying again.
- Unwalled refuses a fort's `place`; Temenos's first placement on held ground costs no honey and only the first.
- `place`, `moveBuilding` and `takeDown` are refused during focus and breathers.
- Save v12 migrates to v13 with buildings kept and no sites.

## The tended hive

*Decided by the author on 2026-12-16, from the Naamah tending prototype (`prototypes/naamah-tending/README.md` on that prototype's branch). Played over real focus sessions unless it says otherwise. Spec 02's **The tended hive** has the castes, room, levels, warmth and the steps these act on.*

### Orders

Six, set only in tending, acting from the next played second:

- **Caste mix.** *(Changed by Lilith's prototype, round 6: for workers and soldiers a share replaces the numbers.)*
  - **Nurses and builders**: for each the player sets a number that new bees are hatched up to, or `all its room`, and the order the two are offered a new bee in. A new bee joins the first of them short of what it wants.
  - **Workers and soldiers** are every other bee, one pool. A slider sets **the soldiers' share** of the pool, in steps of 5%. The hive keeps to it every second, so moving it in tending moves bees at once and bees change caste as the pool grows.
  - **No more soldiers than the front can use**: a tick box, on to begin with. With it the soldiers stop at the front's room and ten more to harry (spec 02), and the rest are workers.
  - A new attempt starts as played: nurses first, at all their room; then builders, at all their room; the share at 40%, with the box ticked.
  - **Moving bees.** In tending the player may also move bees to and from the nurses and the builders, any number at a time. A move past a caste's room is refused. A caste's number that stood at its count follows the move.
  - The author kept the numbers and the hand moves after Propylaia's round 4, since taking them away "restricts agency in a way that hurts gameplay", and asked for the share after Lilith's round 5: "A strategic split of bees during a session that's not manual has some appeal to me". In round 6 the share was never moved from 40%; until 100 minutes it set the soldiers, and from 125 the tick box did. Both stay, to be judged again in the app.
- **Aim.** It ranks the front's cells for the soldiers: `wide` takes first the cell they could strike hardest with every edge full, then the shallowest; `heart` the cell nearest her heart along the ground, then the hardest struck. `deposits` stays as written above and was not played.
- **Rally marker.** One cell of hers, or none. It clears when its cell is taken. The author never set it in rounds 5 and 6; it stays as small agency (Guardrails). *(Changed by ADR 0025, #383: it no longer layers over the aim. It is the aim's fourth choice, below.)*
- **Aim takes the rally marker in** *(ADR 0025, #383; the order was called the push)*. The aim has four choices: `wide`, `deposits`, `heart`, `rally`. Under `rally`, soldiers, and the champions with them, take the front nearest the marker first, along the ground, and `wide` ranks the rest; under the other three the marker has no effect. Setting the marker sets the aim to `rally`; clearing it, or its cell being taken, sets an aim of `rally` back to `wide` and leaves any other aim. With no marker in effect (none set, or on Choronzon, spec 08) `rally` cannot be chosen (`mayAim`), and an aim of `rally` acts as `wide` (`aimInEffect`): the orders keep it as written, so past Choronzon the marker steers again. A save with a marker set migrates to an aim of `rally` (save version 23). The readout is `Aim · rally · striking depth 4`, the aim in effect; the separate `Rally ·` readout is gone. The Front group shows the aim as one row of four choices, `rally` with the pennant, and the map draws the marker as a pennant, in dashed line while the aim is not `rally`.
- **The build-up order.** The buildings the builders are to build up, in sequence, one level an entry. A building may stand in it for every level it lacks. An entry may be given without the honey to finish it, and taken out again at no cost. It is shown on each building's row, never on the map (ADR 0018): its turn as a tag after its name (`1st`), and its levels as a bar of segments, one a level (#386, #388).
- **Walls to keep.** *(Lilith's prototype.)* How many walls the hive keeps on each of its cells of the front (spec 02, Push back): every wall a cell can hold, by a tick box that is on to begin with, or a number the player names when it is off. The number is one for the whole hive. *(Played as the number alone, which the author kept forgetting to raise when a chandlery level stood; the tick box is the author's decision on round 6 and is not played.)*
- **Champions' training.** *(Lilith's prototype.)* A tick box, on to begin with: in a session the hive trains a champion whenever an armoury has room, the honey in hand covers the price and there is a soldier, after the scaffolds are paid. In tending the hive trains none by itself, so the honey there is the player's to plan with, and the Champions row's button trains one by hand (drawn since #388 as a plus, honey's mark and the price; it is named `Train a champion for 450 honey`). *(Played by hand alone: room for a champion stood unfilled for 133 of 209 minutes. The tick box is the author's decision on round 6 and is not played. Round 6's log run again with it falls about 24 minutes sooner.)*

### Building kinds

Five from the first tending. The nectary stays ♀'s grant (spec 07). The fort and the spur are retired (below).

| Kind | Points | What it does | Played |
|---|---|---|---|
| Nursery | 1 | Room for 3 nurses a level, working at its cell's warmth | yes |
| Lodge | 1 | Room for 4 more builders a level, working at its cell's warmth | yes, as "wax works" |
| Armoury | 1 | Room for 1 champion a level | yes, on Lilith; on Propylaia it kept one champion |
| Comb | 1 | Its cell holds more workers, and they make more honey there (×3, +2 workers, as written above). One level | once, on Lilith, on a ×4 deposit |
| Chandlery | 1 | Every cell of the hive's holds 1 more wall a level, wherever it stands, and a cell just taken starts with 1 more | yes, on Lilith |

- **A building costs points of the allowance and no honey.** *(Author's decision, 2026-12-15.)* The honey prices above, and Settled's "Prices are flat", are struck.
- **A building takes its cell from the workers**: a held cell with a building holds none, a comb's apart. Never the Heart. *(Author's decision: "displacing workers is an interesting tradeoff".)*
- **Moving** a standing building stays free, and it keeps its level and the work done on its next.
- **The champions.** *(Changed by Lilith's prototype, round 6.)* A champion is trained from a soldier for honey: 250, and ×1.8 for each champion the hive has. The armouries have room for one a level in all, wherever they stand. They go together, by themselves, to where the aim points: of the held cells beside the aim's first cell, the one whose warmth reaches the most of that cell's edges. Each edge of the cell they stand on, and of the held cells beside it, takes one more soldier for each champion. An edge into a Bael (a close elite until #454) takes none of them. When an armoury stands down or is taken down, the champions past the room left are soldiers again, and the honey is not returned. The champion replaced Propylaia's round 3 armoury that had to stand at the front, which the author found "a bit clunky" to move.
- **The chandlery.** *(Lilith's prototype, rounds 5 and 6.)* It raises what every cell can hold, so its place never matters to the front. The author, on a building that would raise it only for cells near by: "a max for a cell dependent on placement feels weird to me".
- **No building's place matters to the front.** *(Author's decision, Lilith's rounds 4 and 5.)* "Having these required things needing to be on the front seems like an anti-pattern", since buildings can't be moved while a session runs. The author does not want adjacency for the front.
- **The fort is retired.** *(Author's decision, 2026-12-18, after the prototypes; not played.)* It quickened a recovery the hive's cells no longer have, and it had to stand at the front (ADR 0023). The chandlery is the building that helps the hive hold. The Unwalled vow no longer names it (spec 06).
- **The spur is retired**, for the same reason: it stood on the front. ♂'s level 1 grants **room for one more champion**, with no armoury needed (spec 07). *(Author's decision, 2026-12-18, after the prototypes; not played.)*

### Levels

- A building stands at level 1 and may be built up to level 3. Level 2 takes 300 builder-seconds of work and 600 honey; level 3 takes 900 and 2,400. The honey is spent evenly as the work is done. *(Author's decision: a level costs honey and builders' time, and only when the player orders it.)*
- Up to two builders work on the first building in the build-up order. **They work in whole stretches**: they go to it when the honey in hand covers 30 seconds of its work at their rate, and stay until the honey no longer covers the next second. Without that they build up cells. *(Author's decision, 2026-12-16. In round 6 builders went to it for any second the honey covered, and changed over 266 times in one session; in a copy of the prototype this rule changed over 7 times, with the level done four seconds sooner. Not played.)*
- What a level does for a comb and a nectary is not settled: each has one level until it is played.

### The allowance, placement and sites

- **The allowance stays a budget**, as written above: a building taken down frees its points, and its levels are lost. Nothing was ever taken down in the prototype, where a point was spent for good, so this is not played.
- **Its base is 1 point**, where it was 3. On Propylaia a point costs 700 honey, and each one bought ×2.2 more than the last. The author on round 4: "I immediately dump the max into allowance so maxing on building quantity feels good and natural here".
- **Placement and sites stay** (ADR 0018), with one change from Lilith's prototype: **placing needs its points free, and a site holds its points from the moment it is placed.** *(The author on round 1, where a site could be placed with no point: "doesn't feel like it made sense to be able to place the buildings before points are available".)* On held ground a building stands at once; on her ground it is a site, raised by the hive once the ground is held. A site waits for no honey.
- **A building on a cell she takes back stands down to a site.** It keeps its level and its points, leaves the build-up order, and rises again at its level when the hive retakes the cell. Nurses or builders past the room left become workers. *(Played in Lilith's rounds 3 to 6; in rounds 5 and 6 no cell was lost, so it was seen only in the scripts. Round 2's rule, that a building keeps its ground, was dropped: it "encourages ending a session early to move a building".)*
- **Temenos is left with nothing to pay** once a building costs no honey. What it gives instead is open (spec 06).

### Made exact: buildings on points, levels and champions (#342)

What #342 built, exactly. The rules above bind; this pins the numbers, names and choices the text left open.

**`TUNING`** (`src/engine/tuning.ts`):

| Row | Value | What |
|---|---|---|
| `allowance` | 1 | The allowance's base |
| `strength.point` | 1,225, ×2.2 | A point's honey on Lilith, × the shell's prices (Propylaia 700) |
| `nursery` | 1 point, 3 levels, room 3 | Nurses' room a level |
| `lodge` | 1 point, 3 levels, room 4 | Builders' room a level, beyond the hive's own `builders.room` |
| `armoury` | 1 point, 3 levels, room 1 | Champions' room a level |
| `comb` | 1 point, 1 level, ×3, +2 workers | As before, with no honey price |
| `nectary` | 1 point, 1 level, ×1.5 | ♀'s grant, as before, with no honey price |
| `raising` | work 300, 900; honey 600, 2,400; stretch 30 s; 2 builders | A building's levels 2 and 3 |
| `champions` | 250, ×1.8 | A champion's honey, for each the hive has; the same on every shell until the pace ticket |

The fort and the spur are gone, with their rows, their Grimoire entries and the old Unwalled rule (`forbids`): until #349 the vow binds the bounty alone, since no cell has walls before #344. ♂'s level 1 grants nothing until #349 gives it a champion's room.

**Actions** (each waits for tending): `place {kind, cell}` (refused without its points free); `moveBuilding` and `takeDown` as before; `orderLevel {cell}` (one entry for the building on `cell`, refused past its top level counting the entries it has); `unorderLevel {cell}` (its last entry out, free); `setTraining {on}` (the tick box); `train` (one champion by hand, refused without room, honey or a soldier). `buyPoint` stays.

**The state**: `buildingLevels` beside `buildings`, by cell: a building or site not listed stands at level 1 with no work toward the next. It moves with its building and is dropped when it is taken down. `orders.buildUp` is the build-up order, a list of cell keys, one an entry; `orders.train` the tick box. `hive.champions` counts the champions, whole bees out of the pool of workers and soldiers; `hive.raising` whether the builders are at the head building in a stretch.

**Chosen where the text was open:**

- **Room** comes from the buildings' levels wherever they stand: nurses 3 a nursery level, builders 4 and 4 a lodge level, champions 1 an armoury level. A nurse or a lodge builder works at its building's cell's warmth; the warmest places are filled first, and the hive's own four builders, at 1, before any lodge's. Craft (#343) quickens every builder alike (`builderWork`).
- **The build-up order's builders** are the fastest one or two; the honey they need is checked after the second's harvest. The order loses its head entry when the level is done, and an entry whose building was taken down or moved is moved with it or dropped.
- **A building's cell holds no workers** (a comb's apart, nectary's included); builders still build up its cell's level, since its warmth carries on.
- **A site** is raised at most one a second, the nearest the Heart first, at the level it holds (1 unless it stood down, #344).
- **Champions stand** beside the aim's first cell (the strike's order), the held cell whose warmth reaches most of that cell's edges, by the sum of their warmths, then warmth, then key. Each edge from that cell or a held cell beside it takes one more soldier for each champion, an edge into a Bael none (`championEdges`). The strike across the edges adds it to each edge's cap once its lead is read (`StrikeInput.extra`, `championsAt`), and the soldiers' room and the cap on soldiers count it.
- **Auto-training** comes last in a second but for raising a site, with `castes` read after the strike; a champion is trained only from a soldier, by hand or by itself.
- **Temenos** pays for nothing: a save that holds it keeps its mark, and placement never reads it.
- **Saves**: version 17 (`withBuildingPoints`, after #343's version 16), a stop-gap until #350: forts and spurs, standing or marked, are dropped and the counts by kind recast; no levels, an empty build-up order, training on, no champions.


### Made exact: the chandlery, the walls to keep and standing down (#344)

What #344 built here (the rules are spec 02's **Made exact: push back**):

- **The chandlery** is a kind of 1 point and 3 levels, held only on a shell that sends husks (`kindsHeld`), between the comb and the nectary in the buildings section. Each of its levels, wherever it stands, raises the walls every cell can hold by 1 and the walls a cell just taken starts with by 1. Its cell holds no workers, as every building's. The plain player places it fourth on such a shell (`src/pace/cycle.ts`, `WALLED_LIST`), on the warmest held cell its rule finds (`src/pace/sites.ts`).
- **Walls to keep** is `orders.keep`, every wall to begin with; `setKeep` waits for tending. In the Wax section a tick box keeps every wall; unticked, the number starts at what a cell can hold now and steps by −/+ from 0. A number above what a cell can hold keeps all it can.
- **Standing down**: a building on a cell she takes back becomes a site at its level, its work in progress kept, and leaves the build-up order; nurses, builders and champions past the room left are workers and soldiers again, the champions' honey not returned. It rises at its level when the hive retakes the cell.
- **Saves**: version 18 (`withPushBack`) counts no chandlery deployed or lost in an older save.

### Guardrails, as revised

- ~~**Each tending has a building decision worth revisiting.** As the front moves, the best cell for a fort moves with it …~~ **Each tending has a building decision worth making**: a point to buy, a kind to choose, a cell to give up, a level to order. **No building has to be moved to stay useful**, and none has to stand on the front (Building kinds). *(In round 3 the armoury had to stand at the front, and the author found it "a bit clunky" to move. From round 4 no building was moved, and the author did not remark on it.)*
- ~~**No building kind is only a number.** Each must change where the player wants it to stand.~~ **No building kind is only a number.** Each must change where the player wants it to stand or what the bees do. An armoury changes the second: it is worth placing on the poorest ground.
- **The build carries itself out**, **Orders are small agency** and the first screen's count stand.

### Not settled by the prototype

- ~~**Disclosure.**~~ Settled on 2026-12-18 (`philosophy.md`, Disclosure): a control appears when the thing it acts on exists. The first screen holds philosophy's seven things and two more, the Buildings section (there is a point to place) and Strength (160 honey covers a level). The nurses' row appears when a nursery stands, the champions' line when the hive has room for one, the build-up order when a building stands. The wax section, her alarm, wax processing and the chandlery are not shown on Propylaia: they first appear on a shell whose heart sends husks. Hekate's line names each as it appears (ADR 0020). Built by #346 (`src/engine/disclosure.ts`, `src/ui/disclosure.ts`): what the page has disclosed is kept while it is open, so a control whose thing goes (a nursery taken down, an armoury lost) stays in its place, empty, as a section does; reopened, the page discloses what exists then.
- **The readouts, the actions' names and the save's version** are made exact with the build's tickets.
- **An attempt in progress when the tended hive arrives begins again** on the same shell, with everything permanent untouched (planet time, habits and history, royal jelly, Queen powers, achievements, shells defeated, vows fulfilled), and one plate says so, once. *(Author's decision, 2026-12-18.)* A half-played hive is not migrated onto warmth and walls: that would invent state nobody played.
- **The Goal's** `Place a comb on a deposit` stands until then.

### Not decided on Lilith

- **Late in an attempt there is less and less to buy.** Round 6 ended with 143,787 honey unspent, every building at its top level and a point at 305,559. The level caps stay; the author wants them looked at again for the game (`parked.md`).
- **Housing.** No limit on the bees *(author's decision, 2026-12-18)*: the ground's room already limits what workers can do, and round 6 ended with 432 bees, 20 of them workers with no ground. Food is not adopted.
- **Sites paid in points alone, the allowance as a budget, and `deposits` as an aim** were in the prototype and never used by the author.
- **Buildings on Lilith**: the author placed a nursery, a chandlery, three armouries, two lodges and a comb, with seven points bought.

### The plain player

Proposed, and made exact with the build (ADR 0019: each a rule a person follows without searching). It keeps the caste mix it starts with. In each tending it buys a point whenever the honey covers one and places the next of armoury, nursery, lodge, in turn; puts every building into the build-up order; and spends the rest on the cheapest strength level. Which cell it places on is settled with the build. A scripted player much like it took Propylaia at 93 played minutes in 25-minute sessions and at 101 in 50-minute ones, and without the build-up order at 86 and 105. On Lilith it also places a chandlery, fourth, leaves the share at 40% with both tick boxes on, and keeps every wall: a scripted player like it took her at 184 played minutes in 25-minute sessions with one cell lost, and at 210 in 50-minute ones; one that placed no chandlery took 304 and lost 34 cells, and one that trained no champion never took her.

### Made exact: the plain player (#352)

The pace runner's player for the tended hive (`src/pace/cycle.ts`, `buy.ts`, `sites.ts`), each rule one a person follows without searching (ADR 0005, ADR 0019). It plays 50-minute sessions on its seven habits in turn, each followed by its banked breather in full.

- **The caste mix it starts with**, never changed: nurses first, at all their room, then builders, at all their room; the soldiers' share at 40%, no more soldiers than the front can use. The aim stays `wide`; it sets no rally marker.
- **Every wall kept and champions trained by the hive**: both tick boxes stay on, as a new attempt starts.
- **Each tending, the first of an attempt among them**, before its first session: it buys an allowance point whenever the honey covers one, again and again; then puts every level each standing building lacks into the build-up order, in the order they stand; then spends the rest of the honey on strength, one level at a time, the cheapest level each time, a tie going to the panel's order (foragers, craft, stingers, brood, wax processing), until the honey covers none. It plays nothing forward and compares no purchases. *(#352. It replaces #321's buying, which played a copy forward for each purchase and bought at most two a tending: no person does that, and the tended hive's strength is small levels that spend the rest.)*
- **The kinds it places in turn**, as a session begins and as far as the free points go: an armoury, a nursery, a lodge; a chandlery fourth on a shell that sends husks (Lilith on); and once ♀ grants it, a nectary last. Where it stands in the list is the buildings standing and sites marked so far. A kind its rule finds no cell for (a nectary with no held deposit beside free ground) is passed over for the next in the list that has one. Until the nectary stands, it keeps a point free for it: at an attempt's start no deposit is held to set it beside. It places no comb.
- **Which cell it places on** (`siteFor`), always on held ground, so each stands at once: a nursery, lodge, armoury or chandlery on the poorest free held cell, then the warmest (plain ground near the Heart: their bees work at its warmth, and a building takes its cell from the workers); a nectary on the free plain cell beside the most held deposits, then the richest; never the Heart or her heart, nor a cell a building stands or a site is marked on; ties by key.
- **Between attempts** it swarms in the tending after a shell falls, climbs to the next shell up, takes no vow, and buys Queen powers cheapest first until none is affordable (spec 06).

## Late buildings (#423)

Decided by the author on 2026-12-19. Late in an attempt the honey outruns what is left to buy, and the answer was another armoury. Within an attempt the hive's strike saturates (spec 06, **Pace targets**): the front caps soldiers at 4 an edge, and a strength level adds 5% while its price rises ×1.5. A late sink has to raise the strike per soldier or per edge in large steps, so the late honey goes into fewer, stronger buildings, not more of them. Values marked *proposed* are moved by the re-derivation.

*Built by #447. What the build settled is under **Made exact by #447** at the end of this section.*

- *(#436: the arcanum Fastigium lets a building pass level 5; spec 06, **Arcana and instincts**.)* **Levels 4 and 5.** Every kind with levels (nursery, lodge, armoury, chandlery, and the comb and nectary once their levels are played) may be built up to level 5. Each level past 3 does what the kind's levels do, by the same step (an armoury's level 4 is one more champion's room). Builders build them up for honey, as levels 2 and 3. *Proposed*: level 4 takes 2,700 builder-seconds and 9,600 honey, level 5 8,100 and 38,400, × the shell's prices (`raising`).
- **A level past 3 asks something of the map.** *Proposed*: level 4 needs the building's cell built up to the top level; level 5 needs a building of another kind, at level 3 or more, beside it. The build-up order refuses an entry whose need is not met, and the Inspector shows what is missing (`Level 4 · needs its cell at level 3`). Whether a planet's level also counts, for some kinds, is settled with spec 07.
- **Each further copy of a kind costs more points.** No limit on copies, but a price. *Proposed*: the first two copies of a kind cost its points; each copy after costs one point more than the one before (a fifth armoury costs 4). Taking a building down frees its points, and the copies left keep the points they were placed for.
- **No new kind** comes with this. #406 (the comb as a deposit's own build-up) is its own grilling.
- **The plain player** builds every level each standing building can take, as now, whenever its need is met; it never moves a building to meet one.

### Made exact by #447

- **`TUNING`**: the nursery, lodge, armoury and chandlery have `levels` 5; the nectary keeps 1, and the comb has its own levels (**Combs and propolis**). `raising.work` is 300, 900, 2,700, 8,100 and `raising.honey` 600, 2,400, 9,600, 38,400 for levels 2 to 5; levels 2 and 3 cost the same on every shell, and the honey of levels 4 and 5 is × the shell's prices, rounded (`raisingCost` in `src/engine/build-up.ts`; the review of #459), the work not, since builder-seconds are no price; `raising.beside` 3; `copies` `{ free: 2, step: 1 }` (all *proposed*).
- **The needs** (`unmetNeed`, `levelNeed` in `src/engine/build-up.ts`): level 4 needs the building's cell at the cells' top level (3); level 5 a standing building of another kind, at level 3 or more, on a cell beside it (`neighbours`). Both read the levels things stand at, never ♃'s acting ones. No planet's level counts.
- **`orderLevel`** is refused when the level its entry would build (the building's level, plus its entries, plus one) lacks its need. **An entry whose need has gone since it was ordered** (the building beside it moved, taken down or stood down) stays in the order and waits: the builders work the first entry whose next level has its need (`stintOn`), and that entry leaves the order when its level rises.
- **The Inspector** of a building whose next level, or the next to order, lacks its need leads its facts with it: `Level 4 · needs its cell at level 3`, `Level 5 · needs a building of another kind at level 3 beside it`.
- **On the map** a building's level is one to five bars (`DESIGN.md`); the Build group's bar is a segment a level, five of them.
- **Dearer copies** (`copyPrice`, `priceOfCopy` in `src/engine/buildings.ts`): the next copy of a kind costs its propolis for the first two standing or marked, and one more for each copy after. `propolisHeld`, by cell beside `buildings` and `sites`, keeps what each was placed for (none listed: its kind's); it moves with its building, stays when the building stands down to a site, and goes when it is taken down; the swarm clears it. The Build group's kinds, their aria names and the Inspector's site heading read the price; the kit's cost counts its own copies (`kitCost`), and each building the kit lands holds its copy's price.
- **Save v30** adds `propolisHeld`, empty: every building and site in an older save holds its kind's propolis, as it was placed for.
- **The plain player** orders every level whose need is met (`orderEvery`, through `mayOrderLevel`) and moves no building. Placing, it passes over a kind whose next copy the free propolis won't cover for the next in its list that it covers; ♃'s 3-point talisman goes under the building holding the most propolis.

## Pace targets

*Rewritten by #352 for the tended hive's plain player (**Made exact: the plain player (#352)** above). It replaces the targets written for the build plan, the fort and its move.*

- **First deployment within the first session** (`progression-map.md`): the plain player places its first building standing at its first tending, so it comes in the first minute of every attempt.
- **Every building it places is used**: the nectary, once granted, is deployed in some attempt (spec 07, Pace runner). A building placed standing counts as deployed, as it does for the first deployment.
- **Propylaia and Lilith are set by play** (ADR 0019): the runner pins the plain player's falls on them and judges them only by the hard checks, no flat stretch over 3 hours, no flicker, a fall on every seed. Their soft targets (first ground, deployment and deposit in the first session, the early level, a level in most tendings) are reported, not judged.
- Past Lilith every shell falls within its band (`progression-map.md`, The ladder) with the plain player, derived by ADR 0005's method (#352).

## Combs and propolis (#406)

Decided by the author on 2026-12-19, in the triage grilling of #406. From the author's playtest: the comb "should be something that just can be built up on any deposit", taking no allowance ("we really have to change that name - it's a bit immersion breaking"), and raising it might "sacrifice worker bees". Values marked *proposed* are moved by the re-derivation.

### The comb

- **The comb is a deposit's own build-up, not a building.** Every held deposit has a comb, at level 0 until raised. It is never placed, costs no propolis, is never a site, and can't stand off a deposit (ordinary ground has its cell levels). The comb leaves the buildings section and `TUNING`'s kinds; it is raised from the deposit's Inspector.
- *(#436: the instinct Industria lets the hive raise a comb level by itself in a session; spec 06, **Arcana and instincts**.)* **Raised with workers, in tending, at once.** `raiseComb {cell}` gives up that level's workers on the spot: they leave the hive, and the hatching makes up for them in time. No honey. Refused while the hive has fewer workers than the level asks. *Proposed*: level 1 asks 5 workers, each level after twice the last (5, 10, 20, 40, 80…), the same on every shell: a larger hive on a later shell reaches higher levels.
- **No top level.** Each level multiplies the honey the deposit's workers make and gives its cell room for more workers, by the same step. *Proposed*: level n gives honey ×(1 + 2n) and +2n workers' room (level 1 is today's ×3, +2). It multiplies with the deposit's yield, a nectary beside it, ♀'s blessing and ♀'s talisman.
- **A lost cell keeps its comb's level**; it works again when the hive retakes the cell. A swarm clears every comb.
- **On the map** the bees go into the comb as it is raised, and the comb's level reads on its cell as a building's does (`DESIGN.md`). The Inspector: `Comb · level 2 · honey ×5 · next: 20 workers`.
- **The Goal** reads `Raise a comb on a deposit` where it read `Place a comb on a deposit`, held as before (until the first shell ever falls).
- **A comb level raised is not a ground event** (`progression-map.md`, Pacing law).
- **The plain player**, each tending before its honey purchases: raises one comb level on the held deposit with the highest yield, then the warmest, ties by key, if the hive's workers are at least 4× that level's workers. One level a tending. It still places no comb building, since there is none. Combs enter the derivation for the first time.

### Propolis

- **The allowance is renamed propolis** (GLOSSARY, Propolis): the budget the standing buildings cost, bought with honey a measure at a time within an attempt, granted by planets, freed when a building comes down. Nothing else about it changes. Readouts: `nursery · 1 propolis`, `Propolis · 3 of 4`.
- **The rename runs everywhere in its build ticket**: copy, the Grimoire, `TUNING.allowance`, `buyPoint`, the readouts and the save field. Once done, `allowance` joins the cut words in `src/words.test.ts`. Until then the specs' "allowance" means propolis.

### Saves

A comb building on a deposit becomes that deposit's comb at level 1, and frees its propolis. A comb off a deposit, and a comb site, is removed and frees its propolis. No workers are charged.

### ♀ (from #425)

♀ keeps deposits: its blessing (honey from deposits ×) and the nectary grant at level 2 stand. **Its 1-point talisman** (spec 07, **Talismans**): raising a comb in its area asks fewer workers, *proposed* a fifth fewer for each point, stacking, never below 1. Built by #445 (`combAsksOn`; spec 07, **Made exact by #445**).

### Made exact by #442

- **The state**: `combs`, a record from a deposit's key to its level, cleared by the swarm (an attempt field). A cell with no entry is at level 0. `TUNING.comb`: `asks` 5, `dearer` 2, `honey` 2, `room` 2 (*proposed*). Level n asks `asks × dearer^n` workers for the next, gives honey ×(1 + `honey` × n) and +`room` × n workers' room.
- **`raiseComb {cell}`** waits for the end of focus and breathers; it is legal on a held deposit (yield above 1, not the Heart, not a side hive) while the hive's workers are at least the next level's. The workers are taken from the brood at once.
- **A comb under a building**: a building's cell takes no workers, as before, so a comb under one works only once the building moves. The map draws the building there, and the Inspector's line under it names the comb's level.
- **On the map** a comb is drawn as before (its cells holding the deposit), with one bar a level and no top; on a lost cell it is drawn dashed. Raising a level sends five bees into it (the `comb` flourish, `MapFlourish.tsx`).
- **The Inspector** of a held deposit reads `Comb · level 2 · honey ×5 · next: 20 workers` and offers `Raise comb` in tending, unavailable when it is refused.
- **The Goal** holds only while a deposit is held, no comb on a held cell is raised, and no shell has ever fallen; it no longer waits on the buildings section being disclosed, since the comb is not in it.
- **The plain player** picks among every held deposit (highest yield, then the warmest, then by key) and raises it if its workers are 4× that level's; if that one is too dear it raises none that tending.
- **Propolis**: `TUNING.propolis` (was `allowance`), `TUNING.strength.propolis` (was `point`), `buyPropolis` (was `buyPoint`), a kind's `propolis` (was `points`), a planet's grant `{ type: 'propolis' }`. The Build tab's row reads `Propolis`; a site's line `Site · armoury · 1 propolis`.
- **Save v26** turns a comb building on a deposit into its comb at level 1, removes any other comb building and every comb site with their levels and build-up, drops the comb from the totals, renames `strength.points` to `propolis` and the Grimoire's `Allowance` to `Propolis`.

## The beeline (#452)

Decided by the author on 2026-12-20, in the triage grilling of #424: "Rally seems a bit inadequate for what will be needed - I'm thinking of enhancing or replacing it with a Direction where you can draw a path from the front, connecting cells you want the bees to take in order up to and including the destination." In the prototype's rounds 5 and 6 the author never set the rally marker. *Built by #455* (**Made exact by #455**, below); not played. It replaces every **Rally marker** above.

- **The beeline replaces the rally marker** (GLOSSARY, Beeline). A beeline of one cell is what the marker was.
- **A chain of her cells**, each beside the one before, the first beside the hive's ground. Soldiers, and the champions with them, take them in order, up to and including the last. The target is always the first cell of the chain the hive doesn't hold.
- **Drawn in tending.** Tapping one cell of hers draws the shortest beeline to it: fewest cells from the hive's ground, then the least hold in all, ties by key. Dragging from the hive's ground across her cells draws an exact one. Drawing one replaces the last; one at a time.
- **It is the aim's fourth choice**, where rally was (ADR 0025). Drawing one sets the aim to it. Soldiers who can't reach its next cell strike wide. When its last cell falls the beeline is done, and the aim goes back to what it was before.
- **It keeps its shape** when she retakes ground behind it: the hive works back along it. It is cleared by the player, by its last cell falling, or by the swarm.
- **Choronzon scatters it** (spec 08): on her no beeline can be drawn, and the control is shown unavailable, as the marker's was.
- **On the map** it is drawn as one line through its cells from the hive's ground to a pennant on the last, the cells already taken drawn as done. The look is `DESIGN.md`'s. The readout: `Beeline · 6 cells · 2 taken · ends at depth 9`, or `Beeline · none`.
- **Elsewhere**: ♂'s 3-point talisman (spec 07) is placed by the plain player on the front cell beside the beeline's next cell; where a spec says the rally marker, read the beeline.
- **The plain player** draws none, but a tapped beeline to a waking Halphas (spec 02, **Demons**).

### Made exact by #455

What #455 built, exactly (`src/engine/beeline.ts`; `src/ui/tracing.ts`; `src/pace/beeline.ts`).

- **The orders' `beeline`** is `{ cells, was }` or null: the chain, and the aim it was drawn over (never `beeline`). The aim's fourth choice is `beeline` (was `rally`). `setBeeline { beeline }` (was `setRally`) takes a chain or null; it waits for the end of focus and breathers, and is legal when it changes something and the chain is one (`isChain`): her cells, none twice, the first beside a held cell, each beside the one before. Not on Choronzon (`scattered`). `TUNING.rally` is gone: the beeline has no number.
- **The strike** (`ranked` in `strike.ts`): under the aim `beeline` the next cell (`nextOf`: the first of the chain the hive doesn't hold) goes first when it is on the strike's front (`struckFront`, so ♂'s 2-point reach counts), and `wide` ranks the rest; when it is not, the order is `wide`'s. The champions' post and the plain player's sites read the same next cell (`beelineNext`; `byBeeline` breaks the sites' ties toward it).
- **Done**: in `play`, the second its last cell is taken the beeline is cleared and an aim of `beeline` goes back to `was` (`unlined`), even if cells before it were never taken. The player clearing it does the same. **The swarm** clears it (`begin`), the aim going back to `was`; so does a save begun again by an old migration.
- **The tap** (`shortestBeeline(state, to)`): the fewest of her cells from a cell beside the hive's ground, then the least hold in all (her cells' holds now, summed), ties toward the step from the cell with the lower key. The Inspector's `Beeline` (the pennant before it) draws it on any cell of hers it reaches; on the beeline's last cell it reads `Clear beeline`.
- **The drag** (`tracing.ts`, `mapNavigation.ts`'s `trace`): in tending, off Choronzon, a drag that starts on a held cell beside her ground draws instead of panning (a drag from any other cell still pans; one from a building or site still carries it). Each cell passed over is added if it is hers, beside the last and not on the chain; passing back over the cell before the last takes the last off; before the first of her cells the start may move along the hive's ground. The chain drawn so far is drawn as it goes, and let go it is sent as `setBeeline`.
- **On the map** (`BeelineLine`, `BeelineEnd` in `frontArt.tsx`, `beeline.css`): one ink line, cased in the sheet's ground, from the middle of a held cell beside its first cell (the first such by key; none once she holds them all) through the middle of each of its cells, drawn under the cells' marks; a step into a cell taken is thin and faint (`data-done`); the pennant stands on the last cell. While the aim is not `beeline` both are dashed. The bees of the pennant's cell stand beside it, as beside a building.
- **The readout** `beelineReadout`: `Beeline · 6 cells · 2 taken · ends at depth 9`, or `Beeline · none`. It stands at the left of the map's line, under the map, from the first beeline drawn (`showsBeeline`, its Grimoire entry flagged), `Beeline · none` once cleared, cut short rather than wrapped so the line keeps its height (the review of #459); it is read in the aim row's name while one is drawn (`Aim · beeline · striking depth 4 · Beeline · …`) and on each of its cells' cards in the Inspector (`beeline · 6 cells · …`). A cell's spoken name says `beeline, cell 3` (`, its end`, `, not aimed at`). Choronzon's cards say `beeline scattered`.
- **The Grimoire**: the Rally marker entry is the Beeline entry, flagged when one is first drawn; its figure is a line from the hive's cell through two of hers to the pennant.
- **Save v34** (`src/save/beeline-migration.ts`): a rally marker set is a beeline of that one cell, drawn over `wide`, on whatever cell it stood (it acts once the hive stands beside it); an aim of `rally` is `beeline`, or `wide` with no marker; the Grimoire's Rally marker entry, read or flagged, is its Beeline entry. `rally` is a cut word (`src/words.test.ts`).
- **The plain player** (`drawBeeline`, first in its tending, before its talismans): a tapped beeline to an awake Halphas (spec 02, **Demons**), or with none awake to an awake Raum or Valefor (**The shells' demons**), the one whose tapped beeline has the fewest cells, ties by key. It draws again only when that demon changes; a beeline left once its demon falls ends by itself. ♂'s 3-point talisman goes on the front cell beside the beeline's next cell (spec 07).
