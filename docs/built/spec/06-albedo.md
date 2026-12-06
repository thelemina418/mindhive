# 06: Albedo (framework)

## Fixed

- **Swarm** becomes available once ☿ and ♀ are unsealed. The Goal says `Swarm`. Confirmation shows exactly what resets and what stays, as two lists using the terms from `progression-map.md`.
- **Royal jelly** gained = `(conquests + 5 × sanctums) × (1 + log10(lifetime hive honey) / 10)`, rounded down. Tune it so the first swarm is worthwhile at about 8–10h.
- The **Queen row** is a second always-visible row of jelly upgrades: starting honey, a global honey multiplier, a conquest multiplier (diverted qi counts more against resistance, and never reaches honey; added by #75), permanent Conduit allowance, a starting kit (open cells pre-conquered in ring 1), and similar. It appears after the first swarm.
- The hive radius becomes 3. The ♂ and ♃ sanctums are in ring 3. Fire tint arrives with ♂.
- The **♄ sanctum** is mapped on one ring-4 cell of a new hive once ♂ and ♃ are unsealed and the swarms have paid a set amount of royal jelly in all (500, derived with the resistance table). Jelly paid counts whether or not it has been spent. The Goal says so until then. The sanctum can be reached, not targeted, in this arc. (#75 added the jelly wait to the issue's reading, which mapped the sanctum as soon as ♂ and ♃ were unsealed; ADR 0006 says why.)
- **Automation (granted, not bought)**: when a conquest completes, the hive targets the next bordering qliphah with the lowest resistance. The player can still override.
- Breathers deepen: the ☽ variety at ☽ level 3 adds a breather-only effect.
- Unsealing a planet grants its starting variety. Varieties at levels 3, 7 and 12 come into play.

## Improvise within

- The starting varieties of ♂ and ♃ follow the planet roles table in `progression-map.md`.
- Second varieties for ☉ ☽ ☿ ♀ each change *geometry*, not just numbers. Examples: a ☿ that conducts in a straight line across one empty cell; a ☽ that fixes Tide from every adjacent route.
- Paths among ☉ ☽ ☿ ♀ ♂ ♃ (Lamed ☉–♂… use the Golden Dawn attributions). Each path effect is one sentence and one number.
- Guardrails:
  - Every variety has one principle and one tint.
  - Every effect fits one Inspector line.
  - Nothing produces during tending.
  - No new currency.
  - Anything bought repeatedly with honey grows production polynomially in its level, never exponentially. A geometry factor depends on the layout and never on levels (ADR 0004).
  - Ring 3's resistance is derived from the plain player's pace when this arc is built, not taken from a formula (ADR 0005).

## Pace targets

- Swarms every 4–8h.
- ♂ and ♃ unsealed across the arc.
- ♄ sanctum reachable at about 50–60h cumulative.
