# Rubedo mechanics

The fourth arc, built by spec 08 (`docs/spec/08-rubedo.md`, issue #49). Every improvised number and effect of Rubedo is recorded here. `mechanics-citrinitas.md`, `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Rubedo leaves as it was.

## The arc (#50)

- `arcOf(state)` is Rubedo from the moment the Abyss is crossed (`abyssCrossed`), whatever else holds. It reads only `swarms`, `unsealed` and `abyssCrossed` (ADR 0006); a state without `abyssCrossed` reads as not crossed. A version-18 save with the Abyss crossed loads straight into Rubedo, with no migration.
- `BuiltArc` is every arc, so each arc-keyed record (`arcRules`, `TUNING.resistance`, `TUNING.lockElements`, `GOALS`) must cover Rubedo; the TUNING records are checked with `satisfies`, so a missing arc fails the build.
- Rubedo's rules (`arcRules`): Citrinitas's (automated targeting, `autoBuy`, Spirit, decans, three varieties) plus `autoSwarm`, which is false in every earlier arc. The radius stays **4** until the radius 5 ticket (#51), so a hive founded in Rubedo is, for now, laid out as a Citrinitas hive with the Abyss crossed (the Supernals cell open).
- When the Abyss is crossed the arc changes at once, but the hive it fell in keeps its Citrinitas cells and radius 4: only the Supernals cell opens.
- `TUNING.resistance.Rubedo` is **provisional**: a copy of Citrinitas's table, until #51 adds ring 5 and the derive ticket tunes it. `TUNING.lockElements.Rubedo` is Citrinitas's list: Water, Air, Earth, Fire.
- The Rubedo Goal list is begun: `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart` (both per hive, as in every arc), `Swarm`. `Swarm` is done once a hive has been founded in Rubedo (`rubedoHive` in `goal.ts`): its Supernals cell open and not among the hive's conquests, which tells a hive founded with the Abyss crossed from the one the Abyss fell in. Later tickets append their items.

## Auto-swarm (#55)

- `state.autoSwarm` is `{ on, threshold }`: off with a null threshold in a new game, kept by every swarm (not listed among `SWARM.keeps`, like the auto-buy toggle). The threshold is a whole number of royal jelly, at least 1, held as a `Num`.
- `setAutoSwarm { on, threshold }` is tending only. It refuses (the very same state) a threshold that is not null or whole and at least 1, and turning on with no threshold. Turning off keeps the threshold.
- `autoSwarm(state, at)` runs at each point where honey is credited in tending, before auto-buy: `endFlow`, `answerHonesty` with Working, `endBreather`, and a breather or flow session running out in `advanceTo`. It acts only in an arc whose rules have `autoSwarm` (Rubedo), with the setting on, when `canSwarm` holds (so never with a report owed) and `jellyGain` ≥ the threshold. It is the player's `swarm`, then auto-buy runs on the new hive, spending its starting honey.
- The report just made survives the swarm (a manual swarm clears it) and gains `swarmed`, the jelly paid; the summary adds `Swarmed · +<jelly> royal jelly`. `swarmed` is report-only: `SessionReport.swarmed?` and `BreatherReport` (a `BreatherEntry` with `swarmed?`); the history keeps the breather entry and the swarm entry apart, as before.
- The Inspector on auto-swarm (`Inspected` `'autoSwarm'`) suggests the jelly the last swarm paid (`lastSwarmJelly`) when no threshold is set.
- Disclosure `autoSwarm` and the Grimoire's `Auto-swarm` concept appear from the crossing (`arcRules(arcOf(s)).autoSwarm`).
- Save v19 adds `autoSwarm: { on: false, threshold: null }`. `isGameState` checks it with `autoSwarmFits`, since the template's null threshold lets `fits` accept anything.
