# Citrinitas mechanics

The third arc, built by spec 07 (`docs/spec/07-citrinitas.md`, issue #17). Every improvised number and effect of Citrinitas is recorded here. `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Citrinitas leaves as it was. All numbers can be tuned through the pace runner. A number marked **provisional** is a placeholder for #31 (Derive Citrinitas's tables) to derive (ADR 0005).

## The arc

- `arcOf(state)` is Citrinitas once ♄ is unsealed (and the hive has swarmed). It reads only `swarms` and `unsealed` (ADR 0006).
- Citrinitas's rules (`arcRules`): radius 4, automated targeting on, `autoBuy` on. `autoBuy` is false in Nigredo and Albedo, so automation is a property of the arc.
- When ♄ falls the arc changes at once, but the hive ♄ fell in keeps its Albedo cells and radius 3. The next hive a swarm founds is a Citrinitas hive, because the generator reads `unsealed`.
- `TUNING.resistance.Citrinitas` is **provisional** (#18): Albedo's table with ring 4 at 100 000. #19 makes it real, and #31 derives it.
- `TUNING.lockElements.Citrinitas` is Water, Air, Earth and Fire, in that order, so a Citrinitas hive draws locks from the same list an Albedo hive with ♂ unsealed does.
- The Citrinitas Goal list is begun (#18, so that every arc-keyed record covers the arc): `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart`, `Swarm` (done once the hive reaches ring 4, so once a hive has been founded in Citrinitas). The Spirit and Abyss tickets add their items.

## The ♄ sanctum and unsealing ♄

- The ♄ cell from #68 and #75 is **adopted** as ♄'s sanctum. It is a ring-4 edge cell, mapped beyond the radius in an Albedo hive once ♂ and ♃ are unsealed and 500 royal jelly has been paid.
- **Targetable beyond the radius.** A sealed sanctum mapped beyond the radius can be targeted once it borders the hive (`isTargetable` asks `isMapped`). Automated targeting follows the same rule, and `nextAutoTarget` looks one ring past the radius for it. Ordinary qliphoth beyond the radius stay unmapped and untargetable.
- **Resistance**: Albedo's ring 3 (40 000) × ♄'s sanctum multiple × `swarmFactor`^swarms. The multiple, `TUNING.resistance.Albedo.sanctums.Saturn`, is **provisional at ×80** (3 200 000 before the per-swarm factor). It replaces the placeholder #68 set, which was never read.
- **Inspector**: the cell reads as every sanctum does (`♄ Sanctum · Saturn`, `Conquering it unseals Saturn`, `Resistance … · …%`) and offers `Target` once it borders the hive. It no longer reads `♄ sanctum · sealed`.
- **Unsealing** goes through the existing sanctum rules: ♄ joins `unsealed` for good, its allowance is 1 (plus its levels), habits can be attuned to it, and ♑ and ♒ open.
- **♑ and ♒ base costs** are **provisional**: Capricorn 250 000 and Aquarius 360 000, after Pisces's 180 000, priced for when ♄ arrives (about 60h).
- **Lock elements**: ♄ adds none, since Earth is already in every arc's list.
- Once conquered, the ♄ cell is open and stays drawn, since `hive.sanctums` still names it. It lies past the hive's radius, so nothing can be placed on it and it borders nothing for targeting.
- **Goal**: Albedo's list continues `Reach the ♄ sanctum` → `Unseal ♄` → `Swarm`. Once ♄ is unsealed the arc is Citrinitas and its list applies.

## Kronos (♄'s first variety)

- **Kronos**: Salt, tints Earth. It arrives in #18 as a plain glyph: its Salt fixes no Tide, and it passes qi on unchanged but for its Earth tint. Inspector line, until #20: `Passes qi on without loss`.
- #20 adds its restriction (two closed sides) and its crystals.

## Grimoire

- **Saturn** appears when the ♄ sanctum is first mapped (`hive.sanctums.Saturn` set).
- **Kronos** appears when ♄ is unsealed.

## Save

- Version 16 (#18). The v15 → v16 migration changes no field: ♄ unsealed and Kronos placed are new values a v15 reader cannot load, so the version rises. Later Citrinitas tickets add their fields to the same migration (`MIGRATIONS[15]`) rather than bumping again.

## Pace runner

- A `♄ unsealed` milestone, target ~60h, recorded with the hive it fell in. With ×80 the plain player unseals ♄ at 57.5–62.5h on seeds 1, 4, 5, 7 and 42 (`docs/build-log.md`, #18).
