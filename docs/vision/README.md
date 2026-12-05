# The next Mindhive (proposed)

A proposed pivot, settled in a design grilling on 2026-12-05 and not yet adopted. Nothing here binds the game as built: the root `GLOSSARY.md`, `PRODUCT.md`, the specs and the ADRs still do. Its language is in [`GLOSSARY.md`](GLOSSARY.md) here. The genre-level rubric it was judged against is the bible in the `focus-kit` repo (`thelemina418/focus-kit`, `BIBLE.md`).

## Why

- A conquered cell always arrives empty, so a session cannot change the hive's shape: the player stops and rearranges. That is a symptom of a core loop built on hand placement.
- Conquest needs glyphs placed on the edges to reach the furthest rings, so a hive can run out of valid targets. A game that plays in the background must be able to play itself out.
- Planets, paths, qi elements, principles, zodiac signs, decans, Hours and Dignity each add a system. The game is hard to read, and every new design paints further into the corner.
- Gates that wait for royal jelly paid in all feel arbitrary. Progress should be bought or won.

## The shape

An inverse tower defence that runs as an auto-battler while the player works. The hive expands from its Heart into a **shell**, a rival hive named for a qliphah.

- **Bees** hatch as a population at the Heart and act by themselves during sessions and breathers: taking ground, fighting, harvesting. The player sets their **orders** in tending: the caste mix, where to push (toward deposits, toward the shell's heart, wider), and one rally marker.
- **Buildings** strengthen what happens on their cell. The hive **deploys** planned buildings onto ground it has just taken, mid-session; the player moves standing ones in tending. Buildings cost points from an **allowance**, a rarer one more. A strong enough build carries the hive forward on bees alone.
- **Deposits** are richer cells. They differ in yield only; honey is the one in-run currency and buys the hive's strength.
- The shell **pushes back** at the **front**. A weak build **stalls**, it never loses, and what it holds still harvests.
- Taking the shell's heart defeats it and pays a fixed **royal jelly** bounty, full the first time and reduced on later defeats. Until the player **swarms**, the fallen shell pays **tribute**.
- Swarming leads to the **bivouac**: choose the next shell, take or set aside **vows** (hardships for a larger bounty), spend jelly on **Queen powers**. A shell can be abandoned, farmed once beaten, or retaken under vows.
- The **ladder**: ten shells named for the qliphoth, Lilith to Thaumiel, each larger than the last, with **Choronzon** in the Abyss between the seventh and the eighth (the hardest stall; it scatters the rally marker, so it falls to the build alone). Beyond Thaumiel, numbered shells without end.

## What lasts

| Channel | Earned by | Grants |
|---|---|---|
| **Planet level** | Credited focus time on the planet's attuned habit | Options in its domain (castes, building kinds, allowance) and its **blessing** |
| **Queen powers** | Royal jelly, in the bivouac | Permanent hive-wide strength |
| **Achievements** | One-time deeds | A small lasting bonus each; they gate nothing |

Real hours buy options, honey buys strength, jelly buys permanence. Draft planet domains: ♂ soldiers, ☉ harvest, ☽ breathers, ☿ expansion speed, ♄ holding ground and forts, ♃ the Queen and growth, ♀ deposits and yield.

## Kept and cut

- **Kept**: the cadence (focus produces, tending is frozen, breathers pay more, the honesty report), the engraving look, the Grimoire, the Heart, habits attuned to planets.
- **Cut as mechanics**: the zodiac, paths, qi elements, principles, decans, Hour, Dignity, the arcs as player-facing gates. The Tree and the qliphoth survive as names.
- **From today's save**: habits, focus history, intentions and planet levels carry over; past deeds (Abyss crossed, Stone made, shells fallen) become achievements; royal jelly, the Queen row, the Stone and arc state are retired.

## Next

1. The current game is frozen and stays playable. No feature work, including the deploy-on-conquest patch.
2. A throwaway prototype, `prototypes/ambient-hive/`, played by the author over three to five real sessions: one shell, two castes, two building kinds, deposits, push back, the three order dials; no planets, Queen or vows. It answers one question: is the glance worth giving, is the change worth coming back to, and does tending feel like rewriting orders rather than rearranging pieces?
3. If it holds, an ADR adopts the pivot, the draft glossary becomes binding, and the shared kernel (sessions, breathers, honesty, habits, saves, the pace runner) is extracted as the rewrite needs it.
