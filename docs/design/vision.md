# The next Mindhive

The pivot settled in a design grilling on 2026-12-05 and adopted the same day by ADR 0016, after a prototype held up in real sessions. It is what the rewrite is designed against. The game as built is described by `docs/built/` (its glossary, `PRODUCT.md`, specs and design notes) and ADRs 0001–0015, history only. The rewrite's language is in the root [`GLOSSARY.md`](../../GLOSSARY.md). The genre-level rubric it was judged against is the bible in the `focus-kit` repo (`thelemina418/focus-kit`, `BIBLE.md`).

*The shape below is the pivot as adopted on 2026-12-05. Spec 09 (2026-12-24) changed what a building, a planet and a Queen power do; **What the rewrite must do differently** still binds.*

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

*(Options and blessings were taken out by #474. Since #475 a planet's level is a free level on its building, and the caste mix, deployment and the allowance above are gone: spec 09.)*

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

## The prototype and its verdict

A throwaway prototype (branch `prototype/ambient-hive`, `prototypes/ambient-hive/`): one shell, two castes, two building kinds, deposits, push back, the three order dials; no planets, Queen or vows. It asked: is the glance worth giving, is the change worth coming back to, and does tending feel like rewriting orders rather than rearranging pieces?

**Verdict, 2026-12-05: the idea holds.** Watching the hive move and cells fall beside work held the author's attention without taking it. The return report made sense and did its job. Tending was mostly buying strength, with the orders and caste mix changed a few times. The push direction barely changes the pace, but the agency felt good: pushing toward the heart took it earlier than pushing wide would have.

What the rewrite must do differently:

- **Bees keep a post and travel.** The prototype re-placed each bee every second, so dots looped and jumped between distant cells. In the rewrite a bee holds an assignment and moves along the ground to it, so motion means something at a glance.
- **Show the contest before the cell falls.** It was hard to tell what the soldiers faced until a cell started to fall. Every cell on the front should show, from the first second, how hard it holds against how hard it is struck.
- **Growth within a session cannot depend on ground taken.** When the brood's room came from ground, a stalled front froze everything until tending. Hatching, not room, has to limit the brood, so a stalled hive still grows and the line creeps forward.
- **Bees strike only ground they could hold.** Letting them take ground the shell would retake made the front flicker hundreds of times a session. A stall should be a calm front with a readable reason.
- **Keep small agency even where it isn't the pace lever.** The push direction stays for the choice it gives, not its numbers.
- **Balance tending.** Buying strength dominated tending in the prototype. The intent is a balance of three: rewriting orders, buying strength and moving buildings, each with decisions worth revisiting, so tending never drifts back into a shop (bible principle 4). Blessings may become a fourth; that is open.

## Next

1. The game as built stays playable and frozen. No feature work, including the deploy-on-conquest patch.
2. The rewrite is built in place on `master` (ADR 0017), from the specs in [`docs/spec/`](../spec/00-overview.md): chunks 01–03 exact, 04–08 frameworks made exact just before each is built. Its targets are in [`progression-map.md`](progression-map.md) and its rules for look, words and disclosure in [`philosophy.md`](philosophy.md).
3. The shared kernel (sessions, breathers, honesty, habits, saves, the pace runner) is carried over and owned in this repo, and moves into `focus-kit` only once a second game uses it.
