# 06: The ladder (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

What happens when a shell falls, and how the hive moves on. Royal jelly, tribute, the swarm, the bivouac, Queen powers and vows, and the ladder up to Gha'agsheblah.

## Fixed

- **Defeat.** Taking a shell's heart defeats it. The simulation of the attempt stops. Its **bounty** of royal jelly is paid at once: in full the first time that shell falls, reduced for every later defeat of it.
- **Tribute.** Until the player swarms, a defeated shell pays tribute in royal jelly at a small rate, during sessions and breathers only (the hive is frozen in tending).
- **Swarm.** A tending action, taken at any time. Swarming from a defeated shell or from one still standing (abandoning it, with no bounty) leads to the bivouac. The swarm clears and keeps what `progression-map.md` says.
- **The bivouac.** The pause between attempts, and the only place where the player chooses the next shell (any shell already defeated, or the next one up), takes or sets aside vows, spends royal jelly on Queen powers, and re-attunes habits (ADR 0011). Leaving it begins the next attempt in tending.
- **Queen powers.** Permanent hive-wide strength, bought with royal jelly in the bivouac and nowhere else.
- **Vows.** A hardship the next attempt is bound to, for a larger bounty. Vows stack, and their bounties multiply.
- **The ladder.** The ten qliphoth (`progression-map.md`) in order, each opened by the first defeat of the one before. Each shell's ground is larger and holds harder than the last. Choronzon and the shells beyond Thaumiel are chunk 08's.
- The orders carry from one attempt to the next as written; sites and buildings do not (spec 04, Placement and sites).

## Guardrails

- **A stall is never a loss.** Abandoning is a choice the player makes to gain strength elsewhere, never something forced.
- **Progress is bought or won.** The next shell opens on a defeat, never on jelly paid in all.
- **Farming has a ceiling.** Repeat bounties and tribute together must never make an older shell a better use of time than the next one, once the player could take it.
- **Each shell is its own puzzle by layout, never by a new rule.** Shells differ in size, deposits and how hard they hold. The only shell with a rule of its own is Choronzon (chunk 08).
- **Real time never resets.** Nothing in the bivouac touches habits' history or planet time.

## Settled

Settled by #260, the spec revision that made this framework exact. Where #260 and this file differ, this file wins. Values marked *proposed* start here and are moved by the re-derivation (#269).

- **The changes-of-hands cap is retired.** Spec 02's "at most 5 changes of hands an hour after the first" stops being a target, on Lilith and on every later shell: reaching Lilith's heart in about 3 hours takes about 100 cells (spec 05's open miss, 42 in the second hour), and shells 2–7 are larger. The pace report keeps the count per hour, unjudged. In its place is a **flicker** check (`progression-map.md`, Pacing law): a cell the hive takes and loses back within 10 credited minutes. Target: none, on every shell. It keeps the vision's "Bees strike only ground they could hold" as the measured rule. Spec 05's open miss closes with it. *(Author's decision in #260; the 10-minute window is proposed.)*
- **Shells**, *proposed*. One table, `SHELLS` (`src/engine/shells.ts`), in ladder order from Lilith to Gha'agsheblah. Each entry holds the shell's name, the sphere it is averse to, its columns and rows, its holds (base and growth per depth, and its heart's factor), its push back (base and growth per depth), its deposit odds, and its price factor. The state names the shell attempted (`ladder.shell`), and the map is laid out from the seed and that entry (`layOut(seed, shell)`). The Heart sits at column 0 of the middle row and the shell's heart at the last column of the middle row, as on Lilith; the Heart is the axial origin on every shell, so a cell's depth reads the same everywhere. Lilith keeps her 15 × 9 and chunk 05's tables, so her layout from a seed is unchanged. Shells 2–7 start at 17, 19, 21, 23, 25 and 27 columns by 9, 11, 11, 13, 13 and 15 rows (`ladder.columns`, `ladder.rows`), and hold Lilith's `holds.shell` × `ladder.holds^place` (Lilith's place 0; starting at ×1.25 a place), with the same growth per depth, push back and deposit odds as hers. #269's re-derivation made them 16, 17, 19, 21, 23 and 25 columns, rows as above, holding ×1.1 a place; `TUNING.ladder` holds the current values. Choronzon and the shells beyond Thaumiel are chunk 08's; the table ends at Gha'agsheblah.
- **The current shell's heart** replaces Lilith's wherever it is read: the fall, the front's heart push, the strike's "always worth striking", the return report's distance line (`Samael · 9 cells to her heart`) and its fall line (`Samael falls · 34 min in`), the Goal (`Take Samael's heart`) and the map's heart mark. Neighbours and drawing read the shell's grid.
- **The map** draws each shell at its own grid. It fills the room the layout gives it and opens fitted to the shell's whole ground, the shell's heart in view. The wheel or a pinch zooms (0.8× to 3× fit) and a drag pans, in every mode of play; a drag never counts as a click on a cell, and `Fit` glides back to the fitted view. Pan and zoom are view state: never saved, never a tending action (#298). `npm run measure -- --record --shell ghagsheblah` checks the glance on the largest shell; development builds take `?shell=` for it.
- **Prices across shells**, *proposed*. Strength and building prices are Lilith's × `ladder.prices^place`, rounded to whole honey. The starting value is 1 (flat), and the re-derivation moves it if a later shell's honey outruns its prices. It did: #269 set ×1.75 a place, which keeps the could-afford guardrail on every shell. This settles spec 05's "Prices are flat for Lilith".
- **Bounty**, *proposed*. A shell's first bounty is `bounty.base × bounty.growth^place`. Each later defeat of it pays the first × `bounty.repeat^k`, where k is the defeats of it before. The attempt's vows multiply it. Rounded to whole jelly. Starting values: base 10, growth 1.8, repeat 0.25.
- **Tribute**, *proposed*. A defeated shell pays `tribute.share` of the bounty its last defeat paid, per played hour, accruing per second, until the swarm. It accrues only during sessions and breathers, on the same played time as the hive, so a breather pays at the breather's rate. Starting value: 0.02 an hour.
- **The first Queen powers**, *proposed*. Four (`TUNING.queen`), each with levels costing `price × growth^level` jelly, each effect `factor^level` unless noted, named in the glossary: **Fecund** (a new attempt's brood × factor, 1.5), **Viaticum** (a new attempt starts with `amount × level` honey, 500), **Quickening** (the hatching × factor, 1.25, for good, multiplied with brood strength), and **Temenos** (one level only: the first building placed on held ground in each attempt stands at once with its honey paid, costing its allowance points; the attempt's `temenos` mark, spec 04, Placement and sites, #303; was the build plan's first kind standing on the Heart's ring). Starting prices 5, 8, 12 and 20 jelly, growth ×2. They are bought in the bivouac (`buyPower`), applied by leaving it, and read in the panel as `Fecund · 2 · starting brood ×1.5 · 900 → 1350` (`queenReadout`), and in the Heart's Inspector during an attempt as `Queen powers · Fecund 2 · Temenos`.
- **The first vows**, *proposed*. Three, each a hardship seen on the map, named in the glossary: **Adamant** (the shell recovers × `vows.recovery`, starting ×1.5: fewer notches), **Unwalled** (no fort can be placed or raised; #303, was forts in the build plan never deploying) and **Ascesis** (the brood starts and hatches at × `vows.brood`, starting ×0.75: fewer bees). Each multiplies the bounty by `vows.bounty` (starting ×1.5), and vows stack multiplicatively. They are taken and set aside in the bivouac once two shells have fallen (`takeVow`, `setAsideVow`, `showsVows`), bound by leaving it until the swarm, and read in the panel as `Adamant · bounty ×1.5 · shell recovery ×1.5` (`vowReadout`). A vow fulfilled is a shell defeated under it.
- **Goal lines**, *proposed*, in priority order: in the bivouac, `Take <chosen shell>'s heart`; in an attempt, as now (`Deploy a comb on a deposit` while no comb stands on a deposit), then `Take <shell>'s heart`; once the shell has fallen, `Swarm`. `Lilith has fallen` goes.

## Pace targets

The ladder in `progression-map.md` through Gha'agsheblah (about 61.5 credited hours), with the plain player swarming as soon as a shell falls and spending jelly on the cheapest Queen power. No flat stretch over 3 hours inside any attempt.

This chunk is pace-moving. It owns re-deriving the tables for shells 2–7.
