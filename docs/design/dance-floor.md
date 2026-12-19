# The dance floor

What the game looks like once [ADR 0024](../adr/0024-the-look-is-the-dance-floor.md) is built. It is the reference for the redraw's tickets, and is folded into `DESIGN.md` and `philosophy.md` when the redraw is done. `GLOSSARY.md` binds every name here.

Two drawings go with it. Open them in a browser; neither is code to copy.

- [`dance-floor/marks.html`](dance-floor/marks.html): every mark the map draws, on the light sheet. Add `#dark` to the address for the dark sheet.
- [`dance-floor/hive-screen.html`](dance-floor/hive-screen.html): the hive screen on Propylaia in tending, at 1440×900. It shows the arrangement and the manner. Its numbers are placeholders.

## The sheet

The game is a research diagram of a hive: a plain matte sheet, dark ink rules, paint for bees, ruled arcs for readings, dotted paths for whatever travels, a loose pencil ring for whatever is pointed at.

| Role | Light sheet | Dark sheet |
|---|---|---|
| Ground | `#f4efe2` | `#1c1a16` |
| Ink (text, rules) | `#22201c` | `#efe8d6` |
| Soft ink (captions, effects) | `#5e584c` | `#a69e8c` |
| Honey (the hive's cells, "this one is on") | `#e8a316` | `#e8a316` |
| Paint (bees, the Heart) | `#d9542b` | `#e0603a` |
| Her ground, by depth | `#5b6fd6` to `#344196` | `#6f82e6` to `#4757bf` |
| Her heart | `#1a1f52` | `#3643a6` |
| Marks on honey | `#22201c` | `#22201c` |
| Marks on her ground | `#f4efe2` | `#f4efe2` |

These are where the first ticket started. #366 made them exact, gave each shell her own cold hue, and holds every pair of text and ground to WCAG AA on both sheets (`src/ui/sheet.test.ts`). Every row stands as written but her ground and her heart:

- **Her ground is one hue on both sheets**, Propylaia's `#5063ca`. The marks on it (`#f4efe2`) need 4.5:1, which the table's `#5b6fd6` and `#6f82e6` miss; one colour dark enough for that still stands 3:1 off the dark sheet. Each shell's hue is in `src/ui/sigils.ts` and `DESIGN.md`'s tokens.
- **It darkens with depth by sinking toward black**: by 34% at her deepest on the light sheet (`#354185`) and 14% on the dark (`#4555ae`), so her deepest ground still stands off the dark sheet. **Her heart** sinks 62% (`#1e264d`) and 26% (`#3b4995`).

- **Light is the default.** The sheet follows the system's setting unless the player picks light or dark in the Almanac's settings. The choice is kept with the others there.
- **Hue means side.** Honey and paint are the hive's. A shell's cold hue is hers. Nothing else on screen takes a hue, except that honey also fills the one control that is on.
- **One face**: Jost, self-hosted, with tabular lining figures. Planet symbols keep their symbol face. Captions are small spaced capitals in soft ink; ledger figures are large.
- **Controls** have a 1.5 px ink outline and a 3 px corner. Unavailable is soft ink with a faint outline; available is ink; pointed at is a pencil ring; on is filled with ink, or with honey for the session's control. Focus by keyboard shows a ring that is never the pencil ring.
- **Rules divide, boxes don't.** Groups are separated by a ruled line and a caption. The one boxed region is the Inspector.

## The map

Nothing is written over a cell except a number. Four numbers are drawn, and no others:

| Number | Where | When |
|---|---|---|
| Warmth | On the hive's cells of the front | Always |
| Time left | In a struck cell | Only while it is falling |
| Soldiers striking / how many may | On an edge | Only when the edge is not full |
| Time to her next husk | In her heart | When she sends husks |

Every other reading is a mark. `marks.html` draws each.

| Reading | Mark |
|---|---|
| The hive's cell | Flat honey, paler as warmth falls |
| The Heart | The one painted cell: a ring and a dot |
| A cell's level | One to three pips at the foot of the cell |
| A wall | One side of the hexagon inked thick, counted clockwise from the top. Six walls ink every side |
| A wall the cell could hold | That side dotted |
| A scaffold being filled | That side thin, with the wax laid so far inked along it |
| A cell that would not stand the next husk | Her bite: a notch in her hue on the cell's side |
| A husk | A dart in her hue on a dotted path, and a ring in her hue round the cell it is going to |
| Her alarm | Ticks round her sigil, the steps reached inked |
| Her ground | Her hue, darker with depth |
| A deposit | One, two or three small hexagons for ×1, ×4, ×8 |
| Stout | A solid block in the centre |
| Close | Two brackets: a narrow gate |
| Mending | A cross in a dotted ring |
| A site | The building's mark in dashed outline |
| A struck cell | Two arcs that follow the hexagon. Inner: strike, with a tick where her recovery stands; past the tick the cell is falling. Outer: the hold left |
| A bee | Paint with an ink outline. Worker a dot, builder a diamond, soldier a dart pointing where it strikes, nurse a square. Small for one, large for ten, ringed for a hundred |
| A champion | A star, each drawn singly |
| Soldiers that harry | Hollow darts across the edge |
| The rally marker | The waggle dance: a dotted figure of eight with a zigzag through it |
| A building | One ink mark per kind, with one to three bars under it for its level |
| Pointed at | A loose pencil ring |
| Selected | A full ink outline |

- **A mark keeps one size and one place** through tending, focus and a breather.
- **Motion** keeps the three layers of `philosophy.md`. Nothing idles. An arc grows or shrinks along the hexagon. A pencil ring is drawn on in under 200 ms. A cell taken gets one short waggle, under 600 ms. With reduced motion each is an instant swap.
- **Every mark reads on both sheets.** A wall on the dark sheet must not sink into the ground beside the cell.

#367 drew the map. Where the table left room, the map now has it so:

- **Every cell keeps the same places.** Drops at its head, its own mark in the middle (a building, an elite, a site, the rally marker), its number below the middle, pips at its foot, walls on its sides. Bees stand in the middle, or to the right of a mark that is there.
- **Plain ground carries no drop.** Two for ×4, three for ×8; the single drop is the key's alone.
- **The hive's honey pales toward the pale of the marks on her ground**, the same on both sheets, so a cool cell is light on the dark sheet too.
- **Walls are inked inside the honey**, a band of it left outside them. Her bite is cut into a side that faces her.
- **An edge's count is written only where soldiers strike across it and fewer than may.** An edge nothing strikes across carries none.
- **The strike's arc is measured against the most the cell's edges can carry**, so its tick stands at her recovery's share of that. An arc starts at the top corner and runs clockwise. A cell short of its hold that nothing strikes draws the hold's arc alone.
- **What lies across both sides is cased in the sheet's ground**: the selected cell's outline, the pencil ring, an edge's disc, a husk's ring. The cells the Inspector's cell acts on take a lighter pencil ring with no tail.
- **A cell taken by either side waggles.** A mark at its post stands still.

## The hive screen

`hive-screen.html` draws it. From 1280×800 up, an ordinary tending needs no scrolling.

- **Top strip**: the screens; honey with its rate; the bee count; the Goal; the session's control, over the panel's column. Nothing else.
- **The map** fills the left. It does not move or change size between tending, focus and a breather.
- **The Inspector** is one fixed block with the map, in a corner the formation leaves empty. It covers no cell and is never a tooltip. It keeps its size whatever it shows.
- **The tending panel** is the right column, in four groups in this order:
  1. **Bees**: the caste mix and the soldiers' share.
  2. **Front**: push, the rally marker, champions, and the walls to keep once she sends husks.
  3. **Build**: the allowance, the building kinds, the order builders build up in.
  4. **Strength**.
- **The panel and the map point at each other.** Pointing at or focusing a row rings its cells on the map: the Builders row rings the cells being built up, a building kind rings where it stands, Push rings the cells it ranks first. Selecting a cell rings the rows that act on it.
- **A building is placed from either side**: pick the kind and then the cell, or pick the cell and then the kind.
- **During focus** the panel's space gives the session's clock and what has been taken, built and lost. A ruled line along the map's foot fills over the session's length.

#368 built the strip, the Inspector and the panel. Where it differs from the drawing:

- **The screens close the strip's left part**, after the Goal. They are disclosed after the first session, and their arrival may move no fixed slot.
- **The Inspector's corner is a band under the map**, which the map's box stops short of, since a formation may fill its box and the map pans. `Fit` and the planet row share the band's right.
- **Royal jelly stands beside Swarm** at the panel's foot, and the front's word beside the Front group's caption.

#370 built the focus view. Where the drawing left room:

- **The session view takes the panel's box** in focus and a breather: the clock, large, under a word for what it counts (`Time left`, `Elapsed`, `Overrun`, `Paused`); the habit and the plan; then three groups of readouts, **Taken**, **Built** and **Lost**, every row there from the first second; then the orders as one line of words. It holds no control.
- **The session's line is a row between the map and the band at its foot**, in every mode: its name, the ruled line with a tick each step of its length, and its length. It is empty in tending, fills in focus and a breather, stays full in overrun with `overrun` for its length, and has nothing to fill in an untimed session.
- **The clock that pauses and `End` stay on the strip.**
- **The reports are set as the panel sets a row**: the name at the left, the numbers at the right, under a header in the ledger's large figures.

#369 made the panel and the map point at each other. Where the points above left room:

- **A row's cells take the full pencil ring with no tail**, as the row takes a loop with none: the two ends of one mark. The cell the mouse is on keeps its ring with the tail, and the cells the Inspector's cell acts on their lighter one.
- **A row is ringed only while a cell is too**: with a cell selected, the rows that act on it; pointed at, when it acts on some cell. A row with no cells rings nothing.
- **Each row's cells**: Soldiers the cells of hers struck now; Workers where they stand, the Heart with those waiting; Nurses the nurseries; Builders the cells being built up; Champions where they stand; Push the first three cells of its order, and each push word the three it would rank first; the rally row the marker; the walls kept the hive's cells of the front; a building kind where it stands and its sites; a building in the build-up order its own cell.
- **The map is walked by keyboard.** It is one stop in the tab order, the arrows move from cell to cell, and Enter or Space does what a click does. Focus on a cell previews it as pointing does, and draws the focus ring: a heavy straight outline set off from the cell, outside the selected outline, never the pencil's.
- **The cell first**: with a cell selected that would take a kind, that kind's button in the Build group reads `here` before its points and places it there; the Inspector has `Place` and a button for each kind the cell would take. With a kind armed the kinds keep to the kind first.

## The other screens

The Almanac, the Grimoire, the Bivouac, the opening, Hekate's lines and the reports take the sheet: its ground, ink, face and controls. Their arrangement changes only where the old one depended on the engraved look. The Grimoire explains each of the map's marks once, on the page for the thing it marks.

#371 composed them. Where the paragraph left room:

- **The Grimoire's index is a column of its own**, scrolling by itself, its entries in groups under a rule and a caption: The hive, Buildings, Strength, Push back, Shells, The ladder, Focus. A group with no entry yet is not drawn.
- **An entry is its title, its words and its marks**: the marks under the caption `On the map`, each a drawing through the map's own function with one line, `name · what is drawn`. From 80rem the marks stand beside the words.
- **Each mark of the table above is on one page**: the Heart on Heart; a cell's level on Cell; warmth on Warmth; the count of one, ten and a hundred on Bee; the worker, builder and soldier on Caste, the nurse on Nurse, the champion on Champion; soldiers that harry on Harry; the rally marker on its own; a struck cell, the time left and an edge's count on Front; a deposit on Deposit; each building on its kind's page, at every level it has; a site on Site; walls, a wall a cell could hold and a scaffold on Wax; a husk, her bite, her alarm and the time to her next husk on Husk; her ground, her heart and her heart taken on Shell; the elites on Elite; each named shell's sigil on her own page. The plate "The map" keeps the two grounds, pointed at and selected, and says which numbers are written.
- **A page is listed once its thing is disclosed**, so its marks are explained no sooner. Cell, Warmth, Elite and Harry are entries #371 added for the marks that had no page.
- **The Almanac** leads with its three totals as ledger figures; the counts and each planet's time follow under a rule, a planet's symbol in ink at the body's size. The day's strip fits the column.
- **The Bivouac's panel** leads with the royal jelly as a ledger figure, then each group under a rule and a caption. A row is its name and number over its effect, its button at the right. An unopened shell's sigil is soft ink in a dashed outline of her hue.
- **The Opening** reads down one edge: the Heart as the map draws it, the name, the words, `Begin`.
- **Hekate's lines and the reports** keep their arrangement: the lines in the Inspector's block, the reports as #370 has them.

## Bounds

- Desktop from 1280×800. On a phone nothing may break.
- No faces, mascots or scenery.
- No tooltips. Colour is never the only signal. Every action is reachable by keyboard.
