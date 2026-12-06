---
status: accepted
---
# The hive plays itself out against shells

Mindhive will be rebuilt as a hive that plays itself out during focus sessions: bees hatched at the Heart follow standing orders, take ground cell by cell from a **shell** (a rival hive named for a qliphah), harvest it, and deploy the player's planned buildings onto it, while the shell pushes back so a weak build stalls but never loses. Progress is the ladder of shells defeated, with royal jelly as each shell's fixed bounty. The language is in `GLOSSARY.md` and the shape in `docs/design/vision.md`.

We chose this over refining the game as built because its core loop is hand placement. A conquered cell always arrived empty, so a session could not change the hive's shape and the player had to stop and rearrange; conquest needed glyphs placed at the edges, so a hive could run out of targets; and each layer (paths, zodiac, qi elements, principles, decans, Hour, Dignity) added a parallel system until the game was hard to read. A game that runs beside the player's work has to be able to play itself out, and it has to be readable at a glance. The genre rubric behind this is the bible in `thelemina418/focus-kit`.

A throwaway prototype (branch `prototype/ambient-hive`) was played by the author over real focus sessions on 2026-12-05. The verdict: the idea holds. Watching the hive move and cells fall beside work was worth the glance, the return report did its job, and even the push direction, which barely changes the pace, gave agency that felt good (taking the shell's heart early).

## Consequences

- The game as built stays playable and is frozen. Its code, `docs/built/GLOSSARY.md` (the root `GLOSSARY.md` when this was decided) and ADRs 0001–0015 still describe it, until the rewrite replaces it. New design work and the rewrite's code use `GLOSSARY.md`.
- Carried into the rewrite: ADR 0002 (real-life progress never resets: habits, focus history, intentions and planet levels carry over from today's save, and past deeds become achievements), 0003 (break_eternity numbers), 0005's method (resistance set from a plain scripted player's pace), 0008 (release channels), 0009 (one tab holds the hive), 0010 (royal jelly is spent in the bivouac) and 0011's rule that a planet holds one practice, changed only in the bivouac, with ☉ holding one too (0013).
- Dropped with the systems they govern: 0001 (honey only at the Heart; bees harvest where they stand), 0004, 0006 (arcs are a designers' pacing tool, not player-facing gates), 0007, 0012 (Hour), the Dignity half of 0011 and 0013, 0014 and 0015.
- Royal jelly from today's save, the Queen row, the Stone and arc state are retired, not converted.

## Considered options

- **Deploy on conquest within the current game.** The hive would fill newly conquered cells from an order. It fixes the empty-cell symptom, but leaves hand placement as the core decision and every layered system in place.
- **A persistent map** that never resets, with rival hives appearing around it. Loses the clean run against one shell, and with it the abandon-and-retry choice.
- **Expeditions** sent from a persistent home hive. Splits the player's attention between two places, against the ambient rule.
