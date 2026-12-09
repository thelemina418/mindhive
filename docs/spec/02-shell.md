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

Redrawn by #307 to the direction the author chose on #306 (the living hive, `philosophy.md`'s Look): C's front walls for the contest, with B's comb-walled hive fill and quieter worker marks. The map is filled and textured; nothing on it glows or flashes. One channel carries one meaning (`DESIGN.md`, the Channel Rule).

- **Hue means side.** Warm is the hive's: honey (`hive`) for its walls and teeth, beeswax (`wax`) for its ground, brood-dark (`brood`) for its buildings, Heart and bees. Each shell is drawn in her own cold hue, with her own **sigil**, an original drawing (`src/ui/sigils.ts`); only one shell is on the map at a time. Every hued thing also differs in shape, and the Inspector names the side in words.
- **The hive's ground** is beeswax comb: each cell a soft-walled cell of wax, the ground showing in the seams between cells.
- **The shell's ground** is one unbroken mass in her hue, darker the deeper it lies, where she holds harder. Her sigil is cut large and faint through her ground, clipped to it, so the hive erases it as it takes the ground.
- **A deposit** is pitted: three pits for ×4, six for ×8, on either side's ground.
- **The Heart** is two brood-dark hex lines inside its comb. **Lilith's heart** carries her sigil in her hue, visible and marked from the first second; once taken, the sigil lies brood-dark on the wax.
- **A building** is a solid brood-dark silhouette at the cell's centre, one shape per kind (the comb three cells of honeycomb, the fort a keep with its gate, the spur a rowel, the nectary a drop). **A site** (ADR 0018) is the same silhouette in outline only. One function draws both (`Building` in `src/ui/mapArt.tsx`, taking the kind and whether it is a site).
- **Bees.** Each post's bees are counted like change: per caste, a mark for each hundred, ten and one, three to a row like dice pips, centred in the cell, or low in it under a building. A worker is a dot, a soldier a triangle pointing on, a nurse a diamond; a ten is larger than a one, and a hundred hollow round a core. All are brood-dark, the workers quieter than the soldiers and nurses. Every mark has a post from `posts(state)` and keeps its identity: when its post changes, it travels there along held ground at about one cell a second, by the shortest path through the hive. When coins change (ten ones become a ten), the new mark appears where a removed mark of its caste stood; a mark with no such place appears at the Heart and travels out. A mark never re-appears elsewhere, never jumps, and never travels over the shell's ground. At its post a mark drifts slightly; the drift is only decoration, seeded per mark.
- **The contest.** Every cell on the front, both sides of it, walls each edge where it meets the other side, in its side's colour, the wall as long as its hold (a whole edge at full hold). A struck shell cell shows how hard it is struck against how hard it recovers, from the first second it is struck, with one to three of the hive's teeth biting in across each of its walls from the hive's side:

  | Strike ÷ recovery | Teeth | Reads as |
  |---|---|---|
  | ≤ 1 | 1 | Held: it won't fall |
  | 1–3 | 2 | Falling slowly |
  | > 3 | 3 | Falling |

  A hive cell on the front shows the shell's push against its recovery the same way, with her teeth, in her darker hue.
- **Flourishes.** One short mark for each change on the map, under 600 ms and never looping: a cell changing side, its old ground receding from the edge it was taken across; a building raised, rising on its cell; a building lost, swelling and fading; her heart falling, a ring widening as her sigil sinks. With reduced motion each is an instant swap, and the marks don't drift.
- **The key.** There is no legend on the map. The Grimoire's plate "The map" draws every mark with its words.
- **The front's word.** The ledger reads the front as one word: `Advancing` (ground gained in the last 10 minutes), `Pushed back` (ground lost in the last 2 minutes and none gained), `Holding`, or `Stalled` (nothing changed hands for 10 minutes).

## Ledger and Inspector

The ledger shows, in this order: `Honey · 12 480 · +4.2/s`, `Bees · 61 · 40 workers · 21 soldiers`, and the front's word.

Clicking a cell fills the Inspector, at most five lines; on desktop, pointing at one previews it there until the pointer leaves the map (#302; DESIGN.md, The Pointing Rule). Examples:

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

#307 replaced the one `shell` token with a hue per shell (`src/ui/sigils.ts`), each held to the same floors against the ground, the gold and the honey, and added `wax` and `brood` for the hive's comb and its dark (`DESIGN.md`).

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
- A recorded 10-minute run at ×30 (development builds only, `?speed=30`) shows no bee mark jumping more than one cell between frames, and every struck cell bitten by the hive's teeth from the first frame it is struck. The Playwright check in `npm run measure` asserts both.
