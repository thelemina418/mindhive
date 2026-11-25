# Citrinitas mechanics

The third arc, built by spec 07 (`docs/spec/07-citrinitas.md`, issue #17). Every improvised number and effect of Citrinitas is recorded here. `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Citrinitas leaves as it was. All numbers can be tuned through the pace runner. A number marked **provisional** is a placeholder for #31 (Derive Citrinitas's tables) to derive (ADR 0005).

## The arc

- `arcOf(state)` is Citrinitas once ♄ is unsealed (and the hive has swarmed). It reads only `swarms` and `unsealed` (ADR 0006).
- Citrinitas's rules (`arcRules`): radius 4, automated targeting on, `autoBuy` on. `autoBuy` is false in Nigredo and Albedo, so automation is a property of the arc.
- When ♄ falls the arc changes at once, but the hive ♄ fell in keeps its Albedo cells and radius 3. The next hive a swarm founds is a Citrinitas hive, because the generator reads `unsealed`.
- `TUNING.resistance.Citrinitas` is **provisional** (#18, kept by #19): Albedo's rings 1–3 (1 000, 18 000, 40 000) with ring 4 at **100 000** (×2.5 ring 3), the same ☿ ♀ ♂ ♃ sanctum multiples, and no ♄ multiple, since ♄ is unsealed in every Citrinitas hive. The swarm factor is the shared `TUNING.conquest.swarmFactor` (1.05 per swarm); the table has no factor of its own. #31 derives all of it (ADR 0005).
- `TUNING.lockElements.Citrinitas` is Water, Air, Earth and Fire, in that order, so a Citrinitas hive draws locks from the same list an Albedo hive with ♂ unsealed does.
- The Citrinitas Goal list is begun (#18, so that every arc-keyed record covers the arc): `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart`, `Swarm` (done once the hive reaches ring 4, so once a hive has been founded in Citrinitas). The Spirit and Abyss tickets add their items.

## Radius 4 (#19)

- A hive founded once ♄ is unsealed has radius 4: rings 1 to 4 sealed (but the opening cells), ring 5 unmapped (the Abyss tickets map the Supernals cell there).
- Every sanctum keeps its ring and shape: ☿ ring-2 edge, ♀ ring-2 corner, ♂ ring-3 edge, ♃ ring-3 corner, ♄ ring-4 edge (bordering two ring-3 cells). They are laid in that order from the seed, so in a Citrinitas hive ♄'s cell lies within the radius like the others (`laidOut` in `generate.ts`), never on or beside an opening cell or another sanctum. The jelly rule for mapping ♄ beyond the radius applies only beyond it.
- With every planet unsealed, each sanctum cell is an ordinary qliphah at its ring's resistance (♄'s at ring 4's) and still named in `hive.sanctums`, so conquering it counts toward `jellyGain` as a sanctum (1 + 5).
- Locks: round(n/4) of each ring's ordinary qliphoth from ring 2 outward, drawn from Water, Air, Earth and Fire. A **sealed** sanctum is never locked; an unsealed planet's cell is an ordinary qliphah and may be, as in Albedo (changing that would redraw every Albedo hive). In Citrinitas the Supernals sanctum is the only sealed sanctum, and it lies beyond the radius.

## The ♄ sanctum and unsealing ♄

- The ♄ cell from #68 and #75 is **adopted** as ♄'s sanctum. It is a ring-4 edge cell, mapped beyond the radius in an Albedo hive once ♂ and ♃ are unsealed and 500 royal jelly has been paid.
- **Targetable beyond the radius.** A sealed sanctum mapped beyond the radius can be targeted once it borders the hive (`isTargetable` asks `isMapped`). Automated targeting follows the same rule, and `nextAutoTarget` looks one ring past the radius for it. Ordinary qliphoth beyond the radius stay unmapped and untargetable.
- **Resistance**: Albedo's ring 3 (40 000) × ♄'s sanctum multiple × `swarmFactor`^swarms. The multiple, `TUNING.resistance.Albedo.sanctums.Saturn`, is **provisional at ×80** (3 200 000 before the per-swarm factor). It replaces the placeholder #68 set, which was never read.
- **Inspector**: the cell reads as every sanctum does (`♄ Sanctum · Saturn`, `Conquering it unseals Saturn`, `Resistance … · …%`) and offers `Target` once it borders the hive. It no longer reads `♄ sanctum · sealed`.
- **Unsealing** goes through the existing sanctum rules: ♄ joins `unsealed` for good, its allowance is 1 (plus its levels), habits can be attuned to it, and ♑ and ♒ open.
- **♑ and ♒ base costs** are **provisional**: Capricorn 250 000 and Aquarius 360 000, after Pisces's 180 000, priced for when ♄ arrives (about 60h).
- **Lock elements**: ♄ adds none, since Earth is already in every arc's list.
- Once conquered, the ♄ cell is open and stays drawn, since `hive.sanctums` still names it. It lies past the hive's radius, so nothing can be placed on it and it borders nothing for targeting.
- **Goal**: Albedo's list continues `Reach the ♄ sanctum` → `Unseal ♄` → `Swarm`. Once ♄ is unsealed the arc is Citrinitas and its list applies.

## Kronos (♄'s first variety)

- **Kronos**: Salt, tints Earth. It arrives in #18 as a plain glyph: its Salt fixes no Tide, and it passes qi on unchanged but for its Earth tint. Inspector line, until #20: `Passes qi on without loss`.
- #20 adds its restriction (two closed sides) and its crystals.

## Zodiac auto-buy (#23)

- **When**: whenever honey is credited, the engine runs `autoBuy`: at a visible flow session's end (`endFlow`, by the player or by the countdown in `advanceTo`), at a breather's end (early or by itself) and when a report is answered Working. Answered Not working credits nothing, so it buys nothing (the session's trusted honey waits for the next credit). Honey made during flow is not spent mid-session: it is bought at the end.
- **What**: `buyCheapest` buys one level at a time of the open sign whose next level costs least, zodiac order on a tie, until none is affordable. Signs only: never decans or the Queen row.
- **Gates**: the arc's rules must have `autoBuy` (Citrinitas only) and the player's toggle `autoBuy` must be on. Refused as `buySign` is, so never with an honesty report owed.
- **Toggle**: `setAutoBuy { on }`, a permanent setting allowed at any time, on by default, kept across swarms (a swarm keeps every field it does not reset). Toggling buys nothing by itself. Disclosure `autoBuy` follows `zodiac` from Citrinitas; the zodiac row ends in `Auto-buy · on` / `Auto-buy · off` (`aria-pressed`), and a click toggles it.
- **Pace runner**: the players' `buy-cheapest-affordable` move is `buyCheapest` itself, so it is unchanged before Citrinitas; in Citrinitas the engine has usually bought already at the session's end, and the move finds nothing left.
- **Improvised**: Not working triggers no auto-buy; the toggle is a `<li>` at the end of the zodiac row rather than a separate control.

## Grimoire

- **Saturn** appears when the ♄ sanctum is first mapped (`hive.sanctums.Saturn` set).
- **Kronos** appears when ♄ is unsealed.

## Spirit and meetings (#21)

- `Element` gains **Spirit** (🜀). Glyphs tint with `TintElement` (the four), so no variety can tint Spirit, by type. The signs' triplicities are the four too, so `elementBonus(…, 'Spirit')` is 1: Spirit honey takes no triplicity bonus, and takes the Queen honey multiplier as any qi does (ADR 0001).
- **A meeting** is an occupied cell (glyph or Conduit) that some walk passes through, where the tints of the qi leaving it and of the qi leaving the occupied cells beside it include all four elements. A cell's "leaving tints" are the union over every walk through it (each source's route, and Nun's stretches). Raw qi carries no tint; the Heart and stranded cells have no leaving qi, so they count for nothing. A glyph with no qi through it counts for nothing either.
- **One pass** (`meetingsOf` in `meeting.ts`): the router finds every walk first, reads each cell's leaving tints from the glyphs' tints alone (before any conversion), marks the meetings, then runs the walks. Meetings never feed each other and the result doesn't depend on walk order. Downstream cells of a meeting are judged by their own pre-conversion tints.
- **Conversion**: at a meeting all the qi leaving the cell turns Spirit, after its principle, tint, ruler, Zeus and Selene steps and before its drain and diversion, so diverted qi from a meeting is Spirit. Once qi is Spirit later glyphs' tints don't change it (overrides "the last tint wins" for Spirit only).
- **Reported**: `HiveRates.spirit` (Spirit qi/s arriving at the Heart), `CellFlow.meeting` and `CellFlow.spirit` (Spirit qi/s flowing on from the cell, after drain and diversion). `spiritForms(rates)` (a meeting with qi through it, or Spirit at the Heart) drives the Grimoire, the disclosure and the Goal.
- **Hue**: `--spirit: #b48be8` (improvised: a violet none of the four nor raw qi uses), used only by `.qi.spirit`. The stylesheet guard pins it.
- **UI**: a meeting's route line ends ` · makes 🜀 Spirit` (it stays within five lines). The Heart's Inspector adds `🜀 Spirit · <rate> qi/s` once any arrives. Disclosure `spirit` shows a readout under honey, `Spirit · <rate> qi/s at the Heart`, from the first Spirit on (gated on the Grimoire's Spirit concept, so it never flickers).
- **Grimoire**: Spirit appears the first time Spirit forms (or reaches the Heart, for #27).
- **Goal**: Citrinitas's list gains `Make Spirit` after `Swarm`, done while Spirit flows in this hive's layout (per hive: a new hive must build a meeting again).

## Save

- Version 16 (#18). ♄ unsealed and Kronos placed are new values a v15 reader cannot load, so the version rises. The migration adds the auto-buy toggle, on (#23). Later Citrinitas tickets add their fields to the same migration (`MIGRATIONS[15]`) rather than bumping again.

## Pace runner

- A `♄ unsealed` milestone, target ~60h, recorded with the hive it fell in. With ×80 the plain player unseals ♄ at 57.5–62.5h on seeds 1, 4, 5, 7 and 42 (`docs/build-log.md`, #18).
