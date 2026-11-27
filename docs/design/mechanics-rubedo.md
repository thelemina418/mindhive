# Rubedo mechanics

The fourth arc, built by spec 08 (`docs/spec/08-rubedo.md`, issue #49). Every improvised number and effect of Rubedo is recorded here. `mechanics-citrinitas.md`, `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Rubedo leaves as it was.

## The arc (#50)

- `arcOf(state)` is Rubedo from the moment the Abyss is crossed (`abyssCrossed`), whatever else holds. It reads only `swarms`, `unsealed` and `abyssCrossed` (ADR 0006); a state without `abyssCrossed` reads as not crossed. A version-18 save with the Abyss crossed loads straight into Rubedo, with no migration.
- `BuiltArc` is every arc, so each arc-keyed record (`arcRules`, `TUNING.resistance`, `TUNING.lockElements`, `GOALS`) must cover Rubedo; the TUNING records are checked with `satisfies`, so a missing arc fails the build.
- Rubedo's rules (`arcRules`): Citrinitas's (automated targeting, `autoBuy`, Spirit, decans, three varieties) plus `autoSwarm`, which is false in every earlier arc. Its radius is 5 (#51, below).
- When the Abyss is crossed the arc changes at once, but the hive it fell in keeps its Citrinitas cells and radius 4: only the Supernals cell opens.
- `TUNING.resistance.Rubedo` is **provisional**: Citrinitas's table with ring 5 added (#51), until the derive ticket tunes it. `TUNING.lockElements.Rubedo` is Citrinitas's list: Water, Air, Earth, Fire.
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

## Auto-swarm (#55)

- `state.autoSwarm` is `{ on, threshold }`: off with a null threshold in a new game, kept by every swarm (not listed among `SWARM.keeps`, like the auto-buy toggle). The threshold is a whole number of royal jelly, at least 1, held as a `Num`.
- `setAutoSwarm { on, threshold }` is tending only. It refuses (the very same state) a threshold that is not null or whole and at least 1, and turning on with no threshold. Turning off keeps the threshold.
- `autoSwarm(state, at)` runs at each point where honey is credited in tending, before auto-buy: `endFlow`, `answerHonesty` with Working, `endBreather`, and a breather or flow session running out in `advanceTo`. It acts only in an arc whose rules have `autoSwarm` (Rubedo), with the setting on, when `canSwarm` holds (so never with a report owed) and `jellyGain` ≥ the threshold. It is the player's `swarm`, then auto-buy runs on the new hive, spending its starting honey.
- The report just made survives the swarm (a manual swarm clears it) and gains `swarmed`, the jelly paid; the summary adds `Swarmed · +<jelly> royal jelly`. `swarmed` is report-only: `SessionReport.swarmed?` and `BreatherReport` (a `BreatherEntry` with the Stone's `stone` and `swarmed?`); the history keeps the breather entry and the swarm entry apart, as before.
- The Inspector on auto-swarm (`Inspected` `'autoSwarm'`) suggests the jelly the last swarm paid (`lastSwarmJelly`) when no threshold is set.
- Disclosure `autoSwarm` and the Grimoire's `Auto-swarm` concept appear from the crossing (`arcRules(arcOf(s)).autoSwarm`).
- Save v19 adds `autoSwarm: { on: false, threshold: null }` (in `atV19`'s `top`, beside the Stone's fields). `isGameState` checks it with `autoSwarmFits`, since the template's null threshold lets `fits` accept anything.

## The Philosopher's Stone (#52)

- **State.** `stone` (a `Num`): the Spirit gathered towards the current Stone. `stonesMade` (a whole number): the Stones completed. Both are kept by every swarm and listed under *Keeps* as `The Stone` and `Stones made`.
- **Filling.** `ArcRules.fillsStone` is true in Rubedo only. There, Spirit arriving at the Heart (`HiveRates.spirit`, meetings and Shemesh alike) makes no honey (`bySource`, `honey` and `forgone` all follow), and `advance` adds it × seconds to `stone` instead: in visible flow at once, in a breather at `TUNING.breather` (×2), in tending never. Other qi at the Heart makes honey as before; the Queen honey multiplier never touches the Stone; diverted Spirit counts against resistance as any qi does, since diversion is taken before the Heart. The released Tide of a breather arrives as Water, so it fills nothing. `stoneRate(state, mode)` is the Spirit qi/s into the Stone (zero before Rubedo).
- **Hidden flow** holds its Spirit in `Away.stone`, beside its honey. Working fills the Stone with it; Not working drops it. Nothing already credited is taken back.
- **Stages.** `TUNING.stone.stages` gives the first Stone's four stage sizes, Black, White, Yellow and Red, filled in turn. **Provisional**: `[2e10, 4e10, 8e10, 1.6e11]` Spirit (each double the last, Black about three Supernals' resistances), until the derive ticket sets them for the Stone at about 250h. `stoneStage(state)` gives the stage, its index and the share of it filled.
- **Completion.** `fillStone` adds Spirit; each time `stone` reaches the current Stone's total (`stoneTotal(stonesMade)`, the four sizes summed), `stonesMade` rises by 1 and the excess carries over, so one long `advance` across several Stones counts each. `stageSize(k, i)` and `stoneTotal(k)` take the Stone's index so that Multiplicatio (#54) can grow later Stones there.
- **Progress for the summary** is counted in stages (`stoneProgress`: 4 per Stone made, plus the current stage's index and share), so `Stone +6%` is 6% of a stage, the same unit as the Inspector's `Stone · White · 42%`. A session's `Session.stone`, a breather's `Breather.stone` and their reports' `stone` carry it.
- **Readouts.** The Heart's Inspector, in Rubedo, shows `Stone · <stage> · <share>` and `🜀 Spirit · <rate> qi/s into the Stone` in place of the Citrinitas Spirit line (four lines in all). The flow screen shows `Stone · <stage> ▕███░░▏ <share>` where the Conquest bar goes with no target, and beneath it otherwise. The summary and the breather's result end with `· Stone +<share>` when any filled.
- **The mark.** From the crossing the Heart carries an engraved Stone: a ring of four quarters, clockwise from the top, one more engraved (a dim gold fill) per stage the current Stone has completed. Gold and ground only: the stages' colours are names, never hues.
- **Disclosure** `stone` appears from the crossing, and the Grimoire's `Stone` entry (titled Philosopher's Stone) with it.
- **Goal.** After `Swarm`: `Send Spirit into the Heart` (done while Spirit reaches the Heart, and for good once any has gathered towards the Stone), then `Fill the Stone · Black` to `· Red`, each done for good once its stage is filled or a Stone is made, so in every later hive. `Reach ring 5` (#51) goes between `Send Spirit into the Heart` and the first stage.
- **Save v19.** A v18 save migrates with `stone` 0 and `stonesMade` 0, and nothing filled in the running session, its provisional time, an owed report, a running breather or a shown report. The shape check requires `stonesMade` to be a whole non-negative number. Every later Rubedo ticket adds its fields to the same `18:` migration (`atV19` in `save/migrations.ts`).

## The finale (#53)

- **When.** `showsFinale(state)`: `stonesMade ≥ 1`, `finaleSeen` false, the mode tending and no honesty report owed. So a flow session that makes a Stone shows it once the session has ended and its report (if any) is answered, Working or Not working; it never shows on the flow or breather screen. It replaces the whole screen, the Almanac and Grimoire views included, with the session's summary waiting beneath it.
- **The screen** (`ui/Finale.tsx`): the completed Stone (the Heart's mark with all four quarters engraved, inside a gold ring) and the one line `The Stone is made.` No buttons, no other text. Gold and ground only.
- **Leaving it.** A click on it, or any key (a `keydown` listener in `main.tsx`), dispatches `seeFinale`, which sets `finaleSeen`. `seeFinale` changes nothing unless the finale is showing. `finaleSeen` is kept by every swarm and never cleared, so later Stones (Multiplicatio, #54) show nothing.
- **Save v19.** `finaleSeen: false` joins `atV19`'s `top`; the shape check takes its type from the template.

## Radius 5 (#51)

- A hive founded in Rubedo has radius **5**: rings 1–5, all 91 cells mapped, nothing unmapped. The hive the Abyss fell in keeps radius 4 and still draws ring 5 as the Abyss; the map draws the Abyss only there and in Citrinitas hives (`inTheAbyss` is false wherever every ring-5 cell is mapped). `abyssDrawn` is unchanged, so the disclosure and the Grimoire's Abyss entry keep it once seen.
- **Draw order.** Every earlier draw is as in a Citrinitas hive on the same seed: the sanctums, rings 2–4's locks, the Supernals site, the averse shells, the zodiacal shells. Ring 5's locks are drawn **after all of them**, so rings 1–4, the sanctum sites and both shell layouts of a Rubedo hive equal a Citrinitas hive's (`radius5.test.ts`), and the Nigredo, Albedo and Citrinitas digests in `shells.test.ts` are unchanged; the Rubedo digest is pinned there.
- Ring 5's 29 ordinary qliphoth (all but the Supernals cell) are sealed at ring 5's resistance × swarmFactor per swarm, and round(29 × lockShare) = 7 are locked by ring 2's rule, from the arc's lock elements (Water, Air, Earth, Fire; never Spirit). Ring 5 holds no sanctum but the Supernals cell, laid **open** and inside the radius, so a glyph may be placed on it.
- **Ring 5's resistance is provisional**: ring 4's × 2.5 (250 000), in `TUNING.resistance.Rubedo.rings[4]`, until the derive ticket. Rubedo's Supernals multiple is kept in the table but never read, since its cell is laid open.
- The averse and zodiacal shells are still laid; `abyssGated` is false in every hive once the Abyss is crossed, because the Supernals cell is open.
- Targeting and auto-targeting reach ring 5 with no new rule: a ring-5 qliphah is targetable once it borders the hive. The open Supernals cell is part of the hive for bordering, so its sealed neighbours can be targeted from the start of a Rubedo hive, and a glyph placed on it borders them. Ring-5 conquests count toward royal jelly like any other.
- Goal: `Reach ring 5` follows `Send Spirit into the Heart` (#52) and precedes the four `Fill the Stone` items. It is done, per hive, once a ring-5 qliphah within the radius can be targeted and borders an open cell other than the Supernals cell, so the open Supernals cell alone does not count.

## Kaiwan (♄'s third variety, #61)

- **Kaiwan** (Kayvan: the Syriac and Persian name of Saturn, the Kiyyun of Amos 5:26, named in the style of Kronos and Shabbathai), **improvised**: Salt, tints **Earth** (Tav, ♄'s path on the Tree, is Earth's). Its Salt fixes no Tide: like Kronos's and Shabbathai's it is spent on crystals, and it passes qi on unchanged but for the tint. **No new number.**
- **Granted only in Rubedo**, at ♄ level 7 (`TUNING.varietyLevels[1]`), appended at index 2 of `VARIETIES.Saturn`. `ArcRules.varieties` is 3 in Citrinitas as in Rubedo, so a new gate holds it back: `VARIETY_FROM_ARC` (`hive.ts`) names the arc a variety is granted from, and `availableVarieties` (`levels.ts`) grants it only from that arc on. A Citrinitas ♄ at level 7 or more is still offered only Kronos and Shabbathai, and its `Saturn 7` variety-to-come entry ("in a later arc") stands until the crossing. The grant comes alongside the level's +1 allowance and shares ♄'s allowance (ADR 0002): it never changes the allowance. `AllowanceJudged` now carries `abyssCrossed`, so `availableVarieties` sees Rubedo.
- **Restriction**: Kaiwan closes its **inward** sides (`VarietyInfo.closes: 'inward'`). A route can't step between Kaiwan and a cell of the ring inward of it, in either direction; on ring 1 that is the Heart, so it never steps into the Heart. Its steps along its ring and outward stay open. So a route coming in through it must turn along its ring: it is the corner between a Kronos spoke (open only inward and outward) and a Shabbathai ring (open only along it). An edge cell closes two sides, a corner cell one. Same shared step rule (`closes`/`closed` in `stepsOn`, `reach.ts`), so routing and path reach agree, and a Thoth jump, Helios line or Nogah step landing on it from inward is refused. Fixtures: `src/engine/kaiwan.test.ts`.
- **Crystals**: it crystallises exactly as Kronos and Shabbathai do (`crystallises`); the factor is the existing `TUNING.crystal`, once per walk.
- **Inspector**: `Closed toward the Heart; leaves a crystal where its qi passes`. **Map**: the same gold strokes as Kronos's, on the edges it shares with the ring inward of it.
- **Grimoire**: `♄ Kaiwan` appears when it is granted, in place of `Saturn 7`.
- **Save**: none. A Kaiwan is a catalogue variety, which the shape check accepts.
