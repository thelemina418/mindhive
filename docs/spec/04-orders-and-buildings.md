# 04: Orders and buildings (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`). Revised by #303 for ADR 0018: the build plan is replaced by placement and sites; see **Placement and sites** below, which wins over anything earlier in this file.*

Tending gets its first decisions: what the bees are told to pursue, and what the hive builds and where. After this chunk, tending is a balance of rewriting orders and moving buildings, with buying strength joining in chunk 05 (`docs/design/vision.md`, "Balance tending").

## Fixed

### Orders

Three dials, set only in tending, acting from the next played second:

- **Caste mix**: the share of soldiers among the hive's bees, in 5% steps. The hive hatches toward it. Bees already hatched don't change caste.
- **Push**: `wide` (shallowest ground first), `deposits` (toward the nearest richest deposit), `heart` (toward the shell's heart). It ranks the cells soldiers strike, nothing else.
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
- **Orders are small agency, not the pace lever.** Keep the push even where its numbers matter little (the prototype's lesson).
- **No building kind is only a number.** Each must change where the player wants it to stand.
- The first screen gains exactly one thing (the orders). The buildings section appears, under the orders, when the first building can be afforded.

## Settled

Made exact by #244, then revised by #303 (ADR 0018): the bullets struck through below are replaced by **Placement and sites**. Where this file and #244 differ, this file wins.

- **Prices are flat** per kind in this chunk, in `TUNING`, starting at the prototype's: comb 150 honey, fort 400. Whether and how they scale with the shell is chunk 06's to settle when the next shell opens.
- **Moving a standing building is free**: no honey and no delay. It is a tending action, not a deployment.
- **The Goal** gains `Place a comb on a deposit` (#303; was `Deploy …`), ahead of `Take Lilith's heart`. It holds while no comb stands on a cell of yield above 1 and Lilith stands, derived from the map with no flag, so losing that comb's ground brings it back. *(#305, approved by the author on 2026-12-09: it holds only once the buildings section is disclosed, so a new game's first Goal is `Take Naamah's heart`; spec 06, Naamah, the threshold. #325, decided on 2026-12-10: and only until the first shell ever falls, since each swarm clears the buildings and the line would come back on every attempt; spec 06, Goal lines.)*
- **Two kinds until planets** (chunk 07). No third kind in this chunk.
- **Exact numbers** start at the prototype's: comb ×3 honey and +2 workers, 1 point; fort ×4 recovery, 2 points; allowance 3, one budget (categories and planet grants are chunk 07's); rally pull 2.5 per cell (the push's key only, since #303). The pace-owning ticket re-derives them.
- **The caste mix** is a whole percent from 0 to 100 in steps of 5, 35 by default (`TUNING.castes.soldiers`). Each step's hatched bees go to the caste short of the share until it is reached, then split at it. Soldiers are the floor of the soldier brood, workers the floor of the rest.
- **The push** ranks the strikable front by one key, then by depth, hold and key: `wide` depth; `deposits` the least, over the shell's deposits, of the distance to one less its yield ÷ 4; `heart` the distance to Lilith's heart. With a rally marker, `TUNING.rally.pull` × the cell's distance to it is added to the key. The shares (60/25/15) and Lilith's heart always being strikable are unchanged.
- **Buildings in play**: a comb cell's worth is its yield × `comb.yield` and it takes `perCell + comb.workers` workers; recovery is per cell, × `fort.recovery` on a fort's cell and the held cells beside it, and `judge` uses it; ground lost to the shell loses its building, counted as lost.
- ~~**Deployment** is checked each step, after taking and losing ground: the plan's next kind deploys when its honey and points are free and `deploySite(state, kind)` gives a cell, at most one a step. Otherwise the plan waits on that kind; it never skips, and it cycles. A comb goes to the richest free held cell, a fort to the free hive front cell with the most push back, cells no fort covers first; ties toward the rally marker, then by key; never the Heart.~~ Replaced by #303.
- **Every order and building action** (`setCastes`, `setPush`, `setRally`, `place`, `moveBuilding`, `takeDown`) waits for the end of focus and breathers, and is legal only when it changes something.
- **The readouts**: `Soldiers · 35% · strike 21/s` (the strike per second now), `Push · heart · striking depth 4` (the depth of the cell taking the strike's largest share, or `nothing to strike`), `Rally · depth 5 · 2 front cells near` or `Rally · none`, and `Allowance · 3 of 3` (the points standing buildings cost; sites cost none until raised).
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

## Pace targets

The plain player sets default orders, marks sites from its list `comb · fort · comb` (**Placement and sites**, The plain player), and moves a fort to the front's hardest cell in each tending. First deployment within the first session (`progression-map.md`); a building placed standing (Temenos's) counts as a deployment (#308, the author's decision). Lilith may still not fall without chunk 05.
