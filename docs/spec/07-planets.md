# 07: Planets (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

*Revised on 2026-12-16, the author's decisions after the Naamah tending prototype (ADR 0019): **The tended hive** below takes the nurse out of ♃'s grants. It wins over anything else in this file where the two differ, and is not built (spec 02, The tended hive, Push back).*

*Revised on 2026-12-17, the author's decision after round 5 of Lilith's tending prototype (ADR 0022): **A blessing in its own session** below makes a blessing stronger during a session of its planet's habit. It wins over "every blessing is always on, acting at its planet's level" where the two differ, and is neither built nor played.*

*Revised on 2026-12-18, the author's decisions after Lilith's tending prototype (ADR 0023): in **The tended hive**, ♄'s blessing multiplies the wax each worker lays, and ♂'s grant is room for a champion where it was the spur. Built by #349 (spec 06, **Made exact: the threshold's powers, ♂, ♄, Votum and Unwalled**).*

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

- **The spur** (♂, soldiers). It stands on a free held front cell: the one beside the shell cell the soldiers strike first (by the push and the rally marker, as `strikesBy` ranks them). Soldiers' strike on the shell cells beside it is × `spur.strike` (×1.5). It costs 2 allowance points and 400 honey (the fort's), × the shell's prices as every kind's is. It wants the front where the push points, where a fort wants the front the shell presses hardest and a comb rich ground behind it. It changes no hold, so the judge ("strike only ground the hive could hold") is unchanged.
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

*Decided by the author on 2026-12-17 ([ADR 0022](../adr/0022-a-blessing-is-stronger-in-its-own-habits-session.md)). Not built, and not yet played in a prototype.*

- **During a focus session of the habit attuned to a planet, that planet's factor is `1 + blessings[planet] × own × level`**, with `own` 1.5 as a starting value (`TUNING`, provisional). At level 10 and a step of 0.02: ×1.20 outside its own sessions, ×1.30 inside them.
- **Every other planet's blessing acts as before**, in that session and every other. Nothing is switched off: the blessing is stronger, never only.
- **It holds for the session**, from its first played second to its last. Tending, the bivouac and a breather have no habit running, so no blessing is stronger in them. *(Whether the breather after a session keeps that session's stronger blessing is open.)*
- **Shown in tending**: the next session's habit planet is already marked in the planet row (**Disclosure and the Goal**), and the readout of its blessed rate shows the rate the session will have.
- **It stays small.** It is a reason to notice which habit is running, never a reason to choose a habit for the hive (ADR 0011). If play shows otherwise, `own` comes down.

Open: ☉, whose level comes from all credited focus; a session on no habit; the breather; the value of `own`, until a prototype has run sessions on more than one habit.

### Disclosure and the Goal

- **The planet row is disclosed when the first option is granted** on any planet, not at the first level: ☉ reaches level 1 at 0:30, inside Lilith's first session. Each planet shows its symbol and level, the next session's habit planet marked; a click opens it in the Inspector.
- **An imported player, or a save that already holds an option when chunk 07 arrives, is shown one quiet plate**, once, listing its planets' levels and the options they grant. A new game never sees it.
- **The Goal is unchanged.** An option is announced by the return report and found in the buildings section and the orders, never by the Goal, which keeps naming the shell.

## Pace targets

Planet levels from the plain player's rotation across its habits arrive at a pace that puts a new option within reach at least every 10–15 credited hours through Gha'agsheblah. The ladder's targets hold with the options and blessings in place.

This chunk is pace-moving.
