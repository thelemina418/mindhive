# 05: Zodiac

- Twelve always-visible buttons in one row, appearing the first time any sign is affordable. *Amended by spec 10: the Zodiac shows from the first screen.*
- A sign whose ruling planet is sealed is shown as a dim symbol with no text, and cannot be bought. Clicking it shows `♏ Scorpio · ruled by ♂ · sealed` in the Inspector.
- **Rulers**: ♈♏→♂, ♉♎→♀, ♊♍→☿, ♋→☽, ♌→☉, ♐♓→♃, ♑♒→♄.
- **Triplicities**: Fire ♈♌♐, Earth ♉♍♑, Air ♊♎♒, Water ♋♏♓.
- **Each level** adds +25% to its ruler's multiplier and +10% honey to qi of its triplicity's element. A planet's multiplier is `1 + 0.25 × (the levels of its signs)`, and it applies once to the qi on every route that passes one of that planet's glyphs, however many of them the route passes (ADR 0004). Raw qi counts as Fire for the triplicity, so Leo matters from the first session.
- **Cost**: `base × 1.6^level`. Base costs: ♌ 50, ♋ 80, ♊ 2 000, ♍ 3 500, ♉ 6 000, ♎ 9 000. Later signs are set by the improvising chunks.
- **Button readout**: `♌ Leo · 3 · 205`, meaning name, level, next cost. Bulk buy: click for +1, shift-click for max.

## Acceptance

- Leo is affordable within the first 25-minute session.
- The pace runner records the hour at which one cycle no longer pays for a level of any open sign, which pushes the player toward conquest and planets. It was meant to come by about 6h; under ADR 0004 and ADR 0005 it comes at 26.7–29.2h for the plain player (15.8–25.8h for the searching player), because conquering ring 2 keeps production growing through the first hive. It is recorded, not tuned: `costGrowth` stays 1.6 (#55 review fixes).
- After the first 2h the pace runner buys at most 5 levels in a tending, except the tending after a planet is unsealed.
