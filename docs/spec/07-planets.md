# 07: Planets (framework)

> **Spec 10** ([Pillars, the shells' words and the climb](10-pillars-and-the-climb.md), 2026-12-26) wins where the two differ: time goes to the planet a session is given to, and any number of habits may stand under one. Not built.

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: planet time, planet levels and their thresholds; one habit a planet, and re-attuning at the swarm; that everything a planet gives is derived and never stored.
> - **Taken out by #474**: options, blessings and talismans, with their rules, their numbers and their sections here. What they were is in ADRs 0022 and 0029, in `docs/build-log.md` (**Rewrite 07: Planets**, and #445 and #446 under **The progression**) and in this file's history.
> - **Built by #475**: a planet's level is a free level on its building, half again in its own session (spec 09, Buildings). ☿ has no building until #485, so its levels wait; ☽'s stand on the Shrine from Gamaliel on (#482).

*A framework: the structure and guardrails are fixed, the numbers open. Made exact just before it is built (`00-overview.md`).*

Real hours raise the planets. Each planet's level is earned by credited focus on its habit. The planets are the rewrite's one symbolic set that is also a mechanic, because they tie the game to the player's real practices.

## Fixed

- **Planet level** comes from the planet's time, on the built game's thresholds (`planetLevels` and `sunLevels`), so an imported player keeps the levels they had. ☉ levels from all credited focus, on its own table.
- **What a planet gives is never bought** with honey or jelly, and never lost.
- **It is derived** from `planetTime` through `planetLevel`, never stored, so no swarm, re-attunement, archive or save can take it away or hold one the hours don't support.

## Guardrails

- **Symbolism names things, never adds a system** (bible principle 9).
- **An imported player is shown what they carry once**, in one quiet plate, and never again.
- **Habits keep their meaning** (ADR 0011): one practice per planet, re-attuned only at the swarm (ADR 0028).

## Settled

- **The plain player keeps seven habits**, one a planet (☉ included, ADR 0013), made before its first session and worked in turn. *(Author's decision.)* ☉ levels from all of it; every other planet gets about a seventh.
- **A level crossed mid-session** acts from the second it is reached: its free level works at once (#475).

### Disclosure

- **The planet row is disclosed when any planet first has a level** (`showsPlanets`; until #474, when the first option was granted). ☉ reaches level 1 at 0:30 of credited focus. Each planet shows its symbol and level, the next session's habit's planet marked; a click opens it in the Inspector.
- **A planet's card** in the Inspector: its name and level, its habit or `no habit`, and the hours toward the next level (`To level 4` · `6 / 9 h`). What a level gives is read on its building's row (`12 + 3`).
- **An imported player, or a save that already holds a planet's level when chunk 07 arrives, is shown one quiet plate**, once, listing its planets' levels. A new game never sees it.
- **The Goal** never speaks of a planet.
