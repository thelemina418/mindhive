# 06: The ladder (framework)

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: Propylaia's place, formation, look and first screen; the Tree; the swarm, completion and reliquaries (Between shells); Redeemed spheres; Regnum; the vows' hardships, their levels, how those open, and Legion.
> - **Replaced by spec 09**: the four Queen powers, by one a lever; what a vow pays, and that it is taken only on a shell already beaten; every virtue but Regnum. The kit and Temenos are cut. The act called scouting is called marking.
> - **Parked**: Aeons, Arcana and instincts, The paths' virtues, Demons in the Aeons.

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`). Revised by #304, approved by the author on 2026-12-09: each shell's ground is a formation, not a grid of columns and rows (spec 02, **Formations**). The notes marked #304 below say what it changed; spec 02's **Formations** wins over anything else here.*

*Revised by #305, approved by the author on 2026-12-09: **Propylaia, the threshold** below puts a shell before Lilith, and wins over anything else here that names Lilith as the first shell.*

*Revised by #327, decided by the author on 2026-12-10: the bivouac draws the ladder as the Tree of Life instead of listing the shells (**The Tree** below). Where this file speaks of the bivouac's list, read the Tree.*

*Revised on 2026-12-17, the author's decisions after round 5 of Lilith's tending prototype (ADRs 0020 and 0021): **Propylaia and Hekate** and **Redeemed spheres** below rename the threshold shell, give the hive a guide who speaks, and open each Queen power by a shell's first defeat. They win over anything else in this file where the two differ. The rename is built (#339): the code and the copy name her Propylaia, and so does this file. Hekate and the redeemed spheres are not built: there the code follows the rest of this file.*

*Revised on 2026-12-18, after six played rounds of Lilith's tending prototype (ADRs 0019 and 0023): **Lilith, as played** below sets her time, her elites and her deposits by play. Not built.*

*Revised on 2026-12-19, the author's decisions in the triage grilling of #399, #421 and #423 (ADRs 0027 and 0028): **Between shells** below retires the bivouac and tribute, spends royal jelly in any tending, swarms by itself to a scouted shell when a heart falls, brings a kit to each attempt, pays for a shell's completion and for reliquaries, and gives the plain player its new rules. It wins over anything else in this file, and over any other spec's mention of the bivouac or tribute, where the two differ. Built by #443 (save v27); what the build settled is under **Made exact by #443** at the end of that section.*

*Revised on 2026-12-19, the author's decisions in the triage grilling of #419, #420, #422 and #425 (ADRs 0029 and 0030): **Vows in levels, Queen powers and virtues** below replaces Unwalled with Vigil, gives vows levels, splits the spheres' virtues from the Queen powers, and makes Regnum Malkuth's virtue. It wins over anything else in this file, **Redeemed spheres** included, where the two differ. Its **Queen powers** part is built by #443, the steps and prices kept as they stood for the re-derivation (#435) to set, and its **Vows** part by #444, to level III; its **Virtues** part (Regnum) by #448, with **The spheres' virtues** from Somnium to Largitas (**Made exact by #448**); Constantia and Sapientia are not built.*

What happens when a shell falls, and how the hive moves on. Royal jelly, tribute, the swarm, the bivouac, Queen powers and vows, and the ladder up to Gha'agsheblah.

## Fixed

- **Defeat.** Taking a shell's heart defeats it. The simulation of the attempt stops. Its **bounty** of royal jelly is paid at once: in full the first time that shell falls, reduced for every later defeat of it.
- **Tribute.** Until the player swarms, a defeated shell pays tribute in royal jelly at a small rate, during sessions and breathers only (the hive is frozen in tending).
- **Swarm.** A tending action, taken at any time, offered at the foot of the tending panel under its sections (#322; was in the session bar). Swarming from a defeated shell or from one still standing (abandoning it, with no bounty) leads to the bivouac. The swarm clears and keeps what `progression-map.md` says.
- **The bivouac.** The pause between attempts, and the only place where the player chooses the next shell (any open shell: Propylaia, any shell already defeated, or the next one up; #305), takes or sets aside vows, spends royal jelly on Queen powers, and re-attunes habits (ADR 0011). The shells are chosen from the ladder drawn as the Tree of Life (#327; **The Tree** below). Leaving it begins the next attempt in tending.
- **Queen powers.** Permanent hive-wide strength, bought with royal jelly in the bivouac and nowhere else.
- **Vows.** A hardship the next attempt is bound to, for a larger bounty. Vows stack, and their bounties multiply.
- **The ladder.** The ten qliphoth (`progression-map.md`) in order, each opened by the first defeat of the one before. *(#305: Propylaia, the threshold, before them, open from the start; her first defeat opens Lilith.)* Each shell's ground is larger and holds harder than the last. *(#304: each shell's formation is her own, and she holds harder than the last; she grows harder by formation and hold, not area, within the glance.)* Choronzon and the shells beyond Thaumiel are chunk 08's.
- The orders carry from one attempt to the next as written; sites and buildings do not (spec 04, Placement and sites).

## Guardrails

- **A stall is never a loss.** Abandoning is a choice the player makes to gain strength elsewhere, never something forced.
- **Progress is bought or won.** The next shell opens on a defeat, never on jelly paid in all.
- **Farming has a ceiling.** Repeat bounties and tribute together must never make an older shell a better use of time than the next one, once the player could take it.
- **Each shell is its own puzzle by layout, never by a new rule.** Shells differ in size, deposits and how hard they hold. *(#304: in formation, deposits and how hard they hold.)* The only shell with a rule of its own is Choronzon (chunk 08).
- **Real time never resets.** Nothing in the bivouac touches habits' history or planet time.

## Settled

Settled by #260, the spec revision that made this framework exact. Where #260 and this file differ, this file wins. Values marked *proposed* start here and are moved by the re-derivation (#269).

- **The changes-of-hands cap is retired.** Spec 02's "at most 5 changes of hands an hour after the first" stops being a target, on Lilith and on every later shell: reaching Lilith's heart in about 3 hours takes about 100 cells (spec 05's open miss, 42 in the second hour), and shells 2–7 are larger. The pace report keeps the count per hour, unjudged. In its place is a **flicker** check (`progression-map.md`, Pacing law): a cell the hive takes and loses back within 10 credited minutes. Target: none, on every shell. It keeps the vision's "Bees strike only ground they could hold" as the measured rule. Spec 05's open miss closes with it. *(Author's decision in #260; the 10-minute window is proposed.)*
- **Shells**, *proposed*. One table, `SHELLS` (`src/engine/shells.ts`), in ladder order from Lilith to Gha'agsheblah. Each entry holds the shell's name, the sphere it is averse to, its columns and rows, its holds (base and growth per depth, and its heart's factor), its push back (base and growth per depth), its deposit odds, and its price factor. The state names the shell attempted (`ladder.shell`), and the map is laid out from the seed and that entry (`layOut(seed, shell)`). The Heart sits at column 0 of the middle row and the shell's heart at the last column of the middle row, as on Lilith; the Heart is the axial origin on every shell, so a cell's depth reads the same everywhere. Lilith keeps her 15 × 9 and chunk 05's tables, so her layout from a seed is unchanged. *(#304: each entry's columns and rows gave way to her formation (`Shell.formation`, from `FORMATIONS`), the Heart at the axial origin with its three cells east, her heart where the formation puts it, and depth counted along the ground. `ladder.columns` and `ladder.rows` now size only the rectangle an attempt saved before #304 plays on to its swarm (`groundOf`); #308 retires them with the tables.)* Shells 2–7 start at 17, 19, 21, 23, 25 and 27 columns by 9, 11, 11, 13, 13 and 15 rows (`ladder.columns`, `ladder.rows`), and hold Lilith's `holds.shell` × `ladder.holds^place` (Lilith's place 0; starting at ×1.25 a place), with the same growth per depth, push back and deposit odds as hers. #269's re-derivation made them 16, 17, 19, 21, 23 and 25 columns, rows as above, holding ×1.1 a place; `TUNING.ladder` holds the current values. Choronzon and the shells beyond Thaumiel are chunk 08's; the table ends at Gha'agsheblah. *(#308: one entry a place in `ladder.holds` and `ladder.growth`, Propylaia first, Thaumiel last, each set for her formation's depth: a shell holds `holds.shell × ladder.holds[i] × ladder.growth[i]^depth`, Choronzon × `abyss.holds` besides, each harder than the last at depth 1 (the Ladder rule). Shell 11 holds Thaumiel's entry × `ladder.numbered.holds`, each numbered shell after × `ladder.numbered.step` a place, growing by `ladder.numbered.growth` a depth. `holds.growth` and the old columns and rows are gone; `RECTANGLES_BEFORE_304` keeps the rectangles fixed.)*
- **The current shell's heart** replaces Lilith's wherever it is read: the fall, the front's heart aim, the strike's "always worth striking", the return report's distance line (`Samael · 9 cells to her heart`) and its fall line (`Samael falls · 34 min in`), the Goal (`Take Samael's heart`) and the map's heart mark. Neighbours and drawing read the shell's grid.
- **The map** draws each shell at its own grid *(#304: her formation's cells, no gap drawn, fitted to the formation's bounds)*. It fills the room the layout gives it and opens fitted to the shell's whole ground, the shell's heart in view. The wheel or a pinch zooms (0.8× to 3× fit) and a drag pans, in every mode of play; a drag never counts as a click on a cell, and `Fit` glides back to the fitted view. Pan and zoom are view state: never saved, never a tending action (#298). `npm run measure -- --record --shell ghagsheblah` checks the glance on the largest shell; development builds take `?shell=` for it.
- **Prices across shells**, *proposed*. Strength and building prices are Lilith's × `ladder.prices^place`, rounded to whole honey. The starting value is 1 (flat), and the re-derivation moves it if a later shell's honey outruns its prices. It did: #269 set ×1.75 a place, which keeps the could-afford guardrail on every shell. This settles spec 05's "Prices are flat for Lilith". *(#321: stingers' first level is the one exception, `strength.stingers.first` honey on every shell, so a level is in reach at the end of every attempt's first session; spec 05, Settled. Retired by #343: every kind's first level is Propylaia's 50 or Lilith's 88, and past her Lilith's × `ladder.prices^place`; spec 05, The tended hive.)*
- **Bounty**, *proposed*. A shell's first bounty is `bounty.base × bounty.growth^place`. Each later defeat of it pays the first × `bounty.repeat^k`, where k is the defeats of it before. The attempt's vows multiply it. Rounded to whole jelly. Starting values: base 10, growth 1.8, repeat 0.25.
- **Tribute**, *proposed*. A defeated shell pays `tribute.share` of the bounty its last defeat paid, per played hour, accruing per second, until the swarm. It accrues only during sessions and breathers, on the same played time as the hive, so a breather pays at the breather's rate. Starting value: 0.02 an hour.
- **The first Queen powers**, *proposed*. Four (`TUNING.queen`), each with levels costing `price × growth^level` jelly, each effect `factor^level` unless noted, named in the glossary: **Fecund** (a new attempt's brood × factor, 1.5), **Viaticum** (a new attempt starts with `amount × level` honey, 500), **Quickening** (the hatching × factor, 1.25, for good, multiplied with brood strength), and **Temenos** (one level only: the first building placed on held ground in each attempt stands at once with its honey paid, costing its allowance points; the attempt's `temenos` mark, spec 04, Placement and sites, #303; was the build plan's first kind standing on the Heart's ring). Starting prices 5, 8, 12 and 20 jelly, growth ×2. They are bought in the bivouac (`buyPower`), applied by leaving it, and read in the panel as `Fecund · 2 · starting brood ×1.5 · 900 → 1350` (`queenReadout`), and in the Heart's Inspector during an attempt as `Queen powers · Fecund 2 · Temenos`.
- **The first vows**, *proposed*. Three, each a hardship seen on the map, named in the glossary: **Adamant** (the shell recovers × `vows.recovery`, starting ×1.5: fewer notches), **Unwalled** (no fort can be placed or raised; #303, was forts in the build plan never deploying) and **Ascesis** (the brood starts and hatches at × `vows.brood`, starting ×0.75: fewer bees). Each multiplies the bounty by `vows.bounty` (starting ×1.5), and vows stack multiplicatively. They are taken and set aside in the bivouac once two shells have fallen (`takeVow`, `setAsideVow`, `showsVows`), bound by leaving it until the swarm, and read in the panel as `Adamant · bounty ×1.5 · shell recovery ×1.5` (`vowReadout`). A vow fulfilled is a shell defeated under it.
- **Goal lines**, *proposed*, in priority order: in the bivouac, `Take <chosen shell>'s heart`; in an attempt, as now (`Deploy a comb on a deposit` while no comb stands on a deposit), then `Take <shell>'s heart`; once the shell has fallen, `Swarm`. `Lilith has fallen` goes. *(#305: `Place a comb on a deposit` holds only once the buildings section is disclosed, so a new game's first Goal is `Take Propylaia's heart`; **Propylaia, the threshold** below. #325, decided by the author on 2026-12-10: it holds only until the first shell ever falls, `ladder.defeats` empty; on every attempt after, the Goal goes straight to `Take <shell>'s heart`.)*

## Propylaia, the threshold

*#305, approved by the author on 2026-12-09, with every decision below as recommended, and built by #305: Propylaia stands first in `SHELLS` (`src/engine/shells.ts`), her formation is `PROPYLAIA` (`src/engine/formations.ts`) and her look is in `src/ui/sigils.ts`. Values marked *open* are #308's to re-derive; each starts from the suggestion given, marked provisional in `TUNING`.*

**The author's decisions (2026-12-09)**: (1) her place in the arithmetic is −1; (2) her hold, prices and bounty are open for #308, her first bounty buying at least Fecund's first level; (3) a fixed ×4 deposit in her court at `3,-2`; (4) `Place a comb on a deposit` waits for the buildings section, on every shell; (5) saves past Lilith see her opened, not defeated, with no migration; (6) vows and Iterum stay as written. Her formation, the open door, is approved. Her sigil was redrawn at the author's asking, to be sinister (**Her look** below).

Propylaia (`GLOSSARY.md`) is the threshold shell: first on the ladder, open from the start, small enough to fall within the first session or two, so the whole loop (fall, bounty, swarm, bivouac) is seen early. She is a shell like any other: no rule of her own, and she can be retaken.

### As played

*Decided by the author on 2026-12-16, from six played rounds of the Naamah tending prototype (ADR 0019; `prototypes/naamah-tending/README.md` on that prototype's branch). It wins over anything else in this section where the two differ, and is not built (spec 02, The tended hive, Push back).*

- **Her numbers are set by play**, not derived: spec 02's table, **Propylaia as played**. Her cells hold 1,000 at every depth and her heart 2,000; she presses nothing. #308's entry for her (7,281 × 1.2^depth) is replaced when this is built. She is easy by her size, and hard only where the hive arrives cold.
- **Her time**: about **1:20**, within 1:10 to 1:45, where it was about 1 hour within 0:40 to 1:40. The author took her at 81:29, 89:38 and 76:36 played in rounds 4 to 6, in sessions of 25 minutes. In round 6 three tendings carried the attempt, each a pivot point. The glossary's "within the first session or two" becomes "within the first few sessions".
- **Her deposits are fixed, two of them**: `3,-2` in her court, as decision 3 has it, and `4,2` in her chamber. Nothing else is rolled on her. Both were played at ×2, where decision 3 and the glossary's yields give ×4. *Open*: ×4 on these rules, or ×2 as a yield of the glossary's.
- **Her elites**: stout at `4,0`, the chamber's first cell behind her door; close at `5,1` and mending at `6,-1`, both beside her heart. The stout door was the attempt's turning point in round 5, where the author found little to answer it with; with harrying it fell in under eleven minutes in round 6 with no tending spent on it, which the author accepted for the first shell. The close cell fell late and the mending cell was never taken in round 6.
- **Her prices**: strength from 50 honey a kind, ×1.5 a level; an allowance point 700 honey, ×2.2 (specs 04 and 05, The tended hive). Buildings cost no honey. The hive begins with 160 honey and one point, so her first tending has a level to buy and a building to place.
- **Her bounty, her place, her look and her formation's shape stand.**
- **Temenos**, which pays a first building's honey, has nothing to pay once a building costs none. What it gives instead is open, with the rest of the swarm's layer.
- **Elites as a lever for vows** seemed "promising" to the author and are not designed. *(#424: taken up as the vow Legion; **Demons in the Aeons**, below.)*

### Her place

- **First on the ladder, before Lilith.** A new game starts on her (`initialState`'s shell is `propylaia`), and every new hive the built-save import lays out does too.
- **Open from the start.** Her first defeat opens Lilith. Every other opening is unchanged: each shell from Gamaliel on opens on the first defeat of the one before.
- **Averse to no sphere.** `averse` is null, as on a numbered shell. Her Grimoire entry, shown from the first screen as Lilith's was, reads `Averse to no sphere` in Lilith's entry's place; Lilith's entry appears when she opens, as every later shell's does.
- **No number.** She is not counted in the ladder's places: Lilith stays place 0, Thaumiel place 10, and `Shell 11` onward are unchanged in name, id, seed and formation. In the engine's arithmetic her place is **−1**, one rung below Lilith on every curve that reads a place (prices, bounty) and first in the holds table (`ladder.holds`, `ladder.growth`; #308), so the ladder's rule "each holds harder, and costs more, than the last" holds at her rung too, and no other shell's table moves. Nothing on screen shows a place.
- **Considered**: Propylaia at place 0, every other shell one place up. Rejected: every shell from Lilith on would hold ×`ladder.holds` and cost ×`ladder.prices` more than #291 and #308 tune them for, and `Shell 11` would either sit at place 12 or be renamed.

### Her formation

Drawn by hand (`PROPYLAIA`; spec 02, Formations), keeping every rule `flaw` checks: **the open door**. A small court round the Heart; a wall of gaps with one door in it, a pass one cell wide (`3,0`); beyond it a chamber, with a gap hung in it just before her heart (`6,0`), so the hive goes round it above or below. 27 cells, her heart 7 deep along the ground (Lilith's is 17), 109 px a cell at fit.

- **Size**, *open*: 27 cells and her heart 7 deep to start; #308 may move it within 20 to 35 cells and 5 to 9 deep (`formation.test.ts` pins the bounds).
- **A deposit in her court** (decision 3): one ×4 deposit fixed at `3,-2` (depth 3, the court's far corner), the rest rolled as on every shell. Rolled alone, about 1 seed in 6 gives her no deposit within 4 cells of the Heart, and then the first deposit and the comb on it wait for the chamber. A fixed deposit is layout, not a rule: a formation may name deposits, and any later shell's could. A formation names it in its art (`4` or `8` for a fixed deposit's yield; `Formation.deposits`); `layOut` still rolls that cell, so every other cell's deposit is the one its seed always gave it, and `flaw` refuses a fixed deposit off the ground, on a heart or beside the Heart.

### Her look

Her hue is a cold rose, `#d4808c`, ΔE00 21 off Lilith's violet (`side-hues.test.ts` checks at least 20). Her sigil, an original drawing, is **the open door made a maw**: a doorframe whose lintel ends in one thorn, one curved fang hanging from the lintel and one rising from the sill to meet it, and the door's leaf hanging askew beside the frame. It is drawn on her heart and cut through her ground, as every shell's is; nothing hangs from the lintel but the fang, so it never reads as a gallows. *(The first drawing, a plain doorway with a ring on its lintel, read as a door pictogram beside Lilith's eye and hook; the author asked for it to be made wicked. The second, a lintel thorned like a briar with four fangs and a barbed hinge, blurred into a smudge on her heart; #311 cut it to one thorn and two bold fangs, so it reads as cleanly as Lilith's.)*

### Her hold and bounty

A framework: the shapes are fixed here, the numbers *open* for #308, starting from these.

- **Holds and push back**: her own entry, first in the holds table (#308): `holds.shell × ladder.holds[0] × ladder.growth[0]^depth`, with Lilith's heart factor, push back and deposit odds. As re-derived by #308: her cells 7,281 × 1.2^depth, her heart (7 deep) ≈ 26,100 (Lilith's ≈ 241,000, 17 deep at × 1.2253). She is easy by her shallow heart and her entry, the softest on the ladder.
- **Prices**: Lilith's × `ladder.prices^−1` (today ×0.57: a comb 86 honey, a fort 229), so the Buildings and Strength sections disclose within her first session.
- **Bounty**: `bounty.base × bounty.growth^−1`, today 10 ÷ 1.8 → **6 jelly**, × `bounty.repeat^k` on later defeats (1, then 0). Guardrail, for #308 to keep: her first bounty buys at least the first level of the cheapest Queen power (Fecund, 5 jelly), so the first bivouac shows a real choice. Tribute is `tribute.share` of it, as on every shell.
- **Time**, *open*: she falls at about **1 credited hour**, within 0:40 to 1:40 (two 50-minute sessions), on the plain player's seeds. First ground, first deposit and first deployment keep every attempt's targets (`progression-map.md`, Within an attempt).

### The first Goal and the first screen

- **The first screen** names her: the map (the Heart, its first ground, the bees on it), **Propylaia's ground and her heart** (her sigil on it in her hue), the front between them, the honey count, the Goal **`Take Propylaia's heart`**, the orders, and `Begin focus`: philosophy's seven things.
- **The Goal list changes for every shell, not for her**: `Place a comb on a deposit` holds only once the buildings section is disclosed (`showsBuildings`), as well as while no comb stands on a deposit and the shell stands. Today it holds from the first second, so a new game's Goal names a comb before any building can be afforded or seen; with this change the first screen reads `Take Propylaia's heart`, the comb's line takes over when a comb can be afforded and a deposit is held to place it on, and `Take Propylaia's heart` returns once one stands on a deposit. *(Review of #338: the allowance's free point discloses the buildings section from a new game, so the held deposit is the clause that keeps the first screen on her heart; the comb's line comes when the hive takes her court's deposit.)* In priority order: in the bivouac, `Take <chosen shell>'s heart`; in an attempt, `Place a comb on a deposit` (no shell ever fallen, buildings disclosed, a deposit held, no comb on a deposit, the shell standing; the first clause is #325's), then `Take <shell>'s heart`; once the shell has fallen, `Swarm`.
- Her lines read as every shell's: `Propylaia · 4 cells to her heart`, `Propylaia falls · 47 min in`, `Swarm`, and in the bivouac `Take Lilith's heart`.

### Teach by being small

No tour, no tutorial text, no line written for her alone. The Opening is unchanged and names no shell. What she teaches, she teaches by her layout and by falling soon:

- the front and first ground within minutes, in her court;
- a deposit, and the comb's Goal on it, within the first session (her court's deposit);
- a pass: the whole front narrows to one cell at her door;
- a gap: the hive goes round the one hung before her heart, depth along the ground;
- the fall, the bounty, `Swarm`, the bivouac and a Queen power, all within the first session or two.

The Grimoire teaches the words, as for every shell, unprompted.

### Existing saves

- **A save past Lilith's first defeat sees Propylaia opened, not defeated** (decision 5). Openings stay derived from `ladder.defeats` with no flag, by one rule: a shell is open when it is Propylaia, or when its place is at most one above the highest place fallen. For every game begun on Propylaia this is exactly "the first defeat of the one before"; for an older save it keeps every shell it had open, and adds Propylaia. Its next shell up is unchanged (the one after the highest fallen), so it is never sent back. Propylaia stands in its bivouac's list as a shell not yet fallen, to take or ignore; her first defeat pays her first bounty, once.
  - *Why opened*: a defeat is a deed with its time and vows, and the bounty, tribute and achievements are all read from the list of them. A defeat written in by a migration would be a deed never done: it would make the save's first real defeat of her its second, awarding Iterum for one fall and paying only her repeat bounty. Opened needs no migration and no flag, and costs at most 6 jelly once, under any later shell's bounty.
  - *Considered*: **defeated**, by a migration adding a Propylaia defeat to every save past Lilith's. Rejected for the fabricated deed above.
- **A save mid-attempt on Lilith that has not beaten her** plays on: the attempt in progress is never taken away (as #304 kept an attempt on a rectangle). Its Goal stays `Take Lilith's heart`. Swarm is offered only once a shell has fallen, so it plays on to Lilith's fall; the bivouac after it lists Propylaia (open from the start, not fallen), Lilith and Gamaliel, with Gamaliel chosen as the next shell up. Lilith's fall opens Gamaliel by the rule above, though Propylaia has not fallen.
- **A save in the bivouac** keeps its choice; Propylaia joins its list.
- **No new save version.** Saves keep version 13's shape; the shape check accepts her as a shell (#339 renamed her id, by version 14), which only a save made after this can hold. No save is re-laid. Propylaia has no rectangle from before #304: no save was ever laid out on her.
- **Vows** are shown once two shells have fallen (`showsVows`), unchanged (decision 6): for a new game, now after Lilith rather than after Gamaliel. Counting from Lilith would be a rule of Propylaia's own.
- **Iterum** (a shell defeated a second time) can be earned on Propylaia, as on any shell (decision 6): retaking her is a real deed, and its ×1.05 is small.

### Built

As built by #305: `NamedShellId` and `SHELLS` take `propylaia` first, so a lookup by place reads the table one on; `LAST_NAMED` stays Thaumiel's 10; `shellAt` takes −1; `highestFallen` with no defeat is −1 and `opens` reads the rule above; the Grimoire lists a later shell's entry once it opens or while it is attempted, so a save on Lilith from before Propylaia keeps Lilith's; `groundOf` never gives her a rectangle; the pace runner starts on her, with `Propylaia falls` judged in its band (0:40 to 1:40), Lilith's band 3:30 to 4:30, and every later shell's cumulative target 1 hour later (`progression-map.md`); its farming check still starts at Gamaliel's swarm. It is pace-moving and leaves the tables to #308 (`docs/agents/workflow.md`, Pace-moving tickets).

## Lilith, as played

*Decided by the author on 2026-12-18, from six played rounds of Lilith's tending prototype (ADR 0019; `prototypes/lilith-tending/README.md` on the branch `prototype/lilith-tending`). It wins over anything else in this file where the two differ. Built by #344 (spec 02, Made exact: push back).*

- **Her numbers are set by play**, not derived: spec 02's table, **Lilith as played**, on the rules of spec 02's **Push back** (ADR 0023). Her entry in the holds table is replaced when this is built.
- **Her time**: about **3:10**, within 2:45 to 3:30, in sessions of 25 minutes, where it was about 3 hours. The author took her at 158:25, 165:25, 168:49 and 209:24 played, each under a different push back; the last, round 6, is the rule that stands. In it the author forgot the champions for 133 minutes; the same log with the hive training them falls at about 185. In sessions of 50 minutes the scripted player took about 25 minutes longer.
- **Her formation** is her own, as drawn (spec 02, Formations): 58 cells, the hive's first ground 16 cells from her heart along the ground.
- **Her elites**: mending at `6,0`, stout at `8,0`, close at `10,0` and mending at `11,-1`. The author said nothing of them on Lilith. As built, an elite acts again when her husks take its cell back (#344).
- **Her deposits** were fixed for the prototype so that every attempt met the same ground: ×4 at `3,-3`, `1,2`, `4,3`, `10,-2` and `12,-1`, ×8 at `6,-1` and `9,1`. Built fixed, as Propylaia's are (#344).
- **The hive came to her with one Queen power**, chosen from Fecund, Viaticum and Quickening; the author took Fecund in every attempt. What Propylaia's first defeat opens is still open (**Redeemed spheres**).
- **Her alarm reaches 15** beside her heart, a husk every 2:32 taking 250 wax. (The prototype's notes said 16; the hive's first ground is 16 cells from her heart and the nearest it holds before her heart falls is 1, #344.)
- **The Unwalled vow**: under it a cell the hive has just taken starts with no walls, where it forbade a fort. *(Author's decision, 2026-12-18, after the prototypes; not played.)* It is to be scripted before it is built: "no chandlery" was set aside because a scripted player without one took 304 minutes against 184 and lost 34 cells, more than a bounty ×1.5 pays for. Against the engine (#344) the same players took 5:05:20 with 34 lost, and 2:56:40 with 1. Built by #349 and scripted there (**Made exact: the threshold's powers, ♂, ♄, Votum and Unwalled (#349)** below): it costs the reference player far more than Adamant or Ascesis do, and the rule is left for the author.
- **Her bounty, her place, her look and her sigil stand.**

## Propylaia and Hekate

*Decided by the author on 2026-12-17 ([ADR 0020](../adr/0020-hekate-keeps-the-threshold.md)). Not built.*

- **The threshold shell is Propylaia.** Everything **Propylaia, the threshold** says of her place, formation, hold, bounty and saves stands under the new name. Built by #339: the code's names (`PROPYLAIA`, her row in `SHELLS`, her sigil) and the copy (`Take Propylaia's heart`, `Propylaia · 4 cells to her heart`, `Propylaia falls · 47 min in`, the Tree's readout) are hers. A save that names her by her old id, `naamah`, opens as before: version 14 of the save renames it (`src/save/migrations.ts`).
- **Hekate is the guide** (`GLOSSARY.md`): she keeps the threshold and speaks to the player, there and when something is first met. She is not in `SHELLS`, holds no ground, and has no heart to take.
- **This replaces the first line of "Teach by being small".** Propylaia still teaches by her layout and by falling soon, and there is still no tour. But a line may be written for her alone, and it is Hekate's. The Grimoire still teaches the words, and still unprompted.
- **A line of Hekate's**: one or two sentences, shown once, when the thing it names is first on the screen; never over the map, never stopping play, never needed again. *Made exact by #346*: each line's text is read from one table, `HEKATE_LINES` (`src/engine/disclosure.ts`), by topic: `threshold` (a new game's first screen), then each thing disclosed (`buildings`, `strength`, `nurses`, `champions`, `buildUp`, `wax`). A line is shown in the Inspector's strip while it is blank, at its size, so it pushes nothing; a cell pointed at or selected takes the strip and the line waits under it. It shows from when its thing is first met on the open page (on a new game, its whole first screen) until the next focus session begins, and is heard then. Heard lines are kept by the page, not the save: a page opened on a save shows none for what was already there. The table ships empty.

Open, for the ticket that builds it: her lines (where and when they appear are built, #346); Propylaia's hue and sigil (**Her look** was drawn to be sinister, for Naamah); what the Goal reads on Propylaia, whose name is Hekate's own epithet; whether the Opening becomes Hekate's; the stages of her own, off the Tree (`docs/design/parked.md`).

## Redeemed spheres

*Decided by the author on 2026-12-17 ([ADR 0021](../adr/0021-a-shells-first-defeat-redeems-its-sphere.md)). Not built, but for **The threshold's powers** (#349).*

- **A shell's first defeat redeems the sphere she is averse to** (`GLOSSARY.md`, Redeem). Derived from the shells defeated, as an achievement is.
- **A redeemed sphere opens its Queen power in the bivouac.** A power whose sphere is not redeemed is not offered there. Once offered it is bought and raised with royal jelly exactly as **Fixed** and **The first Queen powers** say.
- **Malkuth's power, opened by Lilith's first defeat, acts for every habit.**
- **The Tree shows it**: a sphere's cell is where its power is read before the shell falls, and where it is seen to be redeemed after. How it is drawn is open.
- **Nothing else is added**: no new currency, and no layer between the swarm and the planets.

**The threshold's powers.** *(Author's decision, 2026-12-18, after the prototypes; not played.)*

- **Propylaia redeems no sphere. Hekate gives the hive three Queen powers when Propylaia first falls**: Fecund, Viaticum and Quickening. They belong to the threshold and to no sphere, and are on offer in every bivouac from the first.
- **Each one's first level costs the same, and Propylaia's first bounty buys exactly one.** Starting values: 5 jelly each, against her bounty of 6. It is the choice every attempt of Lilith's prototype began with, and it keeps **Her hold and bounty**'s guardrail that the first bivouac shows a real choice. Their later levels keep their own prices.
- **Malkuth's power is not designed.** Until it is, Lilith's first defeat redeems Malkuth and opens nothing new. Temenos, which has nothing to pay, is the candidate to rework for it.

Open, for the ticket that builds it:

- ~~**What Propylaia's first defeat opens.**~~ Settled, below.
- **Which power each sphere opens.** Four are named for eleven named shells, and Temenos has nothing to pay (**As played**).
- **Choronzon and the numbered shells**, averse to no sphere.
- **A power in a planet's sphere** (Yesod ☽, Hod ☿, Netzach ♀, Tiphareth ☉, Geburah ♂, Chesed ♃, Binah ♄): whether it acts only in, or more in, a session of that planet's habit, as a blessing does (spec 07, A blessing in its own session).
- **A save holding a level of a power whose sphere is not redeemed**: likely the levels stay and act, and no more are bought until the sphere is redeemed.
- **The prices**, set for four powers offered at once.

### Made exact: the threshold's powers, ♂, ♄, Votum and Unwalled (#349)

*Unwalled was retired for Vigil by #444 (**Vows in levels, Queen powers and virtues**, below); what follows about it is history.*

What #349 built, exactly (`TUNING`, `src/engine/tuning.ts`):

- **The threshold's powers** (`OFFERED` in `src/engine/queen.ts`): Fecund, Viaticum and Quickening, in that order, on offer in every bivouac. Each first level costs `queen.first`, **5** jelly; each later level its own `price × growth^level` as before: Fecund 10, 20…, Viaticum 16, 32…, Quickening 24, 48…. Propylaia's first bounty (6) buys exactly one, and the 1 left buys nothing.
- **Temenos is off offer**: not in the readout, and `buyPower` refuses it at any jelly. `QueenPower`, `NO_QUEEN` and the save keep it, so a save that holds it loads and keeps its level through leaving and the swarm; leaving still sets the attempt's `temenos` mark from it, which nothing reads. It does nothing.
- **♂'s level 1** grants room for one champion (`{ type: 'champions', champions: 1 }`, first in `TUNING.options`), added to the armouries' room wherever room is read (`room`, `play`, `championsAtWork`). Readouts name it `room for a champion`: `♂ Mars · level 1 · room for a champion` on the carried plate and in the return report, `Room for a champion · from level 1` in the planet's Inspector, `Next · level 1 · room for a champion` before.
- **♄'s blessing and Votum** multiply the wax a worker lays (`waxPerWorker`, with wax processing): their rate is `wax`, where it was `holding`, so the readouts read `Blessing · wax ×1.04` and `Votum · wax ×1.05`. They change nothing else.
- **Unwalled**: on a shell that sends husks, a cell the hive has just taken starts with no wax and no scaffolds, a chandlery's wall included (`unwalled` in `src/engine/vows.ts`, read by `play`); the hive scaffolds and lays on it after as on any cell.

**Unwalled, scripted** (`src/engine/lilith-played.pace.test.ts`, seed 0, the reference player, 25-minute sessions):

| Under | Lilith falls | Sessions | Cells lost |
|---|---|---|---|
| no vow | 2:56:40 | 8 | 1 |
| Adamant | 3:49:07 | 10 | 3 |
| Ascesis | 3:14:02 | 8 | 1 |
| **Unwalled** | **9:25:33** | 23 | **192** (80 of them `11,2`) |

Unwalled costs about 6:30 more than no vow, where Adamant costs about 0:50 and Ascesis about 0:20, and more than "no chandlery" (5:05:20, 34 lost) did. Each vow pays the same ×1.5 bounty. The rule is built as decided; whether it stands is the author's.

**Chosen where the text was open:**

- "Their later levels keep their own prices" read as each power's `price × growth^level` from level 1, so only the first level moved.
- Temenos's `TUNING.queen.temenos` row stays, read by nothing, for the pace runner's overrides; the attempt's `temenos` mark stays in the save, inert (#350 may drop it).
- Under Unwalled the chandlery's extra wall goes too: "starts with no walls".

## The Tree (#327)

Decided by the author on 2026-12-10. The ladder already maps one to one onto the Tree of Life, so the bivouac draws it as the Tree: it shows the climb ahead.

- **A hex grid in the Tree's shape.** At the top of the bivouac's panel, each named shell stands on the cell of the sphere she is averse to (Lilith on Malkuth up to Thaumiel on Kether), Choronzon on Da'ath. The cells sit on the map's own pointy-top lattice, the middle pillar on even rows and the two side pillars on odd rows either side, no two spheres touching. The paths between the spheres are plain lines, not cells: the Tree's twenty-two (Kether to Tiphareth passing under Da'ath), with the ladder's way in from Propylaia and on to the numbered shells. The map beside it still shows the chosen shell's layout, faint.
- **Propylaia**, averse to no sphere, takes a cell below Malkuth, as the threshold.
- *(Retired by #434, **Aeons**, below: the numbered shells and their cell go.)* **The numbered shells share one cell** above Kether, showing the highest open numbered shell (`Shell 11`, unopened, until Thaumiel falls). Its readout has ‹ › to step down to the numbered shells already defeated and back up, so any open one can be retaken.
- **An unopened shell is drawn faint** and can't be chosen. It can still be tapped and read, its readout saying `not yet open`, its Choose disabled.
- **Tapping a cell selects it**; the bivouac opens with the chosen shell selected. A readout under the Tree gives the name and the sphere (`Lilith · averse to Malkuth`; Propylaia `the threshold`; a numbered shell `averse to no sphere`), then `defeated N`, `not yet defeated` or `not yet open` with the bounty under the vows taken (`defeated 1 · bounty 3`), then `Choose` (`Chosen` once chosen).
- **The look** (`DESIGN.md`): each cell her ground in small, her hue sunk toward the ground with her outline and sigil in her hue; the shell chosen takes the solid gold fill (The State Rule); the cell selected one bright line round it in her hue, as the map's selected cell.

As built by #327: `ladderReadout` reads the Tree's cells, every named shell in ladder order, open or not, then the numbered cell's shell, each a `ShellReadout` with its sphere (`averse`) and whether it is `open`; `shellReadout` reads any one shell, which the numbered cell steps with; `highestNumberedOpen` bounds the step. `ShellTree` (`src/ui/ShellTree.tsx`) draws it and its readout.

## Pace targets

The ladder in `progression-map.md`, with the plain player (spec 04, **Made exact: the plain player (#352)**) swarming as soon as a shell falls and spending jelly on the cheapest Queen power. Propylaia and Lilith are set by play (ADR 0019): the runner pins the plain player's falls on them and holds them to the hard checks, and the cumulative targets past Lilith run from her pin (#352). No flat stretch over 3 hours inside any attempt, and no flicker. No formation past Lilith has an elite placed; the ladder past her is derived with none, and placing them is the author's (#352). *(#454 drafts the demon sites from Gamaliel to Gha'agsheblah for the author's approval: spec 02, **Made exact by #454**.)*

This chunk is pace-moving. It owns re-deriving the tables for shells 2–7. #352 re-derived them, with the rest of the ladder past Lilith, for the tended hive. As #352 derived them, Gamaliel to Golachab fall within their bands; Gha'agsheblah to Shell 11 fall early, each as late as a flat stretch under 3 hours allows, since within one attempt the hive's strike saturates, and Lilith, as played, flickers twice on 11,2. These are pinned as misses, by name, in `run.pace.test.ts`, to be met by #399 (progression between shells).

## Between shells (#399, #421, #423)

Decided by the author on 2026-12-19, in the triage grilling of #399, #421 and #423 ([ADR 0027](../adr/0027-the-next-attempt-is-planned-in-tending.md), [ADR 0028](../adr/0028-a-practice-changes-at-the-swarm.md)). Two problems, one cause. When a heart fell the hive stopped, and the rest of the session paid only tribute: nothing happened and nothing said so. And from Gha'agsheblah on, the hive's strike saturates within an attempt (#352, **Pace targets**), so a long attempt runs out of things to reach, and late honey has nothing good to buy (#423: "spamming a bunch of armories"). The main fix for saturation is spec 04's **Late buildings (#423)**; this section is the rest. Values marked *proposed* start here and are moved by the re-derivation.

### Fixed, as revised

- **The bivouac is retired.** No screen stands between attempts. What it held moves into tending: Queen powers are bought there, and the **Tree** is a panel of tending (it keeps its look and readout, **The Tree** above), where the player scouts the next shell, takes its vows, sets its kit and re-attunes habits.
- **Queen powers in any tending** (supersedes ADR 0010). A power that acts on the hive's rates (Quickening) acts at once. A power read at an attempt's start (Fecund, Viaticum, Temenos) acts from the next attempt, and its readout says so: `Fecund · 2 · starting brood ×1.5 · from the next attempt`.
- **Scouting.** The player scouts the next shell on the Tree: any open shell, the current one included (a fresh start on it), or none. Unless the player has scouted another or none, the scouted shell is the highest open shell, so a shell's first defeat scouts the shell it opens. The scout is kept from one attempt to the next only when it was set by hand; otherwise it follows the highest open shell.
- **The swarm.** When a heart falls with a shell scouted, the hive swarms by itself at that moment, mid-session or mid-breather, and plays the rest of it on the scouted shell. By hand, Swarm stays at the foot of the tending panel, flies straight to the scouted shell (with none scouted it asks for one), and is confirmed once when the current shell still stands. What it clears and keeps is unchanged.
- **Vows** are taken and set aside on the Tree with the scouted shell, once two shells have fallen, and bound at the swarm until the next. Changing them mid-attempt changes only the next attempt's.
- **Re-attuning** is done on the Tree in any tending and takes effect at the swarm (ADR 0028).
- **The kit.** The buildings the next attempt brings, set on the Tree as an ordered list of kinds, paid from the next attempt's starting allowance points (the base and the planets' points; never the points bought, which the swarm clears). On arrival each stands at once, at level 1, on a free held cell beside the Heart, nearest first in the kit's order; any the free held cells can't take are marked as sites on the nearest free cells of the next ring. A kit building moves only by placement, as any other. The kit carries from one attempt to the next until changed; a kit that costs more points than the next attempt starts with is cut from its end.
- **Temenos**, one level: the kit's buildings arrive at level 2. A save that holds it keeps it.
- **Completion.** With no shell scouted when a heart falls, the hive stays and plays on: her husks stop, since her heart is gone, and the hive goes on taking her cells. Taking every cell of a fallen shell is her **completion**. A shell's first completion pays royal jelly; a later one pays nothing. After a completion the Goal reads `Swarm`.
- **Tribute is retired.** A defeated shell pays its bounty, its first completion and its reliquaries, and nothing over time.
- **Reliquaries.** A few cells of each shell from Lilith on, laid out by her seed off the straight road to her heart, drawn with their own mark and seen from the first tending, as elites are. Taking one pays royal jelly the first time any attempt takes it, and a large cache of honey on every attempt after. A reliquary is never an elite's cell, a deposit or her heart. Propylaia has none.
- **The return report** tells both halves of a session in which the hive swarmed: `Gamaliel falls · 20 min in`, then the new shell's lines, under `Samael · arrived 30 min ago`. A banked breather stays banked across the swarm.

### Proposed numbers

| What | Proposed | Notes |
|---|---|---|
| Reliquaries a shell | Lilith 2; 3 from Gamaliel on | `reliquary.count` |
| A reliquary's jelly, first take | 0.1 × the shell's first bounty, at least 1 | `reliquary.jelly` |
| A reliquary's honey, later takes | the shell's level-3 raising honey (spec 04, `raising`, × her prices) | `reliquary.honey` |
| First completion's jelly | 0.5 × the shell's first bounty | `completion.jelly` |
| Vows | multiply a reliquary's jelly and a completion's, as they do the bounty | |

### Guardrails, as revised

- **Farming has a ceiling**, as before: a repeat defeat's bounty is reduced, a reliquary pays jelly only once ever, and only a first completion pays. A reliquary's honey is spent within its own attempt.
- **A swarm by itself never surprises the player**: the scouted shell is on the Tree and in the tending panel's Swarm line (`Swarms to Samael when Gamaliel falls`), and unscouting is one tap.
- **Progress is bought or won**, as before: a shell still opens on a defeat.

### The plain player

The plain player (spec 04, **Made exact: the plain player (#352)**) keeps its rules, with these changes. It never sets the scout, so it always swarms by itself to the highest open shell and never completes a shell. It takes no vow. It buys the cheapest Queen power whenever the jelly covers one, in any tending, before its honey purchases. Its kit is the kinds it would place first (armoury, nursery, lodge, then a chandlery on a shell that sends husks), as far as the starting points go. It takes reliquaries only where its aim brings it, and never turns aside for one; the re-derivation counts what it gets.

### Pace

This section and spec 04's **Late buildings** are pace-moving, together. The re-derivation that follows them aims to bring Gha'agsheblah to Shell 11 into their bands (the misses #352 pinned for #399), with no flat stretch over 3h and no flicker. A Queen power bought or a reliquary's jelly is not a ground event; a reliquary taken is a cell taken.

### Existing saves

A save in the bivouac swarms at once, on load, to the shell it had chosen, with its vows and its purchases, and an empty kit. A save in an attempt keeps it, with the scout following the highest open shell and an empty kit. Tribute already paid is kept.

### Not settled

- ~~**Which cells a reliquary favours** beyond "off the straight road": the far side of a pass, an island, the ground beyond an elite. Settled with spec 02's layout when built.~~ Settled by #443: **Made exact by #443**, below.
- ~~**Its mark** on the map and the Tree (`DESIGN.md`).~~ Settled by #443 on the map (`DESIGN.md`); the Tree draws none.
- **Hekate's lines** for the first scout, the first swarm by itself, and the first reliquary. Not built: Hekate is not built.

### Made exact by #443

What the build settled where this section left it open, or read it one way of several.

- **Scouting.** `scout` is `highest`, `none` or a shell. While her heart stands, `highest` reads as the highest open shell as her fall will leave it (the shell above her, at the least): that is the shell the Tree marks, the Swarm line names and the kit is packed for, and scouting it sets `highest` again. Any other open shell scouted by hand, the current one included, is kept from attempt to attempt. A swarm by hand from a shell that stands, with `highest`, goes to the highest open shell then, which may be a fresh start on her. Its one asking names where it flies (`swarmAsks`: `Swarm to a fresh Gamaliel · Gamaliel stands · no bounty`, `Swarm to Samael · …`; the review of #459), so the screen says it before it goes.
- **The Swarm line** (`swarmLine`) shows at the foot of the tending panel from the first defeat: `Swarms to Samael when Gamaliel falls`, `Swarms to a fresh Gamaliel when Gamaliel falls`, `Stays when Gamaliel falls`; once she has fallen and the hive stayed, `Scout a shell to swarm`. The same row, its line, `Swarm` and the asking, stands on the Tree under the scouted shell's readout, without the jelly, which leads that page (#471).
- **The Tree** is a screen of its own beside the Hive, the Almanac and the Grimoire, from the first defeat: the jelly, the shells (`Scout`, or `Scouted` to set it aside), the vows, the Queen powers, the kit, the habits to re-attune and the achievements held. Re-attuning left the Almanac for it.
- **Vows** are taken for the next attempt (`nextVows`) and bound at the swarm; those taken stay taken for the attempts after until set aside, so a player under a vow keeps it without retaking it. The Tree's row says `bound now` while the attempt is bound to one.
- **Re-attuning** waits in `attuning` until the swarm moves the habit, which the Tree's row says (`moves to ♂ Mars at the swarm`). A planet another habit is waiting for takes no other; the habit's own planet sets the wait aside; archiving the habit drops it. The planets held since the swarm start again at the arrival from those holding a habit then.
- **The kit** is set whole (`setKit {kinds}`), at most 12 kinds, the chandlery and (once ♀ grants it) the nectary among them, its cost at most the starting propolis. A chandlery lands only on a shell that sends husks. On arrival each kind stands on a held cell beside the Heart that would take it, nearest first then by key; the rest are sites on the next ring. Under Temenos each arrives at level 2, at most its kind's top.
- **Temenos** is offered at its own price, `queen.temenos.price` (20 jelly), for its one level; the threshold's three keep `queen.first` for their first levels. Fecund, Viaticum and Temenos say `from the next attempt`; Quickening acts at once.
- **Reliquaries.** Laid out per attempt from the map's seed in a roll of their own (the deposits' roll is untouched): her ×1 cells past the ring beside the Heart, off every shortest way to her heart, two cells off it where she has room for them all, else one; never an elite's cell or her heart; at least three cells apart; nearest the Heart first. Identity is the place in that list, so a reliquary taken once is taken on every later layout of hers. Each pays once an attempt: `reliquary.jelly` × her first bounty (at least 1), × the vows, on its first take ever; after that her level-3 raising honey × her prices. The map draws a lozenge where an elite's mark would stand on a reliquary cell with no building or site on it, filled while its first take pays royal jelly, in outline once it pays honey, and none once this attempt has taken it; the Inspector reads `Reliquary · 1 royal jelly`, `Reliquary · 2.4K honey` or `Reliquary · taken`.
- **Completion** comes the step her last cell is taken, her heart among them, only with nothing scouted at the fall: a shell scouted at the fall swarms on with her heart, so the plain player never completes one. `completion.jelly` × her first bounty, × the vows bound. The Goal reads `Take every cell of Gamaliel` until then.
- **The return report** keeps only the latest swarm's first half (`session.half`): a session that swarmed twice tells the second fall and the shell after it.
- **The plain player** buys before its other purchases in every tending, packs its kit for the shell the next swarm goes to, and never scouts but for the farming check, which scouts the shell just beaten by hand and swarms to it from the first tending after the swarm by itself.

## Vows in levels, Queen powers and virtues (#419, #420)

Decided by the author on 2026-12-19, in the triage grilling of #419, #420, #422 and #425 ([ADR 0030](../adr/0030-a-redeemed-sphere-grants-a-virtue.md)). From the author's playtest through Lilith: Unwalled "is too harsh and doesn't scale" (#349 scripted it at 6:30 more than no vow, 192 cells lost); vows should have levels; Queen powers "feel pretty meh but should be more like a nice power boost". Values marked *proposed* are moved by the re-derivation.

### Vows

*Built by #444: **Made exact by #444**, below. Levels past III (**Aeons**) are not.*

- **Unwalled is retired; Vigil replaces it.** Under Vigil her alarm starts higher (*proposed*: 3 steps a level), so her husks come sooner and take more wax, and scaffolds cost more, from the first cell. A save that holds Unwalled taken reads it as Vigil I; a shell defeated under Unwalled counts as fulfilled under Vigil I.
- **Every vow has levels, I to III**, each one more step of its hardship: Adamant's recovery (*proposed* ×1.5 a level, compounding), Ascesis's brood (×0.75 a level), Vigil's starting alarm. **A vow's level II opens once its level I has been fulfilled on any shell**, and III once II has.
- **The bounty**, a reliquary's jelly and a completion's are multiplied by `vows.bounty` (*proposed* ×1.5) for each level taken, across every vow taken: Adamant II with Vigil I is ×1.5³.
- **Achievements**: Votum is a shell defeated under at least one vow at any level; Triplex under all three at once, at any levels.
- **The Tree** shows each vow with its level and what the next level opens on: `Adamant · II · bounty ×2.25 · III opens when fulfilled at II`.
- **The plain player** takes no vow, as before.

#### Made exact by #444

What the build settled where this part left it open, or read it one way of several.

- **Vows at their levels.** The state keeps each vow by its level (`vows` and `nextVows`, `{ adamant: 2, vigil: 1 }`, a vow not taken absent), and so does each defeat and completion. `TUNING.vows`: `bounty` 1.5, `recovery` 1.5, `brood` 0.75, `alarm` 3, `levels` 3. Adamant's recovery and Ascesis's brood compound (`recovery^level`, `brood^level`); Vigil adds `alarm × level` steps to her alarm, which raises the husks' pace and bite, the scaffolds' price and the walls a cell just taken starts with, everywhere the alarm is read. The map's alarm ticks reach as far further.
- **Fulfilled** is a defeat under the vow at that level or higher, on any shell, so a defeat under Vigil III fulfils I and II too. Completions do not fulfil. A level's opening is derived from the defeats, never stored.
- **Taking a level**: `takeVow {vow, level}` takes any open level, or moves one taken to another; `setAsideVow` sets it aside. On the Tree each vow's row has a level to choose at its right (`not taken`, then each level open), and reads `Adamant · II · bounty ×2.25 · shell recovery ×2.25 · III opens when fulfilled at II`. Before one is taken the row reads `not taken` with level I's bounty and hardship. At its top it reads `fulfilled at III` once that is, and nothing more until then. `bound now` follows while the attempt is bound to that level, `bound now at I` at another.
- **Vigil's line** reads `alarm starts at 3` (at 6, at 9).
- **Votum** is a defeat under any vow at any level; **Triplex** under three vows at once, at any levels (all three until Legion is built).
- **Vigil I, scripted** (`src/engine/lilith-played.pace.test.ts`, seed 0, the reference player, 25-minute sessions), where #349 scripted Unwalled at 9:25:33 with 192 cells lost:

  | Under | Lilith falls | Sessions | Cells lost |
  |---|---|---|---|
  | no vow | 3:07:47 | 8 | 3 |
  | Adamant I | 3:31:19 | 9 | 2 |
  | Ascesis I | 3:28:29 | 9 | 3 |
  | **Vigil I** | **3:51:25** | 10 | **13** |

  Vigil I costs the reference player about 0:44 more than no vow, where Adamant I costs about 0:24 and Ascesis I about 0:21, and its scaffolds take 20% of the honey made (12% with no vow). Levels II and III are not scripted.
- **Save v28** (`src/save/vigil-migration.ts`): each list of vows (bound, for the next attempt, each defeat's and completion's) becomes the vows at level I, Unwalled as Vigil I. `unwalled` joins the cut words.

### Queen powers

- **Queen powers are the swarm's scaling**, bought with royal jelly in any tending (ADR 0027), and belong to no sphere: Fecund, Viaticum and Quickening (Hekate's, at Propylaia's first fall), and Temenos (the kit at level 2). More may come, belonging to no sphere.
- **Fewer, larger levels.** Each level is a step the hive feels in the first minute of the attempt it acts on, and each costs more than the last. *Proposed*: the re-derivation sets the step and the price together so that a shell's first bounty buys about one level, as Propylaia's buys one today.

### Virtues

*Built by #448: **Made exact by #448**, under **The spheres' virtues** below.*

- **A redeemed sphere grants its virtue**, for good and for nothing (ADR 0030): a rule of its own in the sphere's domain, never another small multiplier, derived from the shells defeated. **Redeemed spheres** above stands except where it says a redeemed sphere opens a Queen power.
- **Shown on its sphere on the Tree**: the redeemed sphere's readout names its virtue and what it does now (`Malkuth · Regnum · 2 starting cells · the next at 50h`).
- **Regnum, Malkuth's virtue**, granted by Lilith's first defeat: every attempt starts holding one more cell for each milestone of all credited focus time (any habit or none, as ☉ counts it). *Proposed* milestones: 10, 25, 50, 100 and 200 hours, then each double the last. The cells are her shallowest ground nearest the Heart, never a deposit, an elite, a reliquary or her heart, ties by key; each starts with walls for one husk, as a cell just taken. They raise no alarm, since the hive begins there. The kit stands on free held cells beside the Heart, these among them.
- ~~**The other spheres' virtues are not designed.**~~ Designed by #428: **The spheres' virtues**, below, which also amends "a rule of its own, never another small multiplier" above.
- **The plain player** holds every virtue its defeats grant; Regnum's cells are counted at its own credited focus time.

## The spheres' virtues (#428)

Decided by the author on 2026-12-19, in the triage grilling of #428 ([ADR 0031](../adr/0031-a-virtue-is-a-mastery-in-ranks.md), amending ADR 0030). Regnum is the pattern: in the author's words a virtue "opens a new mastery tied to whatever that area is", "closer to a tech tree or string of upgrades that build permanent momentum", each "unlocking when defeating that sphere but requiring time investment in the various planet areas to deepen". A first set of one-rule virtues, each lifting a ceiling, was rejected as a set. Built from Regnum to Largitas by #448 (**Made exact by #448**, at the end of this section); Constantia and Sapientia wait for the supernal shells (#451). Not played. Values marked *proposed* are moved by the re-derivation.

### What a virtue is

- **A virtue is a mastery in ranks.** The shell's first defeat grants rank 1. This replaces **Virtues** above where it says "a rule of its own".
- **Each rank is one more of something counted** (a cell, a soldier, a comb level, a blessing), never a percentage. That keeps a virtue apart from its planet's blessing, which is a rate for each level, and its talismans, which are placed.
- **A planet's sphere deepens at its planet's levels.** *Proposed*: one more rank at planet levels 3, 6, 9 and every third after. Talisman points arrive at 2, 5, 8 (spec 07), so the two never come together. Planet levels have no top, so neither have the ranks, but for Somnium's.
- **Planet time from before the defeat counts.** A virtue is derived from the shells defeated and planet time, so it opens at the rank the hours already support.
- **Rank 1 shows in play within its first session.**
- **Nothing takes a virtue away**: no swarm, and no new Aeon.
- **The Tree's readout** names the virtue, what it does now and what deepens it: `Geburah · Fortitudo · 6 soldiers an edge · the next at ♂ 6`.

### The virtues

N is the virtue's rank.

| Sphere | Shell | Virtue | At rank N | Deepens with |
| --- | --- | --- | --- | --- |
| Malkuth | Lilith | **Regnum** | N starting cells (**Virtues**, above; unchanged) | all credited focus time, on its own milestones |
| Yesod ☽ | Gamaliel | **Somnium** | in a breather, N blessings the player has picked act stronger | ☽'s level; 7 ranks |
| Hod ☿ | Samael | **Silentium** | her alarm stands lower all attempt, *proposed* 3 steps a rank | ☿'s level |
| Netzach ♀ | A'arab Zaraq | **Ubertas** | every deposit's comb starts each attempt at level N | ♀'s level |
| Tiphareth ☉ | Thagirion | **Claritas** | warmth loses nothing across the first N cells out from the Heart | time on ☉'s own habit |
| Geburah ♂ | Golachab | **Fortitudo** | 4 + N soldiers may strike across an edge | ♂'s level |
| Chesed ♃ | Gha'agsheblah | **Largitas** | every cell the hive takes hatches N bees on the spot | ♃'s level |
| Binah ♄ | Satariel | **Constantia** | a cell just taken starts with walls for 1 + N husks | ♄'s level |
| Chokmah | Ghagiel | **Sapientia** | N talisman points for any planet's talismans | the lowest of the seven planet levels |
| Kether | Thaumiel | none | | |

- **Somnium.** Without it a breather strengthens no blessing, which settles ADR 0022's open question. With it, the N blessings picked act for the whole breather at `1 + blessings[planet] × somnium × level`, *proposed* `somnium` 3 where a session's `own` is 1.5 (a level-10 planet at a step of 0.02 reads ×1.60), and those planets' talismans by the same factor. The player picks the blessings in the planet row, in any tending, at no cost, and the pick holds until changed. This is a choice where spec 07 says blessings are not one: the author decided it, since the choice "is part of why it's strong", and at fewer than seven ranks its best answer is not "all of them". It tops out at rank 7.
- **Silentium.** The steps come off her alarm as counted from cells taken and Vigil, never below none. ☿'s blessing still sets how many cells a step needs.
- **Ubertas.** Every deposit's comb is at level N where it was at 0 (spec 04, **Combs and propolis**): on the attempt's first frame, after a swarm, and on a deposit not yet held. Levels above N ask the workers their level asks, as now.
- **Claritas.** ☉'s level counts all credited focus, so Claritas does not read it: its ranks come from the hours on the habit attuned to ☉, read on `planetLevels`, the table the other six planets use. Its readout names the hours: `Tiphareth · Claritas · 2 cells · the next at 12h on ☉'s habit`. It is the Heart's alone, not a second source's (spec 07, ☉'s 2-point talisman).
- **Fortitudo.** It acts on the cap that stalls the strike late (spec 04, **Made exact: the plain player**, #352). Champions add theirs on top, as now.
- **Largitas.** The bees hatch on the cell taken, *proposed* by the caste mix, and need no room in the brood.
- **Constantia.** As far as the cell has room for walls. Regnum's cells start as a cell just taken does, so with these walls too.
- **Sapientia.** Rank 1 at Ghagiel's defeat, then one more each time the lowest of the seven planet levels reaches 3, 6, 9 and so on: the one virtue that asks for every habit. Its points are spent and placed as a planet's own are.
- **Kether grants no virtue.** Thaumiel's defeat ends the Aeon (**Aeons**, below), and the virtues are kept through every Aeon.

### The paths

**A path's virtue opens when both of its spheres are redeemed, and joins those two spheres' virtues or domains.** Designed by #432: **The paths' virtues**, below.

### The plain player

It holds every virtue its defeats grant, at the rank its own hours give. Only Somnium asks a choice: it picks the planet of the habit it runs next, then the planets with the highest levels, ties in the planets' order. With seven habits worked in turn each planet has about a seventh of its hours, so ♂'s level 3 comes at about 21h of play and its level 6 at about 84h.

### Pace

Every virtue enters the re-derivation, which sets the levels the ranks come at and Silentium's and Somnium's numbers. Ubertas, Fortitudo and Largitas each act on something that compounds within an attempt, so they are derived together with combs (#406) and the late buildings (#423).

### Made exact by #448

What the build settled where this section and **Virtues** above left it open, or read it one way of several. Regnum to Largitas are built; Constantia and Sapientia are not.

- **Ranks** (`virtues.ts`; `TUNING.virtues` `{ every: 3, top: 7, regnum: [10, 25, 50, 100, 200], silentium: 3 }`, `TUNING.somnium` 3): 0 until the shell's first defeat, then `1 + floor(level ÷ 3)` of the planet's level, Somnium's at most 7. Read from the defeats and planet time every time (`virtueRank`, `virtuesOf`); nothing is saved, so nothing is lost. Every rule `play` reads takes its ranks from `Sway.virtues`, read once, as the readouts do.
- **Regnum's ranks** are the milestones of all credited hours reached (☉'s time), at least 1: rank 1 at Lilith's defeat, 2 at 25h, 3 at 50h, then 100h, 200h, 400h…, which is the reading the Tree's example (`2 starting cells · the next at 50h`) gives. The 10h milestone adds no cell over the defeat's.
- **Regnum's cells** (`regnum.ts`, `begunWithVirtues`, called by the swarm's `arrive`): her cells nearest the Heart by depth along the ground, then by key, never a deposit, a demon, a reliquary or her heart, held with the hive's hold; on a shell that sends husks each starts with walls for one husk at her alarm as the attempt begins. The attempt keeps them (`regnum`, an attempt field, save v31), stored rather than read from the rank, since Regnum's rank can rise mid-attempt and the attempt keeps the cells it began on: her alarm counts from the nearest of them to her heart where that is nearer than the hive's first ground (`alarmZero`), so they raise none, and the ones beyond still do. The kit stands on them too, after the cells beside the Heart, where they are held. A save begun before keeps none, and Regnum acts from its next attempt.
- **Somnium's pick** is `somnium` in the state (save v31), the planets in the order picked; `pickBlessing {planet, picked}` in any tending picks one while fewer than the rank are picked, or sets one aside. Only the first rank's worth act (`picked`). In a breather a picked planet's step is × `somnium` where its own session's is × `own` (`ownFactor`), its blessing and its talismans alike; ☽'s 3-point talisman then adds nothing to that planet's talismans (`dreamWeight`). The pick is made on the planet's card in the Inspector, opened from the planet row (a `Somnium` button, pressed while picked); the row draws a picked planet with a line over it, which takes no room.
- **Silentium** takes `silentium × rank` steps off her alarm after Vigil's are added, never below none, everywhere the alarm is read (`AlarmSway.lower`).
- **Ubertas** writes every deposit's comb at its rank, held or not, when the swarm arrives; a comb is raised from there as before. A ♀ 2-point cell, no deposit, starts at none.
- **Claritas's cells** are the held cells within its rank of the Heart, along the ground (`Glow.clear`): warmth crosses them without loss, whichever way it comes. Its hours are the credited seconds of every session the history keeps on a habit whose planet was ☉ as it ended (`sunHabitSeconds`), on `planetLevels`; a session with no habit counts for ☉'s level but not here.
- **Fortitudo** adds its rank to every edge's cap (`edgeCap`'s `more`, `Rules.edge`), a close elite's included, so to the soldiers' room and to what the front can use; champions add theirs on top.
- **Largitas**'s bees join the brood the step the cell is taken, among the workers and soldiers by the mix, with no room needed; they hatch only on cells taken, not on Regnum's.
- **The Tree** reads each named shell's virtue on her sphere as a fourth line of the readout: `Malkuth · Regnum · 2 starting cells · the next at 50h`, `Geburah · Fortitudo · 6 soldiers an edge · the next at ♂ 6`, `Tiphareth · Claritas · no warmth lost across 2 cells from the Heart · the next at 12h on ☉'s habit`; before the defeat `Yesod · Somnium · opens when Gamaliel falls`. Propylaia reads `redeems no sphere`, Choronzon `Da'ath grants no virtue`, Thaumiel `Kether grants no virtue`, a numbered shell `no virtue`; Satariel's and Ghagiel's line is empty until theirs are built. The Grimoire gains **Virtue**, from Lilith's first defeat.
- **The plain player** holds every virtue at its own hours, and in each tending picks Somnium's blessings by its rule (`pace/dreams.ts`): the planet of its next session's habit, then the highest levels, ties in the planets' order, setting aside what it no longer wants first.

## Aeons (#434)

Decided by the author on 2026-12-20, in the triage grilling of #434 ([ADR 0032](../adr/0032-the-ladder-begins-again-in-a-new-aeon.md)). From the author: "we're pivoting away from numbered shells"; a harder ladder each time is "almost like Slay the Spire's Ascensions, which actually is starting to sound like a better fit for mindhive". Not built, and not played. Values marked *proposed* are moved by the re-derivation.

### The Aeon

- **An Aeon is one passage of the ladder**, every shell from Lilith to Thaumiel with Choronzon in her place (GLOSSARY, Aeon). The game begins in the first.
- **The numbered shells are retired**: `Shell 11` onward, their generated formations (spec 02), their cell above Kether on the Tree, and spec 08's guardrail that they play out forever. Thaumiel is the last shell of the ladder.
- **A new Aeon is begun by the player, never by itself.** When Thaumiel falls the hive stays, and may play on to her completion. The Tree then offers the next Aeon, confirmed once with what it clears and keeps. It is never begun mid-session.
- **It closes the ladder back to Lilith.** Every shell from Lilith up is closed again and opens in order, as in the first Aeon. Propylaia is not played again.
- **It clears** royal jelly and every Queen power's levels, and what a swarm clears. Hekate's three powers and Temenos are on offer again from the first tending, at their first prices.
- **It keeps** virtues and the spheres redeemed, planet levels with their options, blessings, talisman points and propolis, achievements, the vow levels opened, ambrosia and everything it bought, and the conveniences. Talismans go back to their planets, as at a swarm.
- **What pays on a first time pays again in each Aeon**: every shell's first-defeat bounty, every reliquary's jelly and every first completion. Achievements are never earned twice.

### Harder each Aeon

- **Every shell holds harder than in the Aeon before**, by one factor an Aeon on her holds, her push back and her prices, and the same on her bounty. Formations are unchanged, and no shell gains a rule: Choronzon's stays the only one.
- **An Aeon adds no hardship of its own. Vows are the ascension.** Each Aeon begun after the first opens one more level of every vow (IV in the second, V in the third), each still opened by fulfilling the level below. Which shells a vow was fulfilled on is counted afresh each Aeon.
- **The pace target**: a later Aeon takes about half the first's credited hours, *proposed* about 110 against the first's 225, and stays there for every Aeon after. Its early shells fall fast, and its supernal shells hold about as long as they did in the first. The factor is derived to meet that, with the virtues' ranks and the ambrosia powers in it, not picked.

### Ambrosia

- **A third currency with one job**: it buys what survives an Aeon (GLOSSARY, Ambrosia). This amends **Redeemed spheres** above, where it says no new currency is added.
- **Only Thaumiel's fall pays it, once an Aeon.** The amount rises with the Aeon, and each vow level fulfilled on a shell of that Aeon adds to it. An Aeon left unfinished pays none, since no new one can begin before Thaumiel falls.
- **Spent in any tending**, as jelly is (ADR 0027), on a short list of four to six large powers with levels, each something jelly can't buy. A list, not a second tree: the Tree is the game's tech tree, with the virtues on it and the paths to come. Illustrations only: keeping some Queen power levels through an Aeon, beginning an Aeon with its first shells fallen, a larger kit.
- *(Revised by #436, **Arcana and instincts**, below: the first Aeon grants one instinct, Industria, and none is promised after.)* **Conveniences come free, one for each Aeon completed**, in a fixed order, never bought: automation and ease of play. Power and convenience never compete for ambrosia. The author's illustration: the hive buying strength by itself during a focus session.
- **An automation acts in a session only on what the hive already does by itself** there, as it trains champions and raises scaffolds when the honey covers it. None places a building, moves a talisman or changes an order: those stay tending's.
- ~~**The powers, their prices and the conveniences' order are not designed.**~~ Designed by #436: **Arcana and instincts**, below.

### The Tree

Kether's cell reads the Aeon the hive is in and what Thaumiel's fall pays: `Kether · second Aeon · Thaumiel's fall pays ambrosia`. It shows none of this before Thaumiel first falls. The ambrosia powers and the conveniences held are read there.

### Saves

A save that has defeated numbered shells is in its first Aeon with Thaumiel fallen. An attempt in progress on a numbered shell ends, and the hive stands in tending with the second Aeon on offer. The jelly those shells paid, and the Queen powers it bought, stay until the player begins the Aeon. The achievements they gave are kept. Such a save is paid ambrosia for the first Aeon when it loads, as if Thaumiel had just fallen.

### The plain player

It begins the next Aeon in the first tending after Thaumiel falls, takes no vow, and buys arcana by the rule in **Arcana and instincts**, below.

## Arcana and instincts (#436)

Decided by the author on 2026-12-20, in the triage grilling of #436, on **Aeons** above (ADR 0032). Not built, and not played. Values marked *proposed* are moved by the re-derivation.

### Ambrosia paid

- **A plain Aeon pays** `ambrosia.base` × the Aeon's number, *proposed* 20: 20 for the first, 40 for the second.
- **Each vow level a shell fell under adds 1**, counted on the shell's first defeat in that Aeon: a shell taken under Adamant II and Vigil I adds 3. Every shell of the first Aeon under all three vows at level I adds 33; at level III, 99.
- **Paid when Thaumiel's heart falls**, with her bounty.

### Arcana

- **An arcanum is bought with ambrosia in any tending**, level by level, and nothing clears it (GLOSSARY, Arcanum). It is read and bought at Kether's cell on the Tree.
- **An arcanum acts on the Aeon itself**, never on a rate: strength, Queen powers, blessings and achievements already multiply every rate the hive has.
- **Each arcanum's first level costs one plain first Aeon's pay**, *proposed* 20, and each level after twice the last. The first Aeon buys exactly one first level, so the first spend is a choice among the four, as Propylaia's bounty makes the first jelly one (**Her hold and bounty**).

| Arcanum | At level N |
| --- | --- |
| **Memoria** | a new Aeon keeps N levels of every Queen power |
| **Fastigium** | every building may be built N levels past its top |
| **Unitas** | every virtue counts N ranks higher |
| **Praecursio** | the player may begin an Aeon with up to its first N shells fallen and paid |

- **Memoria.** A power held below N levels keeps what it has. Temenos, of one level, is kept from Memoria's first. It acts from the next Aeon begun.
- **Fastigium.** The top is level 5 (spec 04, **Late buildings**); each level past it does what the kind's levels do, by the same step, and costs and asks of the map as that section's levels continue, set by the re-derivation. ♃'s 2-point talisman still counts a building one level higher than it stands (spec 07). It acts at once.
- **Unitas.** Every virtue held, Regnum among them, reads one rank higher for each level; a virtue not yet granted is not granted by it. Somnium stops at 7. It acts at once, or from the next attempt for a virtue read at an attempt's start.
- **Praecursio.** Offered in the confirmation that begins an Aeon: the player picks how many shells, from none to N, counted from Lilith in ladder order. Each is fallen as a first defeat under no vow, its bounty paid, the next shell opened; its reliquaries and its completion are not paid, and it adds nothing to the Aeon's ambrosia. A shell skipped is a shell no vow was fulfilled on, so it trades ambrosia for hours.

Rejected in the grilling: a jelly multiplier (Memoria does its job more directly) and a measure of propolis no swarm clears (small for this currency).

### Instincts

- **An instinct is an order the hive follows by itself** (GLOSSARY, Instinct), set up in tending and switched on or off there, as the order to train champions is. It is granted, never bought.
- **The first Aeon completed grants Industria. No instinct is promised after.** This revises **Aeons** above, where it says one for each Aeon completed: there are not enough good ones to space out. A later Aeon may grant one when a good one is found.
- **Industria, strength.** The player switches strength kinds on in tending. In a session or a breather the hive buys the cheapest next level among them, last in line for honey: only with honey that no scaffold, champion or build-up is waiting on. No reserve and no priority list. This amends spec 05, where strength changes only in tending and `play` reads it once at its start.
- **Industria, combs.** The hive raises a comb level on the held deposit with the highest yield, then the warmest, ties by key, when its workers are at least a set multiple of what that level asks. The player sets the multiple in tending, *proposed* 4 by default, the plain player's own rule (spec 04, **Combs and propolis**). This amends that section's "raised in tending".
- **Each half has its own switch.** Both off, the hive plays as it does without the instinct.
- **Seen in play**: a level bought or a comb raised by Industria is reported as the player's own would be, in the return report's lines.

Dropped in the grilling: the hive arriving with the orders it last held on a shell (an ordinary feature for every player, if wanted, in an issue of its own), and a talisman following the front when its cell is lost.

### The plain player

In each tending it buys the cheapest arcanum level its ambrosia covers, in the table's order on a tie. It takes all of Praecursio's shells whenever it begins an Aeon. It switches Industria fully on, every strength kind and the default multiple, and makes no strength purchase by hand that Industria would make.

### Pace

The arcana and Industria enter the derivation of the factor an Aeon hardens by (**Aeons**, the pace target). Memoria and Praecursio shorten an Aeon's early shells; Fastigium and Unitas act on its late ones.

## The paths' virtues (#432)

Decided by the author on 2026-12-20, in the triage grilling of #432, on **The spheres' virtues** and **Aeons** above (ADRs 0031 and 0032). Built from Tav to Kaph by #449 (**Made exact by #449**, at the end of this section); Cheth to Gimel wait for the supernal shells. Not played.

### What a path's virtue is

- **One rule, with no ranks of its own.** A sphere's virtue is a mastery that deepens; a path's is a single join, opened once. It may read its two spheres' ranks, so it grows as they do.
- **It joins the two virtues and adds nothing to place or do**: no building, order or currency comes from a path.
- **Named by its Hebrew letter**, on the attributions the game as built used, where the spheres' virtues have Latin names. The class word is still virtue.
- **All twenty-two paths carry one.** Nineteen join two spheres' virtues. The three into Kether, which grants none, join their one sphere to the Aeons.
- **A path opens on its two shells' first defeats alone**: no planet level or rank is asked. Derived from the shells defeated, as a sphere's is, and kept through every Aeon.
- **Always on.** No path asks a choice, so **the plain player** holds every open path with no rule of its own.
- **On the Tree** an open path's line is drawn in full and may be tapped for its readout (`Teth · Chesed to Geburah · Largitas's bees are soldiers`); an unopened one is faint and reads what opens it (`Teth · Chesed to Geburah · opens when Gha'agsheblah falls`). The look is `DESIGN.md`'s.

### When they open

| Shell's first defeat | Paths opened | In all |
| --- | --- | --- |
| Gamaliel | Tav | 1 |
| Samael | Shin, Resh | 3 |
| A'arab Zaraq | Qoph, Tzaddi, Peh | 6 |
| Thagirion | Ayin, Samekh, Nun | 9 |
| Golachab | Lamed, Mem | 11 |
| Gha'agsheblah | Teth, Yod, Kaph | 14 |
| Satariel | Cheth, Zain | 16 |
| Ghagiel | Daleth, Heh, Vav | 19 |
| Thaumiel | Aleph, Beth, Gimel | 22 |

### The paths

| Path | Between | Joins | Rule |
| --- | --- | --- | --- |
| **Tav** | Yesod, Malkuth | Somnium, Regnum | Somnium's picked blessings are also stronger through the first session of every attempt |
| **Shin** | Hod, Malkuth | Silentium, Regnum | her alarm stands one step lower for each of Regnum's cells |
| **Resh** | Hod, Yesod | Silentium, Somnium | her alarm rises no step during a breather; the steps come when it ends |
| **Qoph** | Netzach, Malkuth | Ubertas, Regnum | Regnum's cells reach first for the deposit nearest the Heart, and hold it once they get there |
| **Tzaddi** | Netzach, Yesod | Ubertas, Somnium | during a breather every comb gives honey as if one level higher |
| **Peh** | Netzach, Hod | Ubertas, Silentium | taking a deposit never raises her alarm |
| **Ayin** | Tiphareth, Hod | Claritas, Silentium | Claritas reaches one cell further for each rank of Silentium |
| **Samekh** | Tiphareth, Yesod | Claritas, Somnium | during a breather warmth loses nothing across any held cell |
| **Nun** | Tiphareth, Netzach | Claritas, Ubertas | a deposit inside Claritas's reach starts one comb level higher |
| **Lamed** | Geburah, Tiphareth | Fortitudo, Claritas | a cell just taken is as warm as the Heart for the rest of that session |
| **Mem** | Geburah, Hod | Fortitudo, Silentium | a demon's fall takes one step off her alarm |
| **Teth** | Chesed, Geburah | Largitas, Fortitudo | the bees Largitas hatches are soldiers, and strike from the cell taken at once |
| **Yod** | Chesed, Tiphareth | Largitas, Claritas | a nursery inside Claritas's reach hatches as if one level higher |
| **Kaph** | Chesed, Netzach | Largitas, Ubertas | raising a comb level hatches Largitas's bees too |
| **Cheth** | Binah, Geburah | Constantia, Fortitudo | one more soldier may strike across the edges of a front cell whose walls are all full |
| **Zain** | Binah, Tiphareth | Constantia, Claritas | warmth loses nothing across a cell whose walls are all full |
| **Daleth** | Chokmah, Binah | Sapientia, Constantia | a talisman's own cell holds one wall more for each rank of Constantia |
| **Heh** | Chokmah, Tiphareth | Sapientia, Claritas | a talisman bought with Sapientia's points is always as strong as in its own habit's session |
| **Vav** | Chokmah, Chesed | Sapientia, Largitas | a cell taken inside a talisman's area hatches Largitas's bees twice over |
| **Aleph** | Kether, Chokmah | Sapientia, the Aeons | Sapientia counts one rank higher for each Aeon completed |
| **Beth** | Kether, Binah | Constantia, the Aeons | Constantia counts one rank higher for each Aeon completed |
| **Gimel** | Kether, Tiphareth | Claritas, the Aeons | Claritas counts one rank higher for each Aeon completed |

- **Qoph changes Regnum.** Regnum's cells are never a deposit (**Virtues**, above); with Qoph open that one deposit is the exception. The cells run from the Heart toward it by her shallowest ground, ties by key, and take it when Regnum has cells enough to arrive; any left over are placed as Regnum places them. With Ubertas the hive then begins an attempt holding a deposit with a comb on it.
- **Claritas's reach** (Ayin, Nun, Yod, Gimel) is the cells warmth crosses without loss: its rank with Ayin's and Gimel's cells added, and Unitas's. Zain's and Samekh's cells lose nothing either, but are not its reach.
- **Shin** reads Regnum's cells as Unitas and Qoph leave them. Its steps, Mem's and Silentium's come off her alarm together, never below none.
- **Resh.** Her alarm is counted as always, and shown with the steps held back; they arrive together when the breather ends.
- **Peh.** A deposit taken is not counted as coming nearer her heart; a cell taken past it is counted from where the hive stood before.
- **Teth.** The soldiers strike across the taken cell's edges at once, within the edge's cap as Fortitudo sets it, and are soldiers of the hive from then on, whatever the caste mix.
- **Kaph and Vav** hatch as Largitas does, on the cell (Kaph: the deposit's).
- **Cheth and Zain** both reward a front kept at full walls: the order for how many walls to keep (spec 04) gains a reason late on. Cheth's soldier is one an edge, beside Fortitudo's and a champion's.
- **Heh.** Only the talismans Sapientia's points paid for, by `own` (spec 07); in a breather Somnium's factor still wins where it picks that planet.
- **Aleph, Beth and Gimel** add to Unitas, which is bought and lifts every virtue; these are free and lift one each. The alternative, three rules each reading an arcanum's level, was held back.
- **The weight on breathers.** Resh, Tzaddi and Samekh act only in a breather, and Tav on an attempt's first session: Yesod touches four paths. Accepted; Tzaddi is the one to redo if play shows breathers carrying too much.
- **Mem** is the loosest join. The alternative held back: for each step Silentium takes off her alarm, one more soldier an edge on cells beside her heart.

### Pace

Every path enters the re-derivation with the virtues (#435). The fourteen open by Gha'agsheblah's fall are within its reach today; the rest wait for the supernal shells' tables.

### Made exact by #449

What the build settled where this section left it open, or read it one way of several. Tav to Kaph are built; Cheth to Gimel are drawn and read but never open.

- **Opening** (`paths.ts`: `PATHS`, `pathOpen`, `pathsOf`): read from the defeats on every read, never saved; `Sway.paths` carries the open ones to `play` and every readout, as `Sway.virtues` does the ranks.
- **Tav.** An attempt's first session is a focus session begun on the attempt's step 0 (`session.from.played`), which includes the half played on a shell the hive swarmed to by itself. A picked planet's step is × `somnium` there, which wins over its own session's `own` (`ownFactor`).
- **Shin** counts the cells Regnum began the attempt on (`regnum`), as Qoph leaves them. Its steps, Mem's and Silentium's come off after Vigil's, never below none (`AlarmSway.lower`, `AlarmSway.fallen`).
- **Resh.** The ground the breather began on is the ground now with every change since its first step undone (`groundAt`, from `hive.changes`); her alarm is the lesser of what that ground and the ground now give. The steps held back are read as `alarmReadout(state).held` and shown beside the alarm's number (`+2`).
- **Qoph's way** (`qophWay`): from the deposit nearest the Heart (by depth, then key, never an elite, a reliquary or her heart) back to the hive's ground, each cell one shallower, ties by key, over no other deposit; the next deposit where one has no such way. With fewer of Regnum's cells than the way is long they run as far along it as they reach, from the hive's side, and the deposit waits.
- **Tzaddi** acts on every deposit, one at comb level 0 too, and on the honey only, not the workers' room (`Harvesting.richer`, `Sway.richer`).
- **Peh** leaves every deposit the hive holds (a cell of yield above 1) out of the nearest cell her alarm counts from (`AlarmSway.deposits`); a ♀ 2-point talisman's cell, worked as a deposit, still counts.
- **Claritas's reach** (`claritasReach`): its rank, and Silentium's rank more under Ayin. Unitas is not built. Samekh sets `Glow.clear` to every held cell in a breather, but is not the reach Nun and Yod read.
- **Nun** reads the reach as the swarm arrives: every deposit within it of the Heart, along the ground, held or not, starts at Ubertas's rank + 1.
- **Lamed's cells** are those taken since the session running began (`session.from.played`) and held still (`takenThisSession`); a focus session and a breather are each a session. They are as warm as the Heart and pass it on as a second source does (`Glow.hot`).
- **Mem** counts each demon of the first Aeon's fill whose cell the hive holds (`demonsFallen`): a cell she takes back stands its demon again, and its step returns. ~~It is inert on the ladder as it stands~~: with #454's sites past Lilith it acts from Golachab's fall on.
- **Teth's soldiers** are `hive.sworn` (save v32): among the brood's pool, soldiers whatever the share (`castesOf`). The step a cell is taken they strike at once (`tethStrike`): from each cell taken, its rank of soldiers across its edges into her cells, by key, an edge's cap across each (Fortitudo's added), each at the taken cell's warmth × ♂'s talismans there; the hold struck carries into the next second.
- **Yod** lifts a nursery inside the reach one level in what it acts at (`nurseLevels`, in `levelsNow` and `play`): its nurses' room and its nursing. Build-up and needs read the real levels.
- **Kaph.** Raising a comb adds Largitas's rank in bees to the brood on the spot, Teth's soldiers under Teth. Raising is done in tending, so they make no strike.
- **The Tree** draws all twenty-two between their spheres' cells: open in full ink, unopened faint, the one tapped thick. A tap reads it in the readout's four lines: `Teth · Chesed to Geburah`, `open` or `opens when Gha'agsheblah falls`, then its rule; the eight not built read `waits for the supernal shells`.
- **The plain player** holds every open path; none asks it a choice.

## Demons in the Aeons (#424)

Decided by the author on 2026-12-20, in the triage grilling of #424: demons "seem like an interesting level for increasing difficulty in later aeons or with new vows by adding more variety and/or density". It amends **Aeons** above, where it says formations are unchanged.

- **Each Aeon fills more of every formation's demon sites** (spec 02, **Demons**), and a later Aeon may bring a kind not met before. A formation's ground is still unchanged, and no shell gains a rule: a demon is layout.
- **The factor an Aeon hardens by stays**, beside the denser demons; #451 derives the two together.
- **A fourth vow, Legion**: each level stands more demons on the shell attempted, from the same list past what the Aeon has filled. Designed in **Legion**, below.
- **Mem** (**The paths' virtues**) reads a demon's fall, of any kind. With demons placed past Lilith it is no longer inert.

## Legion

Decided by the author on 2026-12-20, in a grilling that followed #424's. Not built, and not played. It adds a fourth vow to **Vows** above.

- **Legion stands more demons on the shell attempted**: *proposed* two for each level (I 2, II 4, III 6), on her formation's demon sites after those the Aeon has filled (spec 02, **Demons**). The kinds are whatever those sites hold, so the order of each list is the design, and Legion has no table of its own. On Lilith in the first Aeon, Legion III is 10 demons on 58 cells.
- **One hardship only.** Its demons hold, wake and act exactly as the Aeon's own.
- **Offered, opened and paid as every vow**: on the Tree once two shells have fallen; a level opened by fulfilling the one below on any shell; `vows.bounty` for each level; 1 ambrosia a level for the shell (**Arcana and instincts**); one more level for each Aeon begun (**Aeons**).
- **A level is offered on a shell only while her sites last.** Where a list can't fill a level, the Tree offers the highest she can take and says why (`Legion · II · her ground holds no more`). Demons are never made stronger in a missing site's place.
- **How long a list is**: long enough for the third Aeon at Legion IV. With the first Aeon filling about one cell in fifteen (Lilith's 4 on 58), each later Aeon two more (*proposed*) and Legion two a level, that is the first fill and twelve. A shell too small to hold so many gets a shorter list.
- **Triplex** is a shell defeated under any three vows at once, where it read all three. No achievement is added for all four.
- **Legion and Mem.** Mem takes a step off her alarm for each demon that falls, and every hive holds Mem for good once Golachab and Samael have first fallen, so in any later Aeon Legion is also a way to calm her: more demons to fell, each one quieting her. The author: it "makes sense and gives an upside to a vow". Allowed.
- **The plain player** takes no vow, so Legion moves no table. It is built after #435.
