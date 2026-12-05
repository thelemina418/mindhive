# Mindhive, the rewrite

The language of the rewrite adopted by ADR 0016: a hive that expands from its Heart into stronger and stronger shells, playing itself out during focus sessions. It binds new design work and the rewrite's code and copy. The root `GLOSSARY.md` still governs the game as built, until the rewrite replaces it.

## Language

### The hive

**Hive**:
The player's own colony, grown from its Heart into the ground of a shell. Only the player's colony is ever called the hive.
_Avoid_: Base, colony, player hive

**Heart**:
The hive's fixed starting cell, where bees hatch.
_Avoid_: Queen, core, base

**Bee**:
A member of the hive that acts on its own during focus sessions and breathers, following the hive's orders: taking ground, fighting, harvesting. Bees alone can carry the hive forward without any building. Bees are a population that hatches by itself; none is bought or placed.
_Avoid_: Unit, minion, troop

**Caste**:
A kind of bee, such as worker or soldier. The player sets the hive's caste mix; the hive hatches to it.
_Avoid_: Class, type, role, unit type

**Order**:
A standing instruction the player gives the bees in tending, which they carry out during sessions without further input: the caste mix, where to push, and one rally marker on the map.
_Avoid_: Command, script, behaviour, AI, gambit

**Building**:
A structure on one cell that strengthens what happens on that cell. It is not an actor: bees act, buildings strengthen.
_Avoid_: Tower, structure, module, glyph

**Deployment**:
The hive putting a planned building onto ground it has just taken, during a session, without the player. Buildings already standing move only in tending.
_Avoid_: Placement (the player's act in tending), spawn, build

**Allowance**:
The budget of points, per category, that the hive's buildings may cost in all. A rarer building costs more of it.
_Avoid_: Slots, cap, supply, inventory

**Deposit**:
A cell richer than others: bees harvesting it make more honey. Deposits differ in yield, never in kind.
_Avoid_: Node, resource tile, mine

**Honey**:
The one in-run currency, harvested by bees and spent on the hive's strength during an attempt. Cleared by a swarm.
_Avoid_: Gold, points, money

### Shells

**Shell**:
A rival hive the hive attacks, each named for a qliphah. Taking its heart defeats it.
_Avoid_: Enemy hive, rival hive, boss, level, stage

**Front**:
The line where the hive's ground meets a shell's. A shell pushes back against it.
_Avoid_: Frontline, border, edge

**Stall**:
The state of a hive whose front holds still against a shell's push back. A stall is never a loss: what the hive holds still harvests, and its strength keeps growing.
_Avoid_: Defeat, loss, stuck, wall

**Swarm**:
The hive leaving one shell, defeated or abandoned, to attempt another. Honey and buildings are cleared; everything permanent stays.
_Avoid_: Prestige, reset, rebirth, retreat

**Ladder**:
The order in which shells open: ten named for the qliphoth, from Lilith to Thaumiel, each larger than the last, with Choronzon between the seventh and the eighth, then numbered shells without end. Defeating a shell for the first time opens the next.
_Avoid_: Levels, tiers, progression track, map list

**Choronzon**:
The shell of Da'ath, in the Abyss between the seven lower shells and the three supernal ones: the hardest stall in the game, and the only shell with a rule of its own. It scatters the hive's rally marker, so it falls to the build alone.
_Avoid_: Abyss boss, gatekeeper, final boss

**Tribute**:
The royal jelly a defeated shell pays, at a small rate, while the hive still holds it, until the player swarms.
_Avoid_: Idle income, interest, passive jelly

**Bivouac**:
The pause between shells, entered by swarming: the player chooses the next shell, takes or sets aside vows, and spends royal jelly on Queen powers, here and nowhere else.
_Avoid_: Shop, lobby, interlude, menu

**Vow**:
A hardship the player binds an attempt to, in return for a larger bounty.
_Avoid_: Challenge, modifier, difficulty, heat

### Permanence

**Royal jelly**:
The bounty for defeating a shell: full the first time, reduced for each later defeat of the same shell. Spent on Queen powers.
_Avoid_: Prestige points, reward, loot

**Queen power**:
A permanent hive-wide upgrade bought with royal jelly.
_Avoid_: Perk, prestige upgrade, talent

**Habit**:
A real-world practice the player works on during focus sessions, attuned to one planet.
_Avoid_: Task, activity, skill

**Planet level**:
A planet's lifelong standing, earned by credited focus time on its habit. It grants options in that planet's domain (castes, building kinds, allowance), never bought with honey.
_Avoid_: Planet XP, rank, tier

**Blessing**:
A planet's hive-wide effect in its domain, growing with its level.
_Avoid_: Buff, aura, bonus

**Achievement**:
A permanent, one-time deed the player collects, each granting a small lasting bonus. Achievements gate nothing.
_Avoid_: Milestone (a design-doc pacing term), trophy, badge, quest
