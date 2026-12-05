# Citrinitas mechanics

The third arc, built by spec 07 (`docs/spec/07-citrinitas.md`, issue #17). Every improvised number and effect of Citrinitas is recorded here. `mechanics-albedo.md` and `mechanics-nigredo.md` still hold everything Citrinitas leaves as it was. All numbers can be tuned through the pace runner. #31 derived or confirmed every number that was provisional (ADR 0005), and #37 re-derived the table with the averse shells and the Supernals' points; their scans are in `docs/build-log.md` and the result is under *Citrinitas's resistance table* below.

## Resistance

The current values of `TUNING.resistance.Citrinitas`, each × `swarmFactor`^swarms. `src/engine/tuning-docs.test.ts` checks this table against `TUNING`, so a change to either must change both. Any other resistance table in this doc records how the values were derived, and is history.

<!-- tuning:resistance -->
| Cell | Multiple | Resistance |
|---|---|---|
| Ring 1 | | 1 000 |
| Ring 2 | | 18 000 |
| Ring 3 | | 40 000 |
| Ring 4 | | 100 000 |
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

## The arc

- `arcOf(state)` is Citrinitas once ♄ is unsealed (and the hive has swarmed). It reads only `swarms` and `unsealed` (ADR 0006).
- Citrinitas's rules (`arcRules`): radius 4, automated targeting on, `autoBuy` on. `autoBuy` is false in Nigredo and Albedo, so automation is a property of the arc.
- When ♄ falls the arc changes at once, but the hive ♄ fell in keeps its Albedo cells and radius 3. The next hive a swarm founds is a Citrinitas hive, because the generator reads `unsealed`.
- `TUNING.resistance.Citrinitas` is **derived** (#31; set by #18, kept by #19): rings 1–3 at 1 000, 18 000 and 40 000 (Albedo's when #31 set them; Albedo's have been re-derived since, Citrinitas's have not) with ring 4 at **100 000** (×2.5 ring 3), ☿ ×4/3, ♀ ×1, ♂ ×45 and ♃ ×60 (Albedo's multiples then, kept), and no ♄ multiple, since ♄ is unsealed in every Citrinitas hive. The swarm factor is the shared `TUNING.conquest.swarmFactor` (1.05 per swarm); the table has no factor of its own. #31's scan confirmed rings 1–4 and the shared factor, and set the Supernals multiple (below).
- `TUNING.lockElements.Citrinitas` is Water, Air, Earth and Fire, in that order, so a Citrinitas hive draws locks from the same list an Albedo hive with ♂ unsealed does.
- The Citrinitas Goal list is begun (#18, so that every arc-keyed record covers the arc): `Place Sol where its qi reaches the Heart`, `Conquer the shell beside the Heart`, `Swarm` (done once the hive reaches ring 4, so once a hive has been founded in Citrinitas). The Spirit and Abyss tickets add their items.

## Radius 4 (#19)

- A hive founded once ♄ is unsealed has radius 4: rings 1 to 4 sealed (but the opening cells), ring 5 unmapped (the Abyss tickets map the Supernals cell there).
- Every sanctum keeps its ring and shape: ☿ ring-2 edge, ♀ ring-2 corner, ♂ ring-3 edge, ♃ ring-3 corner, ♄ ring-4 edge (bordering two ring-3 cells). They are laid in that order from the seed, so in a Citrinitas hive ♄'s cell lies within the radius like the others (`laidOut` in `generate.ts`), never on or beside an opening cell or another sanctum. The jelly rule for mapping ♄ beyond the radius applies only beyond it.
- With every planet unsealed, each sanctum cell is an ordinary qliphah at its ring's resistance (♄'s at ring 4's) and still named in `hive.sanctums`, so conquering it counts toward `jellyGain` as a sanctum (1 + 5).
- Locks: round(n/4) of each ring's ordinary qliphoth from ring 2 outward, drawn from Water, Air, Earth and Fire. A **sealed** sanctum is never locked; an unsealed planet's cell is an ordinary qliphah and may be, as in Albedo (changing that would redraw every Albedo hive). In Citrinitas the Supernals sanctum is the only sealed sanctum, and it lies beyond the radius.

## The ♄ sanctum and unsealing ♄

- The ♄ cell from #68 and #75 is **adopted** as ♄'s sanctum. It is a ring-4 edge cell, mapped beyond the radius in an Albedo hive once ♂ and ♃ are unsealed and 395 royal jelly has been paid (500 until #89, 615 until #133, 555 until #136, 480 until #186, 410 until #186's pace fixes).
- **Targetable beyond the radius.** A sealed sanctum mapped beyond the radius can be targeted once it borders the hive (`isTargetable` asks `isMapped`). Automated targeting follows the same rule, and `nextAutoTarget` looks one ring past the radius for it. Ordinary qliphoth beyond the radius stay unmapped and untargetable.
- **Resistance**: Albedo's ring 3 (43 000) × ♄'s sanctum multiple × `swarmFactor`^swarms. The multiple, `TUNING.resistance.Albedo.sanctums.Saturn`, is **×200**, 8 600 000 before the per-swarm factor (`mechanics-albedo.md`'s resistance table; #186's pace fixes raised it from ×60, which was 1 920 000 of #136's 32 000 and 2 490 000 of #186's 41 500; #133's ×60 was of 35 000, 2 100 000; #89's was ×40 of 45 000, and ×80 of 40 000, confirmed by #31, before it). It replaces the placeholder #68 set, which was never read.
- **Inspector**: the cell reads as every sanctum does (`♄ Sanctum · Saturn`, `Conquering it unseals Saturn`, `Resistance … · …%`) and offers `Target` once it borders the hive. It no longer reads `♄ sanctum · sealed`.
- **Unsealing** goes through the existing sanctum rules: ♄ joins `unsealed` for good, its allowance is 1 (plus its levels), habits can be attuned to it, and ♑ and ♒ open.
- **♑ and ♒ base costs** are confirmed by #31 (×0.3 to ×3 moves no milestone): Capricorn 250 000 and Aquarius 360 000, after Pisces's 180 000, priced for when ♄ arrives (about 60h).
- **Lock elements**: ♄ adds none, since Earth is already in every arc's list.
- Once conquered, the ♄ cell is open and stays drawn, since `hive.sanctums` still names it. It lies past the hive's radius, so nothing can be placed on it and it borders nothing for targeting.
- **Goal**: Albedo's list continues `Reach the ♄ sanctum` → `Unseal ♄` → `Swarm`. Once ♄ is unsealed the arc is Citrinitas and its list applies.

## Kronos (♄'s first variety)

- **Kronos**: Salt, tints Earth. Its Salt fixes no Tide: it is spent on the crystal, and the qi passes on unchanged but for its Earth tint.
- **Restriction** (#20). A route can't step between Kronos and the two cells beside it in its own ring, in either direction. It steps only to and from its inward and outward neighbours (on ring 1, inward includes the Heart). The rule lives in the shared step rule (`stepsOn`, `reach.ts`), so routing and path reach agree, and it also refuses a Thoth jump or a Helios line that would land on Kronos along its ring. Every hex cell has exactly two neighbours in its own ring, so Kronos always closes two sides.
- **Crystals** (#20). At the end of each credited focus session, every cell holding a Kronos with qi passing through it (`byCell[k].through > 0` in the focus layout) becomes a crystal. "Credited" means a visible session ending with trusted time, or hidden time answered Working. A session with hidden time answered Not working leaves none, even for its visible part, and neither does a breather. Crystals are `hive.crystals`, a list of cell keys in the order made. A crystal is a mark, not an occupant: it stays when Kronos is moved or removed, anything may be placed on the cell, and a swarm clears it, because it founds a new hive.
- **A crystal's factor**: a route walk passing a crystal cell (whatever occupies it) takes ×`TUNING.crystal` **(1.5, confirmed by #31)**, once per walk however many crystals it passes (ADR 0004). It applies at the first crystal cell, after that cell's glyph, so diversion, Tide and honey downstream all scale.
- **Inspector**: Kronos's line is `Closed on two sides; leaves a crystal where its qi passes`. A crystal cell adds `Crystal · ×1.5 on each route through it` as its fourth line. When that would make six lines (a source or Tide store with a conquest line), the last two share one line, joined by ` · `, so the Inspector stays at five.
- **Map**: the closed sides are heavy gold strokes on the two edges Kronos shares with its own ring. A crystal is a fine dashed inner hex in gold. Both are gold and ground only.
- **Swarm**: *Resets* gains `Crystals`.

## Shabbathai (♄'s second variety, #26)

- **Shabbathai** (the Hebrew name of Saturn on the Tree), **improvised**: Salt, tints **Air** (for ♒, the sign ♄ rules beside ♑'s Earth, which Kronos already carries). Granted at ♄ level 3 (`TUNING.varietyLevels[0]`) by the same rule as every second variety (`availableVarieties`); ♄ can only have levels once unsealed, so only in Citrinitas. It comes alongside the level's +1 allowance and shares ♄'s allowance with Kronos (ADR 0002): the grant never changes the allowance.
- **Restriction**: Kronos's mirror. A route can't step between Shabbathai and any cell of another ring, in either direction: it steps to and from it only along its own ring (the two ring neighbours every hex cell has). So it turns a route sideways round a ring: a route through it must run on along the ring before it can turn inward. On ring 1 it never steps into the Heart. Same shared step rule (`stepsOn`, `reach.ts`), so routing and path reach agree, and a Thoth jump or Helios line landing on it across rings is refused. `VarietyInfo.closes` is now `'along'` (Kronos) or `'across'` (Shabbathai).
- **Crystals**: it crystallises exactly as Kronos does (`crystallises`), so with it the player can lay crystals on routes that run along a ring, where Kronos cannot stand. No new multiplier: the crystal's factor is the existing layout factor `TUNING.crystal`, once per walk.
- **Inspector**: `Open only along its ring; leaves a crystal where its qi passes`. **Map**: the closed sides are the same gold strokes as Kronos's, on the edges it shares with other rings (four on an edge cell, four on a corner cell).
- **Grimoire**: `♄ Shabbathai` appears when it is granted. A planet's variety-to-come entry (`Saturn 3`) is no longer revealed once that level's variety is already granted, since its own entry stands instead (it said the variety comes "in a later arc"). This applies to every planet; it changes nothing for a planet whose level entry appeared in an earlier arc.
- **Save**: none. A v16 save may hold a Shabbathai, which the shape check accepts as any catalogue variety.

## Third varieties and Shemesh (☉'s third variety, #27)

- **Grant**: in Citrinitas (any arc after Albedo), a planet at `TUNING.varietyLevels[1]` (7) or above has its third variety, `VARIETIES[planet][2]`, in `availableVarieties`. The level's +1 allowance is unchanged in every arc, and all three varieties share it (ADR 0002). In Albedo a level-7 planet keeps its two and its `Sun 7` variety-to-come entry. Level 12 grants only +1 allowance. Only ☉ has a third variety so far; ☽ ☿ ♀ append theirs at index 2 (#28) and get the grant, the Grimoire's variety-to-come skip and the drag source for free. ♂ ♃ get none in this chunk.
- **Shemesh** (the Hebrew for the Sun, as Shabbathai is Saturn's), **improvised**: Sulphur, tints **Fire**, a source like Sol (`emits` `TUNING.solEmission`, boosted by Ayin, doubling passing qi). Its role is decided: the qi it sends into the Heart arrives as **Spirit**. The geometry: it does so only for walks whose last step into the Heart is from its cell, so it must stand on ring 1, and routes must be laid to pass through it. From further out it is a Fire Sol. **No new number.**
- **Fire tint** (improvised): what its neighbours read for meetings, since what it sends into the Heart is Spirit. It also means a ring-1 Shemesh can help close a meeting beside it.
- **Router**: `intoTheHeart` (`heart.ts`) runs after `flowAlong` on every walk: if the cell before the Heart quickens (`VarietyInfo.quickens`), the arriving qi and the route's last tint (the Heart's entry) turn Spirit. It is not a meeting (`meetings` untouched, `CellFlow.meeting` false), and the cell's own `CellFlow.spirit` stays 0, since it is the Heart that makes it. Qi it diverts into a target is not Spirit: only what it sends into the Heart is. `HiveRates.spirit`, honey (×1, no triplicity bonus; ×Queen), the route hue, the Grimoire Spirit entry, the `spirit` disclosure and the `Make Spirit` Goal follow with no further change.
- **Inspector**: `Emits qi; what it sends into the Heart arrives as 🜀 Spirit`. The Heart's Inspector shows the Spirit rate (#21's line).
- **Grimoire**: `☉ Shemesh` appears when granted, in place of `Sun 7`. The variety-to-come text no longer says "each planet has one variety in this arc" (false from Albedo on): it now says the variety comes into play in a later arc, and that for now the level grants +1 allowance.
- **Save**: none. Shemesh is a new catalogue variety, which the v16 shape check accepts as any.

## Third varieties of ☽, ☿ and ♀ (#28)

All three are **improvised**, named in Hebrew like Shemesh and Shabbathai (the Moon, the star Mercury, the brightness of Venus), appended at index 2 of `VARIETIES`, so the grant at level 7 in Citrinitas, the drag source, placement refusal and the `${planet} 7` skip come for free. Each keeps its first variety's principle and changes geometry only. **No new number.**

- **Levanah** (☽): Salt, Water, fixes Tide as Luna (`TUNING.salt`, store Tide). `VarietyInfo.reflects`: for meetings (`meeting.ts`, `besideForMeetings`), a cell reads the cells two steps away along each of the six straight lines as well as its neighbours when either end reflects, whatever lies between (the Heart included). Routes, paths and drain are unchanged. Inspector: `Fixes 30% of passing qi into Tide; its tint reaches meetings two cells away`.
- **Kokab** (☿), **the meeting helper**: Mercury, Air, passes qi on. `VarietyInfo.gathers`: in `meetingsOf`, the qi leaving it carries every tint its walk has taken so far (each walk's own, not other routes'). So one route through a Fire, a Water and an Earth glyph, then Kokab, is a meeting at Kokab, with nothing beside it; and a qi-carrying cell beside it reads the four too, so it meets as well. The router needs no change: a meeting's qi turns Spirit as before. Inspector: `Its qi carries every tint its route has taken, for meetings`.
- **Nogah** (♀): Mercury, Earth, passes qi on. `VarietyInfo.bridges`: in `stepsOn` (`reach.ts`), a cell links to the six cells two steps away between the straight lines (two neighbouring directions summed) when either end bridges, whatever lies between, each one step. So routing and path reach agree, and Kronos/Shabbathai still refuse a closed side (a bridge step changes ring or stays on it like any other). Inspector: `Links to the six cells two steps away between the straight lines`.
- **Spirit for a plain player** (Kokab): a straight spoke **Shemesh (ring 4) → Luna (3) → Kronos (2) → Kokab (1) → Heart** carries Fire, Water, Earth, Air on one route. Kokab and Kronos beside it are meetings, and Spirit reaches the Heart. The same cells with Hermes or Thoth make none (`src/engine/third-varieties.test.ts`). Any Fire source/glyph (Shemesh, Ares), Water (Luna, Selene, Ishtar) and Earth (Kronos, Aphrodite, Nogah) on one route, in any order, before Kokab will do; only the walk's own tints count, so they must be on the same route.
- **Why these**: Kokab turns a meeting into a line, which needs no search; Levanah and Nogah stretch adjacency in two different shapes (straight two-step for meetings, off-line two-step for routes), distinct from Thoth's one-gap jump and Helios's line.
- **Save**: none (three new catalogue varieties, accepted by the shape check as any).

## Zodiac auto-buy (#23)

- **When**: whenever honey is credited, the engine runs `autoBuy`: at a visible focus session's end (`endFocus`, by the player or by the countdown in `advanceTo`), at a breather's end (early or by itself) and when a report is answered Working. Answered Not working credits nothing, so it buys nothing (the session's trusted honey waits for the next credit). Honey made during focus is not spent mid-session: it is bought at the end.
- **What**: `buyCheapest` buys one level at a time of the element level or open sign whose next level costs least (element levels first in `ELEMENT_LEVELS` order, 🜂 🜄 🜁 🜃 raw, then signs in zodiac order, on a tie), until none is affordable (spec 19, #206, #207). Never decans or the Queen row. #209 replaces the rule with the best honey/s for its price.
- **Gates**: the arc's rules must have `autoBuy` (Citrinitas only) and the player's toggle `autoBuy` must be on. Refused as `buySign` is, so never with an honesty report owed.
- **Toggle**: `setAutoBuy { on }`, a permanent setting allowed at any time, on by default, kept across swarms (a swarm keeps every field it does not reset). Toggling buys nothing by itself. Disclosure `autoBuy` follows `zodiac` from Citrinitas; the zodiac row ends in `Auto-buy · on` / `Auto-buy · off` (`aria-pressed`), and a click toggles it.
- **Pace runner**: the players' `buy-cheapest-affordable` move is `buyCheapest` itself, so it is unchanged before Citrinitas; in Citrinitas the engine has usually bought already at the session's end, and the move finds nothing left.
- **Improvised**: Not working triggers no auto-buy; the toggle is a `<li>` at the end of the zodiac row rather than a separate control.

## Decans (#24)

- **The 36 decans**, `DECANS` in `src/engine/decans.ts`: three per sign, in zodiac order, ids `Aries I` to `Pisces III`. Rulers follow the Chaldean order (♄ ♃ ♂ ☉ ♀ ☿ ☽) from ♂ at ♈ I, the Golden Dawn attributions: ♈ ♂ ☉ ♀, ♉ ☿ ☽ ♄, ♊ ♃ ♂ ☉, ♋ ♀ ☿ ☽, … ♓ ♄ ♃ ♂.
- **Revealed** all 36 at once, in zodiac order, in an arc whose `ArcRules.revealsDecans` holds (`revealDecans`, run after every action and every `advance`/`advanceTo`, before the Grimoire's reveal). So when ♄ falls, every decan is revealed at the next action, whatever the sign levels. Chosen in #38 over a per-sign level: the earlier rule, a sign at level 10, already revealed all 36 at ♄ unsealed, since Albedo leaves every sign past 10; and no fixed level is both above every seed's Albedo highs (32–36) and below the dearest sign's Citrinitas peaks (34–45), so a gradual reveal would have left some decans to Rubedo. `revealedDecans` is permanent, kept by every swarm. A v15 save loads with none revealed; they appear at its first action.
- **Buying**: `buyDecan { decan, max, at }`, tending only, no honesty report owed, revealed only. Cost `base × growth^level`. Max-buy shares the zodiac's rule (`affordLevels` in `geometric.ts`), so a bulk buy spends exactly what single buys would. Levels are cleared on swarm. *Resets* reads `Zodiac and decan purchases`; *Keeps* gains `Revealed decans`.
- **One effect form.** Every decan multiplies its ruler's qi on a route that passes through its shape: the route's factor for that planet is `1 + Σ bonus × level` over that planet's decans whose shape cells the route passes. The factor is taken once per route walk at the first glyph of the planet, beside (multiplied with) the planet's rectification and Dignity: decans of one planet sum, never compound (ADR 0004). The shape is a layout condition and never depends on a level. Honey is still made only at the Heart (ADR 0001).
- **Shapes** (`src/engine/shapes.ts`): `line`, three of the ruler's glyphs in consecutive cells along one axis; `triangle`, three mutually adjacent; `ring`, six on every neighbour of one cell (the centre may hold anything). A glyph is in a shape's cells if it belongs to any instance of it. The Inspector shows `Shape met` when any instance stands on the hive.
- **Effect lines** are generated from the data: `Routes through three ♂ in a line: ♂ qi +20% a level` (line), `three ☉ in a triangle` (triangle), `six ♀ ringing a cell` (ring).
- **♈–♋ (chosen in #24)**, numbers confirmed by #31:

| Decan | Ruler | Shape | Bonus a level | Base | Growth |
|---|---|---|---|---|---|
| ♈ I | ♂ | line | +20% | 6 000 000 | 1.8 |
| ♈ II | ☉ | triangle | +30% | 12 000 000 | 1.8 |
| ♈ III | ♀ | ring | +60% | 24 000 000 | 1.8 |
| ♉ I | ☿ | line | +20% | 600 000 | 1.8 |
| ♉ II | ☽ | triangle | +30% | 1 200 000 | 1.8 |
| ♉ III | ♄ | line | +20% | 2 400 000 | 1.8 |
| ♊ I | ♃ | line | +20% | 200 000 | 1.8 |
| ♊ II | ♂ | triangle | +30% | 400 000 | 1.8 |
| ♊ III | ☉ | ring | +60% | 800 000 | 1.8 |
| ♋ I | ♀ | line | +20% | 8 000 | 1.8 |
| ♋ II | ☿ | triangle | +30% | 16 000 | 1.8 |
| ♋ III | ☽ | ring | +60% | 32 000 | 1.8 |

  Rings go to ☉ ☽ ♀, whose allowance runs largest; ♂ ♃ ♄, whose glyphs are few, get lines or a triangle. A ring asks six glyphs, so it pays most.
- **Base and growth rule** (all 36, confirmed by #31): base = 100 × its sign's base cost, ×2 for II and ×4 for III; growth 1.8. Bonus 0.2 for a line, 0.3 for a triangle, 0.6 for a ring. All in `TUNING.decans`.
- **♌–♓ (chosen in #25)**, the same one effect form and the same base, growth and bonus rules, numbers confirmed by #31:

| Decan | Ruler | Shape | Bonus a level | Base | Growth |
|---|---|---|---|---|---|
| ♌ I | ♄ | line | +20% | 5 000 | 1.8 |
| ♌ II | ♃ | triangle | +30% | 10 000 | 1.8 |
| ♌ III | ♂ | line | +20% | 20 000 | 1.8 |
| ♍ I | ☉ | triangle | +30% | 350 000 | 1.8 |
| ♍ II | ♀ | ring | +60% | 700 000 | 1.8 |
| ♍ III | ☿ | line | +20% | 1 400 000 | 1.8 |
| ♎ I | ☽ | ring | +60% | 900 000 | 1.8 |
| ♎ II | ♄ | triangle | +30% | 1 800 000 | 1.8 |
| ♎ III | ♃ | line | +20% | 3 600 000 | 1.8 |
| ♏ I | ♂ | triangle | +30% | 9 000 000 | 1.8 |
| ♏ II | ☉ | ring | +60% | 18 000 000 | 1.8 |
| ♏ III | ♀ | triangle | +30% | 36 000 000 | 1.8 |
| ♐ I | ☿ | triangle | +30% | 12 000 000 | 1.8 |
| ♐ II | ☽ | triangle | +30% | 24 000 000 | 1.8 |
| ♐ III | ♄ | line | +20% | 48 000 000 | 1.8 |
| ♑ I | ♃ | triangle | +30% | 25 000 000 | 1.8 |
| ♑ II | ♂ | line | +20% | 50 000 000 | 1.8 |
| ♑ III | ☉ | ring | +60% | 100 000 000 | 1.8 |
| ♒ I | ♀ | ring | +60% | 36 000 000 | 1.8 |
| ♒ II | ☿ | triangle | +30% | 72 000 000 | 1.8 |
| ♒ III | ☽ | ring | +60% | 144 000 000 | 1.8 |
| ♓ I | ♄ | triangle | +30% | 18 000 000 | 1.8 |
| ♓ II | ♃ | line | +20% | 36 000 000 | 1.8 |
| ♓ III | ♂ | triangle | +30% | 72 000 000 | 1.8 |

  The same rule as ♈–♋: rings only for ☉ ☽ ♀ (six of their nine ♌–♓ decans), lines and triangles for ♂ ♃ ♄ ☿, alternating so each of those planets has both. Each line reads `Routes through <shape>: <planet> qi +N% a level`, generated from the shape and `TUNING.decans[d].bonus`. Over all 36: 12 lines, 15 triangles, 9 rings; every planet has at least one line or triangle, so no planet's decans all ask for six glyphs.
- **The row**: `DecanRow`, below the zodiac row, gold and ground only, revealed decans only, one `<li>` per sign. Readout `♈ II · ☉ · 3 · 6.99e7` (the spec's `4.1M` is written in the game's own number format). Click buys +1, shift-click buys max. Inspector: readout, the honey/s a level would add on this layout (#201), effect line, `Shape met` or `Shape not met`.
- **Disclosure** `decans` once the first decan is revealed. **Grimoire** `Decans` at the first reveal.
- **Save**: `decans` and `revealedDecans` added by `MIGRATIONS[15]` (v16). The shape check accepts only known decan ids, as levels (whole, non-negative) and as revealed entries.

## Paths: Zain and Cheth (#29)

Two paths join ♄ to the Tree, by the Golden Dawn attributions, active and scaled by strength (`1 + 0.5·ln links`) like the eleven; each base is in `TUNING.paths`. Crystals sit on ♄'s path with ☉, conquest on its path with ♂.

- **Zain** ♄–☉ (Lovers): `A crystal’s factor +0.5`. A crystal multiplies a route walk by `TUNING.crystal + 0.5 × strength` (×2 at strength 1), still once per walk. **0.5, confirmed by #31.**
- **Cheth** ♄–♂ (Chariot): `Qi diverted counts +25% against resistance`. Every target, any ring, multiplies `counts` by `1 + 0.25 × strength`, alongside the Queen row's conquest multiplier and Teth's outer-ring factor. Honey is unchanged. **0.25, kept by #31**: it is the one Citrinitas number besides the Supernals multiple that moves the crossing (Cheth 0 → 130.8–145.8h, 1 → 125.0–133.3h), and the multiple is derived with it.
- **Inspector**: `ז Zain · ♄–☉ · Lovers`, `ח Cheth · ♄–♂ · Chariot`, then the effect and `Active · ×s` or `Not active`. The crystal cell's line still reads the base `×1.5`.
- **Grimoire**: the Paths entry adds `Two join ♄: crystals on Zain (♄–☉), conquest on Cheth (♄–♂).`

## The Abyss and the Supernals sanctum (#22)

- **Reading**: the spec's "dark ring with three dim Supernal points" is one sanctum whose mark is the three points (the Supernal triad), with ring 5 around it drawn as the Abyss.
- **Mapped once 1 365 royal jelly is paid** (#31; 1 300 until #48, 1 350 until #89, `TUNING.abyssJelly`): in a hive founded before the swarms have paid it in all, the Supernals site is drawn (same seeded draw, so nothing moves) but its cell is `unmapped`. The map still draws the three points there on the Abyss, so the mark is visible from the start of Citrinitas; the Inspector reads `Supernals · beyond this arc` and `Mapped once 1365 royal jelly has been paid in all`. It cannot be reached or targeted, and the pace players build no meeting beside it. A save migrated or made before #31 keeps its hive until the next swarm.
- **Placement**: wherever the ♄ sanctum is mapped (an Albedo hive past 500 jelly with ♂ and ♃ unsealed, and every Citrinitas hive), the generator draws one ring-5 cell bordering two ring-4 cells, never on or beside an opening cell or another sanctum. It is drawn after the locks, the last draw of the seeded PRNG, so every other cell of every hive is unchanged. `hive.sanctums.Supernals` names it; `SanctumHolder = Planet | 'Supernals'`, and a sealed cell's `sanctum` may be `'Supernals'`. The rest of ring 5 stays unmapped.
- **Drawn**: `abyssDrawn(hive)`: the hive's ♄ cell no longer holds the sealed ♄ sanctum, i.e. ♄ is unsealed. From then the map draws unmapped ring 5 as the Abyss (`.cell.abyss`: ground fill, a broken gold edge) and the Supernals cell with three dim gold points (`.cell .supernal`); `isMapped` counts the Supernals cell. In the Albedo hive ♄ fell in, the cell is drawn but borders nothing of the hive (ring 4 there is only the ♄ cell, beyond the radius), so it can't be reached. Inspector on an Abyss cell: `Abyss · beyond this arc`.
- **Spirit only**: the cell is sealed with `lock: 'Spirit'`. `takes` (walk.ts) gives a Spirit-locked target all of Spirit and none of any other qi, Lamed's share forced to 0. No glyph tints Spirit, so only a meeting's qi counts.
- **Resistance** (derived, #31; re-derived with the shells and points, #37): Citrinitas's ring 4 (100 000) × the Supernals multiple **×60 000** (`TUNING.resistance.Citrinitas.sanctums.Supernals`; #31's was ×45 000), × swarmFactor per swarm: 6e9 before the factor. ♄'s is ×60 of Albedo's ring 3, so the Supernals are "far beyond".
- **Targeting**: by the same `isTargetable` rule as ♄'s (mapped beyond the radius, bordering the hive). `nextAutoTarget` scans `maxRadius + 1`, which in Citrinitas includes ring 5, and needs some glyph to divert into it, so only Spirit beside it makes it the hive's pick.
- **Inspector**: `Supernals · <resistance> · Spirit only` (dim, as a sanctum's name), `Conquering it crosses the Abyss`, `Absorbed <share>` (with the points, #36, below), and the diverting line while targeted. No 🜀 is drawn on the map: Spirit's hue stays on Spirit qi.
- **Crossing**: conquering it unseals no planet and sets `GameState.abyssCrossed` (permanent, kept by every swarm). It counts as a sanctum for royal jelly (it is a `hive.sanctums` site). Every later hive lays the Supernals cell **open** (`generateHive(…, crossed)`): mapped, beyond the radius, holding nothing, as the ♄ cell does in the hive ♄ fell in. *Keeps* gains `The Abyss crossed`.
- **Goal**: Citrinitas's list goes `Swarm`, the rings (#34), `Conquer the six planetary shells` (#47), `Swarm until 1365 royal jelly has been paid in all` (#31), `Make Spirit`, `Reach the Abyss` (the Supernals sanctum, sealed, can be targeted: it borders the hive and the six planetary shells have fallen; `abyssReached`), `Light Binah`, `Light Chokmah` (#36), `Cross the Abyss` (the fact), `The Abyss is crossed` (never done). Once crossed, every earlier Citrinitas item counts done, so the Goal reads `The Abyss is crossed` in every later hive.
- **Disclosure** `abyss`, once ♄ is unsealed, after `qliphah`. **Grimoire** `Abyss`, at the same moment; the entry adds the coda `The Abyss is crossed. …` once it is.
- **Contract for spec 08** (ADR 0006): the whole far side opens at once from `abyssCrossed`.

### The Supernals' points (#36)

- **Rule** (`supernals.ts`): Binah, Chokmah and Kether light in turn as the Supernals sanctum absorbs Spirit. Binah lights once the sanctum's absorbed qi reaches `TUNING.supernalPoints.Binah` of its resistance, Chokmah at `TUNING.supernalPoints.Chokmah`; Kether is the whole resistance, so it lights only with the crossing, and nothing else changes it. Once the Abyss is crossed all three are lit, in every later hive.
- **Derived** (#48): Binah at **0.3**, Chokmah at **0.6** (`TUNING.supernalPoints`). #37 had set a tenth and three tenths, for a hold in which the Spirit a meeting diverts grew. Since the six planetary shells gate the Abyss (#47), every planet is rectified before the sanctum absorbs anything, Spirit flows evenly through the hold, and near-even thresholds split it best: seed 4's hold of five cycles goes 0.8h, 1.7h, 1.7h, where a tenth and three tenths left 3.3h after Chokmah (the scan is in `docs/build-log.md`, #48).
- **Derived, no save change**: lighting reads `absorbed[<Supernals site>]` and `abyssCrossed`, both already kept. `pointLit(state, point)`, `pointsLit(state)` and `nextPoint(state)` are the queries; `supernalThreshold(point)` gives the share (Kether's 1).
- **Grants nothing** (ADR 0002): no honey, jelly or unlock before the crossing. The hold rule (`holdsTheAbyss`) already keeps the pace players from swarming while Spirit diverts into the sanctum, so a lit point is not thrown away by them. A player who swarms anyway loses the absorbed qi with the hive, and its points with it: points are per hive, like the absorbed qi they read.
- **Map**: the three points stand as on the Tree, Kether above, Chokmah right, Binah left (`data-point`). A lit point gains `.lit`, the same gold at full opacity (dim points stay at 0.45).
- **Inspector**: the absorbed line names the points lit and the next one's share, rounded up so that once the floored share absorbed reaches it the point is lit: `Absorbed 0% · Binah lights at 30%`, `Absorbed 40% · Binah lit · Chokmah lights at 60%`, `Absorbed 70% · Binah, Chokmah lit · Kether crosses at 100%`. The Supernals' readout stays within five lines.
- **Goal**: `Light Binah` and `Light Chokmah` between `Reach the Abyss` and `Cross the Abyss` (Kether), each done once its point is lit, so for good once crossed.

## Averse shells (#35)

- **Laid**: every hive founded in Citrinitas (an arc whose resistance table has `shells`) lays the six shells on ring 4's six corners: Gamaliel ☽, Samael ☿, A'arab Zaraq ♀, Thagirion ☉, Golachab ♂, Gamchicoth ♃. Which planet takes which corner is a seeded shuffle drawn **last** (`averseShells` in `generate.ts`, after the Supernals), so every earlier draw of every hive is unchanged (pinned by a digest test over 40 seeds in each arc). Albedo and Nigredo hives, and the hive ♄ fell in, lay none. `hive.shells` records each shell's cell and keeps it after it falls.
- **Placement and the ticket's "never beside a sanctum"**: no corner is an opening cell or beside one, and none is a sanctum's cell, by geometry alone: the opening cells lie in rings 0–2, so nothing in ring 4 touches them, and the only sanctum in ring 4, ♄'s, sits on an edge cell (bordering two ring-3 cells) where a corner borders one. But all six corners are taken and no earlier draw may move, so "never beside a sanctum" cannot hold: ♃'s site (a ring-3 corner) always borders a ring-4 corner, ♄'s ring-4 edge site does in 64% of hives and the Supernals cell in 51% (1 000 seeds). In a Citrinitas hive ♃'s and ♄'s sites are ordinary qliphoth; only the Supernals cell is a sealed sanctum, and a shell beside it changes nothing but which cell borders it first.
- **Resistance**: Citrinitas's ring 4 (100 000) × the shell's multiple × swarmFactor per swarm. The multiples, `TUNING.resistance.Citrinitas.shells`, are **derived** (#37): ☽ ×1, ☿ ×1.02, ♀ ×1.05, ☉ ×1.1, ♂ ×1.3, ♃ ×1.6, rising in the order of the spheres from ring 4's own, so no corner is easier than it was before the shells (#35's provisional ×1.5–×5). A hive conquers ring 4 as fast as its glyphs reach it, not as fast as its qi meets resistance, so multiples well above ring 4's put every shell after the ordinary ring-4 cells and they fall together at the hive's end; near ring 4's, automated targeting (least resistance *left*, which counts what beside conquests absorb) takes them among the ordinary cells. Below ×1 would spread them further, but that lowers the corners' resistance, which #33 rules out.
- **Otherwise ordinary**: each keeps its corner's lock as drawn, drains like any sealed cell, counts 1 toward royal jelly (not a sanctum). Its fall rectifies its planet until the swarm (#46) and grants nothing lasting. Automated targeting and the stall rule are unchanged.
- **Queries** (`shells.ts`): `SHELLS` (order of the spheres, with names), `shellAt(hive, key)`, `fallenShells(hive)` (the planets whose shells this hive laid and has conquered, in sphere order) and `nextShell(hive)`. The pace runner's recurring milestone (#34) reads `fallenShells`.
- **Goal** (#44): the Goal line names no single shell. They fall in whatever order the hive reaches their corners, not the order of the spheres, so the list goes `Conquer ring 1` … `Conquer ring 4` and the rings lead to them. A shell's fall is a milestone at the tending it falls (`fallenShells`), in every hive that laid it.
- **Zodiacal shells** (#45): twelve more, the averse of the signs (`SIGN_SHELLS`), on ring 3's six corners and the middle cell of each ring-4 side, sign to cell a seeded shuffle drawn last of all. One whose cell is a sanctum's site (♃'s ring-3 corner in every hive, ♄'s ring-4 edge cell in some) moves to the next free cell around its ring. They keep their cell's lock and their ring's ordinary resistance, with no multiple. `hive.signShells` records them; each fall is a recurring milestone at the tending it falls.
- **The gate** (#47): while a planetary shell laid in this hive stands, the Supernals sanctum cannot be targeted (`abyssGated`, `isTargetable`), so it absorbs no Spirit; `Abyss reached` is the sanctum bordering the hive with the gate open. The hive that maps the Supernals reads `Conquer the six planetary shells · n stand` after ring 3, then `Make Spirit` and `Reach the Abyss`. The Inspector's Supernals cell reads `Closed while n of the six planetary shells stand`. Zodiacal shells do not gate, and a hive that laid no shells is not gated.
- **Rectified** (#46): a fallen shell's sign or planet, until the swarm (`rectified.ts`, derived from the hive's fallen shells; nothing saved). A rectified sign's levels count × `TUNING.rectified.sign` in its effect, at the cost of the level bought: its modality's effect (#207) counts 1.5 levels for each one bought. A rectified planet's multiplier on each route through its glyphs is × `TUNING.rectified.planet`. Both ×1.5, derived (#48). It raises honey and Spirit, not the pace of conquest: every ring and shell falls at the same hour with and without it, and what it sets is how long the gated hold at the Abyss lasts.
- **Map**: the planet's glyph turned 180°, gold, as dim as a sanctum glyph (`.averse`); on a locked shell 5 units and raised so the lock symbol keeps the centre. DESIGN.md records the legibility check.
- **Inspector**: `Thagirion · averse of ☉` (dim, as a sanctum's name), then the ordinary qliphah lines. ♄'s sealed sanctum reads `♄ Sanctum · Saturn · Satariel`.
- **Grimoire**: *Averse shells*, when the first shell falls.
- **Pace** (plain player, 150h): with #35's provisional multiples the Abyss was crossed at 145.0h on seed 1 and 128.3h on seed 5. With #37's table: 138.3h (13) on seed 1, 135.0h on 4, 129.2h on 5, 140.0h on 7, 131.7h (14) on 42. The multiples move the hours through which cell each hive's last tendings take, and so when the hive that may cross is founded and reaches the Abyss, not through their added resistance.

## Grimoire

- **Saturn** appears when the ♄ sanctum is first mapped (`hive.sanctums.Saturn` set).
- **Kronos** appears when ♄ is unsealed.
- **Shabbathai** appears when it is granted, at ♄ level 3 (#26).
- **Shemesh** appears when it is granted, at ☉ level 7 in Citrinitas (#27).
- **Levanah**, **Kokab** and **Nogah** appear when granted, at ☽ ☿ ♀ level 7 in Citrinitas, in place of `Moon 7`, `Mercury 7`, `Venus 7` (#28).

## Spirit and meetings (#21)

- `Element` gains **Spirit** (🜀). Glyphs tint with `TintElement` (the four), so no variety can tint Spirit, by type. No element level is bought for Spirit, so `elementWorth(…, 'Spirit')` is 1: Spirit honey takes no element level, and takes the Queen honey multiplier as any qi does (ADR 0001).
- **A meeting** is an occupied cell (glyph or Conduit) that some walk passes through, where the tints of the qi leaving it and of the qi leaving the occupied cells beside it include all four elements. A cell's "leaving tints" are the union over every walk through it (each source's route, and Nun's stretches). Raw qi carries no tint; the Heart and stranded cells have no leaving qi, so they count for nothing. A glyph with no qi through it counts for nothing either.
- **One pass** (`meetingsOf` in `meeting.ts`): the router finds every walk first, reads each cell's leaving tints from the glyphs' tints alone (before any conversion), marks the meetings, then runs the walks. Meetings never feed each other and the result doesn't depend on walk order. Downstream cells of a meeting are judged by their own pre-conversion tints.
- **Conversion**: at a meeting all the qi leaving the cell turns Spirit, after its principle, tint, ruler, Zeus and Selene steps and before its drain and diversion, so diverted qi from a meeting is Spirit. Once qi is Spirit later glyphs' tints don't change it (overrides "the last tint wins" for Spirit only).
- **Reported**: `HiveRates.spirit` (Spirit qi/s arriving at the Heart), `CellFlow.meeting` and `CellFlow.spirit` (Spirit qi/s flowing on from the cell, after drain and diversion). `spiritForms(rates)` (a meeting with qi through it, or Spirit at the Heart) drives the Grimoire, the disclosure and the Goal.
- **Hue**: `--spirit: #bee9f4`, a pale ice blue, used only by `.qi.spirit`. The stylesheet guard pins it. (First `#b48be8`, a violet, which under protanopia could not be told from Water; DESIGN.md records the check.)
- **UI**: a meeting's route line ends ` · makes 🜀 Spirit` (it stays within five lines). The Heart's Inspector adds `🜀 Spirit · <rate> qi/s` once any arrives. Disclosure `spirit` shows a readout under honey, `Spirit · <rate> qi/s at the Heart`, from the first Spirit on (gated on the Grimoire's Spirit concept, so it never flickers).
- **Grimoire**: Spirit appears the first time Spirit forms (or reaches the Heart, for #27).
- **Goal**: Citrinitas's list gains `Make Spirit` after `Swarm` (and, from #31, after swarming until the Abyss jelly is paid), done while Spirit flows in this hive's layout (per hive: a new hive must build a meeting again).

## Save

- Version 16 (#18). ♄ unsealed and Kronos placed are new values a v15 reader cannot load, so the version rises. The migration adds the auto-buy toggle, on (#23). Later Citrinitas tickets add their fields to the same migration (`MIGRATIONS[15]`) rather than bumping again.
- #20: the migration gives the hive `crystals: []`. The shape check accepts crystals as a list of cell keys of the hive's own `cells`.
- #22: the migration sets `abyssCrossed: false`. No v15 hive drew the Supernals sanctum, and the migration doesn't add one: a migrated hive mapping ♄ keeps ring 5 unmapped (the Abyss ring is still drawn once ♄ falls, without the mark) until its next swarm. The shape check now accepts `hive.sanctums` keys only for the seven planets and `Supernals`.
- Version 17 (#35): the hive records `shells`. The v16 → v17 migration gives the hive `shells: {}`: a hive saved before keeps its layout (corners at ring 4's ordinary resistance, no shells) until its next swarm. The shape check accepts `hive.shells` keys only for the six planets other than ♄, each a cell key.

## Pace runner

- `Abyss reached` (recorded, not tuned) and `Abyss crossed` (target 125–145h since #48, was 130–140h; recorded with its hive) milestones (#22), and `First Spirit` (recorded, not tuned, with its hive, #30).
- #30: both players attune a habit to ♄ once it is unsealed, buy decans cheapest first after the signs (which the engine's auto-buy buys), place each Kronos on the busiest route that has no crystal yet and move it once its cell has crystallised, and build a meeting beside the Supernals sanctum: Shemesh on a ring-4 cell, pulled by Aphrodite on the ring-4 cell beside the Supernals, then Hermes inward of her and Levanah two straight steps in. She meets with Earth, Fire, Air and Water (Levanah's reflection) around her, and her Spirit diverts into the Supernals. The full rule is the doc comment of `src/pace/meeting.ts`; the 150h hours are in `docs/build-log.md` (#30).
- #30: runs default to 150h. From ♄ unsealed to the Abyss crossed, flat stretches are judged against 2h (`CHECKS.citrinitasGap`) instead of 3h. The stretch after the crossing is spec 08's, and only hives founded before ♄ unsealed are held to the 4–8h swarm interval.
- A `♄ unsealed` milestone, target ~60h, recorded with the hive it fell in. With ×80 the plain player unseals ♄ at 57.5–62.5h on seeds 1, 4, 5, 7 and 42 (`docs/build-log.md`, #18).
- #31: both players **hold the Abyss**: while Spirit would divert into the Supernals sanctum they don't swarm on a stall (`holdsTheAbyss`), since a swarm throws away what it has absorbed (ADR 0005).
- #36: `Binah lit` and `Chokmah lit` milestones (`binah-lit`, `chokmah-lit`; recorded, not tuned, with their hive), once per run, between `Abyss reached` and `Abyss crossed`. They grant nothing, so every crossing pin is unchanged. The plain player, 150h, at ⅓ and ⅔ (credited hours; all in the crossing hive):

| Seed | Abyss reached | Binah lit | Chokmah lit | Abyss crossed |
|---|---|---|---|---|
| 1 | 130.8 | 132.5 | 133.3 | 134.2 |
| 4 | 124.2 | 130.8 | 134.2 | 135.8 |
| 5 | 117.5 | 123.3 | 125.8 | 129.2 |
| 7 | 125.0 | 130.0 | 132.5 | 138.3 |
| 42 | 125.0 | 128.3 | 129.2 | 130.0 |

## Citrinitas's resistance table (#31, re-derived by #37)

The table as #37 left it, kept as history; the current values are under **Resistance** above.

| What | Value |
|---|---|
| Rings 1–4 | 1 000, 18 000, 40 000, 100 000 |
| ♄ sanctum (Albedo's table) | ×80 of ring 3 |
| Averse shells (#37) | ☽ ×1, ☿ ×1.02, ♀ ×1.05, ☉ ×1.1, ♂ ×1.3, ♃ ×1.6 of ring 4 |
| Supernals sanctum | ×60 000 of ring 4, Spirit only (#31: ×45 000) |
| Supernals' points (#37) | Binah at 0.1, Chokmah at 0.3 of its resistance |
| Supernals mapped | in a hive founded once the swarms have paid 1 300 royal jelly in all (`TUNING.abyssJelly`) |
| Swarm factor | 1.05 per swarm, shared |

Every other Citrinitas number (crystal, decans, Zain, Cheth, ♑ ♒) was scanned by #31 and kept; #37 kept rings 1–4, ♄'s multiple and `abyssJelly` (1 250–1 350 give the same hours). The plain player over 150h (credited hours, hive):

| Seed | ♄ unsealed (~60h) | Abyss reached | Binah | Chokmah | Abyss crossed (130–140h) | Citrinitas flat stretches over 3h (longest) |
|---|---|---|---|---|---|---|
| 1 | 62.5 (8) | 132.5 | 136.7 | 136.7 | 138.3 (13) | 12 (5.0h) |
| 4 | 60.0 (8) | 124.2 | 128.3 | 131.7 | 135.0 (13) | 13 (5.8h) |
| 5 | 57.5 (8) | 115.0 | 118.3 | 120.8 | 129.2 (13) | 9 (8.3h) |
| 7 | 57.5 (8) | 128.3 | 131.7 | 134.2 | 140.0 (13) | 13 (6.7h) |
| 42 | 57.5 (9) | 125.8 | 128.3 | 129.2 | 131.7 (14) | 13 (5.0h) |

- Seed 5 crosses one cycle early, as with #31's table; every Supernals multiple that brings it to 130h puts seed 7 past 140h.
- The searching player crosses in hive 14, 12, 14, 23 and 14 on these seeds: never more than one hive before the plain player (seed 4, a hive earlier but 15.0h later).
- The 3h flat-stretch target (#33) is **not met**. Most of what is left is inside rings 2 and 3 (3.3–5.0h) and between ring 3 and the first shell (3.3–8.3h): a hive conquers about two or three cells a tending, as fast as its glyphs reach them, so these stretches are set by the cells a ring holds, not by any resistance or multiple. The hold at the Abyss leaves at most three stretches over 3h per seed, 3.3–8.3h: since the review of #33 a shell that falls once the Abyss is reached is no milestone, so seed 5's Chokmah → crossed is one 8.3h stretch and seed 7's 5.8h.
- The scan, the searching player's runs and the reasons are in `docs/build-log.md` (#31, #37).

### With the gate and rectification (#48)

#44–#47 added the eighteen shells as milestones, the gate and rectification. #48 re-derived the table against the plain player and kept every multiple; the Supernals' points and the jelly gate moved.

| What | Value |
|---|---|
| Rings 1–4, ♄'s multiple, the planetary shells' multiples, swarm factor | as #37 |
| Supernals mapped | once 1 350 royal jelly is paid in all (#37: 1 300) |
| Zodiacal shells | their ring's ordinary resistance, no multiple |
| Supernals sanctum | ×60 000 of ring 4, kept |
| Supernals' points | Binah at 0.3, Chokmah at 0.6 (#37: 0.1 and 0.3) |
| Rectified | a sign's levels ×1.5, a planet's multiplier ×1.5 |

The plain player over 150h (credited hours, hive):

| Seed | ♄ unsealed (~60h) | Abyss reached (gate opens) | Binah | Chokmah | Abyss crossed (125–145h) | Citrinitas flat stretches over 3h |
|---|---|---|---|---|---|---|
| 1 | 62.5 (8) | 136.7 | with the crossing | with the crossing | 136.7 (13) | 0 |
| 4 | 60.0 (8) | 135.8 | 136.7 | 138.3 | 140.0 (13) | 0 |
| 5 | 57.5 (8) | 125.8 | 125.8 | 126.7 | 126.7 (13) | 0 |
| 7 | 57.5 (8) | 140.8 | 140.8 | 140.8 | 141.7 (13) | 0 |
| 42 | 57.5 (9) | 138.3 | with the crossing | with the crossing | 138.3 (14) | 0 |

- **The window is 125–145h** (spec 07, restated by the maintainer for #48; was 130–140h). The Abyss opens when the crossing hive's last planetary shell falls. That hive is the first founded once 1 350 royal jelly is paid, and it is founded at 112.5–127.5h, so the gate opens over 15h (125.8–140.8h) and no Supernals multiple fits the crossings into 10h: a multiple moves every seed's hold together, and the holds differ more than fiftyfold.
- **The hold is 0–5 cycles.** Every planet is rectified by the time the gate opens, so on seeds 1 and 42 the sanctum falls at the tending it is reached, and the crossing lights all three points at once. A higher multiple puts seed 4's crossing hive over length before it gives seeds 1 and 42 a hold (×90 000 and ×120 000: seed 4 crosses at 141.7h in a hive of 19.2h; seed 42 still crosses at once at ×500 000).
- **Rectified ×1.5 and ×1.5**: weaker boons lengthen the hold unevenly (at ×1.25 seed 42 holds 9.2h, with a stretch over 3h); stronger ones (×2) remove it on four seeds and shorten seed 42's last hives to 10.8h.
- **One hive is over length.** Seed 7's hive 12 runs 19.2h (16.7h unrectified), against 12.5–17.5h. It has no flat stretch. Any sign multiple above 1 gives the same 19.2h (×1.1 to ×3), so it is not a matter of the multiple: with the signs rectified the hive before it swarms one cycle sooner and this one runs three cycles longer. Every other Citrinitas hive on the five seeds runs 12.5–17.5h.
- **`abyssJelly` 1 350** (was 1 300). The plain player pays every total from 1 300 to 1 400 at the same swarm on all five seeds, so none of its hours move. The searching player makes more honey from rectification and so more royal jelly: on seed 4 it paid 1 300 a hive sooner and crossed in hive 11, two hives before the plain player's 13. At 1 350 it crosses in hive 14, 12, 14, 23 and 14 (135.0h, 141.7h, 144.2h, 143.3h, 134.2h) against the plain player's 13, 13, 13, 13 and 14: never more than one hive before.
- The scan and both players' reports are in `docs/build-log.md` (#48).
