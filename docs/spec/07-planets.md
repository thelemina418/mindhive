# 07: Planets (framework)

> **Spec 10** ([Pillars, the shells' words and the climb](10-pillars-and-the-climb.md), 2026-12-26) wins where the two differ: time goes to the planet a session is given to, and any number of habits may stand under one (built by #531, which took the old habit rules out of here).

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: planet time, planet levels and their thresholds; that everything a planet gives is derived and never stored.
> - **Taken out by #474**: options, blessings and talismans, with their rules, their numbers and their sections here. What they were is in ADRs 0022 and 0029, in `docs/build-log.md` (**Rewrite 07: Planets**, and #445 and #446 under **The progression**) and in this file's history.
> - **Built by #475**: a planet's level is a free level on its building, half again in its own session (spec 09, Buildings). ☿ has no building until #485, so its levels wait; ☽'s stand on the Shrine from Gamaliel on (#482).

*A framework: the structure and guardrails are fixed, the numbers open. Made exact just before it is built (`00-overview.md`).*

Real hours raise the planets. Each planet's level is earned by the focus given to it. The planets are the rewrite's one symbolic set that is also a mechanic, because they tie the game to the player's real practices.

## Fixed

- **Planet level** comes from the planet's time, on the built game's thresholds (`planetLevels` and `sunLevels`), so an imported player keeps the levels they had. ☉ levels from all credited focus, on its own table.
- **What a planet gives is never bought** with honey or jelly, and never lost.
- **It is derived** from `planetTime` through `planetLevel`, never stored, so no swarm, habit moved or archived, or save can take it away or hold one the hours don't support.

## Guardrails

- **Symbolism names things, never adds a system** (bible principle 9).
- **An imported player is shown what they carry once**, in one quiet plate, and never again.

## Settled

- **The plain player gives its sessions to the seven planets in turn**, ☉ included. *(Author's decision.)* ☉ levels from all of it; every other planet gets about a seventh.
- **A level crossed mid-session** acts from the second it is reached: its free level works at once (#475).

### Disclosure

- *Changed by #569: the planet row and a planet's card are gone. Each planet's level is on its segment in the session planner, whose band fills with the way to the next, and on its row in the Almanac, both from the first level any planet reaches (`showsPlanets`). Since #571 the seven levels are also read on the line over the Inspector, and the session's planet's in the header while it runs ([spec 09](09-the-deeper-hive.md), #571). The next two rules are as they stood before.*
- **The planet row is disclosed when any planet first has a level** (`showsPlanets`; until #474, when the first option was granted). ☉ reaches level 1 at 0:30 of credited focus. Each planet shows its symbol and level, the next session's planet marked; a click opens it in the Inspector.
- **A planet's card** in the Inspector: its name and level, what it means (the player's own line, else what it suits), and the hours toward the next level (`To level 4` · `6 / 9 h`). What a level gives is read on its building's row (`12 + 3`).
- **An imported player, or a save that already holds a planet's level when chunk 07 arrives, is shown one quiet plate**, once, listing its planets' levels. A new game never sees it.
- **The Goal** never speaks of a planet.
