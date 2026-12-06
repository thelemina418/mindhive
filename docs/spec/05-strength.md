# 05: Strength (framework)

*A framework: the structure and guardrails are fixed, the numbers and concrete kinds open. Made exact just before it is built (`00-overview.md`).*

Honey buys the hive's strength within an attempt. A swarm clears it. This is the chunk that makes Lilith fall at about 3 credited hours.

## Fixed

- Strength is bought with honey in tending, as repeatable levels, each doing one thing the player can see on the map. The prototype's four are the starting point: **brood** (hatching), **stingers** (soldiers' strike), **foragers** (workers' honey), **wax** (held ground's recovery). Each level multiplies its effect, and each costs more than the last.
- Allowance points are bought with honey too, so the build can grow within an attempt.
- The pacing law holds by construction: cost grows exponentially per level, effect grows by a fixed factor.
- Each purchase shows its effect as a readout before it is bought: `Stingers · 3 · strike ×1.5 · 21 → 32/s`.

## Guardrails

- **Buying must not dominate tending.** In the prototype tending was mostly buying strength, and tending drifted toward a shop (bible principle 4). Prefer fewer, meatier purchases over many small ones: most tendings should afford one or two levels, not a run of them. Never a "buy all" control.
- **No strength level is invisible.** If a level changes nothing the glance can see, it is merged into another or cut.
- **Strength is cleared by a swarm.** Anything lasting is a Queen power (chunk 06), never a honey purchase.

## Open, settled when made exact

- The final set of strength kinds, their factors and cost curves.
- Whether costs scale with the shell being attempted.
- Whether a level once bought can be sold back.

## Pace targets

- The plain player (default orders, plan `comb · fort · comb`, buying the purchase that most shortens the time to the next ground, at most two a tending) defeats Lilith at about 3 credited hours.
- No flat stretch over 3 hours inside the attempt.

This chunk is pace-moving. It owns re-deriving `TUNING` against the plain player (ADR 0005's method).
