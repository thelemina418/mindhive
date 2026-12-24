# 05: Strength (framework)

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Replaced by spec 09**, all of it. The five strength kinds are gone: what they did is in the levels of the seven buildings.

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

*Revised on 2026-12-16, the author's decisions after six played rounds of the Naamah tending prototype (ADR 0019): **The tended hive** below changes the kinds, what a level does, Propylaia's prices and how levels are bought. It wins over anything else in this file where the two differ. Built by #343 (its **Made exact** below), wax processing aside, which comes with #344.*

*Revised again on 2026-12-18, after six played rounds of Lilith's tending prototype (ADRs 0019 and 0023): in **The tended hive** the wax kind becomes **wax processing**, and Lilith's prices are given.*

Honey buys the hive's strength within an attempt. A swarm clears it. This is the chunk that makes Lilith fall at about 3 credited hours.

## Fixed

- Strength is bought with honey in tending, as repeatable levels, each doing one thing the player can see on the map. The prototype's four are the starting point: **brood** (hatching), **stingers** (soldiers' strike), **foragers** (workers' honey), **wax** (held ground's recovery). Each level multiplies its effect, and each costs more than the last.
- Allowance points are bought with honey too, so the build can grow within an attempt.
- The pacing law holds by construction: cost grows exponentially per level, effect grows by a fixed factor.
- Each purchase shows its effect as a readout before it is bought: `Stingers · 3 · strike ×1.5 · 21 → 32/s`.

## Guardrails

- **One weighty choice, then small levels.** A level is in reach at an attempt's first tending, as the hook. After it, a tending's weighty choice is what to open (a point of the allowance and the building it places: spec 04, The tended hive), and strength levels are the small purchases that spend the rest of its honey. Most tendings should afford a handful of levels. A tending with nothing to buy is worse than one with many; a run of twenty is welcome now and then and is not the norm. One click may buy several levels of one kind, or as many as the honey covers; no control buys across kinds. *(Revised on 2026-12-15, the author's decision after playing the Naamah tending prototype, ADR 0019: its verdicts are in `prototypes/naamah-tending/README.md` on that prototype's branch. It read "The first purchase comes early; after it, fewer and meatier purchases ... most tendings should afford one or two levels, not a run of them. Never a 'buy all' control", #321's revision of "Buying must not dominate tending". **The tended hive** below folds the prototype's rules in.)*
- **No strength level is invisible.** If a level changes nothing the glance can see, it is merged into another or cut.
- **Strength is cleared by a swarm.** Anything lasting is a Queen power (chunk 06), never a honey purchase.
- *(#436: once the first Aeon is completed, the instinct Industria lets the hive buy strength levels by itself in a session; spec 06, **Arcana and instincts**.)*

## Settled

Settled by #253, the spec revision that made this framework exact. Where #253 and this file differ, this file wins.

- **The kinds are brood, stingers and wax.** Brood multiplies the hatching (`brood.hatch` plus `brood.perCell` per cell held), split by the caste mix as now. Stingers multiplies each soldier's strike (`strike.perSoldier`). Wax multiplies the hive's recovery on every held cell, multiplied with a fort's where one covers it, and holdability (`judge`) reads it, so wax opens ground to strike. Foragers are cut: they changed only honey, which the map doesn't show (guardrail "No strength level is invisible"), and their honey compounded into more buying (guardrail "Buying must not dominate tending"). *(Author's decision.)* *(Reversed in part on 2026-12-15, the author's decision on the same play: the workers' kind comes back, since honey is now what a tending spends freely. **The tended hive** below settles the kinds; until it is built the kinds built are these three.)*
- **No selling back.** A level or a bought point lasts until the swarm. *(Author's decision.)*
- **Prices are flat for Lilith.** Whether and how they scale with the shell attempted is chunk 06's to settle, with the buildings' prices. Settled there: Lilith's × `ladder.prices^place` (spec 06, Settled).
- **Factors and price curves.** A kind's effect is `factor^level`, and its next level costs `price × growth^level` honey × the shell's prices, rounded to whole honey. A kind with a `first` sells its first level for `first` honey on every shell, unscaled, and each after it for `price × growth^(level − 1)` × the shell's prices: the early level (Pace targets), since an attempt's first-session honey grows far slower up the ladder than ×1.75 a place. An allowance point costs `price × growth^bought` × the shell's prices. The values are `TUNING.strength`'s, re-derived by #321: stingers ×1.7 a level, the first 1 500 honey on every shell, then 50 000, each after ×3; brood and wax ×1.5 a level from 15 000, each ×6 dearer than the last; a point 60 000 honey, ×3, unchanged (the author's decision). #258's were stingers from 10 000, brood and wax from 30 000, each ×3 (they started at ×1.5, 500 honey (brood 600) and ×2.5, a point 1 500). Spec 04's 3 points stay the base.
- **The state.** `strength`: the levels held of each kind and the allowance points bought, whole numbers from 0, kept by the save (version 8) apart from everything a swarm keeps, so chunk 06 clears it alone. Strength changes only in tending, so `play` reads it once at its start.
- **Buying.** `buyLevel(kind)` and `buyPoint` pay the next price and add one. `permits` waits for focus and breathers, and refuses a purchase the honey doesn't cover. One a click: no "buy all", "max" or quantity control.
- **Readouts.** `strengthReadout(state)` gives each purchase's `{ name, level, factor, before, after, price, affordable }`; every number in the section comes from it. `showsStrength(state)`: the honey covers the cheapest purchase, or anything has been bought. Derived: no flag. The Grimoire's strength entries appear with it.
- **The section.** Once disclosed, the strength section of the tending panel, under the buildings section (#322; was a panel under its own tab): one row per kind in `name · number · effect` form (`Stingers · 3 · strike ×1.5 · 21 → 31.5/s`), each with one button carrying its price. The allowance point's price and button sit beside the buildings section's allowance readout (spec 04, Placement and sites; was the build plan's).
- **The Inspector** reads strength through the rules `play` uses: the strike line with stingers, the hold line with wax and forts.
- **The return report and the Goal gain nothing.** Purchases are made in tending, and their effect shows in the lines the report already has.
- **What counts as new for a flat stretch**: ground events (a deployment, a deposit taken, a new depth reached, a shell falling), not a strength level bought. *(Author's decision.)*

## The tended hive

*Decided by the author on 2026-12-16, from the Naamah tending prototype (`prototypes/naamah-tending/README.md` on that prototype's branch). Played over real focus sessions unless it says otherwise.*

- **Five kinds**: one for each caste, **foragers** (the honey each worker makes), **craft** (each builder's work), **stingers** (each soldier's strike) and **brood** (the hatching, the nurses' part with it); and **wax processing** (the wax each worker lays), on the shells that send husks. *(Lilith's prototype, rounds 5 and 6.)* It replaces the kind called wax, which multiplied a recovery the hive's cells no longer have (spec 02, The tended hive, Push back). The author named it, so that wax is one thing: "so we don't keep having this name conflict".
- **A level adds 5% of the kind's base**: the effect is × `1 + 0.05 × level`, where it was `factor^level`. Whether that form holds past Lilith is the pace-owning ticket's to keep or change; cost still grows faster than effect, as the pacing law needs.
- **Propylaia's prices**: each kind on its own price, 50 honey for its first level and ×1.5 a level after. An allowance point is 700 honey, ×2.2 for each one bought (spec 04). **Lilith's prices**: 88 honey for a kind's first level and ×1.5 a level after; an allowance point 1,225 honey, ×2.2 for each one bought; a champion 250, ×1.8 for each the hive has (spec 04). Past her, ADR 0005: Lilith's levels and point × `ladder.prices^place`, 1.35 a place (#352); a champion's price is the same on every shell.
- **The first tending has something to buy**: on Propylaia the hive begins with 160 honey, which covers a level or two. This is the early level of Pace targets, on Propylaia; Viaticum adds to it.
- **Several levels at once.** A kind's row buys one level, several, or as many as the honey covers. No control buys across kinds. Settled's "One a click" under Buying is struck. *(Author's decision, 2026-12-15: "buy multiple/max for a single option".)*
- **How it played on Lilith.** In round 6 the author bought 74 levels, 13 to 17 of each kind, almost all from the fifth tending on, in runs across the kinds. At the fall the next levels cost 17,127 to 86,703 honey and 143,787 was unspent.
- **How it played.** On Propylaia the author bought 31, 12, 23 and 30 levels in rounds 3 to 6. In rounds 5 and 6 most came in one or two tendings late in the attempt, after the points were bought: the guardrail's small purchases that spend the rest, with a run now and then.
- **No strength level is invisible** still binds. Foragers and craft change what the ledger and the cells' levels show; how each is read at a glance is settled with the redraw (spec 02, The tended hive, Seen on the map).

### Made exact: four kinds, 5% a level, several at once (#343)

What #343 built, exactly. Wax processing, the fifth kind, comes with the aim back (#344); the old wax kind went with #340.

**`TUNING.strength`** (`src/engine/tuning.ts`):

| Row | Value | What |
|---|---|---|
| `adds` | 0.05 | What a level adds, of the kind's base: × `1 + adds × level` |
| `first` | 50, 88 | A kind's first level on Propylaia and on Lilith, in honey; past Lilith, Lilith's × `ladder.prices^place` (ADR 0005, until the ladder past Lilith re-derives it) |
| `growth` | 1.5 | Each level after costs this × the one before |
| `point` | 1,225, ×2.2 | The allowance point's price on Lilith and the growth for each one bought (#342's), × the shell's prices: 700 on Propylaia (`pointPrice`) |

A level's price is `first × growth^level`, rounded to whole honey, each level on its own: buying five at once costs what five single buys cost. Every kind has the same curve, each on its own count. #321's early stingers level at 1,500 on every shell is gone: the first level of any kind is the early level.

**The kinds**, in the panel's order, and the one rate each multiplies (`src/engine/strength.ts`, where each multiplier is applied once):

| Kind | Multiplies | Read through |
|---|---|---|
| `foragers` | `harvest.honey`, the honey a worker makes × the cell's worth (`honeyPerWorker`) | the ledger's honey a second, the Inspector's `Workers` line |
| `craft` | `builders.work`, a builder's work a second (`builderWork`) | the Inspector's `Level` line, the builders' work on the cell |
| `stingers` | `strike.perSoldier`, × ♂ and Triplex (`strikePerSoldier`) | the Inspector's `Strike` line |
| `brood` | the hatching, the nurses' part with it (`hatchRate`) | the Heart's `Hatching` line in the Inspector |

**The action**: `buyLevel {kind, levels}`, where `levels` is a whole number from 1 or `'all'` (as many as the honey covers), one when left out. It waits for tending; it is refused when the honey doesn't cover that many levels, or (for `'all'`) a single one.

**Readouts**: each row reads `Foragers · 0 · honey +5% · 0.6 → 0.63/s` (`name · level · effect +5% · now → with the next level`), the units each kind's: foragers the hive's honey a second, craft its builders' work a second (those building), stingers the soldiers' strike a second (since #341 the strike that lands on the front now, summed over the cells struck at the warmth the soldiers stand on: a hive striking nothing reads `0 → 0/s`), brood the hatching an hour. Each row has three buttons: the next level (`50 honey`), the next five (`5 · 660 honey` on Propylaia), and all the honey covers (`All · 2 · 125 honey`, disabled while it covers none). The Inspector's `Level` line gains the builders' work, `Level · 1 · 120 / 600 · 2 builders · 2/s`; the Heart gains `Hatching · 12/h` during an attempt.

**The save**: version 16 adds `foragers` and `craft` at level 0 to an older save's strength (`MIGRATIONS[15]`).

**Chosen where the text was open:**

- **"Several" is five.** A row's middle button buys the next five; with less honey it is disabled, and the third buys what the honey covers.
- **The readout's factor** is written `+5%`, since a level now adds the same each time.
- **The plain player** (`src/pace/buy.ts`) still buys one level at a time, ties going to foragers, craft, stingers, brood, then the point, the panel's order.
- **Brood is read on the Heart**, where new bees come out, since nothing else on screen showed the hatching.

### Made exact: wax processing (#344)

- **Wax processing** is the fifth kind, last in the panel: each level adds 5% of the base to the wax every worker lays, × `1 + 0.05 × level` as every kind (`waxPerWorker`, its one point of use). It is offered, bought and shown only on a shell that sends husks (`kindsOffered`); on Propylaia the panel keeps four rows and `buyLevel` refuses it. Its row reads the wax the hive lays now, `Wax processing · 0 · wax +5% · 0 → 0/s` while every wall stands full. Its price is every kind's.
- **The plain player** buys it as any other kind, cheapest first, so its could-afford count on Lilith counts five kinds.
- **The save**: version 18 adds it at level 0.

## Pace targets

*Rewritten by #352 for the tended hive's plain player (spec 04, **Made exact: the plain player (#352)**). It replaces #321's targets, written for a player that played a copy forward for each purchase and bought at most two a tending.*

- **The plain player's buying** (`src/pace/buy.ts`): in each tending, the first of an attempt among them, after its points and build-up order, it spends the rest of its honey on strength, one level at a time, the cheapest level each time, ties to the panel's order, until the honey covers none. It never buys a point there: its points are bought first, whenever the honey covers one.
- **Propylaia and Lilith fall as played** (ADR 0019): the runner pins the plain player's falls on them, from tables it does not derive, and holds them to the hard checks alone.
- **Past Lilith every shell falls within its band** (`progression-map.md`, The ladder), the tables derived from the plain player (ADR 0005; `docs/build-log.md`, #352).
- **No flat stretch over 3 hours inside any attempt, and no flicker**, on every shell, Propylaia and Lilith included.
- **An early level in every attempt** (#321; moved by #352): at an attempt's first tending, before anything is bought, the honey covers at least one strength level (an allowance point is not one). This is the tended hive's "the first tending has something to buy": the hive's 160 honey and Viaticum's against the cheapest level, × `ladder.prices^place`. #321 read the honey 30 credited minutes in; in the tended hive the hive spends its own honey in a session (scaffolds, champions, building levels), so the first tending is where a player has it to spend. Judged past Lilith; on Propylaia and Lilith reported.
- **A level in most tendings** (Guardrails: a tending with nothing to buy is worse than one with many): the runner counts the tendings of each attempt that could afford a level. Reported, not judged: the plain player spends the rest every tending, so late in a long attempt a session's honey falls short of the next level, ×1.5 the last. It replaces #321's "at most two levels a tending", which the tended hive's small levels and "several at once" retired.
- **Open: changes of hands** are counted, not judged (spec 06, Settled: flicker replaced the cap).
