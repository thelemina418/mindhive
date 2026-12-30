# 08: Achievements and the Abyss (framework)

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: the achievements, where they are shown, the burst past the Abyss, and Choronzon's rule.
> - **Changed by spec 09**: Votum multiplies the wax each chandler lays.
> - **Parked**: Numbered shells, with the Aeons.

*Revised on 2026-12-19 (#425): Corona and Examen act on her husks' rate during a breather ÷, where they acted on the breather's rate. Built by #445 (`huskPace`).*

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

*Revised on 2026-12-18, the author's decision after Lilith's tending prototype (ADR 0023): **Votum** multiplies the wax each worker lays, where the table below has the hive's recovery, which the hive's cells no longer have. Since #479 it is each chandler's. Built by #349: its rate is `wax` (`Votum · wax ×1.05`).*

Achievements, the built save's deeds turned into them, Choronzon, the three supernal shells, and the numbered shells without end.

## Fixed

- **Achievements.** One-time deeds, each granting a small lasting bonus. They gate nothing. They are collected in tending and kept forever.
- **The built save's deeds.** The `deeds` record kept since chunk 01 awards its achievements the first time this chunk runs: swarms made, the Abyss crossed, Stones made, planets unsealed, vows fulfilled. They are shown once, in the same quiet plate as chunk 07's (or with it, if both arrive together).
- *(#452, built by #455: the rally marker is replaced by the beeline, which Choronzon scatters as she scattered the marker; `scattered` and `beelineInEffect` read it, and the swarm into her clears any beeline, so none reaches her; spec 04, **The beeline** and **Made exact by #455**.)* **Choronzon.** The shell of Da'ath, opened by the first defeat of Gha'agsheblah, and the only shell with a rule of its own: it scatters the hive's rally marker. During a Choronzon attempt the marker can't be set and has no effect, so Choronzon falls to the build alone. It is the biggest single wall (`progression-map.md`). Its first defeat opens Satariel.
- **The supernal shells.** Satariel, Ghagiel and Thaumiel, each opened by the one before.
- **Numbered shells.** *(Retired by #434: past Thaumiel the ladder begins again in a new Aeon; spec 06, **Aeons**.)* Beyond Thaumiel, shells without end, each larger than the last, each taking about 1.35× the time of the one before.

## Guardrails

- **Achievements gate nothing.** No content or shell waits on one.
- **A deed is something the player did, not a total that accumulated.** "Took Lilith's heart under two vows" is a deed; "made a million honey" is not.
- **Choronzon's rule is the only one.** No other shell gets a rule of its own, now or later.
- **Crossing the Abyss pays a burst.** The supernal shells fall faster than the trend before the wall predicts.
- **The numbered shells play themselves out forever**: no last shell, no dead state. *(Retired by #434. The Aeons keep the intent: there is always a next Aeon, so no dead state.)*

## Settled

Settled by #282 (the spec revision) and written back by #283. From here on, where this file and #282 differ, this file wins. Numbers are starting values in `TUNING`, for the re-derivation (#291) to move; it records any move in `docs/build-log.md`.

### The achievements

One table in `TUNING`, `achievements`: rows of `{ id, rate, factor }`, each with a deed rule in the engine. Every factor starts at ×1.05. The names are in `GLOSSARY.md`.

| Achievement | Deed | Built deed that also awards it | Rate it multiplies | Factor |
| --- | --- | --- | --- | --- |
| **Votum** | a shell defeated under a vow, at any level | `vowsFulfilled` not empty | the wax each chandler lays × (#349, #479; was the hive's recovery) | 1.05 |
| **Triplex** | a shell defeated under a vow at III or higher *(all three vows at once until #623)* | — | each soldier's strike × | 1.05 |
| **Iterum** | a shell defeated a second time | — | honey each worker makes × | 1.05 |
| **Transitus** | Choronzon defeated | `abyssCrossed` | the hatching × | 1.05 |
| **Corona** | Thaumiel defeated | — | the breather's rate × | 1.05 |
| **Examen** | — (import only) | `swarms` ≥ 1 | the breather's rate × | 1.05 |
| **Opus** | — (import only) | `stonesMade` ≥ 1 | honey from deposits × | 1.05 |
| **Apertum** | — (import only) | `unsealed` not empty | the shell's recovery ÷ | 1.05 |

- Every deed is a choice made or a wall taken, never a total. A built count awards one achievement at ≥ 1, never one per unit.
- The built deed `shellsFallen` awards nothing: those shells aren't the rewrite's ladder. The record stays in the save, untouched.
- The three import-only achievements can't be earned in the rewrite. They are shown only where held.
- An achievement is derived (`achievementsHeld(state)`, from `ladder.defeats` and `deeds`), never stored, never lost, and gates nothing. Its factor multiplies its rate in the helper every readout of that rate reads, so readouts equal play. It acts from the next played second, never in tending.
- Votum and Triplex mark vows, which the plain player never takes (ADR 0005): their bonuses are tested in the fast set, not tuned against.

### Where achievements are shown

No panel of their own (bible principle 8). *All that can be earned are listed with their deeds, on the sheet `Sphere powers` opens on the Tree, by the author's wish (#586); a shell not met yet keeps its name back there.* Gold line only, no hue (The Side Rule).
- **The bivouac**: readout lines under the Queen powers (`Transitus · hatching ×1.05`), once any is held.
- **The Heart's Inspector**, during an attempt, beside the Queen powers line (`Achievements · Transitus · Votum`): every one held by name, in the table's order, however many (eight at most). *Taken out by #382 (ADR 0025): the Inspector is a card with one second line, the Heart's is its Queen powers, and the achievements held are read in the bivouac and the Grimoire.*
- **The return report**, in the session that earned one: `Achievement · <name> · <rate> ×<factor>`, with its fall line.
- **The Grimoire**: a line on the page of the crossroads *(#677; it was an Achievement entry, from the first held)*.
- **The carried plate**, once, for the built save's deeds (below).

### The burst past the Abyss

- Choronzon's first bounty is × `abyss.bounty` (×3, kept by #291) over what its place pays (`bounty.base × bounty.growth^place`). Later defeats are reduced from that, as for every shell.
- The supernal shells' tables (grids and holds) are tuned below the 1.35× trend from Gha'agsheblah's time (`progression-map.md`: 30h, 38h, 45h against about 33h, 44h, 60h). The pace report judges each. Re-derived by #291 (its build-log entry): on the plain player's six seeds Satariel takes 20.5 to 20.8h, Ghagiel 28.2 to 29.1h and Thaumiel 39.3 to 40.4h, under trends of about 24h, 32h and 44h from Gha'agsheblah's own 13h.
- Transitus's factor is no larger than any other achievement's: the burst is jelly and shells, not a special achievement.

### Choronzon and the supernal shells

- Choronzon is averse to Da'ath; her holds are × `abyss.holds` (×1.5, kept by #291) over her place. Grids, re-derived by #291: Choronzon 41 × 23, Satariel 33 × 21, Ghagiel 35 × 21, Thaumiel 39 × 21. Choronzon is the largest shell on the named ladder as well as the hardest-holding: her wall is more ground to reach, not flatter holds, so the supernal shells past her are smaller than she is, each larger than the one before (spec 06's "each shell's ground is larger than the last" holds on either side of her; #291 asks the author to confirm the exception).
- **Her rule is one helper, the rally marker in effect** (`rallyInEffect(state)`): `null` during a Choronzon attempt, the orders' marker otherwise. Every reader of the marker reads it: the strike's order, the aim in effect (`aimInEffect`: an aim of `rally` acts as `wide` on her, and `rally` cannot be chosen, ADR 0025), and the map's mark. (Deployment's tie-break toward it went with ADR 0018, #303; the plain player's own `siteOn` in `src/pace/sites.ts` still reads it.) `mayRally` refuses while the shell is Choronzon. The orders keep the marker as written; `rallyOn` is unchanged.
- On screen: the marker isn't drawn, the rally control is shown unavailable, a map click opens the cell's Inspector without setting a marker, and the Inspector reads `Rally marker · scattered by Choronzon`.

### Numbered shells

*Retired by #434 (spec 06, **Aeons**; ADR 0032). What follows is as built by #287, until the ticket that builds the Aeons removes it.*

- **Names**: by number only, `Shell 11`, `Shell 12`, … The number is the shell's place on the ladder (Thaumiel is place 10). *(#305: Propylaia, the threshold before Lilith, takes no number, so `Shell 11` onward are unchanged; spec 06, Propylaia, the threshold.)* They have no averse sphere. The Grimoire's page of the crossroads has a line on them, from Shell 11's opening.
- **Size** *(the author's decision)*: grow to a cap, then hold. Each numbered shell gains `ladder.numbered.columns` columns and `ladder.numbered.rows` rows over the one before: every second shell, Shell 11 first, so rows stay odd and the heart stays on the middle row. #287 started at +2 and +2 from Shell 12; #291 moved it to +6 columns and +2 rows from Shell 11, the step that gives Shell 11 its 1.35× (1.36× to 1.43× on the six seeds; a shell's columns are its depth, and rows alone didn't move her time). Growth stops at `ladder.numbered.cap`, the largest grid `npm run measure` still passes, found by the ticket that builds numbered shells (#287): 61 × 47, the largest whose recording still plays the 10 minutes asked (its build-log entry). Columns reach it at Shell 17, rows at Shell 35. Past the cap, a shell is larger only in holds (`ladder.holds^place`) and prices (`ladder.prices^place`). *(#304, approved by the author on 2026-12-09: a numbered shell's formation is generated by rule instead, from her place's own fixed seed, harder by its gap lines rather than larger; spec 02, **Formations**, Numbered shells. `ladder.numbered` now sizes only the rectangle an attempt saved before #304 plays on, and #308 retires it.)* *(#308: retired into `RECTANGLES_BEFORE_304`; `ladder.numbered` is now Shell 11's holds over Thaumiel's entry (`holds`), the step a place after her (`step`) and her growth a depth (`growth`), spec 06, Shells. The formation rule is the same at every place, six gap lines (spec 02, decision 9), so past Shell 11 a numbered shell grows only in holds (×`ladder.numbered.step` a place) and prices.)*
- `nextUp` no longer clamps: after the highest shell defeated it gives the next place, without end. The bivouac lists every named shell open and only the two highest numbered shells open; the engine's `mayChoose` still allows any open shell. *(#327: the bivouac draws the ladder as the Tree of Life, every named shell on her sphere's cell and one cell above Kether the numbered shells share, showing the highest open and stepping down with ‹ › to any defeated; spec 06, The Tree.)*

### The built save's deeds and the carried plate

The built save's deeds award their achievements the first time chunk 08 runs. Save v12 adds `carriedDeeds` (`'owed' | 'seen' | 'never'`), owed if `deeds` awards any achievement; the built-save import sets it the same way; a new game never owes it. `carried` keeps its meaning (the planets' lines). One plate, after the Opening, lists the planets' lines when `carried` is owed and the achievements' lines when `carriedDeeds` is owed; `Continue` marks both seen.

### Test seams *(the author's decision)*

The same three as chunks 04–07, with no new one: the engine's door (`apply`, `advance`/`advanceTo` and the pure readouts), the App through the host on a fake clock, and the pace runner's report. `src/words.test.ts` covers every new string.

## Pace targets

The full ladder in `progression-map.md`: Choronzon at about 111.5 credited hours, Thaumiel at about 225.

This chunk is pace-moving. It owns re-deriving the tables for Choronzon and the supernal shells.
