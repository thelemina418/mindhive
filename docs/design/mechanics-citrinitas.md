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

## Decans (#24)

- **The 36 decans**, `DECANS` in `src/engine/decans.ts`: three per sign, in zodiac order, ids `Aries I` to `Pisces III`. Rulers follow the Chaldean order (♄ ♃ ♂ ☉ ♀ ☿ ☽) from ♂ at ♈ I, the Golden Dawn attributions: ♈ ♂ ☉ ♀, ♉ ☿ ☽ ♄, ♊ ♃ ♂ ☉, ♋ ♀ ☿ ☽, … ♓ ♄ ♃ ♂.
- **Revealed** when its sign is at level 10 or more in Citrinitas (`revealDecans`, run after every action and every `advance`/`advanceTo`, before the Grimoire's reveal). So when ♄ falls, every sign already at 10 reveals its decans at the next action. `revealedDecans` is permanent, kept by every swarm. A v15 save loads with none revealed; they appear at its first action.
- **Buying**: `buyDecan { decan, max, at }`, tending only, no honesty report owed, revealed only. Cost `base × growth^level`. Max-buy shares the zodiac's rule (`affordLevels` in `geometric.ts`), so a bulk buy spends exactly what single buys would. Levels are cleared on swarm. *Resets* reads `Zodiac and decan purchases`; *Keeps* gains `Revealed decans`.
- **One effect form.** Every decan multiplies its ruler's qi on a route that passes through its shape: the route's factor for that planet is `1 + Σ bonus × level` over that planet's decans whose shape cells the route passes. The factor is taken once per route walk at the first glyph of the planet, beside (multiplied with) the signs' ruler multiplier: decans of one planet sum, never compound (ADR 0004). The shape is a layout condition and never depends on a level. Honey is still made only at the Heart (ADR 0001).
- **Shapes** (`src/engine/shapes.ts`): `line`, three of the ruler's glyphs in consecutive cells along one axis; `triangle`, three mutually adjacent; `ring`, six on every neighbour of one cell (the centre may hold anything). A glyph is in a shape's cells if it belongs to any instance of it. The Inspector shows `Shape met` when any instance stands on the hive.
- **Effect lines** are generated from the data: `Routes through three ♂ in a line: ♂ qi +20% a level` (line), `three ☉ in a triangle` (triangle), `six ♀ ringing a cell` (ring).
- **♈–♋ (chosen in #24)**, **provisional** numbers:

| Decan | Ruler | Shape | Bonus a level | Base | Growth |
|---|---|---|---|---|---|
| ♈ I | ♂ | line | +20% | 6 000 000 | 1.8 |
| ♈ II | ☉ | triangle | +30% | 12 000 000 | 1.8 |
| ♈ III | ♀ | ring | +60% | 24 000 000 | 1.8 |
| ♉ I | ☿ | line | +20% | 600 000 | 1.8 |
| ♉ II | ☽ | triangle | +30% | 1 200 000 | 1.8 |
| ♉ III | ♄ | line | +20% | 2 400 000 | 1.8 |
| ♊ I | ♃ | line | +20% | 200 000 | 1.8 |
| ♊ II | ♂ | triangle | +30% | 400 000 | 1.8 |
| ♊ III | ☉ | ring | +60% | 800 000 | 1.8 |
| ♋ I | ♀ | line | +20% | 8 000 | 1.8 |
| ♋ II | ☿ | triangle | +30% | 16 000 | 1.8 |
| ♋ III | ☽ | ring | +60% | 32 000 | 1.8 |

  Rings go to ☉ ☽ ♀, whose allowance runs largest; ♂ ♃ ♄, whose glyphs are few, get lines or a triangle. A ring asks six glyphs, so it pays most.
- **Base and growth rule** (all 36, provisional): base = 100 × its sign's base cost, ×2 for II and ×4 for III; growth 1.8. Bonus 0.2 for a line, 0.3 for a triangle, 0.6 for a ring. All in `TUNING.decans`.
- **♌–♓ are placeholders for #25**: each takes I a line, II a triangle, III a ring (`DEFAULT_SHAPES` in `decans.ts`), with the same bonus rule, so a revealed ♌ decan already works. #25 chooses their shapes and lines.
- **The row**: `DecanRow`, below the zodiac row, gold and ground only, revealed decans only, one `<li>` per sign. Readout `♈ II · ☉ · 3 · 6.99e7` (the spec's `4.1M` is written in the game's own number format). Click buys +1, shift-click buys max. Inspector: readout, effect line, `Shape met` or `Shape not met`.
- **Disclosure** `decans` once the first decan is revealed. **Grimoire** `Decans` at the first reveal.
- **Save**: `decans` and `revealedDecans` added by `MIGRATIONS[15]` (v16). The shape check accepts only known decan ids, as levels (whole, non-negative) and as revealed entries.

## Grimoire

- **Saturn** appears when the ♄ sanctum is first mapped (`hive.sanctums.Saturn` set).
- **Kronos** appears when ♄ is unsealed.

## Save

- Version 16 (#18). The v15 → v16 migration changes no field: ♄ unsealed and Kronos placed are new values a v15 reader cannot load, so the version rises. Later Citrinitas tickets add their fields to the same migration (`MIGRATIONS[15]`) rather than bumping again.

## Pace runner

- A `♄ unsealed` milestone, target ~60h, recorded with the hive it fell in. With ×80 the plain player unseals ♄ at 57.5–62.5h on seeds 1, 4, 5, 7 and 42 (`docs/build-log.md`, #18).
