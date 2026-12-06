# 04: Orders and buildings (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

Tending gets its first decisions: what the bees are told to pursue, and what the hive builds and where. After this chunk, tending is a balance of rewriting orders and moving buildings, with buying strength joining in chunk 05 (`docs/vision/README.md`, "Balance tending").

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

## Open, settled when made exact

- The exact numbers, and whether the honey price of buildings scales with the shell.
- Whether moving a building costs anything (a recovery delay, honey), or is free.
- Whether the plan holds a third kind from the start, or waits for planets (chunk 07).
- The Goal lines this chunk adds (e.g. `Deploy a comb on a deposit`).

## Pace targets

The plain player sets default orders and the plan `comb · fort · comb`, and moves a fort to the front's hardest cell in each tending. First deployment within the first session (`progression-map.md`). Lilith may still not fall without chunk 05.
