# Rubedo mechanics

The fourth arc, built by spec 08 (`docs/spec/08-rubedo.md`, issue #49). Every improvised number and effect of Rubedo is recorded here. `mechanics-citrinitas.md`, `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Rubedo leaves as it was.

## The arc (#50)

- `arcOf(state)` is Rubedo from the moment the Abyss is crossed (`abyssCrossed`), whatever else holds. It reads only `swarms`, `unsealed` and `abyssCrossed` (ADR 0006); a state without `abyssCrossed` reads as not crossed. A version-18 save with the Abyss crossed loads straight into Rubedo, with no migration.
- `BuiltArc` is every arc, so each arc-keyed record (`arcRules`, `TUNING.resistance`, `TUNING.lockElements`, `GOALS`) must cover Rubedo; the TUNING records are checked with `satisfies`, so a missing arc fails the build.
- Rubedo's rules (`arcRules`): Citrinitas's (automated targeting, `autoBuy`, Spirit, decans, three varieties) plus `autoSwarm`, which is false in every earlier arc. Its radius is 5 (#51, below).
- When the Abyss is crossed the arc changes at once, but the hive it fell in keeps its Citrinitas cells and radius 4: only the Supernals cell opens.
- `TUNING.resistance.Rubedo` is **provisional**: Citrinitas's table with ring 5 added (#51), until the derive ticket tunes it. `TUNING.lockElements.Rubedo` is Citrinitas's list: Water, Air, Earth, Fire.
- The Rubedo Goal list is begun: `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart` (both per hive, as in every arc), `Swarm`. `Swarm` is done once a hive has been founded in Rubedo (`rubedoHive` in `goal.ts`): its Supernals cell open and not among the hive's conquests, which tells a hive founded with the Abyss crossed from the one the Abyss fell in. Later tickets append their items.

## Radius 5 (#51)

- A hive founded in Rubedo has radius **5**: rings 1–5, all 91 cells mapped, nothing unmapped. The hive the Abyss fell in keeps radius 4 and still draws ring 5 as the Abyss; the map draws the Abyss only there and in Citrinitas hives (`inTheAbyss` is false wherever every ring-5 cell is mapped). `abyssDrawn` is unchanged, so the disclosure and the Grimoire's Abyss entry keep it once seen.
- **Draw order.** Every earlier draw is as in a Citrinitas hive on the same seed: the sanctums, rings 2–4's locks, the Supernals site, the averse shells, the zodiacal shells. Ring 5's locks are drawn **after all of them**, so rings 1–4, the sanctum sites and both shell layouts of a Rubedo hive equal a Citrinitas hive's (`radius5.test.ts`), and the Nigredo, Albedo and Citrinitas digests in `shells.test.ts` are unchanged; the Rubedo digest is pinned there.
- Ring 5's 29 ordinary qliphoth (all but the Supernals cell) are sealed at ring 5's resistance × swarmFactor per swarm, and round(29 × lockShare) = 7 are locked by ring 2's rule, from the arc's lock elements (Water, Air, Earth, Fire; never Spirit). Ring 5 holds no sanctum but the Supernals cell, laid **open** and inside the radius, so a glyph may be placed on it.
- **Ring 5's resistance is provisional**: ring 4's × 2.5 (250 000), in `TUNING.resistance.Rubedo.rings[4]`, until the derive ticket. Rubedo's Supernals multiple is kept in the table but never read, since its cell is laid open.
- The averse and zodiacal shells are still laid; `abyssGated` is false in every hive once the Abyss is crossed, because the Supernals cell is open.
- Targeting and auto-targeting reach ring 5 with no new rule: a ring-5 qliphah is targetable once it borders the hive. The open Supernals cell is part of the hive for bordering, so its sealed neighbours can be targeted from the start of a Rubedo hive, and a glyph placed on it borders them. Ring-5 conquests count toward royal jelly like any other.
- Goal: `Reach ring 5` follows `Swarm`. It is done, per hive, once a ring-5 qliphah within the radius can be targeted and borders an open cell other than the Supernals cell, so the open Supernals cell alone does not count.
