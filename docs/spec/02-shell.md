# 02: The shell

The hive and its first shell, Lilith, on one map, and the simulation that plays them against each other: bees hatch, workers harvest, soldiers strike the front, the shell pushes back, and a weak hive stalls on a calm front. There are no orders, buildings or purchases yet: the hive runs on fixed default orders, and honey only accumulates. Until chunk 03 the hive runs whenever the page is open.

This chunk's job is the glance. The prototype showed the idea holds, and that two things spoil it: motion that means nothing, and a contest that can't be read until it ends. Both are acceptance criteria here.

## The map

- Pointy-top hexes in an offset grid, stored by axial coordinates and keyed `"q,r"` as the built game's were. Lilith's ground is 15 columns by 9 rows (135 cells).
- The hive's **Heart** is at column 0, row 4. **Lilith's heart** is at column 14, row 4.
- A cell's **depth** is its hex distance from the Heart.
- At the start the hive holds the Heart and every cell beside it. Every other cell is the shell's.
- **Deposits** are seeded: each cell other than the two hearts and the cells beside the Heart rolls once. 5% are ×8, 13% are ×4 (9% until #251 re-derived it for chunk 04), the rest ×1. A deposit's yield never changes.

## The simulation

The engine advances in whole one-second steps. Every number below is a starting value in `TUNING`, and the pace runner may re-derive them (ADR 0005's method).

| Value | Start |
|---|---|
| Bees at the start | 20 |
| Hatching | 0.012 bees/s, plus 0.0005 per cell held |
| Default caste mix | 35% soldiers, 65% workers |
| Workers per cell | at most 4 |
| Honey per worker | 0.03/s × the cell's yield |
| Soldier strike | 1 hold/s each |
| Shell hold | 300 × 1.5^depth; Lilith's heart ×6 |
| Shell recovery | 0.2% of its full hold per second |
| Hive ground's hold | 100 |
| Push back | 0.03 × 1.62^depth per shell cell beside it |
| Hive recovery | 0.3/s × guard |
| Guard | 1 + (soldiers ÷ hive cells on the front) ÷ 3 |

Each step, in this order:

1. **Hatch.** The brood grows by the hatching rate. Nothing else limits it: no room, no cap tied to ground (the prototype's lesson). A stalled hive keeps growing.
2. **Harvest.** Workers take posts on held cells, richest first (ties by cell key), at most 4 to a cell. Each makes honey at its cell's yield.
3. **Strike.** Soldiers strike the **front**: the shell's cells beside the hive's. They strike only cells they could hold once taken, where the push back on the cell would not exceed the hive's recovery there by more than `strike.margin` (10% to start; 0 since #251, so the hive strikes only ground it can hold). Lilith's heart is always worth striking. The three best such cells take 60%, 25% and 15% of the strike (all of it if there is only one), ranked by the default push, **wide**: shallowest first, then the cell nearest to falling, then by cell key.
4. **Take.** A struck cell whose hold reaches 0 becomes the hive's, at full hold. Taking Lilith's heart defeats Lilith: the simulation stops, and the map shows her fallen (chunk 06 decides what follows).
5. **Recover.** The shell's cells recover hold. The hive's cells on the front recover and are pushed back. One whose hold reaches 0 returns to the shell at its full hold. The Heart and the cells beside it are never lost.

The hive never loses. With nothing to strike that it could hold, the front stalls: calm, and still harvesting.

**Posts.** `posts(state)` returns, for each cell, how many workers and soldiers are posted there: workers where they harvest, soldiers where they strike, and the rest of the soldiers spread over the hive's front cells as guards. The same state always gives the same posts, and one step's change in the hive moves only the posts it has to.

**Speed.** Advancing Lilith by 8 hours runs in under a second in Node.

## Drawing it

- **Hue means side** (`philosophy.md`). The hive's life is warm honey: its bees, and the hold of its own front ground. The shell's push back and its cells' hold are one cold hue. Ground, Heart, deposits and every outline are gold line on near-black.
- **Shell ground** is broken, dim, inverted line work. **Held ground** is engraved. A **deposit** carries a denser engraved mark: one hatch for ×4, two for ×8.
- **Lilith's heart** is always visible and marked, from the first second.
- **Bees.** Each dot is a bee, up to 160; past that, each dot stands for ⌈bees ÷ 160⌉ bees. Every dot has a post from `posts(state)`. When a post changes, the dot travels to its new post along held ground, at about one cell a second, by the shortest path through the hive. A newly hatched bee appears at the Heart and travels out. A dot never re-appears elsewhere, never jumps, and never travels over the shell's ground. Within its post, a dot drifts slowly; the drift is only decoration and is seeded per dot.
- **The contest.** Every cell on the front, both sides of it, draws its hold as an arc around its rim (full arc = full hold), in its side's hue. A struck shell cell shows how hard it is struck against how hard it recovers, from the first second it is struck, with one to three warm notches cut into its arc:

  | Strike ÷ recovery | Notches | Reads as |
  |---|---|---|
  | ≤ 1 | 1 | Held: it won't fall |
  | 1–3 | 2 | Falling slowly |
  | > 3 | 3 | Falling |

  A hive cell on the front shows the shell's push against its recovery the same way, in the cold hue.
- **The front's word.** The ledger reads the front as one word: `Advancing` (ground gained in the last 10 minutes), `Pushed back` (ground lost in the last 2 minutes and none gained), `Holding`, or `Stalled` (nothing changed hands for 10 minutes).

## Ledger and Inspector

The ledger shows, in this order: `Honey · 12 480 · +4.2/s`, `Bees · 61 · 40 workers · 21 soldiers`, and the front's word.

Clicking a cell fills the Inspector, at most five lines. Examples:

```
Lilith · depth 6 · deposit ×4
Hold 2 211 / 3 417 · recovers 6.8/s
Struck 21/s · falls in 2:36
Presses 1.2/s on the hive beside it
```

```
The hive · depth 3 · deposit ×4
4 workers · 0.48 honey/s
Hold 100 · pressed 0.9/s · recovers 1.1/s
```

A front cell the soldiers won't strike says why, in a readout: `Not struck · would fall back (pressed 2.4/s, recovers 1.1/s)`.

## Design files

Update `DESIGN.md` and `.impeccable/design-full.md` together (`CLAUDE.md`):

- Remove the element hues and the qi tokens, and every rule that speaks of qi, elements, glyphs or routes.
- Add `hive` (warm honey; start from the built `qi-raw`, `#f1e3b4`) and `shell` (one cold hue; start from `#7d9fc4`). They pass a mote check like the built one: each at least 40 CIEDE2000 off the ground, at least 15 off gold and at least 15 off each other. A test guards it, replacing `qi-hues.test.ts`.
- Rewrite the colour rule as **The Side Rule**: hue means side and nothing else.

## Pace runner

The plain player plays sessions with no tending. Targets for this chunk:

- The first ground is taken within 10 credited minutes.
- ~~After the first hour, ground changes hands at most 5 times per credited hour: a stall is a calm line.~~ **Retired** by the author's decision in #260 (spec 06, Settled): reaching a shell's heart on time takes far more ground than 5 cells an hour. The count stays in the pace report, unjudged; the flicker check (no ground taken and lost back within 10 credited minutes) keeps its intent.
- Honey per second never falls to 0.
- Lilith is not expected to fall without strength and buildings. Report the hour the front first stalls.

## Acceptance

- With the same seed, the same map and deposits.
- An `advance` of 8 hours never loses the Heart or the cells beside it, and the brood at the end is larger than at the start even when no ground was gained.
- A front cell whose push back exceeds the hive's recovery there by more than `strike.margin` (0 since #251) is never struck; Lilith's heart always may be.
- Ground taken starts at full hold.
- `posts(state)` is the same for the same state, and between two consecutive steps with no ground changing hands, no cell's count of posted workers falls.
- A recorded 10-minute run at ×30 (development builds only, `?speed=30`) shows no dot jumping more than one cell between frames, and every struck cell notched from the first frame it is struck. The Playwright check in `npm run measure` asserts both.
