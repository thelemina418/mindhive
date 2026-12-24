---
status: superseded by ADR-0033
---
# A planet's talismans are placed

Besides its blessing, each planet's level grants **talisman points**, spent on that planet's **talismans**: marks the player places on held cells in tending, each acting in its planet's domain on its cell and the cells beside it. A planet's talismans differ by effect, not only by strength. One that costs more points exists only if it does something its cheaper ones together can't. Cheaper ones stack where they overlap, which keeps them worth having. Talismans move freely in any tending, go back to their planet when their cell is lost and at the swarm, and are stronger in their own habit's session, as a blessing is ([ADR 0022](0022-a-blessing-is-stronger-in-its-own-habits-session.md)).

Settled in a triage grilling on 2026-12-19 (#422, with #419, #420 and #425), from the author's idea after playing through Lilith. Spec 07 says blessings are not a tending decision, because a chooser whose best answer is "all of them" changes no choice. A talisman doesn't break that. Every planet's blessing stays always on and never chosen; a talisman's choice is *where*, and the best answer moves with the front, the champions and the nurseries. That gives the planets a say in tending that grows with real practice, without making the player pick a habit for the hive (ADR 0011).

## Consequences

- **"Glyph" stays cut.** The game as built had glyphs, and `src/words.test.ts` keeps the word out of the source. A talisman is a new thing, under a new name.
- **Talisman points are an option**, derived from planet time like every other: never stored, bought or lost.
- **Only each planet's 1-point talisman is designed now** (spec 07, **Talismans**). The dearer ones, each with its distinct effect, come later. *(Designed since: the 2-point by #428, a rule on its area; the 3-point by #433, one a planet, a landmark the rest of the game answers to.)*
- **The plain player** places one talisman per planet, all of its points, on a cell given by a fixed rule per planet.

## Considered options

- **Talismans in place of the blessing.** Rejected: the blessing is what makes every hour of practice count from the first, and it needs no attention.
- **A talisman's points buying strength only, at a fixed area.** Rejected: two cheap talismans would then always beat one dear one, so the dear one would never be placed.
