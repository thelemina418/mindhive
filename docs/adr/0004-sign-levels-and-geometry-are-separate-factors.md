# Sign levels and geometry are separate factors

*Partly superseded by ADR 0015: the rules below on polynomial growth and geometry factors stand; a sign no longer strengthens its ruler.*

A planet's sign levels add up to one multiplier, `1 + 0.25 × levels`, which applies once on every route that passes one of that planet's glyphs, however many of them the route passes. Geometry multiplies separately: Sulphur's ×2 still compounds for every Sol on a route. Production is therefore a layout factor times a polynomial in sign levels, while a sign's cost grows exponentially in its level. So the pacing law holds by construction, for any number of signs.

Spec 05 first applied `1.25^levels` at every glyph. A route of *n* Sols then made `(2 × 1.25^L)^n`, with route length as an exponent on the level, and the pace run in #53 found honey past e300 inside Nigredo. Applying `1.25^levels` once per planet per route was not enough: six signs can act on one route, so a round of levels multiplied honey by 1.25⁶ = 3.81 against a cost ratio of 1.6, and the #55 runs ran away worse than before. Raising the cost ratio to 4.0, or lowering the multiplier to 1.07, held Nigredo on a thin margin that the six signs of ♂, ♃ and ♄ would break again. One cost exponent shared by all signs held too, but left only the cheapest sign worth buying. We rejected scaling each variety's own effect, because Hermes and Aphrodite only conduct and their signs would have nothing to scale. We kept Sulphur compounding, rather than giving it diminishing returns, because a longer chain of Sols is the visible reward for honey being made only at the Heart (ADR 0001), and its length is bought with real hours and conquered cells, never with honey.

The cost of this choice is that honey grows close to linearly in time within one layout. Later arcs must get their growth from geometry, royal jelly and new unlocks, not from deeper sign levels.

Later arcs must keep to two rules. Anything bought repeatedly with honey grows production polynomially in its level, never exponentially. A geometry factor depends on the layout and never on levels. Sulphur planets added later (♂, ♃) are sized against a chain of Sols that already compounds.

Multiplicatio is the one exception (ADR 0007): its multiplier is exponential in Stones made, which are paid for in Spirit and hours, never bought with honey.
