---
status: accepted
---
# The look is the dance floor

The game is drawn the way bee researchers drew a hive: a plain matte sheet, every bee a dot of paint, every reading a ruled arc or ring, a dotted path for anything that travels. The sheet is pale paper with dark ink, and the player may turn it to a dark sheet. One sans serif sets every word. This replaces the look `docs/design/philosophy.md` held until now, on the map and around it: gold line on near-black, one serif, square corners, no hue outside the map.

Settled in a design grilling on 2026-12-18. The author, after playing the tended hive (#338): the old look "works for the alchemy game", and the game is now a hive, so "I still don't mind having an abstract vibe but I want it to feel more like the hive and maybe a little bit more playful." The map could not be read at a glance: elites were words drawn over cells, and numbers sat on most of them. Four directions were sketched on the Propylaia tending screen; the author chose this one.

## What stays binding

- **Hue means side.** The hive is warm, each shell her own cold hue.
- **Colour is never the only signal.** Every hued thing also differs in shape or mark.
- **Words.** Names keep their voice and instructions stay dry; a readout is `name · number · effect`; the banned words stay banned. Planets are known by symbol, shells by sigil.
- **Disclosure, reduced motion and keyboard play**, as `PRODUCT.md` has them.
- **Nothing shifts**, and **no tooltips**.

## What the map reads

- **Nothing is written over a cell except a number, and only four numbers are drawn**: warmth on the hive's cells of the front; the time left on a cell that is falling; soldiers striking against how many may, on an edge that is not full; the time to her next husk.
- **Each elite kind has its own mark** and no word on the map. The word is in the Inspector, and the Grimoire explains each mark once.
- **A struck cell's reading follows the hexagon**: one arc for strike against her recovery, one for the hold left. It replaces the teeth and the walls as long as a cell's hold.
- **A cell's level is pips, a building's level is bars**, so neither is taken for the walls inked on a cell's sides.
- **Motion: nothing idles.** The play is in the paint, the pencil rings and one short waggle when a cell is taken.
- **Playful stops short of characters**: no faces, mascots or scenery.

## The screen

- **The top holds four things**: honey with its rate, the bee count, the Goal, the session's control. The caste breakdown moves to the panel and the front's state onto the map.
- **The Inspector sits with the map**, one fixed region that covers no cell.
- **The tending panel has four groups in order**: Bees, Front, Build, Strength. At 1280×800 an ordinary tending needs no scrolling.
- **The panel and the map point at each other**: a row shows its cells, a selected cell shows the rows that act on it, and a building is placed from either side.
- **During focus the map stays where it is**; the panel's space gives the session's clock and what has been taken, built and lost.

## Consequences

- **[`docs/design/dance-floor.md`](../design/dance-floor.md) is the reference for the redraw**, with a drawing of every mark and of the hive screen.
- **`DESIGN.md` and the Look section of `docs/design/philosophy.md` describe the old look until the redraw is built.** They are rewritten from what is built, not ahead of it. Where they disagree with this ADR, this ADR decides.
- **`PRODUCT.md`'s brand commitment to an alchemical-engraving look is withdrawn.**
- **The light sheet is the default**, chosen from where the game is played: a side window in a lit room through a working day. The dark sheet is the same drawing on dark ground, and every mark must read on both. The sheet follows the system's setting unless the player picks one in the Almanac's settings.
- **The map's redraw (#345) is part of this**, with the top strip, the Inspector and the tending panel. The playtest (#351) waits on those.
- **EB Garamond goes.** The new face is self-hosted like the old.

## What was sketched and passed over

- **Table tiles.** Each cell a thick ivory piece on green felt. Where most hex games land, and depth on every tile crowded the numbers.
- **Built from cells.** Every numeral and mark constructed on the hex grid over one honey-yellow ground. Small numbers lost clarity, and the ground tired the eye over hours.
- **A dark strategy-game board**, the kind's usual answer. Nothing of the hive in it.
