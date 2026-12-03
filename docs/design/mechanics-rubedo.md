# Rubedo mechanics

The fourth arc, built by spec 08 (`docs/spec/08-rubedo.md`, issue #49). Every improvised number and effect of Rubedo is recorded here. `mechanics-citrinitas.md`, `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Rubedo leaves as it was.

## Resistance

The current values of `TUNING.resistance.Rubedo`, each × `swarmFactor`^swarms. `src/engine/tuning-docs.test.ts` checks this table against `TUNING`, so a change to either must change both. Any other resistance table in this doc records how the values were derived, and is history.

<!-- tuning:resistance -->
| Cell | Multiple | Resistance |
|---|---|---|
| Ring 1 | | 1 000 |
| Ring 2 | | 18 000 |
| Ring 3 | | 40 000 |
| Ring 4 | | 100 000 |
| Ring 5 | | 250 000 |
| ☿ sanctum | ×4/3 of ring 2 | 24 000 |
| ♀ sanctum | ×1 of ring 2 | 18 000 |
| ♂ sanctum | ×45 of ring 3 | 1 800 000 |
| ♃ sanctum | ×60 of ring 3 | 2 400 000 |
| Supernals sanctum | ×60 000 of ring 4 | 6 000 000 000 |
| ☽ shell | ×1 of ring 4 | 100 000 |
| ☿ shell | ×1.02 of ring 4 | 102 000 |
| ♀ shell | ×1.05 of ring 4 | 105 000 |
| ☉ shell | ×1.1 of ring 4 | 110 000 |
| ♂ shell | ×1.3 of ring 4 | 130 000 |
| ♃ shell | ×1.6 of ring 4 | 160 000 |
| Swarm factor | ×1.05 per swarm | |

Rubedo's Supernals cell is laid open, so its multiple is never read; it stays in the table because `TUNING` keeps it.

## The arc (#50)

- `arcOf(state)` is Rubedo from the moment the Abyss is crossed (`abyssCrossed`), whatever else holds. It reads only `swarms`, `unsealed` and `abyssCrossed` (ADR 0006); a state without `abyssCrossed` reads as not crossed. A version-18 save with the Abyss crossed loads straight into Rubedo, with no migration.
- `BuiltArc` is every arc, so each arc-keyed record (`arcRules`, `TUNING.resistance`, `TUNING.lockElements`, `GOALS`) must cover Rubedo; the TUNING records are checked with `satisfies`, so a missing arc fails the build.
- Rubedo's rules (`arcRules`): Citrinitas's (automated targeting, `autoBuy`, Spirit, decans, three varieties) plus `autoSwarm`, which is false in every earlier arc. Its radius is 5 (#51, below).
- When the Abyss is crossed the arc changes at once, but the hive it fell in keeps its Citrinitas cells and radius 4: only the Supernals cell opens.
- `TUNING.resistance.Rubedo` is Citrinitas's table with ring 5 added (#51), derived by #63 (below). `TUNING.lockElements.Rubedo` is Citrinitas's list: Water, Air, Earth, Fire.
- The Rubedo Goal list is begun: `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart` (both per hive, as in every arc), `Swarm`. `Swarm` is done once a hive has been founded in Rubedo (`rubedoHive` in `goal.ts`): its Supernals cell open and not among the hive's conquests, which tells a hive founded with the Abyss crossed from the one the Abyss fell in. Later tickets append their items.

## Paths: the anchors, Beth and Gimel (#56)

- **Ends.** `PathInfo.planets` became `PathInfo.ends`: two `PathEnd`s, each a planet or an `Anchor` (`'Kether' | 'Chokmah' | 'Malkuth'`, engine names only; copy says `Heart`, `Supernals` and `ring 5`, `ANCHOR_LABEL`). A path may name its first arc in `PathInfo.from`; the nine Rubedo paths are `from: 'Rubedo'`, so `activePaths(hive, arc)` takes the arc and they are never active before the crossing.
- **The anchor rule** (spec 15, the contact rule; `linksBetween` in `paths.ts`). An anchor is touched by a glyph of the path's other end on it or beside it, or joined to it by Conduits alone. Beside is one `stepsOn` step: a neighbour, or a Thoth, Helios or Nogah link.
  - **Kether** is the Heart, touched from beside it: a glyph stepping on to the Heart, or a run of Conduits from the Heart reaching beside the glyph. Links are the touching glyphs, each paired with the Heart.
  - **Chokmah** is the hive's Supernals cell (`chokmahCell`, `hive.sanctums.Supernals`), touched by a glyph on it or beside it, or joined to it by Conduits alone. Links are the touching glyphs, each paired with the Supernals cell.
  - **Malkuth** is ring 5 (`MALKUTH_RING`) but the Supernals cell, touched by a glyph on such a cell, or a glyph whose Conduit run holds a Conduit on one. Each touching glyph is one link, paired with its own cell when it is on ring 5 (a lone ☽ glyph on ring 5 is ☽–ring 5), else with the first ring-5 Conduit of its run.
  - Strength is `1 + 0.5·ln(links)` over the whole hive. *Superseded:* #56's rule counted the chain bordering the Heart, a glyph on the Supernals cell, and pairs within one component, never a cell with itself.
  - These need nothing from the radius: the rule reads only the hive's contents and its Supernals key, so it holds once ring 5 and the Supernals cell are placeable (#51).
- **Renderer.** A link is a pair of cells, so a Kether path's line runs from the Heart's centre to the glyph, its letter at the midpoint, with no renderer change. The Inspector's first line names the anchor: `ב Beth · Heart–♄ · Magician`.
- **Beth**, Heart–♄ (Magician): `Qi leaving a crystal is drained 50% less`. A glyph on a crystal cell keeps `1 − TUNING.paths.Beth × strength` of its drain, never below none (`WalkContext.crystalDrain`). A per-cell factor on drain, like Kaph's. **0.5**, confirmed by #63.
- **Gimel**, Heart–☉ (High Priestess): `Spirit reaching the Heart +50%`. A walk that arrives at the Heart as Spirit takes `1 + TUNING.paths.Gimel × strength`, once per walk, after `intoTheHeart` (Shemesh) and before honey or the Stone read it. Qi arriving with any other tint is unchanged. It scales qi, never honey (ADR 0001). **0.5**, confirmed by #63.
- **Rates cache.** `hiveRates`'s last key is now `${mode}:${arc}`, since the arc decides both whether Spirit forms and which paths may be active.
- **Grimoire.** Each Rubedo path is a concept of its own (`Beth`, `Gimel`), revealed when the path is first active; its words are in `ui/GrimoirePaths.tsx`.

## Auto-swarm (#55)

- `state.autoSwarm` is `{ on, threshold }`: off with a null threshold in a new game, kept by every swarm (not listed among `SWARM.keeps`, like the auto-buy toggle). The threshold is a non-negative whole number of royal jelly (`isThreshold`; 0 swarms at every credit that can swarm), held as a `Num`.
- `setAutoSwarm { setting }`, an `AutoSwarm` (`{ on, threshold }`), is tending only. It refuses (the very same state) a threshold that is not null or a non-negative whole number, and turning on with no threshold. Turning off keeps the threshold.
- `autoSwarm(state, at)` runs at each point where honey is credited in tending, before auto-buy: `endFocus`, `answerHonesty` with Working, `endBreather`, and a breather or focus session running out in `advanceTo`. It acts only in an arc whose rules have `autoSwarm` (Rubedo), with the setting on, when `canSwarm` holds (so never with a report owed) and `jellyGain` ≥ the threshold. It is the player's `swarm`, then, in the bivouac (spec 13), `buyQueenCheapest` buys one Queen level at a time of the cheapest affordable item (`cheapestQueenItem`: the row's order on a tie, an item at its cap passed over) until none is affordable, then `found`; auto-buy then runs on the new hive, spending its starting honey. A swarm the player takes stops in the bivouac.
- The report just made survives the swarm (a manual swarm clears it) and gains `swarmed`, the jelly paid; the summary adds `Swarmed · +<jelly> royal jelly`. `swarmed` is report-only: `SessionReport.swarmed?` and `BreatherReport` (a `BreatherEntry` with the Stone's `stone` and `swarmed?`); the history keeps the breather entry and the swarm entry apart, as before.
- The Inspector on auto-swarm (`Inspected` `'autoSwarm'`) reads out the setting, `A swarm now · <jelly> royal jelly` (`jellyGain`) and the jelly the last swarm paid, and suggests that (`lastSwarmJelly`) when no threshold is set. What auto-swarm does is the Grimoire's to say, not the Inspector's.
- Disclosure `autoSwarm` and the Grimoire's `Auto-swarm` concept appear from the crossing (`arcRules(arcOf(s)).autoSwarm`).
- Save v19 adds `autoSwarm: { on: false, threshold: null }` (in `atV19`'s `top`, beside the Stone's fields). `isGameState` checks it with `autoSwarmFits`, since the template's null threshold lets `fits` accept anything.

## The Philosopher's Stone (#52)

- **State.** `stone` (a `Num`): the Spirit gathered towards the current Stone. `stonesMade` (a whole number): the Stones completed. Both are kept by every swarm and listed under *Keeps* as `The Stone` and `Stones made`.
- **Filling.** `ArcRules.fillsStone` is true in Rubedo only. There, Spirit arriving at the Heart (`HiveRates.spirit`, meetings and Shemesh alike) makes no honey (`bySource`, `honey` and `forgone` all follow), and `advance` adds it × seconds to `stone` instead: in visible focus at once, in a breather at `TUNING.breather` (×2), in tending never. Other qi at the Heart makes honey as before; the Queen honey multiplier never touches the Stone; diverted Spirit counts against resistance as any qi does, since diversion is taken before the Heart. The released Tide of a breather arrives as Water, so it fills nothing. `stoneRate(state, mode)` is the Spirit qi/s into the Stone (zero before Rubedo).
- **Hidden focus** holds its Spirit in `Away.stone`, beside its honey. Working fills the Stone with it; Not working drops it. Nothing already credited is taken back.
- **Stages.** `TUNING.stone.stages` gives the first Stone's four stage sizes, Black, White, Yellow and Red, filled in turn: `[2e10, 4e10, 8e10, 1.6e11]` Spirit (each double the last, Black about three Supernals' resistances), confirmed by #63, which also makes White, Yellow and Red wait for royal jelly (below). `stoneStage(state)` gives the stage, its index and the share of it filled.
- **Completion.** `fillStone` adds Spirit; each time `stone` reaches the current Stone's total (`stoneTotal(stonesMade)`, the four sizes summed), `stonesMade` rises by 1 and the excess carries over, so one long `advance` across several Stones counts each. `stageSize(k, i)` and `stoneTotal(k)` take the Stone's index so that Multiplicatio (#54) can grow later Stones there.
- **Progress for the summary** is counted in stages (`stoneProgress`: 4 per Stone made, plus the current stage's index and share), so `Stone +6%` is 6% of a stage, the same unit as the Inspector's `Stone · White · 42%`. A session's `Session.stone`, a breather's `Breather.stone` and their reports' `stone` carry it.
- **Readouts.** The Heart's Inspector, in Rubedo, shows `Stone · <stage> · <share>` and `🜀 Spirit · <rate> qi/s into the Stone` in place of the Citrinitas Spirit line (four lines in all). The focus screen shows `Stone · <stage> ▕███░░▏ <share>` where the Conquest bar goes with no target, and beneath it otherwise. The summary and the breather's result end with `· Stone +<share>` when any filled.
- **The mark.** From the crossing the Heart carries an engraved Stone: a ring of four quarters, clockwise from the top, one more engraved (a dim gold fill) per stage the current Stone has completed. Gold and ground only: the stages' colours are names, never hues.
- **Disclosure** `stone` appears in an arc that fills the Stone (`fillsStone`, from the crossing), and the Grimoire's `Stone` entry (titled Philosopher's Stone) with it. `inRubedo` (`arc.ts`) is the one test of the Abyss crossed; `arcOf` reads it.
- **Goal.** After `Swarm`: `Send Spirit into the Heart` (done while Spirit reaches the Heart, and for good once any has gathered towards the Stone), then `Fill the Stone · Black` to `· Red`, each done for good once its stage is filled or a Stone is made, so in every later hive. `Reach ring 5` (#51) goes between `Send Spirit into the Heart` and the first stage.
- **Save v19.** A v18 save migrates with `stone` 0 and `stonesMade` 0, and nothing filled in the running session, its provisional time, an owed report, a running breather or a shown report. The shape check requires `stonesMade` to be a whole non-negative number. Every later Rubedo ticket adds its fields to the same `18:` migration (`atV19` in `save/migrations.ts`).

## The finale (#53)

- **When.** `showsFinale(state)`: `stonesMade ≥ 1`, `finaleSeen` false, the mode tending and no honesty report owed. So a focus session that makes a Stone shows it once the session has ended and its report (if any) is answered, Working or Not working; it never shows on the focus or breather screen. It replaces the whole screen, the Almanac and Grimoire views included, with the session's summary waiting beneath it.
- **The screen** (`ui/Finale.tsx`): the completed Stone (the Heart's mark with all four quarters engraved, inside a gold ring) and the one line `The Stone is made.` No buttons, no other text. Gold and ground only.
- **Leaving it.** A click on it, or any key (a `keydown` listener in `main.tsx`), dispatches `seeFinale`, which sets `finaleSeen`. `seeFinale` changes nothing unless the finale is showing. `finaleSeen` is kept by every swarm and never cleared, so later Stones (Multiplicatio, #54) show nothing.
- **Save v19.** `finaleSeen: false` joins `atV19`'s `top`; the shape check takes its type from the template.

## Radius 5 (#51)

- A hive founded in Rubedo has radius **5**: rings 1–5, all 91 cells mapped, nothing unmapped. The hive the Abyss fell in keeps radius 4 and still draws ring 5 as the Abyss; the map draws the Abyss only there and in Citrinitas hives (`inTheAbyss` is false wherever every ring-5 cell is mapped). `abyssDrawn` is unchanged, so the disclosure and the Grimoire's Abyss entry keep it once seen.
- **Draw order.** Every earlier draw is as in a Citrinitas hive on the same seed: the sanctums, rings 2–4's locks, the Supernals site, the averse shells, the zodiacal shells. Ring 5's locks are drawn **after all of them**, so rings 1–4, the sanctum sites and both shell layouts of a Rubedo hive equal a Citrinitas hive's (`radius5.test.ts`), and the Nigredo, Albedo and Citrinitas digests in `shells.test.ts` are unchanged; the Rubedo digest is pinned there.
- Ring 5's 29 ordinary qliphoth (all but the Supernals cell) are sealed at ring 5's resistance × swarmFactor per swarm, and round(29 × lockShare) = 7 are locked by ring 2's rule, from the arc's lock elements (Water, Air, Earth, Fire; never Spirit). Ring 5 holds no sanctum but the Supernals cell, laid **open** and inside the radius, so a glyph may be placed on it.
- **Ring 5's resistance** is ring 4's × 2.5 (250 000), in `TUNING.resistance.Rubedo.rings[4]`, confirmed by #63. Rubedo's Supernals multiple is kept in the table but never read, since its cell is laid open.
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

## Paths: the Chokmah paths, Aleph, Daleth, Heh and Vav (#57)

Each is `from: 'Rubedo'`, one sentence and one number in `TUNING.paths`, scaled by strength. Every number is confirmed by #63. Fixtures: `src/engine/chokmah-paths.test.ts`.

- **Activation** uses the anchor rule above (spec 15): Daleth, Heh and Vav are active while a glyph of the other end touches the Supernals cell, on it, beside it or by a Conduit run, and count those glyphs. **Aleph's strength is always 1**: its ends, the Heart and the Supernals cell, are one cell each. It is active while Conduits alone join the Heart to the Supernals cell, a deliberate run across rings 1 to 5. *Superseded:* #57 read Chokmah as a glyph on the Supernals cell in one component with the other end.
- **Aleph**, Heart–Supernals (Fool): `The Stone fills +25%`. `intoTheStone(rates)` (`stone.ts`) is the Spirit at the Heart × (1 + `TUNING.paths.Aleph` × strength), applied once to the hive's whole Spirit (ADR 0004). `stoneRate`, and so `advance`, breathers and the Heart's `qi/s into the Stone` line, read it; `HiveRates.spirit` stays the Spirit arriving at the Heart. Spirit makes no honey where it fills the Stone, so Aleph makes none (ADR 0001).
- **Daleth**, Supernals–♄ (Empress): `A crystal’s factor +0.25 per further crystal`. A walk still takes one crystal factor, at its first crystal cell (ADR 0004); with Daleth that factor is `TUNING.crystal` (+ Zain) + `TUNING.paths.Daleth` × strength × (the occupied crystal cells on the walk − 1) (`WalkContext.crystalEach`). A walk with one crystal is unchanged.
- **Heh**, Supernals–☉ (Emperor): `Sources emit +20%`. Every source's emission × (1 + `TUNING.paths.Heh` × strength), once as it is emitted, beside Ayin and Yod. It scales qi, never honey at the Heart (ADR 0001).
- **Vav**, Supernals–♃ (Hierophant): `Zeus’s factor +0.25`. A walk that takes Zeus's factor takes `TUNING.zeus` + `TUNING.paths.Vav` × strength instead (`WalkContext.zeusBonus`), still once per walk. "♃'s ring" is read as the ring of glyphs around Zeus that his factor covers (progression map: ♃ multiplies everything in a surrounding ring); a route that passes no Zeus is unchanged.
- **Renderer.** A Chokmah link is the pair (Supernals cell, glyph), so its line runs from the Supernals cell, letter at the midpoint, with no renderer change; Aleph's runs from the Heart to the Supernals cell. Inspector: `ה Heh · Supernals–☉ · Emperor`.
- **Grimoire.** `Aleph`, `Daleth`, `Heh` and `Vav` are concepts of their own, each revealed when first active; words in `ui/GrimoirePaths.tsx`.

## Paths: Tav, Shin and Qoph, to Malkuth (#58)

- **Activation** (spec 15). Each joins a planet to Malkuth: active in Rubedo while a glyph of the planet stands on a ring-5 cell other than the Supernals cell, or its Conduit run holds a Conduit on one. Each such glyph is one link. *Superseded:* #58 needed a glyph of the planet and another glyph on ring 5 in one component, never a cell with itself.
- **Tav**, ☽–ring 5 (Universe): `Tide fixed +50%`. Wherever Salt fixes Tide on a walk (Luna's step, or a Selene beside the cell), the Tide fixed there counts `1 + TUNING.paths.Tav × strength` times. The qi taken to fix it, and so what flows on and the honey, is unchanged (`WalkContext.tideFixed`). Tide is banked, never honey, until a breather releases it at the Heart (ADR 0001); it is a layout factor, read once per Salt fixing per walk (ADR 0004). **0.5**, confirmed by #63.
- **Shin**, ☿–ring 5 (Judgement): `Qi diverted into ring 5 counts +25%`. A target on ring 5 counts diverted qi `1 + TUNING.paths.Shin × strength` times against its resistance, in `ConquestFactors.counts` beside Teth, Cheth and the Queen row; what flows on is the same, so honey is too. In a radius-5 hive ring 5 is also Teth's outer ring, and the two multiply. **0.25**, confirmed by #63.
- **Qoph**, ♀–ring 5 (Moon): `Qi leaving a ring-5 glyph is drained 50% less`. A glyph on ring 5 keeps `1 − TUNING.paths.Qoph × strength` of its drain, never below none (`WalkContext.rimDrain`), a per-cell factor like Beth's. A glyph on the Supernals cell is on ring 5 and is spared too. **0.5**, confirmed by #63.
- **Grimoire.** `Tav`, `Shin` and `Qoph` are concepts, each revealed when its path is first active; words in `ui/GrimoirePaths.tsx` (`toRing5`).

## Multiplicatio (#54)

- **A query, not an arc.** `multiplicatio(state)` gives `{ made, multiplier }` from `stonesMade` alone: ×1 before the first Stone, then `TUNING.stone.multiplier^(n(n+1)/2)` after *n* (completion *k* multiplies by `multiplier^k`). The triangle is taken in `Num`, so a count of Stones whose square overflows a float stays finite. ADR 0007 is the exception to ADR 0004 that allows it.
- **At emission.** The router multiplies every source's emission once, after Ayin and Yod, so honey, Spirit (and so the Stone), Tide, diversion, Nun's decay and `forgone` all scale. `hiveRates`'s cache key is now `${mode}:${arc}:${stonesMade}`; a state without `stonesMade` counts as none.
- **The next Stone.** A completion carries its excess into a Stone begun again at Black. Stone *k* (index *k* − 1) needs the first Stone's Spirit × `growth^(k−1)` × `multiplier^(k(k−1)/2)`, the multiplier its Spirit is made at (`stageSize(k, i)`, `stoneTotal(k)`), so on the same hive each Stone takes `growth` times the hours of the last. **Deviation from the ticket**, which gave the first's × `growth^(k−1)`: with that, no fixed `growth` keeps each Stone slower than the last once the quadratic exponent outruns it (ADR 0007). `multiplier` 10 and `growth` 2, confirmed by #63.
- **Advance.** Trusted production (visible focus, breathers) is split at the instant a Stone is made, the rest of the step at the new rates, as `pass` splits at a conquest. Hidden focus holds its Spirit unchanged until the report. Each Stone takes longer than the last, so a long advance splits only a few times.
- **Auto-buy past e308.** With honey at least 1e30 times the cheapest sign level, `buyCheapest` first buys in bulk every level below the cost whose levels together take half the honey (a binary search in log10), then goes on one level at a time. Cheapest first buys every level in order of cost, so the levels bought are the same; the honey left may differ in the last digits. Before, honey of e400 took seconds and e20000 minutes.
- **Readouts.** The Heart's Inspector, from the first Stone made, adds `Multiplicatio · <n> · ×<multiplier>` beneath the Stone's stage (five lines in all), and the focus screen shows the same line under its Stone bar. The summary and the breather's result add `The Stone is made · <n>` for a Stone made from the second on; the first is the finale's (#53). Which Stone a report made is read from its `stone` stages against the Stones made (`stoneMadeBy`), so nothing new is kept.
- **Goal.** Rubedo's last item is `Make the Stone again · <n+1>`, never done.
- **Disclosure** `multiplicatio` and the Grimoire's `Multiplicatio` entry appear at the first Stone made.
- **Save.** None: the multiplier is derived from `stonesMade`, already in v19.

## ♂'s second and third varieties (#59)

Both follow ♂'s role, ignition and conquest, tint Fire, and share ♂'s allowance (unchanged: the variety levels grant +1 like any other). They are the entries after Ares in `VARIETIES.Mars`, so each comes at its variety level (3, then 7), but `VARIETY_FROM_ARC` (`hive.ts`, #61) holds them back to Rubedo: before the Abyss is crossed ♂ has Ares alone, whatever its level, and a ♂ level 3 or 7 reached in Citrinitas shows the usual variety-to-come entry. The Greek-then-Hebrew naming of the other planets holds: Enyalios is an epithet of Ares, Madim (מאדים) is ♂'s Hebrew name.

- **Enyalios** (♂ level 3; Mercury, Fire). It charges: besides bordering the target, it diverts into a target that is the first non-empty cell along any of its six straight lines across free cells (open, empty, within the radius), however long (`VarietyInfo.charges`, read by `reachesTarget` in `target.ts`, so the Inspector's diverting line agrees). Anything on the line, a glyph, a Conduit or another qliphah, stops the charge. It passes qi on unchanged, so a glyph out of the qliphoth's drain can feed a conquest down a clear line, beyond Ishtar's two cells. Its diversion is an ordinary glyph's: a quarter, Tzaddi, Peh, Lamed and the rest as before.
- **Madim** (♂ level 7; Sulphur, Fire). A source the qliphoth kindle: it emits `TUNING.madimKindling` (0.5, half a Sol) raw qi/s for each sealed cell beside it within the arc's radius (`VarietyInfo.kindles`, read by the router where it finds sources), and nothing with none; its Sulphur then multiplies that like Sol's. Yod's ring bonus applies; Ayin's does not (it boosts Sol emission only). The same qliphoth drain it, so two beside it give 2 × 0.5 × 2 × 0.9 = 1.8 qi/s at the Heart. It burns at the hive's edge and dims as its neighbours are conquered. The Inspector marks it `source`; the pace runner's `isSource` (`pace/moves.ts`) still reads only `emits`, so the runner does not treat it as a source until the pace tickets place it.

## Marduk and Tzedek (♃'s second and third varieties, #60)

- Both **improvised**, named in the style of Zeus: **Marduk** (the Babylonian god of the planet Jupiter) and **Tzedek** (Hebrew for Jupiter, as the other thirds are named in Hebrew). Both Sulphur, ♃'s principle; their tints are ♃'s two elements (`progression-map.md`): Marduk **Fire** (♐), Tzedek **Air**, as Zeus. Each passes the qi entering it on unchanged but for the tint (its Sulphur acts on geometry, as Zeus's does). **No new number.**
- **Granted only in Rubedo**: appended at indices 1 and 2 of `VARIETIES.Jupiter`, so Marduk at ♃ level 3 (`TUNING.varietyLevels[0]`) and Tzedek at level 7 (`[1]`), both held back by `VARIETY_FROM_ARC` (#61's gate), so an Albedo or Citrinitas ♃ is offered only Zeus whatever its level, and its `Jupiter 3` and `Jupiter 7` variety-to-come entries stand until the crossing. They share ♃'s allowance (ADR 0002); the grants never change it.
- **Marduk: expansion by reach.** Zeus's factor, `TUNING.zeus` (×1.5), on the qi of any walk at the first glyph on it within **two** cells of a Marduk (`VarietyInfo.amplifiesWithin: 2`; Zeus's reach is 1, the glyph and those beside it). Still once per walk, and never twice with a Zeus: the walk takes the larger factor at the first glyph either reaches (`amplifierAt`, `walk.ts`). It is Zeus's factor, so Vav (#57) raises it alike: `TUNING.zeus` + `WalkContext.zeusBonus`, and a Marduk counts as a ♃ glyph for Vav's links. A geometry factor, read from the layout alone (ADR 0004). Fixtures: `src/engine/jupiter-varieties.test.ts`.
- **Tzedek: the Spirit carrier (spec 08).** Tzedek widens a meeting (`VarietyInfo.widens`, `widened` in `meeting.ts`). Where a **true** meeting (`meetingsOf`) is at Tzedek or beside it, Tzedek's cell and every occupied cell beside it join the cells where the qi turns Spirit (`WalkContext.meetings`): every walk passing any of them leaves it as Spirit, before its drain and diversion, as at a meeting. Only true meetings widen, so a cell Tzedek widened widens nothing further, and two Tzedeks each need a meeting of their own beside them; read in one pass, so the order of walks never matters. The widened cells are not meetings: `CellFlow.meeting` stays the true ones, and the cells' `spirit` shows the Spirit flowing on. Before Spirit forms (`ArcRules.spirit`) there are no meetings, so it widens nothing.
- **How it fills the Stone by a fixed rule.** A meeting's Spirit is only the qi of the walks passing through it. Tzedek beside it carries the meeting onto the routes that miss it: place Tzedek beside the meeting, on ring 1 or on the route of another source, and that route's qi, and that of every route through a glyph beside Tzedek, arrives as Spirit. The fixture: FOUR's meeting at (2,0), a third Sol whose route runs beside it through (1,1); with Tzedek there, Ares's walk through the Luna beside him turns Spirit too, so `HiveRates.spirit` rises over the same layout with Hermes (Air, no effect) in his place. In #30's spoke the meeting is Kokab on ring 1; a Tzedek on ring 1 beside it widens it to the next ring-1 cell and the ring-2 cells beside him, so a plain player's fixed rule is: Tzedek on ring 1 beside the spoke's Kokab, the other sources routed in through him or his neighbours.
- **Inspector**: `Each route within two cells of him: qi ×1.5`; `Beside a meeting: the qi leaving him and his neighbours is 🜀 Spirit`. **Grimoire**: `♃ Marduk` and `♃ Tzedek` appear when granted, in place of `Jupiter 3` and `Jupiter 7`.
- **Save**: none. Both are catalogue varieties, which the shape check accepts.

## Pace runner (#62)

Runs default to **270h** (`DEFAULT_HOURS`). Both players share every new rule; each acts only through `apply` (`src/pace/rubedo.ts`).

- **The ♂ and ♃ habits.** From the crossing, a new habit attuned to ♂ (`Training`) and one to ♃ (`Planning`), as the ♄ habit was (#30); the runner works every habit in turn, five from then on. ♃ reaches level 7 (Tzedek) about 85h of credited time later.
- **Auto-swarm.** In Rubedo swarm-on-stall swarms only a true stall, a whole cycle with nothing conquered (#63, below; #62 had it do nothing there); a move keeps auto-swarm on at the threshold the Inspector suggests, the jelly the last swarm paid, set again at each tending, so each hive swarms once it pays what the last one did (a swarm pays at least the threshold, so it never falls). **Improvised**: set only once, at the crossing, it kept a Citrinitas hive's jelly (179 on seed 1), which a Rubedo hive, its jelly raised by the log of Multiplicatio's honey (×12 at e115), paid within nine conquests, so every hive swarmed after one cycle and none grew past ring 1.
- **Ring 5** is targeted like any ring, by the unchanged targeting (`cellsWithin(HIVE_RADIUS)`, nearest ring first). The open Supernals cell's sealed neighbours are targetable from a Rubedo hive's start (#51), but the nearest-ring order never reaches them before rings 1–4, so the plain player does not exploit it.
- **The Spirit route** (`buildSpiritRoute`). Once the Goal line reaches `Send Spirit into the Heart` in a hive founded in Rubedo (its first three items done), while no Spirit fills the Stone, or Tzedek is granted and not on the hive, the plans are tried in a fixed order, and the first that sends Spirit into the Stone is kept (with Tzedek, no less than already goes in). Pieces go on through the meeting rule's `putOn` (#30), and the player's placement lays out what came off.
  - **#30's spoke, with Levanah for Luna and Hermes for Kokab** (improvised): along each direction from the Heart, in DIRECTIONS order, Shemesh on ring 4, Levanah on 3, Kronos on 2, Hermes on 1. Levanah meets: Shemesh and Kronos beside her, Hermes read across Kronos. Spirit is never tinted again, so the route's qi arrives as Spirit. The spec's spoke needs Kokab, ☿ at level 7, which no habit earns (#30 found the same); Levanah closes the meeting with what the player has.
  - **With Tzedek**, the same spoke plus Tzedek on each open ring-3 cell beside the meeting (DIRECTIONS order), tried before the spoke alone: he carries the meeting onto the routes through the glyphs beside him (#60).
- **Decans past e308.** Multiplicatio's honey made the players' decan buying (one level at a time through `apply`) take most of a 270h run. The move is now one action, `buyCheapestDecans` (`auto-buy.ts`): the revealed decan whose next level costs least, DECANS order on a tie, until none is affordable, which first buys in bulk the levels that rule buys first, the same bulk phase (`bulkBought`) as #54's auto-buy for signs. Refused as `buyDecan` is. The players' moves still act only through `apply`.
- **Milestones**: `First Rubedo hive` (`rubedoHive`), `Ring 5 reached` (the Goal's item), `Stone · Black` to `Stone · Red` (the Goal's `Fill the Stone` items), `The Stone is made` (target ~250h), each with its hive. Later Stones are a counted milestone (`Milestone.counted`): `Stone 2` on, each recorded once with the hive it was made in. The Stone is kept by every swarm, so #34's rule (once in each hive) would repeat each Stone in every later hive. The report prints every Stone's hours and hive on one line (`Stones made …`).
- **Flat stretches** (`CHECKS.rubedoGap`): per hive, over 2h, from the Abyss crossed to `The Stone is made` (or the run's end while it is not). Multiplicatio is not judged.
- **Searching guard** (`searching.rubedo.test.ts`, run with `PACE_SEARCHING=1`, and nightly in CI with #31's Citrinitas guard: `searching-guards.yml`, #40): the searching player's first Stone is no more than one hive before the plain player's on seed 42.
- **With #62's provisional tables** the Stone was made in the tending of the crossing on every seed, by the crossing hive's Spirit: the stages (3e11 Spirit in all) are far below the Spirit rates of a hive that crossed. The first Rubedo hive follows one cycle later, and ring 5 two cycles after that. Multiplicatio then ran away (4–40 Stones by 160h across the five seeds, honey past e900 by 270h on seed 1). #63 derived the tables (below).

## Rubedo's tables (#63)

Derived against the plain player (ADR 0005) on seeds 1, 4, 5, 7 and 42; the scan and both players' reports are in `docs/build-log.md` (#63).

- **The stages wait for royal jelly** (engine rule, **improvised**, as the Supernals wait for `abyssJelly`, #31). `TUNING.stone.jelly` is `[0, 1950, 2600, 3070]` (Red 3000 until #89): stage *i* of the **first** Stone fills only once the swarms have paid `jelly[i]` royal jelly in all (`jellyPaid`, from the history). Black waits for none. Until a stage's jelly is paid the Stone holds full at the stages before it (`stoneOpen`, read by `fillStone`): Spirit arriving at the Heart beyond them gathers nothing, and still makes no honey, so the gate changes nothing else a hive does. Multiplicatio's Stones wait for none.
  - **Why.** The Spirit a Rubedo hive sends into the Heart varies a hundredfold between hives and seeds (a hive whose Spirit route picks up a long Sol chain sends 1e11 qi/s where most send 1e8), so by 250h the plain player had gathered 5e13 Spirit on seed 5 and 8e15 on seed 4, in one or two jackpot hives. No stage sizes put the Stone near 250h on more than one seed, and ring 5 and the path numbers do not change that. Royal jelly paid in all grows steadily, 200–260 a Rubedo hive on every seed, so a stage that waits for it fills in much the same hive on every seed.
  - **Red's 3000** is set by the searching guard: at 3200 the plain player makes the Stone at 253.3–259.2h, but the searching player, a swarm ahead in jelly on seed 4, two hives sooner. At 3000 the plain player makes it at 237.5–240.0h and the searching player no more than a hive sooner on every seed. The window is narrow (2989–3009 royal jelly).
  - **Goal line.** Before each stage that waits: `Swarm until <n> royal jelly has been paid in all` (`pay-stone-jelly-<stage>`), done once paid, the stage filled or a Stone made.
  - **Inspector.** While the current stage waits, the Heart's Stone line reads `Stone · White · 0% · waits for 1950 royal jelly paid`.
  - **Save.** None: jelly paid is read from the history.
- **Stage sizes** `[2e10, 4e10, 8e10, 1.6e11]`, kept: with the gate they set only how far into its hive each stage fills, and half or five times them move the Stone by at most 2.5h.
- **Ring 5** at ×2.5 ring 4 (250 000), kept: ×1.5 or ×5 move the Stone by at most 2.5h, since a Rubedo hive auto-swarms at its jelly, not when a ring falls. Rings 1–4 are Citrinitas's, unchanged.
- **The Rubedo paths** (Beth, Gimel, Tav, Shin, Qoph, Aleph, Daleth, Heh, Vav), kept: all nine at half or double move the Stone by at most 5h.
- **Multiplicatio** `multiplier` 10 and `growth` 2, kept: numbers pass e308 at 272.5–303.3h. With `growth` 30 or 300 they do not by 400h (3–6 Stones), against spec 08's "numbers are expected to pass e308".
- **Not exercised.** No player places Madim, Enyalios or Marduk, so `madimKindling` (0.5) and their effects move nothing the runner measures; they keep their #59 and #60 values.

**The players** (both, #63):
- **Past the Abyss, the searching player** makes the plain player's one Sol swap or move (`withSolBeside`), nearest ring first, when nothing diverts into any qliphah as laid out. Before, it did nothing, and its first Rubedo hive waited for ever on seeds 1 and 42: its glyphs bordered no sealed cell once rings 1 and 2 had fallen (seed 42: 30 qliphoth targetable, none fed as laid out; the Sol move finds 13).
- **A true stall swarms in Rubedo**: `swarmOnStall` swarms a hive that conquered nothing in the whole cycle since the last tending, as before the crossing, but without #75's shortcut for a hive with nothing left to target, which would swarm the hive the Abyss fell in at the crossing's tending, a cycle before auto-swarm does. Without it the searching player's crossing hive, which never paid the threshold, waited for ever on seed 4 and 28.3h on seed 5. The plain player never has a cycle with nothing conquered in Rubedo (seeds 1, 4, 5, 7 and 42, to 400h), so none of its hours move.
- **`runPace`'s `until`** stops a run at the end of the first cycle where a condition holds: the pins stop at the first Stone, and the searching guard stops each player once its verdict is settled.

**The spec's readings.**
- "The Stone is completed at about 250h cumulative" is read as 235–265h, the band the registry checks; the plain player makes it at 237.5–240.0h, 10–12.5h early, so that the searching guard holds.
- "Spirit routed into the Heart fills it … across several swarms": with the gate the four stages fill in four hives at least, the crossing hive (Black) and the hives that pay 1950, 2600 and 3070 royal jelly.
- "No flat stretch over 2h in Rubedo hives" (#63's acceptance, `CHECKS.rubedoGap`): **not met**, see the build log. The stretches are in a hive's last hours, when it takes one or two ring-5 cells a cycle until its jelly reaches the auto-swarm threshold, and between shells mid-hive; no table moves them.

## Open design deviations

Left for the maintainer to settle; neither moves a plain-player result.

- **Swarm-on-stall kept in Rubedo** (#63). Spec 08 (Pace runner) says auto-swarm replaces both players' swarm-on-stall rule in Rubedo. #63 keeps a true stall's swarm (a whole cycle with nothing conquered), because without it the searching player's crossing hive, which never paid the threshold, waited for ever on seed 4 and 28.3h on seed 5. The plain player never stalls a whole cycle in Rubedo on the five seeds to 400h, so the rule moves none of its hours.
- **The searching player's `withSolBeside` fallback** (#63). Past the Abyss, when nothing diverts into any qliphah as laid out, the searching player makes the plain player's Sol swap or move. Spec 08 asks for no such rule. Without it the searching player's first Rubedo hive waited for ever on seeds 1 and 42.
