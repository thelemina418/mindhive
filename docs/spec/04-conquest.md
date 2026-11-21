# 04: Conquest

## Layout generator

- `generateHive(seed, swarmCount)`. It is deterministic.
- Sanctums are placed in fixed rings: ☿ and ♀ in ring 2, ♂ and ♃ in ring 3, ♄ in ring 4, the Supernals in ring 5. The cell within each ring is chosen by seed.
- In Nigredo the ☿ and ♀ sanctums must not be adjacent.
- Every other non-open cell up to the current arc's radius holds an ordinary qliphah.
- Resistance is `100 × 10^(ring²) × 1.5^swarmCount`. Over the first hive that gives ring 1 ≈ 1e3, ring 2 ≈ 1e6, ring 3 ≈ 1e11 and so on.
- From ring 2 outward, about 1 in 4 ordinary qliphoth is **element-locked**: it accepts only qi of one tint and shows that element's symbol in its broken stroke.

## Targeting and diversion

- During tending, clicking a sealed cell that borders the hive and choosing `Target` makes it the target. Only one target can be set at a time.
- During flow and breathers, every glyph bordering the target diverts 25% of the qi passing through it into the target's resistance, plus Tzaddi's bonus. Diverted qi does not reach the Heart.
- The Inspector shows the cost plainly: `Diverting 0.5 qi/s · −0.5 honey/s`.
- An element-locked target accepts diverted qi only if that qi's tint matches. A glyph bordering it whose qi has a different tint diverts nothing.
- **Drain**: every qliphah bordering the hive, targeted or not, reduces the qi passing through the glyphs next to it by 5% per bordering qliphah. Peh removes the drain on diverted qi.
- **Conquered**: the cell becomes open and empty, the bar disappears, and the Goal advances. The cell is kept until the next swarm.

## Sanctums

- Conquering a sanctum unseals its planet **permanently**, across all future swarms. Its first glyph and allowance 1 are granted.
- The ☿ sanctum also grants 1 Conduit sigil allowance.
- In later swarms a sanctum already unsealed starts as an ordinary qliphah, at ordinary resistance for its ring.

## Acceptance

- Pace runner targets: first conquest within the first session or two (under about 1h credited). ☿ unsealed at about 3–5h. ♀ unsealed at about 6–9h.
- Diversion visibly lowers honey/s in the Inspector and in the summary.
