# Notes for #55: Nigredo's core model

What changes in the core formulas before Albedo is written against them, and the runs behind it. The decisions are recorded in ADR 0004 (multipliers) and ADR 0005 (resistance). Every number in a table was measured by a run of the real engine on a throwaway branch, unless a line says it is an estimate. Hours are credited hours.

## The four problems and what answers them

| Problem (#55) | Answer |
|---|---|
| Production compounds with route length, and costs can't hold it | Sign levels add into one multiplier per planet, applied once per route (ADR 0004) |
| The ring-2 wall | Resistance is derived from a plain player's pace, and the ☿ sanctum borders two ring-1 cells (ADR 0005) |
| Allowance with no cell to use it | A symptom of the wall. With ring 2 falling on time, one to three glyphs wait for a cell through 10h. Accepted: a short wait keeps conquest wanted. The pace report checks it |
| Later specs assume a curve we don't have | Honey now reaches about e8–e10 by 15h and e9–e10 by 40h, so spec 06's royal jelly formula and spec 08's e308 expectation stand as written |

## Production

Honey per second from one route:

```
emission
× 2^(Sols on the route)                          Sulphur, compounding
× 0.7^(Lunas on the route, in focus)              Salt fixes 30% into Tide
× ∏ over planets on the route (1 + 0.25 × that planet's sign levels)
× the shares left after drain and diversion
× (1 + 0.1 × the levels of the last tint's triplicity)
```

| In | Growth class | Bounded by |
|---|---|---|
| Sign levels | Polynomial: one degree per planet on the route, plus one for the triplicity | Cost, which is exponential in level (`base × 1.6^level`) |
| Route length | Exponential in the Sols on the route | ☉ allowance (real hours) and conquered cells, never honey |
| Time, in one hive | Measured at about t² over 2–40h (fitted exponents 1.8–3.2) | — |

The pacing law therefore holds by construction: a sign's cost grows exponentially in its level and its production polynomially, in every layout and for any number of signs. The first few levels are the one transient. A round of first levels across six signs multiplies a route by up to 3.81 (1.25⁶) for a cost ratio of 1.6, and the ratio falls with every level after.

### What was rejected, and why

The current model applies `1.25^levels` at every glyph, so a route of *n* Sols makes `(2 × 1.25^L)^n`.

| Model | log10 of lifetime honey at 15h | Most sign levels bought in one tending | Verdict |
|---|---|---|---|
| Current (`1.25^L` at every glyph, cost ×2.6), old searching player | 13–318 | 2 237 | Runs away; breaks the law per level (one level's production ratio reaches 3.05) |
| `1.25^L` once per planet per route, cost ×1.6 | 20–292, past e300 before 13.5h for the old searcher | 4 036 | Runs away worse: six signs act on one route |
| The same, cost ×4.0 | 7.5–10.0 | 13 | Holds Nigredo on a margin of 4.0 against 3.81; twelve signs would need 14.6 |
| The same, multiplier 1.07, cost ×1.6 | 7.2–8.5 | 19 | Holds Nigredo; needs lowering again as signs are added |
| One cost exponent shared by all signs, cost ×1.6 | 9.3–10.0 | 4 | Holds, but only the cheapest sign is ever worth buying |
| **`1 + 0.25 × levels` once per planet per route, cost ×1.6** | **7.7–9.5** | **23** | **Chosen** |

For `1.25^L` once per planet, the reason is short (an estimate from the formulas, which the runs follow). With *k* signs acting on one route and the buyer keeping them level, production goes as honey^α with α = k × ln 1.25 ÷ ln(cost ratio). Honey is polynomial in time only while α < 1. At a cost ratio of 1.6, α is 0.95 with two signs, 1.90 with four and 2.85 with six.

## Resistance

Nigredo's table, first hive:

| Cell | Resistance |
|---|---|
| Ring 1 | 1 000 |
| Ring 2, ordinary | 18 000 |
| ♀ sanctum | 18 000 (ring 2 × 1) |
| ☿ sanctum | 24 000 (ring 2 × 1.33) |

Each value still scales by `1.5^swarmCount`. The table was found by scanning each value in steps of 10^0.125 with the plain player on five seeds: ☿ for the most seeds inside 3–5h, then ♀ inside 6–9h, then the largest ordinary ring-2 value that leaves at least 7 of 11 ring-2 cells conquered by 15h.

- **Ring 1 has no room to rise.** Luna on A diverts about 0.25 qi/s, about 1 060 qi by the end of the first breather (an estimate). Above that the first conquest slips to session 2.
- **Ordinary ring 2 barely sets the pace.** The scripted player holds one target and tends once per 50-minute session, so at most one conquest lands per cycle. Only the upper bound is measured.
- **Rings 3 to 5 are not set here.** They are derived when their arcs are built.

## Geometry of the first sanctum

The ☿ sanctum sits on a ring-2 edge cell, which borders two ring-1 cells. The ♀ sanctum sits on a ring-2 corner, which borders one. Neither is on or beside an opening cell, nor beside the other. That leaves four cells for ☿ and three for ♀, so seeds 1, 2 and 3 share their sanctum cells and differ only in element locks.

## The players

| Player | What it does | Role |
|---|---|---|
| **Plain** (naive+ in the prototype) | Targets the sanctum the Goal names once something diverts into it, else the nearest qliphah toward it; keeps a target only while something diverts into it. Places sources first, each on the free cell with the longest chain to the Heart, then anything else nearest the Heart. Buys the cheapest sign. When nothing diverts into what it wants, swaps one Sol with whatever sits beside it (a Luna with no qi behind it, say) or moves one onto a free cell there; if no such swap or move helps, passes it over, the Goal's sanctum included. No other rearranging, and no comparison of layouts | Binding: the targets must hold for it |
| **Searching** (searcher+) | Tries every single swap and move for the layout that diverts most, but targets the Goal's sanctum first | Guard: the targets must not arrive early for it |
| Strictly naive | The plain player without the Sol swap or move | A floor, reported but not a target |

Two findings shaped these:

- **A Luna beside the Heart with no source behind it carries no qi and diverts nothing.** The strictly naive player fills ring 1 with them, and then never unseals ♀ on five of seven seeds, in any model.
- **The old searching player ignored the Goal.** It took ring-2 cells soonest-first and left sanctums until last. Under the current model, every player who does follow the Goal targets the 1e6 sanctum and conquers no ring-2 cell in 15h.

## Worked comparison, 0–15h

Seeds 1, 2, 3, 42, 4, 5 and 7 for the chosen model; seeds 1, 2, 3 and 42 for the current one. Ranges are across seeds.

| | Current, plain | Current, old searcher | Chosen, plain | Chosen, searching |
|---|---|---|---|---|
| First conquest | 0.8h | 0.7h | 0.8h | 0.7h |
| ☿ unsealed (3–5h) | never | 6.7–12.5h | 3.8–4.2h | 4.0–5.0h |
| ♀ unsealed (6–9h) | never | 10.8–12.5h | 6.7–7.5h | 7.5–9.1h |
| Ring-2 cells conquered by 15h, of 11 | 0 | 10–11 | 7–10 | 9–10 |
| log10 lifetime honey at 15h | 7.6–7.7 | 13–318 | 7.7–8.5 | 8.0–9.5 |
| log10 lifetime honey at 40h | — | — | 8.8–10.1 | 9.1–9.9 |
| Longest stretch with no conquest | 13.2–14.2h | 2.4–2.5h | 3.0–3.2h | 3.1–3.3h |
| Open cells against glyph allowance at 5h | 3–5 of 6 | 7 of 6 | 5–6 of 7 | 5–6 of 7 |
| At 10h | 3–5 of 10 | 12–13 of 10–11 | 9–11 of 12 | 10–11 of 12 |

- **The one long stretch is the ☿ siege**, from about 0.8h to 3.8h. Planet levels and sign purchases land inside it. On seed 1 the longest stretch with no milestone before 10h is 2.5h; the other seeds were not checked for this.
- **Sign purchases stay a choice.** On seed 1 the plain player buys 2–5 levels in total at each tending after 2h, except the tending after ☿ or ♀ is unsealed, when two new signs open at level 0 and it buys 17–18.
- **Royal jelly's log term is stable.** `1 + log10(lifetime honey) / 10` is 1.77–1.95 across seeds and both players at 15h.
- **After 10h cells outrun allowance** (15–17 open against 12 glyphs at 15h, measured in the cost ×4.0 run and not re-read for the chosen model). That stretch belongs to the second hive: the first swarm is due at 8–10h, so #55's flat-stretch and allowance checks are judged over 0–10h.

## What the pace report checks from now on

- ☿ at 3–5h and ♀ at 6–9h for the plain player; ☿ no earlier than 3h for the searching player.
- No stretch over about 3h without a milestone, over 0–10h.
- Glyph allowance within 3 of open cells through 10h.
- At most 5 sign levels bought per tending after 2h, except the tending after a planet is unsealed.
- Lifetime honey at 15h within two orders of magnitude across seeds.

## Not settled here

- **The zodiac crossover.** Spec 05's "one cycle no longer pays for a level by about 6h" no longer holds. Measured after the #55 review fixes, it is 26.7–29.2h for the plain player and 15.8–25.8h for the searching player, on seeds 1, 4, 5, 7 and 42: conquering ring 2 keeps production growing through the first hive. It is recorded, not tuned; `costGrowth` stays 1.6.
- **Existing saves** keep their hive, with its old resistances and sanctum cells, until they swarm. Only the multiplier rule changes under them.
- **Sanctum variety.** Four cells for ☿ and three for ♀ is little variation between hives. Albedo's generator may want more.
