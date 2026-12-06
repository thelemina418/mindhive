# 04: Orders and buildings (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

Tending gets its first decisions: what the bees are told to pursue, and what the hive builds and where. After this chunk, tending is a balance of rewriting orders and moving buildings, with buying strength joining in chunk 05 (`docs/design/vision.md`, "Balance tending").

## Fixed

### Orders

Three dials, set only in tending, acting from the next played second:

- **Caste mix**: the share of soldiers among the hive's bees, in 5% steps. The hive hatches toward it. Bees already hatched don't change caste.
- **Push**: `wide` (shallowest ground first), `deposits` (toward the nearest richest deposit), `heart` (toward the shell's heart). It ranks the cells soldiers strike, nothing else.
- **Rally marker**: one cell on the map, or none. Soldiers favour front cells near it, and deployment favours ground near it.

The orders panel is on the first screen (the seventh thing). Each dial shows its effect as a readout, e.g. `Soldiers · 35% · strike 21/s`.

### Buildings

- A building strengthens what happens on its own cell, and sometimes the cells beside it. It never acts: bees act, buildings strengthen.
- Two kinds to start: the **comb** (its cell holds more workers, and they make more honey) and the **fort** (its cell, and held cells beside it, recover hold faster). The prototype's values are the starting point: comb ×3 yield, +2 workers; fort ×4 recovery; points comb 1, fort 2.
- The **allowance** is a budget of points that standing buildings may cost in all. A rarer kind costs more points.
- The **build plan** is an ordered list of kinds, at most 8. During a session the hive **deploys** the next kind onto ground it holds, when it can pay the building's honey and the points are free, then moves to the next kind in the plan, cycling. Where it deploys is a fixed rule per kind (a comb on the richest free deposit, a fort on the front where the push back is hardest, both drawn toward the rally marker).
- In tending the player edits the plan, moves standing buildings to other held cells, and takes buildings down, which frees their points but returns no honey.
- Ground lost to the shell loses its building, and the points return.
- A deployment is shown as it happens: the building engraves itself onto its cell. The return report counts `Deployed · 2 · comb · fort`.

## Guardrails

- **The build carries itself out.** Nothing about buildings needs the player during a session. A hive with an empty plan still plays itself out on bees alone.
- **Each tending has a building decision worth revisiting.** As the front moves, the best cell for a fort moves with it, and a comb's best deposit changes as deposits are taken. If the pace runner's plain player never moves a building after the first hour, the kinds or the deployment rule are wrong.
- **Orders are small agency, not the pace lever.** Keep the push even where its numbers matter little (the prototype's lesson).
- **No building kind is only a number.** Each must change where the player wants it to stand.
- The first screen gains exactly one thing (the orders). The build plan appears when the first building can be afforded.

## Settled

Made exact by #244. Where this file and #244 differ, this file wins.

- **Prices are flat** per kind in this chunk, in `TUNING`, starting at the prototype's: comb 150 honey, fort 400. Whether and how they scale with the shell is chunk 06's to settle when the next shell opens.
- **Moving a standing building is free**: no honey and no delay. It is a tending action, not a deployment.
- **The Goal** gains `Deploy a comb on a deposit`, ahead of `Take Lilith's heart`. It holds while no comb stands on a cell of yield above 1 and Lilith stands, derived from the map with no flag, so losing that comb's ground brings it back.
- **The plan holds two kinds until planets** (chunk 07). No third kind in this chunk.
- **Exact numbers** start at the prototype's: comb ×3 honey and +2 workers, 1 point; fort ×4 recovery, 2 points; allowance 3, one budget (categories and planet grants are chunk 07's); rally pull 2.5 per cell. The pace-owning ticket re-derives them.
- **The caste mix** is a whole percent from 0 to 100 in steps of 5, 35 by default (`TUNING.castes.soldiers`). Each step's hatched bees go to the caste short of the share until it is reached, then split at it. Soldiers are the floor of the soldier brood, workers the floor of the rest.
- **The push** ranks the strikable front by one key, then by depth, hold and key: `wide` depth; `deposits` the least, over the shell's deposits, of the distance to one less its yield ÷ 4; `heart` the distance to Lilith's heart. With a rally marker, `TUNING.rally.pull` × the cell's distance to it is added to the key. The shares (60/25/15) and Lilith's heart always being strikable are unchanged.
- **Buildings in play**: a comb cell's worth is its yield × `comb.yield` and it takes `perCell + comb.workers` workers; recovery is per cell, × `fort.recovery` on a fort's cell and the held cells beside it, and `judge` uses it; ground lost to the shell loses its building, counted as lost.
- **Deployment** is checked each step, after taking and losing ground: the plan's next kind deploys when its honey and points are free and `deploySite(state, kind)` gives a cell, at most one a step. Otherwise the plan waits on that kind; it never skips, and it cycles. A comb goes to the richest free held cell, a fort to the free hive front cell with the most push back, cells no fort covers first; ties toward the rally marker, then by key; never the Heart.
- **Every order and building action** (`setCastes`, `setPush`, `setRally`, the plan's edits, `moveBuilding`, `takeDown`) waits for the end of focus and breathers, and is legal only when it changes something.
- **The readouts**: `Soldiers · 35% · strike 21/s` (the strike per second now), `Push · heart · striking depth 4` (the depth of the cell taking the strike's largest share, or `nothing to strike`), `Rally · depth 5 · 2 front cells near` or `Rally · none`, and `Allowance · 3 of 3`.
- **The build plan** appears when honey reaches the cheapest kind's price, or once any building has deployed. The return report gains `Deployed · <n> · <kinds>` and `Buildings lost · <n> · <kinds>` after `Deposits`, each left out at zero.
- **Save v7** fills default orders, the default plan at its first kind, no buildings, zero totals, and a soldier brood that casts the bees as they were.

## Pace targets

The plain player sets default orders and the plan `comb · fort · comb`, and moves a fort to the front's hardest cell in each tending. First deployment within the first session (`progression-map.md`). Lilith may still not fall without chunk 05.
