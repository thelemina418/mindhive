# 08: Achievements and the Abyss (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

Achievements, the built save's deeds turned into them, Choronzon, the three supernal shells, and the numbered shells without end.

## Fixed

- **Achievements.** One-time deeds, each granting a small lasting bonus. They gate nothing. They are collected in tending and kept forever.
- **The built save's deeds.** The `deeds` record kept since chunk 01 awards its achievements the first time this chunk runs: swarms made, the Abyss crossed, Stones made, planets unsealed, vows fulfilled. They are shown once, in the same quiet plate as chunk 07's (or with it, if both arrive together).
- **Choronzon.** The shell of Da'ath, opened by the first defeat of Gha'agsheblah, and the only shell with a rule of its own: it scatters the hive's rally marker. During a Choronzon attempt the marker can't be set and has no effect, so Choronzon falls to the build alone. It is the biggest single wall (`progression-map.md`). Its first defeat opens Satariel.
- **The supernal shells.** Satariel, Ghagiel and Thaumiel, each opened by the one before.
- **Numbered shells.** Beyond Thaumiel, shells without end, each larger than the last, each taking about 1.35× the time of the one before.

## Guardrails

- **Achievements gate nothing.** No content, option or shell waits on one.
- **A deed is something the player did, not a total that accumulated.** "Took Lilith's heart under two vows" is a deed; "made a million honey" is not.
- **Choronzon's rule is the only one.** No other shell gets a rule of its own, now or later.
- **Crossing the Abyss pays a burst.** The supernal shells fall faster than the trend before the wall predicts.
- **The numbered shells play themselves out forever**: no last shell, no dead state.

## Settled

Settled by #282 (the spec revision) and written back by #283. From here on, where this file and #282 differ, this file wins. Numbers are starting values in `TUNING`, for the re-derivation (#291) to move; it records any move in `docs/build-log.md`.

### The achievements

One table in `TUNING`, `achievements`: rows of `{ id, rate, factor }`, each with a deed rule in the engine. Every factor starts at ×1.05. The names are in `GLOSSARY.md`.

| Achievement | Deed | Built deed that also awards it | Rate it multiplies | Factor |
| --- | --- | --- | --- | --- |
| **Votum** | a shell defeated under at least one vow | `vowsFulfilled` not empty | the hive's recovery × | 1.05 |
| **Triplex** | a shell defeated under all three vows at once | — | each soldier's strike × | 1.05 |
| **Iterum** | a shell defeated a second time | — | honey each worker makes × | 1.05 |
| **Transitus** | Choronzon defeated | `abyssCrossed` | the hatching × | 1.05 |
| **Corona** | Thaumiel defeated | — | the breather's rate × | 1.05 |
| **Examen** | — (import only) | `swarms` ≥ 1 | the breather's rate × | 1.05 |
| **Opus** | — (import only) | `stonesMade` ≥ 1 | honey from deposits × | 1.05 |
| **Apertum** | — (import only) | `unsealed` not empty | the shell's recovery ÷ | 1.05 |

- Every deed is a choice made or a wall taken, never a total. A built count awards one achievement at ≥ 1, never one per unit.
- The built deed `shellsFallen` awards nothing: those shells aren't the rewrite's ladder. The record stays in the save, untouched.
- The three import-only achievements can't be earned in the rewrite. Only held achievements are shown, so they add nothing for a new player to chase.
- An achievement is derived (`achievementsHeld(state)`, from `ladder.defeats` and `deeds`), never stored, never lost, and gates nothing. Its factor multiplies its rate in the same helper that applies the planets' blessings, so readouts equal play. It acts from the next played second, never in tending.
- Votum and Triplex mark vows, which the plain player never takes (ADR 0005): their bonuses are tested in the fast set, not tuned against.

### Where achievements are shown

No panel of their own (bible principle 8), and no list of those not held. Gold line only, no hue (The Side Rule).
- **The bivouac**: readout lines under the Queen powers (`Transitus · hatching ×1.05`), once any is held.
- **The Heart's Inspector**, during an attempt, beside the Queen powers line (`Achievements · Transitus · Votum`): every one held by name, in the table's order, however many (eight at most).
- **The return report**, in the session that earned one: `Achievement · <name> · <rate> ×<factor>`, with its fall line.
- **The Grimoire**: the Achievement entry, from the first held.
- **The carried plate**, once, for the built save's deeds (below).

### The burst past the Abyss

- Choronzon's first bounty is × `abyss.bounty` (starting ×3) over what its place pays (`bounty.base × bounty.growth^place`). Later defeats are reduced from that, as for every shell.
- The supernal shells' tables (grids and holds) are tuned below the 1.35× trend from Gha'agsheblah's time (`progression-map.md`: 30h, 38h, 45h against about 33h, 44h, 60h). The pace report judges each.
- Transitus's factor is no larger than any other achievement's: the burst is jelly and shells, not a special achievement.

### Choronzon and the supernal shells

- Choronzon is averse to Da'ath; her holds are × `abyss.holds` (starting ×1.5) over her place. Starting grids: Choronzon 27 × 15, Satariel 29 × 17, Ghagiel 31 × 17, Thaumiel 33 × 19.
- **Her rule is one helper, the rally marker in effect** (`rallyInEffect(state)`): `null` during a Choronzon attempt, the orders' marker otherwise. Every reader of the marker reads it: `pushKey` and `strikesBy`, deployment's tie-break (`siteOn`, `deploySite`), `rallyReadout`, and the map's mark. `mayRally` refuses while the shell is Choronzon. The orders keep the marker as written; `rallyOn` is unchanged.
- On screen: the marker isn't drawn, the rally control is shown unavailable, a map click opens the cell's Inspector without setting a marker, and the Inspector reads `Rally marker · scattered by Choronzon`.

### Numbered shells

- **Names**: by number only, `Shell 11`, `Shell 12`, … The number is the shell's place on the ladder (Thaumiel is place 10). They have no averse sphere. The Grimoire has one Numbered shells entry, from Shell 11's opening.
- **Size** *(the author's decision)*: grow to a cap, then hold. Each numbered shell gains `ladder.numbered.columns` columns and `ladder.numbered.rows` rows over the one before: +2 and +2 every second shell, so rows stay odd and the heart stays on the middle row. Growth stops at `ladder.numbered.cap`, the largest grid `npm run measure` still passes, found by the ticket that builds numbered shells (#287): 61 × 47, Shell 38's, the largest whose recording still plays the 10 minutes asked (its build-log entry). Past the cap, a shell is larger only in holds (`ladder.holds^place`) and prices (`ladder.prices^place`).
- `nextUp` no longer clamps: after the highest shell defeated it gives the next place, without end. The bivouac lists every named shell open and only the two highest numbered shells open; the engine's `mayChoose` still allows any open shell.

### The built save's deeds and the carried plate

The built save's deeds award their achievements the first time chunk 08 runs. Save v12 adds `carriedDeeds` (`'owed' | 'seen' | 'never'`), owed if `deeds` awards any achievement; the built-save import sets it the same way; a new game never owes it. `carried` keeps its meaning (the planets' lines). One plate, after the Opening, lists the planets' lines when `carried` is owed and the achievements' lines when `carriedDeeds` is owed; `Continue` marks both seen.

### Test seams *(the author's decision)*

The same three as chunks 04–07, with no new one: the engine's door (`apply`, `advance`/`advanceTo` and the pure readouts), the App through the host on a fake clock, and the pace runner's report. `src/words.test.ts` covers every new string.

## Pace targets

The full ladder in `progression-map.md`: Choronzon at about 111.5 credited hours, Thaumiel at about 225.

This chunk is pace-moving. It owns re-deriving the tables for Choronzon and the supernal shells.
