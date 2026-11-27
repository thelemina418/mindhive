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
