# 07: Planets (framework)

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: planet time, planet levels and their thresholds; one habit a planet, and re-attuning at the swarm; that everything a planet gives is derived and never stored.
> - **Replaced by spec 09**: options, blessings and talismans. A planet's level is free levels on its building, half again in its own session.

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

*Revised on 2026-12-16, the author's decisions after the Naamah tending prototype (ADR 0019): **The tended hive** below takes the nurse out of ♃'s grants. It wins over anything else in this file where the two differ, and is not built (spec 02, The tended hive, Push back).*

*Revised on 2026-12-17, the author's decision after round 5 of Lilith's tending prototype (ADR 0022): **A blessing in its own session** below makes a blessing stronger during a session of its planet's habit. It wins over "every blessing is always on, acting at its planet's level" where the two differ, and is neither built nor played.*

*Revised on 2026-12-18, the author's decisions after Lilith's tending prototype (ADR 0023): in **The tended hive**, ♄'s blessing multiplies the wax each worker lays, and ♂'s grant is room for a champion where it was the spur. Built by #349 (spec 06, **Made exact: the threshold's powers, ♂, ♄, Votum and Unwalled**).*

*Revised on 2026-12-19, the author's decisions in the triage grilling of #419, #420, #422 and #425 (ADR 0029): **Blessings and talismans (#422, #425)** below moves ☉'s, ☽'s and ☿'s blessings, leaves ♀'s open for #406, and adds talismans. It wins over anything else in this file where the two differ. **The blessings, as revised** and the 1-point talismans of **Talismans** are built by #445 (save v29), with a blessing's `own` (**A blessing in its own session**); what the build settled is under **Made exact by #445** at the end of **Talismans**. The 2-point and 3-point talismans are built by #446, with no new save version; what that build settled is under **Made exact by #446** after **The 3-point talismans**.*

Real hours buy options. Each planet's level, earned by credited focus on its habit, grants options in its domain and a blessing that grows with it. The planets are the rewrite's one symbolic set that is also a mechanic, because they tie the game to the player's real practices.

## Fixed

- **Planet level** comes from the planet's time, on the built game's thresholds (so an imported player keeps the levels they had). ☉ levels from all credited focus, on its own table.
- **Options.** At set levels a planet grants an option in its domain: a caste, a building kind, or allowance. Draft domains: ☉ harvest, ☽ breathers, ☿ expansion speed, ♀ deposits and yield, ♂ soldiers, ♃ the Queen and growth, ♄ holding ground and forts (`progression-map.md`).
- **Blessing.** Each planet's hive-wide effect in its domain, growing with its level.
- Options and blessings are never bought with honey or jelly, and never lost.
- A planet's option can be used in the next tending.
- The planet row appears when the first planet grants an option.

## Guardrails

- **Symbolism names things, never adds a system** (bible principle 9). A player must never need to know what Mars means to use a soldier caste.
- **Every option changes the build.** A new caste does something no other caste does; a new building kind wants to stand somewhere the others don't.
- **An imported player is shown what they carry once**, in one quiet plate listing their planets' levels and the options they grant, and never again.
- **Habits keep their meaning** (ADR 0011): one practice per planet, re-attuned only in the bivouac.

## Settled

Made exact by #271; from #272 on, where the two differ, this file wins. *(Author's decision)* marks what the author decided; the rest was proposed in #271 and adopted with it. The levels and numbers below are starting values: the chunk's one re-derivation may move them in `TUNING` (ADR 0005), and records what it moved in `docs/build-log.md`.

- **Blessings are not a tending decision.** *(Author's decision.)* Every blessing is always on, acting at its planet's level. Tending stays orders, strength and buildings. Reason (bible principle 8): a chooser is a system the player must hold in mind whose best answer is always "all of them", so removing it would change no choice. If a blessing turns out to need a decision, the fix is a better option, not a chooser.
- **The plain player keeps seven habits**, one a planet (☉ included, ADR 0013), made before its first session and worked in turn. *(Author's decision.)* ☉ levels from all of it; every other planet gets about a seventh. This amends ADR 0013's rotation "☉, ☽, then any other habit" for the rewrite's runner (ADR 0005).
- **Allowance is one budget**: its base, plus points bought with honey, plus points granted by planets. The swarm clears only the points bought. Allowance categories are retired: they would add a system the removal test can't justify (bible principle 8).
- **Planet level thresholds are unchanged**: `planetLevels` and `sunLevels` as built, so an imported player keeps their levels.
- **Options and blessings are derived** from `planetTime` through `planetLevel`, never stored, so no swarm, re-attunement, archive or save can take one away or hold one the hours don't support.
- **A granted kind or caste is usable from the next tending**, in the buildings section (spec 04, Placement and sites; was the build plan) or the caste mix. Allowance points count from the next played second.

### The options

One table in `TUNING`, rows of `{ planet, level, grant }`, where a grant is a caste, a building kind or allowance points:

| Planet | Level | Grant | Plain player reaches it at about |
| --- | --- | --- | --- |
| ♂ | 1 | room for one champion (#349; was the **spur**) | 3h |
| ☉ | 3 | allowance +1 | 5.5h |
| ♀ | 2 | building kind: the **nectary** | 10h |
| ♃ | 3 | caste: the **nurse** | 19.5h |
| ☉ | 6 | allowance +1 | 24h |
| ☿ | 4 | allowance +1 | 34h |
| ☽ | 4 | allowance +1 | 35h |
| ☉ | 8 | allowance +1 | 45.5h |
| ♄ | 5 | allowance +1 | 54h |

The re-derivation (#280) kept these levels: on its grid the longest gap through Gha'agsheblah's fall is 10.5h (☽ 4 to ☉ 8), and every row is granted before she falls. ♂'s level 1 (3:00) comes after Lilith falls on seeds 0, 1, 4 and 42, and in her attempt's last session on seeds 5 and 7 (she falls at 3:20 there, as on #269's tables), so her pins are unchanged by it. Each new kind and the caste has its own `TUNING` entry, as comb and fort do. Their names are settled in `GLOSSARY.md` (#272; #271's working names were breach, gilding and nurse).

### The kinds and the caste

- **The spur** (♂, soldiers). It stands on a free held front cell: the one beside the shell cell the soldiers strike first (by the aim and the rally marker, as `strikesBy` ranks them). Soldiers' strike on the shell cells beside it is × `spur.strike` (×1.5). It costs 2 allowance points and 400 honey (the fort's), × the shell's prices as every kind's is. It wants the front where the aim points, where a fort wants the front the shell presses hardest and a comb rich ground behind it. It changes no hold, so the judge ("strike only ground the hive could hold") is unchanged.
- **The nectary** (♀, deposits and yield). It stands on a free held cell that is not a deposit: the one beside the most held deposits, ties by the richest. Each held deposit beside it makes honey × `nectary.honey` (×1.5), multiplied with a comb's on it. A cell's yield is never changed. It costs 1 point and 150 honey (the comb's). It wants the ground between deposits, where a comb never goes.
- **The nurse** (♃, the Queen and growth). A caste posted at the Heart. Each nurse adds `nurse.hatch` (0.00001) bees/s to the hatching before the brood's strength, Quickening and Ascesis multiply it. Nurses neither harvest, strike nor guard. The caste mix gains a nurse share, 0 to 100 in steps of 5, starting at 0, with soldiers + nurses ≤ 100 and workers the rest. The hatching moves toward both shares without ever losing a bee, generalising the soldiers' rule. Nurses are drawn as dots at the Heart.
- **The plain player's rule for each**, applied through `apply` in the next tending after it is granted: the spur makes its own list `comb · spur · fort · comb`; the nectary is added after the list's first comb (its list and sites: spec 04, Placement and sites, The plain player); the nurse share is set to 10%; allowance needs nothing.

### The tended hive

*Decided by the author on 2026-12-16.*

- **No caste is a planet's grant.** Workers, builders, soldiers and nurses are the hive's from the first tending (spec 02, The tended hive): builders were in play from the first minute of every round, and the nursery was the first building placed in rounds 5 and 6. A grant is a building kind or allowance points.
- **♃'s level 3 grants allowance +1**, where it granted the nurse. ♃'s blessing is unchanged.
- **Nurses work in nurseries**, at each one's warmth, and not at the Heart (spec 04, The tended hive). The nurse's share of the caste mix gives way to the mix's numbers. `nurse.hatch` is replaced by Propylaia's played value there.
- **The nectary costs points only**, 1, as every building does.
- **The spur is retired.** *(Author's decision, 2026-12-18, after the prototypes; not played.)* It stood on a free held front cell, so it had to follow the front, and no building's place matters to the front now (spec 04). **♂'s level 1 grants room for one more champion**, with no armoury needed: the hive may train one from the day the grant is held, for honey, as any champion. A grant is now a building kind, room for a champion, or allowance points.
- **The plain player's rule for the nurse** (a 10% share) goes; its rules for the tended hive are spec 04's.
- **♄'s blessing multiplies the wax each worker lays**, with wax processing, where it multiplied the hive's recovery with wax and forts. *(Author's decision, 2026-12-18, after the prototypes; not played.)* The hive's cells no longer recover: wax keeps them (ADR 0023). ♄'s domain, holding ground, and its level 5 point stand.

### The blessings

Each planet's factor is `1 + blessings[planet] × level`: linear, so a long-practised or imported planet stays bounded. Steps (`TUNING.blessings`, re-derived by #280 from #271's starting 0.03 and 0.05): 0.01 for ☉, 0.02 for every other planet. By Gha'agsheblah's fall the plain player's blessings are about ×1.08 to ×1.10. Each acts on one rate, and every readout showing that rate reads the same helper, so readouts equal play:

| Planet | Blessing | Acts on |
| --- | --- | --- |
| ☉ | harvest | honey each worker makes × |
| ☽ | breathers | the breather's rate (`TUNING.breather`) × |
| ☿ | expansion | the shell's recovery ÷ |
| ♀ | deposits | honey from deposits (yield ×4 and ×8) × |
| ♂ | strike | each soldier's strike ×, with stingers |
| ♃ | hatching | the hatching ×, with brood and Quickening |
| ♄ | wax (#349; was holding) | the wax each worker lays ×, with wax processing |

A level crossed mid-session changes play from the next played second. Tending, the bivouac and an open tab change no level and no blessing.

### A blessing in its own session

*Decided by the author on 2026-12-17 ([ADR 0022](../adr/0022-a-blessing-is-stronger-in-its-own-habits-session.md)). Built by #445 with the talismans, `own` 1.5 (`TUNING.own`); not yet played in a prototype.*

- **During a focus session of the habit attuned to a planet, that planet's factor is `1 + blessings[planet] × own × level`**, with `own` 1.5 as a starting value (`TUNING`, provisional). At level 10 and a step of 0.02: ×1.20 outside its own sessions, ×1.30 inside them.
- **Every other planet's blessing acts as before**, in that session and every other. Nothing is switched off: the blessing is stronger, never only.
- **It holds for the session**, from its first played second to its last. Tending, the bivouac and a breather have no habit running, so no blessing is stronger in them. *(Settled by #428: a breather strengthens no blessing but those Somnium picks; spec 06, **The spheres' virtues**.)*
- **Shown in tending**: the next session's habit planet is already marked in the planet row (**Disclosure and the Goal**), and the readout of its blessed rate shows the rate the session will have.
- **It stays small.** It is a reason to notice which habit is running, never a reason to choose a habit for the hive (ADR 0011). If play shows otherwise, `own` comes down.

Open: ☉, whose level comes from all credited focus; a session on no habit; the value of `own`, until a prototype has run sessions on more than one habit.

### Disclosure and the Goal

- **The planet row is disclosed when the first option is granted** on any planet, not at the first level: ☉ reaches level 1 at 0:30, inside Lilith's first session. Each planet shows its symbol and level, the next session's habit planet marked; a click opens it in the Inspector.
- **An imported player, or a save that already holds an option when chunk 07 arrives, is shown one quiet plate**, once, listing its planets' levels and the options they grant. A new game never sees it.
- **The Goal is unchanged.** An option is announced by the return report and found in the buildings section and the orders, never by the Goal, which keeps naming the shell.

## Pace targets

Planet levels from the plain player's rotation across its habits arrive at a pace that puts a new option within reach at least every 10–15 credited hours through Gha'agsheblah. The ladder's targets hold with the options and blessings in place.

This chunk is pace-moving.

## Blessings and talismans (#422, #425)

Decided by the author on 2026-12-19, in the triage grilling of #419, #420, #422 and #425 ([ADR 0029](../adr/0029-a-planets-talismans-are-placed.md)). From the author's playtest through Lilith: ☉'s harvest belongs with warmth; ☽'s breathers "mess with the timing", and her husks come faster in a breather; ☿ and ♀ need a rethink; ♂, ♃ and ♄ are fine. Values marked *proposed* are moved by the re-derivation.

### The blessings, as revised

Each still `1 + blessings[planet] × level`, stronger in its own habit's session (ADR 0022), acting on one rate whose readouts read the same helper.

| Planet | Blessing | Acts on |
| --- | --- | --- |
| ☉ | **warmth** (was harvest) | the warmth lost across each held cell ÷: warmth carries further |
| ☽ | **breathers** (was the breather's rate) | her husks' rate during a breather ÷: the hive plays at `TUNING.breather`, her husks at `TUNING.breather` ÷ ☽'s factor |
| ☿ | **alarm** (was her recovery) | the cells a step of her alarm needs ×: her husks quicken, and her scaffolds dear, later |
| ♀ | deposits | honey from deposits ×, unchanged (#406 settled it; spec 04, **Combs and propolis**) |
| ♂ | strike | unchanged |
| ♃ | hatching | unchanged |
| ♄ | wax | unchanged |

- **The breather's rate is fixed again**, `TUNING.breather`, for the hive. A breather's length is unchanged: it was never ☽'s (spec 03, banking).
- **Her recovery** is set by her layout and Adamant alone once ☿ leaves it.
- **The grants stay**: ☉'s allowance points at 3, 6 and 8, ☽'s and ☿'s at 4, ♂'s champion's room, ♃'s and ♄'s points.
- **Achievements on the breather's rate** (`corona`, `examen`) act on ☽'s new rate (spec 08).

### Talismans

- **Talisman points** are an option of every planet's level: *proposed* 1 at level 2, then one more every 3 levels (5, 8, 11…). ☉'s count, as its level does, from all credited focus. A planet's points are spent only on its own talismans.
- **A talisman** is placed on a held cell in tending, any held cell with a building or without, never her ground, and acts on its cell and the cells beside it. It is moved freely, at no cost, in any tending; it goes back to its planet when a husk takes its cell, and every talisman goes back at the swarm. It is not part of the kit.
- **A planet's talismans differ by effect.** One that costs more points exists only if it does something its cheaper ones together can't (a rule, a reach, several effects at once). Cheaper ones **stack** where they overlap, so they stay worth having. Talismans of different planets stack, and a talisman stacks with its blessing, a comb, a nectary and warmth.
- **Stronger in its own habit's session**, by ADR 0022's `own`, as its blessing is.
- **Only the 1-point talisman of each planet is designed now**, each one step (*proposed*: its blessing's step × 5) on its area:

| Planet | 1-point talisman, on its cell and the cells beside it |
| --- | --- |
| ☉ | more warmth there |
| ☽ | her husks take less wax there during a breather |
| ☿ | her cells beside it recover more slowly (a Buer's opposite) |
| ♂ | each soldier there strikes harder |
| ♃ | a nursery's nurses there hatch faster |
| ♄ | workers there lay more wax |
| ♀ | raising a comb there asks fewer workers (spec 04, **Combs and propolis**) |

- **Seen on the map** with its planet's symbol on the cell, its area outlined while it is selected or being placed. Placed by tapping a talisman in the planet row and then a cell, as a building is armed and placed (spec 04); dragged on a pointer that can drag. The look is `DESIGN.md`'s.
- **The plain player** places one talisman per planet, with all its points as 1-point talismans on one cell, re-placed each tending: ☉ on the Heart; ♂ on the cell the champions stand on; ♄ and ☽ on the front cell with the least wax; ☿ on the front cell beside the most of her cells; ♃ on its warmest nursery. The exact cells are settled with the build.

#### Made exact by #445

- **The blessings' rates.** ☉'s factor divides the warmth each held cell loses: a cell at a level passing on `carry` passes on `1 − (1 − carry) ÷ ☉` (`warmthOf`'s `Glow.kept`). ☽'s and Corona's and Examen's factors slow her husks' clock in a breather: her countdown and her husks' flight run at `1 ÷ ☽` of the hive's played seconds (`huskPace`, `flown`'s `pace`), while the hive plays at `TUNING.breather` (`breatherRate`, fixed). ☿'s factor is the cells a step of her alarm needs: `floor(cells nearer ÷ ☿)`, plus Vigil's steps (`alarmOf`'s `step`, `alarmTop` for the map's reach). The honey each worker makes keeps Iterum's factor alone; her recovery keeps Apertum's alone (`recoveryDivided`).
- **Own session.** During a focus session on a habit, that habit's planet's blessing step and its talismans' step count × `TUNING.own` (1.5) (`ownPlanet`, `ownFactor`). Tending, a breather and a session on no habit strengthen none. The planet's Inspector shows the factor outside its session.
- **The state**: `talismans`, a list of `{ planet, cell, points: 1 }`, an attempt field the swarm clears. `TUNING.talismans`: `first` 2, `every` 3, `step` 5, `venus` 0.2 (*proposed*). Points: `talismanPoints`, derived from the planet's level; a planet's points are spent only on its own.
- **The actions**: `placeTalisman {planet, cell}`, `moveTalisman {planet, from, to}`, `liftTalisman {planet, cell}`, each waiting for tending. A talisman goes on any held cell, the Heart and a building's cell included. A husk taking its cell sends every talisman on it back (`play`); the swarm sends them all back.
- **Strength.** `n` of a planet's 1-point talismans reaching a cell (on it or beside it) give `1 + n × step × 5 × own` there: ☉ the cell's warmth × (not passed on further), ♂ each soldier's strike from it ×, ☿ her recovery on her cell ÷, ♃ a nursery's nurses ×, ♄ its layers' wax ×, ☽ a husk's take on it ÷ (in a breather only). ♀'s asks `1 − 0.2 × n` of a comb level's workers on a deposit it reaches, rounded up, never below 1 (`combAsksOn`). Every readout reads the same `Sway` (`sway.ts`) as `play`.
- **Talisman points are an option**: the planet row is disclosed from the first point (☉'s level 2, about 2h), before ♂'s level 1 grant. The Grimoire's **Talisman** entry appears with it.
- **On the screen.** In tending, a planet with talismans in hand has a talisman button after it in the planet row, `◇ 2` (points in hand; gone with none in hand and in a session, so the row keeps its one line from 1280×800), which arms one to place: the next click on a held cell places it, and the talisman stays armed while points are in hand. A talisman is its planet's symbol at the cell's left, one for each, a mark in the symbol face (`Talismans` in `mapArt.tsx`). Its area is ringed while its cell is inspected, and round the pointed cell while one is armed. The cell's Inspector reads `Talismans · ♂♂ strike ×1.2` and offers `Move ♂` (arming a move) and `Lift ♂`; the planet's card reads `Talismans · 1 of 2 placed · next at level 8 · each strike ×1.1 on its cell and beside it`. In tending a drag from a cell with no building or site to carry carries its talisman on top (`talismanOnTop`: the last placed or moved there) to the held cell it is let go on, as `moveTalisman`, before a drag from the hive's ground would draw the beeline (`src/ui/carrying.ts`; the review of #459, which replaced "No drag"); `Move ♂` stays.
- **The plain player**, first thing each tending, lifts every talisman and puts all of each planet's points on one cell: ☉ the Heart; ♂ the champions' cell (`championPostNow`); ♄ and ☽ the front cell her husks strike first (least wax, then nearest her heart, then key); ☿ the held front cell beside the most of her cells; ♃ its warmest standing nursery; ♀ the held cell beside the most held deposits (the 2-point rule's cell). Ties by key; a planet with no such cell keeps its points.

### The 2-point talismans (#428)

Decided by the author on 2026-12-19, in the triage grilling of #428. Built by #446 (**Made exact by #446** below); not played.

- **A 2-point talisman is one rule**, on the same area as any talisman: its cell and the cells beside it. It replaces nothing: 1-point talismans stack beside it and on it. A planet's first two points come at its level 5 (8h on its habit), where the player first weighs one rule against two steps.

| Planet | 2-point talisman |
| --- | --- |
| ☉ | its cell gives warmth as the Heart does: a second source |
| ☽ | during a breather her husks pass over its area, and strike the cell of the front with the least wax outside it |
| ☿ | taking her cells beside it raises no alarm |
| ♂ | soldiers in its area strike her cells two away as well as those beside them |
| ♃ | every building in its area counts one level higher |
| ♄ | a wall emptied in its area keeps its scaffold |
| ♀ | its cell is worked as a deposit, and a comb can be raised on it |

- **☉'s second source** is not the Heart: bees hatch at the Heart alone, and Claritas (spec 06) acts from the Heart alone.
- **♃'s may pass the top level**: a level-5 building in its area acts as level 6 (spec 04, **Late buildings**). Its build-up, its needs and its price are those of the level it stands at.
- **♀'s comb sleeps when the talisman leaves its cell**, keeping its level as a lost cell's does (spec 04, **Combs and propolis**), and works again when the talisman returns. A swarm clears it as any comb, down to Ubertas's rank.
- **☽'s**: if every cell of the front is in its area, her husks strike as if it were not there.
- **The plain player** buys a planet's 2-point talisman as soon as the planet has two points, and puts every further point into 1-point talismans on the same cell, placed by the rule above for that planet. ♀'s goes on the held cell beside the most deposits, ties by key.

### The 3-point talismans (#433)

Decided by the author on 2026-12-20, in the triage grilling of #433. Built by #446 (**Made exact by #446** below); not played.

- **A 3-point talisman changes how the rest of the game treats its place.** The 1-point and 2-point talismans change what happens inside their own area. A 3-point one makes its cell a landmark that her husks, the hive's soldiers, its buildings, its warmth or its other talismans answer to from outside: a reach neither cheaper kind has.
- **One a planet, at most.** A planet with six points can't place two. The 2-point and 1-point talismans stay without a limit.
- **Every planet has one.** A planet's third point comes at its level 8 (23h on its habit).
- **Placed, moved and lost as any talisman**: it goes back to its planet when a husk takes its cell, so its place has to be held.

| Planet | 3-point talisman |
| --- | --- |
| ☉ | no warmth is lost along the shortest way of held cells between its cell and the Heart |
| ☽ | during a breather, every other planet's talisman on its cell or beside it acts as strongly as a blessing Somnium has picked |
| ☿ | her husks strike its cell before any other, wherever on the front it stands |
| ♀ | no held deposit's comb counts lower than one level below the comb on its cell |
| ♂ | there is no cap on the soldiers that may strike across its cell's edges |
| ♃ | the building on its cell costs no propolis, whatever its kind or however many copies stand |
| ♄ | a husk that strikes a cell beside it takes its wax from the talisman's own cell first |

- **☉'s way** is the shortest by held cells, ties by key, found again when ground changes hands. Claritas's cells (spec 06) lie along it or beside it and lose nothing either way.
- **☽'s** acts by Somnium's factor (spec 06, **The spheres' virtues**) whether or not the hive holds Somnium, and never twice on a talisman whose planet Somnium has picked.
- **☿'s is a lure**, the idea turned down as a virtue in #428 and kept here because it is placed and moved. Off the front it does nothing. A husk that finds its cell with too little wax takes the cell, as any husk does, and the talisman goes back.
- **☿'s lure and ♄'s shield are meant to be used together**: a lure on a cell stacked with ♄'s wax and walls is a strongpoint built with two habits. Neither makes a cell one a husk can't take.
- **♀'s** needs a deposit under it, or ♀'s 2-point talisman's cell. Every other held deposit gives honey and worker room as if its comb were at least one level below that comb; a comb already higher is unchanged, and no level is raised or paid for. Ubertas still sets where every comb starts, and the floor falls away when the talisman leaves.
- **♂'s** removes on one cell the cap that stalls the strike late (spec 04, **Made exact: the plain player**, #352), where Fortitudo lifts it by one a rank everywhere. The re-derivation may give it a high cap in place of none.
- **♃'s** frees the propolis its building cost while it stands there. If the talisman leaves and the propolis no longer covers the building, the building stands down as spec 04 has a building do, and is not lost.
- **♄'s**: once the talisman's own cell has no wax left for a husk, a husk strikes the cell beside it as it would have.
- **The plain player** buys a planet's 3-point talisman as soon as the planet has three points, then its 2-point with the next two, then 1-point ones. Placed each tending: ☉ on the held cell furthest from the Heart that has a building; ☽ on the cell holding the most other talismans; ☿ on the front cell with the most wax, ♄ on the front cell beside it with the most wax; ♀ on the held deposit with the highest comb; ♂ on the front cell beside the beeline's next cell, or the front cell nearest her heart when none is drawn; ♃ under its dearest building. Ties by key.

#### Made exact by #446

- **The state**: a talisman's `points` is 1, 2 or 3 (`TalismanPoints`); a save may hold no two 3-point talismans of a planet. No save version: v29's list holds them, and a comb may now be kept on a cell that is no deposit (♀'s 2-point one gone from it).
- **The actions** take `points`: `placeTalisman {planet, cell, points}` (1 when absent), and `moveTalisman` and `liftTalisman` pick the talisman of those points on the cell (any when absent). A 3-point talisman is refused while one of the planet's stands.
- **A rule, not a step.** Only 1-point talismans step (`reachOf`). Two of the same 2-point rule reaching a cell count once, and ♃'s 2-point talismans never lift a building two levels. Every rule is read once from the talismans placed into `Sway`'s `rules` (`talisman-rules.ts`), so `play` and every readout read the same.
- **☉.** Its 2-point cell starts the warmth at 1, as the Heart (`Glow.sources`); its 3-point one's way is found by a search of held cells from the Heart, its neighbours in key order, every cell on it passing all its warmth on (`losslessWays`). Claritas (#448) loses nothing across its cells either way.
- **☽.** Its 2-point area is struck by no husk in a breather while any cell of the front is outside it (`huskOrder`). Its 3-point one counts, in a breather, every 1-point talisman of another planet on its area by `TUNING.somnium` (3, spec 06's *proposed* value) where `own` would be 1.5 (`dreamWeight`), whether or not the hive holds Somnium; where Somnium picks that planet its talismans already act by that factor, and the 3-point one adds nothing (#448).
- **☿.** Its 2-point one leaves the cells beside it out of the nearest-cell reading of her alarm (`alarmOf`'s `quiet`), so the alarm reads as if they were not held; its own cell still counts. Its 3-point cell goes first in `huskOrder` while it is on the front.
- **♂.** Its 2-point area's held cells strike her cells two away (beside a cell beside them, not beside them): those cells join the front the strike reads (`struckFront`), each such edge taking the cap of an edge into it, and the soldiers' room counts them. Across an edge of its 3-point cell the cap is the soldiers on the strike, so no soldier harries while one more could strike there, and the front can use any number of soldiers (`room.use` is unbounded; the caste mix reads `the front can use any number`).
- **♃.** A building in its 2-point area acts at its level + 1 (`levelsActing`): room, nursing, building, walls and champions, the build-up order and its price at the level it stands at. Its 3-point cell's building or site holds no propolis (`propolisUsed`'s `free`). When the talisman is lifted or moved off and the propolis no longer covers what stands and is marked, the building stands down to a site (`unpaidStandsDown`), keeping its level; a site rises only when the propolis covers it beside the buildings standing, and reads `Waits for propolis`.
- **♄.** In its 2-point area a husk's strike leaves every scaffold (`struckWalls`'s `keep`). A husk arriving at a cell beside its 3-point cell strikes that cell instead while its wax is at least the husk's take (`huskStrike`); the front's `stands` reading counts it.
- **♀.** Its 2-point cell, but the Heart, is a deposit of yield `TUNING.talismans.deposit` (4, *proposed*), its own where higher (`asDeposits`, `isDeposit`), for the harvest, the blessing on deposits and raising a comb. A comb on a cell that is no deposit sleeps: no honey and no room (`combsActing`). Its 3-point one, on a deposit, lifts every other held deposit's comb to at least the comb under it less one, for honey and room only.
- **The plain player** buys by points: 3, then 2, then 1s (`bought`). Its 2-point and 1-point talismans go on the 1-point rule's cell; its 3-point ones by the rules above (`landmarkCell`), ♄'s after ☿'s and ☽'s last; ♂ on the front cell beside the beeline's next cell, or, with no beeline drawn, on the front cell nearest her heart (#455; with a beeline whose next cell no front cell is beside, it stays in hand); ♃'s dearest building by propolis, then key; ☽'s needs a cell holding another talisman. A talisman whose rule finds no cell stays in hand. It lifts only the talismans not where its rules now put them, so ♃'s 3-point talisman is not lifted from under a building it still keeps standing.
- **On the screen.** The planet's card offers `Place ♂²` and `Place ♂³` in tending once its points reach them (disabled while one can't be placed), arming one for the next click on a held cell, and reads `Rules · 2 points: soldiers strike two away · 3 points: no cap across its edges`. A cell's Inspector reads a dearer one as `♂² soldiers strike two away` and offers `Move ♂²` and `Lift ♂²`. On the map a 2-point talisman's symbol has a hairline bar under it and a 3-point one's a hairline ring (`DESIGN.md`).

### Not settled

- **Whether a planet has a talisman dearer than three points**: none is planned.
- **A breather strengthens a talisman only when Somnium picks its planet's blessing** (spec 06, **The spheres' virtues**).
