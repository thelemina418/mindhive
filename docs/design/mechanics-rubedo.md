# Rubedo mechanics

The fourth arc, built by spec 08 (`docs/spec/08-rubedo.md`, issue #49). Every improvised number and effect of Rubedo is recorded here. `mechanics-citrinitas.md`, `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Rubedo leaves as it was.

## The arc (#50)

- `arcOf(state)` is Rubedo from the moment the Abyss is crossed (`abyssCrossed`), whatever else holds. It reads only `swarms`, `unsealed` and `abyssCrossed` (ADR 0006); a state without `abyssCrossed` reads as not crossed. A version-18 save with the Abyss crossed loads straight into Rubedo, with no migration.
- `BuiltArc` is every arc, so each arc-keyed record (`arcRules`, `TUNING.resistance`, `TUNING.lockElements`, `GOALS`) must cover Rubedo; the TUNING records are checked with `satisfies`, so a missing arc fails the build.
- Rubedo's rules (`arcRules`): Citrinitas's (automated targeting, `autoBuy`, Spirit, decans, three varieties) plus `autoSwarm`, which is false in every earlier arc. The radius stays **4** until the radius 5 ticket (#51), so a hive founded in Rubedo is, for now, laid out as a Citrinitas hive with the Abyss crossed (the Supernals cell open).
- When the Abyss is crossed the arc changes at once, but the hive it fell in keeps its Citrinitas cells and radius 4: only the Supernals cell opens.
- `TUNING.resistance.Rubedo` is **provisional**: a copy of Citrinitas's table, until #51 adds ring 5 and the derive ticket tunes it. `TUNING.lockElements.Rubedo` is Citrinitas's list: Water, Air, Earth, Fire.
- The Rubedo Goal list is begun: `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart` (both per hive, as in every arc), `Swarm`. `Swarm` is done once a hive has been founded in Rubedo (`rubedoHive` in `goal.ts`): its Supernals cell open and not among the hive's conquests, which tells a hive founded with the Abyss crossed from the one the Abyss fell in. Later tickets append their items.

## Paths: the anchors, Beth and Gimel (#56)

- **Ends.** `PathInfo.planets` became `PathInfo.ends`: two `PathEnd`s, each a planet or an `Anchor` (`'Kether' | 'Chokmah' | 'Malkuth'`, engine names only; copy says `Heart`, `Supernals` and `ring 5`, `ANCHOR_LABEL`). A path may name its first arc in `PathInfo.from`; the nine Rubedo paths are `from: 'Rubedo'`, so `activePaths(hive, arc)` takes the arc and they are never active before the crossing.
- **The anchor rule** (`anchorCells(hive, component, anchor)` in `paths.ts`, used by `linksBetween`):
  - **Kether** is the Heart. It stands in a component when some cell of the component steps on to the Heart as routes step (`stepsOn`: a neighbour, or a Thoth or Helios link). The Heart still joins no component, so two chains beside it stay two.
  - **Chokmah** is a glyph on the hive's Supernals cell (`chokmahCell`, `hive.sanctums.Supernals`).
  - **Malkuth** is each glyph on ring 5 (`MALKUTH_RING`) other than the Supernals cell.
  - Links are the distinct pairs of cells standing for the two ends in one component, never a cell with itself (a lone ☽ glyph on ring 5 is not ☽–ring 5). Strength is `1 + 0.5·ln(links)` over the strongest component, as before; for a Kether path, links is the count of the other end's glyphs in the chain bordering the Heart.
  - These need nothing from the radius: the rule reads only the hive's contents and its Supernals key, so it holds once ring 5 and the Supernals cell are placeable (#51).
- **Renderer.** A link is a pair of cells, so a Kether path's line runs from the Heart's centre to the glyph, its letter at the midpoint, with no renderer change. The Inspector's first line names the anchor: `ב Beth · Heart–♄ · Magician`.
- **Beth**, Heart–♄ (Magician): `Qi leaving a crystal is drained 50% less`. A glyph on a crystal cell keeps `1 − TUNING.paths.Beth × strength` of its drain, never below none (`WalkContext.crystalDrain`). A per-cell factor on drain, like Kaph's. **0.5, provisional** until the derive ticket.
- **Gimel**, Heart–☉ (High Priestess): `Spirit reaching the Heart +50%`. A walk that arrives at the Heart as Spirit takes `1 + TUNING.paths.Gimel × strength`, once per walk, after `intoTheHeart` (Shemesh) and before honey or the Stone read it. Qi arriving with any other tint is unchanged. It scales qi, never honey (ADR 0001). **0.5, provisional.**
- **Rates cache.** `hiveRates`'s last key is now `${mode}:${arc}`, since the arc decides both whether Spirit forms and which paths may be active.
- **Grimoire.** Each Rubedo path is a concept of its own (`Beth`, `Gimel`), revealed when the path is first active; its words are in `ui/GrimoirePaths.tsx`.

## Kaiwan (♄'s third variety, #61)

- **Kaiwan** (Kayvan: the Syriac and Persian name of Saturn, the Kiyyun of Amos 5:26, named in the style of Kronos and Shabbathai), **improvised**: Salt, tints **Earth** (Tav, ♄'s path on the Tree, is Earth's). Its Salt fixes no Tide: like Kronos's and Shabbathai's it is spent on crystals, and it passes qi on unchanged but for the tint. **No new number.**
- **Granted only in Rubedo**, at ♄ level 7 (`TUNING.varietyLevels[1]`), appended at index 2 of `VARIETIES.Saturn`. `ArcRules.varieties` is 3 in Citrinitas as in Rubedo, so a new gate holds it back: `VARIETY_FROM_ARC` (`hive.ts`) names the arc a variety is granted from, and `availableVarieties` (`levels.ts`) grants it only from that arc on. A Citrinitas ♄ at level 7 or more is still offered only Kronos and Shabbathai, and its `Saturn 7` variety-to-come entry ("in a later arc") stands until the crossing. The grant comes alongside the level's +1 allowance and shares ♄'s allowance (ADR 0002): it never changes the allowance. `AllowanceJudged` now carries `abyssCrossed`, so `availableVarieties` sees Rubedo.
- **Restriction**: Kaiwan closes its **inward** sides (`VarietyInfo.closes: 'inward'`). A route can't step between Kaiwan and a cell of the ring inward of it, in either direction; on ring 1 that is the Heart, so it never steps into the Heart. Its steps along its ring and outward stay open. So a route coming in through it must turn along its ring: it is the corner between a Kronos spoke (open only inward and outward) and a Shabbathai ring (open only along it). An edge cell closes two sides, a corner cell one. Same shared step rule (`closes`/`closed` in `stepsOn`, `reach.ts`), so routing and path reach agree, and a Thoth jump, Helios line or Nogah step landing on it from inward is refused. Fixtures: `src/engine/kaiwan.test.ts`.
- **Crystals**: it crystallises exactly as Kronos and Shabbathai do (`crystallises`); the factor is the existing `TUNING.crystal`, once per walk.
- **Inspector**: `Closed toward the Heart; leaves a crystal where its qi passes`. **Map**: the same gold strokes as Kronos's, on the edges it shares with the ring inward of it.
- **Grimoire**: `♄ Kaiwan` appears when it is granted, in place of `Saturn 7`.
- **Save**: none. A Kaiwan is a catalogue variety, which the shape check accepts.
