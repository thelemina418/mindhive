---
# The full design file. DESIGN.md wins: it is the source of truth, and this frontmatter is a copy of its frontmatter (src/ui/design-files.test.ts checks they agree).
name: Mindhive
description: The dance floor, a research diagram of a hive on a plain matte sheet, light or dark. Dark ink, honey and paint for the hive, each shell her own cold hue, and one sans serif for every word.
colors:
  ground: "#f4efe2"
  ground-dark: "#1c1a16"
  ink: "#22201c"
  ink-dark: "#efe8d6"
  soft: "#5e584c"
  soft-dark: "#a69e8c"
  honey: "#e8a316"
  paint: "#d9542b"
  paint-dark: "#e0603a"
  on-honey: "#22201c"
  on-her: "#f4efe2"
  shell-propylaia: "#5063ca"
  shell-lilith: "#a74696"
  shell-gamaliel: "#1a6fb2"
  shell-samael: "#047970"
  shell-aarab-zaraq: "#257a4b"
  shell-thagirion: "#616c80"
  shell-golachab: "#8954b2"
  shell-ghagsheblah: "#6e56d7"
  shell-choronzon: "#037687"
  shell-satariel: "#437186"
  shell-ghagiel: "#864bd3"
  shell-thaumiel: "#4a7274"
  shell-numbered: "#706783"
typography:
  body:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.35
    fontFeature: "tnum, lnum"
  readout:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    fontFeature: "tnum, lnum"
  label:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    letterSpacing: "0.14em"
  control:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
  title:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.2
  figure:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "2.375rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum, lnum"
  clock:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1
    fontFeature: "tnum, lnum"
  clock-large:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "4.5rem"
    fontWeight: 500
    lineHeight: 1
    fontFeature: "tnum, lnum"
  symbol:
    fontFamily: "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Jost', sans-serif"
  save-text:
    fontFamily: "monospace"
rounded:
  none: "0"
  control: "3px"
spacing:
  hairline: "0.15rem"
  xs: "0.2rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "2rem"
components:
  inspector:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.readout}"
    rounded: "{rounded.control}"
    padding: "0.375rem 0.875rem 0.375rem 1.375rem"
    height: "8rem"
    width: "32rem"
  button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.75rem"
  button-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.75rem"
  button-unavailable:
    backgroundColor: "transparent"
    textColor: "{colors.soft}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.75rem"
  session-control:
    backgroundColor: "{colors.honey}"
    textColor: "{colors.on-honey}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.75rem"
  screen-tab:
    backgroundColor: "transparent"
    textColor: "{colors.soft}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 0.625rem"
    height: "4.25rem"
  screen-tab-on:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 0.625rem"
    height: "4.25rem"
  building-kind:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.readout}"
    rounded: "{rounded.control}"
    padding: "0 0.5rem"
  building-kind-armed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.readout}"
    rounded: "{rounded.control}"
    padding: "0 0.5rem"
  session-clock:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.clock}"
    rounded: "{rounded.none}"
    padding: "0 0.25rem"
    height: "2.75rem"
  form-field:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.5rem"
    height: "2rem"
  dialog:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "1rem"
  save-field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.save-text}"
    rounded: "{rounded.control}"
    width: "40rem"
---

# Design System: Mindhive

Written from the game as built at the end of the redraw (#365, tickets #366 to #372), on [ADR 0024](../docs/adr/0024-the-look-is-the-dance-floor.md). `GLOSSARY.md` binds every name here; `docs/design/philosophy.md` binds the words and the disclosure.

## Overview

**Creative North Star: "The Dance Floor"**

The game is drawn the way bee researchers drew a hive: a plain matte sheet, dark ink rules, every bee a dot of paint, every reading a ruled line or a ring, a dotted path for whatever travels, a loose pencil ring for whatever is pointed at. It is a diagram of a hive at work, and it is read as one. The sheet is pale paper with dark ink; the player may turn it to a dark sheet, and every mark is drawn to read on both.

Colour names a side and nothing else. Honey and paint are the hive's. Each shell has her own cold hue and her own sigil, an original drawing for the game. Nothing else on screen takes a hue, except that honey fills the one control that is on for the session. One sans serif sets every word. Planets are known by symbol.

The map is read at a glance during a focus session, so it writes almost nothing: four numbers, and every other reading a mark with its own shape. Nothing on it idles. The play is in the paint, the pencil rings and one short waggle when a cell is taken. Playful stops short of characters: no faces, no mascots, no scenery.

Copy is dry readout, `name · number · effect`. The mystical voice lives in names and symbols (☉ ☽ ☿ ♀, Lilith) and never in sentences. Nothing is explained on hover: pointing previews in the fixed Inspector, and the Grimoire explains each mark once, on the page of the thing it marks.

**Key Characteristics:**
- One sheet, light by default, dark by choice; the same drawing on both.
- Hue means side: honey and paint for the hive, one cold hue for the shell on the map.
- Every reading on the map is a mark with its own shape; four numbers are written and no others.
- Rules divide and captions name; the one boxed region is the Inspector.
- A control's state differs by more than colour: outline, fill, ring.
- Nothing shifts, nothing idles, and nothing floats over the map.

### The sheet

- **Light is the default**, chosen from where the game is played: a side window in a lit room through a working day. The sheet follows the system's setting (`color-scheme: light dark`) unless the player picks `system`, `light` or `dark` in the Almanac's settings, which sets `data-sheet` on the root (`src/ui/sheet.ts`). The choice is saved with the others.
- **Every colour is a token** on `:root` in `src/ui/style.css`, each written once as `light-dark(light, dark)` where the sheets differ. No stylesheet names a colour outside the tokens (`src/ui/sheet.test.ts`).
- **The browser must know `light-dark()` and `color-mix()`**: Chrome and Edge 123, Firefox 120, Safari 17.5, all from 2024 or earlier. The map's inline fills use `light-dark()` too (`src/ui/sigils.ts`), so there is no older-browser path. This is the one place the supported browsers are stated.

## Colors

Two neutrals, two warm colours for the hive, one cold hue for whichever shell is on the map. The frontmatter holds each value; a token that differs on the dark sheet is recorded again as `<name>-dark`.

### Primary

- **Honey** (`honey`): the hive's cells, paler as warmth falls; the bar under the screen that is open; the fill of the session's control (`Begin focus`, `End`, `Return early`, `Take flight`, `Begin`); text selection. The same on both sheets.
- **Paint** (`paint`, `paint-dark`): the bees, the Heart (the one painted cell), a caste's mark beside its row in the panel, a slider's dot. A step lighter on the dark sheet.

### Secondary

- **Her hue** (`shell-<id>`): the ground of the shell on the map, her sigil, her husks, her bite, the band down the Inspector's edge when it reads a cell of hers, her cell in the bivouac's Tree. One colour a shell, the same on both sheets (`src/ui/sigils.ts`). Only one shell is ever on the map, so a hue a shell still means side.

### Neutral

- **Ground** (`ground`, `ground-dark`): the sheet. Also what cases a mark that lies across both sides.
- **Ink** (`ink`, `ink-dark`): text, rules, outlines, building marks, walls, the fill of a control that is on.
- **Soft ink** (`soft`, `soft-dark`): captions, effects, what is unavailable.
- **On honey** (`on-honey`) and **on her** (`on-her`): the colour of a mark drawn on the hive's honey and on her ground. The same on both sheets, since the honey and her hue are.
- **The ink thinned**, never a second ink: a ruled line between groups is ink at 22% (`--rule`), an unavailable control's outline ink at 45% (`--faint`), the pencil ring ink at 85% (`--pencil`).

### Named Rules

**The Side Rule.** Hue means side and nothing else. Warm is the hive's: honey and paint. A cold hue is the shell's, hers alone. Hue is never used for state, emphasis or warning, and the only warm thing off the map and the panel's caste marks is the honey on the session's control and under the open screen. Hue is never the only signal: every hued thing also differs in shape or mark, and the Inspector names the side in words (`Ground · Lilith’s · depth 5`).

**The Both Sheets Rule.** Every mark reads on the light sheet and on the dark. Text on the sheet, on honey and on her ground at every depth meets WCAG AA (4.5:1); paint stands 3:1 off the sheet, and ink 3:1 off paint and off honey; every shell's hue stands 3:1 off both sheets (`src/ui/sheet.test.ts`). By CIEDE2000 every shell's hue is at least 30 from honey and from paint and at least 20 from the sheet and the ink, on both sheets (`src/ui/side-hues.test.ts`). What lies across both sides (the selected cell's outline, a pencil ring, an edge's count, a husk's ring, the focus ring) is cased in the sheet's ground so it reads over either.

**Her ground.** Her hue darkens with depth by sinking toward black: by 34% at her deepest on the light sheet and 14% on the dark, so her deepest ground still stands off the dark sheet. Her heart sinks 62% and 26%. The hive's honey pales with falling warmth toward the pale of the marks on her ground (from all honey at warmth 1 to 40% honey at 0), the same on both sheets, so a cool cell never sinks into the dark one.

## Typography

**Text face:** Jost, self-hosted (`src/ui/fonts/Jost-subset.woff2`, SIL OFL), weights 400 to 600, with `'Century Gothic', sans-serif` behind it.
**Symbol faces:** Noto Sans Symbols and Noto Sans Symbols 2, self-hosted subsets, listed first in the stack. Their ranges hold only the planet and alchemical symbols and the arrows, so every word falls through to Jost.
**Save text:** the browser's monospace, for the export and import blob only.

**Character:** a geometric sans with lining tabular figures, set plainly. Size and weight carry the hierarchy; nothing is italic (none is bundled, and emphasis is weight).

### Hierarchy

- **Ledger figure** (500, `clamp(1.75rem, 2.5vw, 2.375rem)`, line-height 1, tracking −0.01em): honey and bees on the top strip; the Almanac's three totals; the royal jelly leading the bivouac's panel; a report's header.
- **Clock** (500, 1.875rem on the strip; `clamp(3.25rem, 5.4vw, 4.5rem)` in the session view).
- **Title** (500, 1.5rem, line-height 1.2, balanced): a Grimoire page's title, a dialog's. The Opening's name is `clamp(2.25rem, 5vw, 3rem)`.
- **Body** (400, 0.9375rem, line-height 1.35): instructions, the Grimoire's words (measure held to about 34rem), control labels at 500.
- **Readout** (400, 0.875rem; its number 600, its effect 0.8125rem in soft ink): every `name · number · effect` row in the panel, the Inspector and the reports.
- **Caption** (500, 0.6875rem, tracking 0.14em, capitals, soft ink): a group's name, a ledger slot's name, a table's column heads.
- **On the map** (600, 2.75 map units; an edge's count 2.5, the time to her next husk 2.3): the four numbers.

### Named Rules

**The One Face Rule.** One text family at three weights: 400 for words, 500 for names and controls, 600 for the number that matters and for what is on. No second text face, no italic, no small caps.

**The Tabular Rule.** Every figure is lining and tabular (`font-variant-numeric: tabular-nums lining-nums`, set on the body), so a count ticks without its line moving.

## Layout

The hive screen is one frame (`src/ui/frame.css`, `layout.css`). From 768×600 it never scrolls; from 1280×800 an ordinary tending needs no scrolling inside the panel either.

- **The top strip** (4.25rem, over the sheet's heavy 2px ink rule) holds four things and the screens: honey with its rate and the bee count as ledger figures, each in a slot as wide as its number's longest run; the Goal, on two lines at most; the screens (`Hive`, `Almanac`, `Grimoire`), which close the strip's left part so their arrival after the first session moves no slot; and at the right, over the panel's column, the session's control. Under 1152px the Goal and the screens take a second line inside the strip.
- **The map** takes everything at the left. It opens fitted to the shell's whole ground, her heart in view; the wheel or a pinch zooms, a drag pans, `Fit` glides back over 200 ms. It does not move or change size between tending, focus and a breather.
- **The session's line** is a row between the map and its foot in every mode: its name, a ruled line with a tick each step of its length, and its length. Empty in tending, it fills through focus and a breather, stays full in overrun, and has nothing to fill in an untimed session.
- **The map's foot** is a band the map's box stops short of: the Inspector's block at its left (32rem by 8rem), `Fit` and the planet row at its right. The Inspector covers no cell.
- **The column** at the right (`clamp(20rem, 30vw, 25rem)`), set off by a 2px ink rule, holds the tending panel in four groups in this order: **Bees**, **Front**, **Build**, **Strength**, then royal jelly beside `Swarm`. Each group sits under a ruled line and a caption. A row is one line: name at the left, numbers at the right, control last. The row's height follows the window's (`clamp(1.3125rem, (100dvh − 11rem) / 30, 1.875rem)`), so a full panel on Lilith with five buildings in the build-up order fits 1280×800; a sixth scrolls the panel.
- **In focus and a breather** the session view takes the panel's box: the clock, large, under a word for what it counts (`Time left`, `Elapsed`, `Overrun`, `Paused`); the habit and the plan; three groups of readouts, **Gained** (cells taken, honey made, bees hatched), **Built** and **Lost**, every row there from the first second; then the orders as one line of words. It holds no control. The clock that pauses and `End` stay on the strip.
- **The bivouac** keeps the frame: the chosen shell's ground drawn faint at the left, its panel in the column.
- **The Almanac and the Grimoire** take the whole sheet under the strip. The Grimoire's index is a column of its own (15rem), scrolling by itself; from 80rem a page's marks stand beside its words.
- **A phone** (under 768px wide, or under 600px tall): one column, the page scrolling. The session's control first, then the ledger, the Goal and the screens; the map in the formation's own aspect; the Inspector under it at 11rem; then the panel at a finger's row height (2.5rem). Nothing overflows. A dedicated phone pass is not done.

### Named Rules

**The No-Shift Rule.** Nothing on the hive screen changes size or position when a number, a mode or a selection changes, or a group is disclosed: fixed slots, never rows that come and go. The strip is one height in every mode; each ledger slot keeps its width (empty in the bivouac); the session's control is one box whatever it holds; the Inspector is always there at one size, blank with nothing selected; a group disclosed takes its place at its turn in the order and never above one already shown; a report owed is a modal over the whole screen and pushes nothing. `npm run measure -- --layout` guards it.

**The Ruled Line Rule.** Rules divide; boxes don't. Groups are separated by a ruled line and a caption. The one boxed region on the sheet is the Inspector, and a dialog is the sheet again in the ink outline.

## Elevation & Depth

There is none. The sheet is flat: no shadow, no gradient, no glow, no blur, no surface behind a group. What stands in front of the sheet (the Begin focus dialog, a report) is the sheet's ground again inside the 1.5px ink outline; a report's scrim is the ground at 78%. Order is given by rules, captions, weight and size.

## Shapes

- **The hexagon** is the map's: pointy-top cells, the sheet showing as a thin seam between them.
- **Controls** have a 1.5px ink outline and a 3px corner. Segments of one choice share their rules.
- **The pencil ring** is the one loose shape: an ellipse a little off level, its end running past its start.
- **Marks** are drawn in line and flat fill, each with its own silhouette. Outlines are ink; nothing is modelled.

## Components

### The map

The key is the Grimoire: each mark is drawn once, through the map's own functions, on the page of the thing it marks (`src/ui/GrimoireMarks.tsx`). There is no legend on the map.

| Reading | Mark |
|---|---|
| The hive's cell | Flat honey, paler as warmth falls |
| The Heart | The one painted cell: a ring and a dot |
| A cell's level | One to three pips at the foot of the cell |
| A wall | One side of the hexagon inked thick, inside the honey, counted clockwise from the top. Six walls ink every side |
| A wall the cell could hold | That side dotted |
| A scaffold being filled | That side thin, with the wax laid so far inked along it |
| A cell that would not stand the next husk | Her bite: a notch in her hue cut into a side that faces her |
| A husk | A dart in her hue on a dotted path, and a ring in her hue round the cell it flies at |
| Her alarm | Ticks round her sigil in her heart, the steps reached inked heavy |
| Her ground | Her hue, darker with depth; her heart her darkest, her sigil on it |
| Her heart, taken | Her sigil in ink on the hive's honey |
| A deposit | Two small hexagons at the head of the cell for ×4, three for ×8. Plain ground carries none |
| Stout | A solid block in the middle |
| Close | Two brackets: a narrow gate |
| Mending | A cross in a dotted ring |
| A site | The building's mark in dashed outline |
| A struck cell | Two lines that follow the hexagon. Inner: the strike, with a tick where her recovery stands; past the tick the cell is falling. Outer: the hold left |
| A bee | Paint with an ink outline. Worker a dot, builder a diamond, soldier a dart pointing where it strikes, nurse a square. Small for one, large for ten, ringed for a hundred |
| A champion | A star, each drawn singly |
| Soldiers that harry | Hollow darts across the edge, on her side of it |
| The rally marker | The waggle dance: a dotted figure of eight with a zigzag through it |
| A building | One ink mark a kind (nursery a cradle, lodge a peaked house, armoury a barred sting, comb three cells, chandlery a candle, nectary a drop), with one to three bars under it for its level |
| Pointed at | A loose pencil ring |
| Selected | A full ink outline, cased in the sheet's ground |
| Focused by keyboard | A heavy straight outline set off from the cell, outside the selected one |

**The Four Numbers Rule.** Nothing is written over a cell but a number, and four numbers are drawn and no others: warmth, on the hive's cells of the front; the time left, in a struck cell, only while it is falling; soldiers striking against how many may, on a disc of the sheet across an edge, only where soldiers strike across it and fewer than may; the time to her next husk, at the foot of her heart, when she sends husks. `src/ui/map-numbers.test.tsx` guards it.

**The Channel Rule.** One reading, one mark, one place. Every cell keeps the same places: drops at its head, its own mark in the middle (a building, a site, an elite, a heart, the rally marker), its number below the middle, pips at its foot, walls on its sides. Bees stand in the middle, or to the right of a mark that is there. A cell's level is pips and a building's level is bars, so neither is taken for the walls on a cell's sides. A mark keeps one size and one place through tending, focus and a breather.

**The Contest Rule.** A wall is wax, and the hive's: on each of its cells of the front, one side inked thick for each full wall, a scaffold thin with its wax inked along it, a wall it could hold dotted. A cell that would not stand her next husk carries her bite. A cell of hers the hive strikes carries two lines along its hexagon, each starting at the top corner and running clockwise: the outer is the hold left, the inner the strike measured against the most the cell's edges can carry, with a tick at her recovery's share of that. Past the tick the cell is falling, and only then is the time left written in it. A cell short of its hold that nothing strikes draws the outer line alone. Nothing strikes the hive's ground across an edge: her husks do. The mark for a cell struck short of the tick (`Struck, holding`) is drawn and explained, though no play reached it in the review (#372); whether it can occur is a rule of play, left as it is.

**The Tier Rule.** Bees are counted like change: a mark for each hundred, ten and one of a caste at a post, three to a row like dice pips where the cell has room; a champion each singly. In the middle of a cell the castes' blocks stand side by side in one order (soldiers, champions, workers, builders, nurses), or in two bands when that fits larger: the castes that fight above, the rest below. Beside a mark in the middle, one block under another. A stack too large for its room is drawn smaller, every mark of it by the same amount, so no mark covers another; one that would fall under half size leaves out its small change, each caste's ones and then its tens (`stack` in `src/ui/marks.ts`). The Inspector and the panel give the exact counts. Over the Heart a bee is honey, since paint on paint would read hollow, which is how a soldier that harries is drawn. A mark keeps its identity: it travels to a new post along held ground at about a cell a second and never jumps.

**The Pointing Rule.** Pointing at a cell with a mouse draws a pencil ring round it, previews it in the Inspector, and draws a lighter ring with no tail round each cell it acts on. A click selects it: a full ink outline, held until another is chosen. A touch selects and never points. The panel and the map point at each other: pointing at or focusing a row rings its cells on the map with the full ring and no tail, and selecting a cell rings the rows that act on it. By keyboard the map is one stop in the tab order; the arrows walk its cells, Enter or Space does what a click does, focus previews as pointing does and draws the focus ring, never the pencil's, and a cell focused off the edge of a zoomed-in map is panned into view. A building is placed from either side: the kind and then the cell, or the cell and then the kind (`here` on the kind's button, `Place` in the Inspector). No tooltip, no floating card, no legend.

**The Motion Rule.** Three layers and nothing else, and nothing idles. *Simulation*: bee marks travel between posts and stand still at them. *Flourish*: one short mark for a change on the map, under 600 ms and never looping: a cell taken, by either side, waggles once (520 ms); a building rises (480 ms) or is lost (540 ms); her heart falls, a ring widening (560 ms) as her sigil sinks (540 ms). *Response*: a struck cell's line grows or shrinks along the hexagon (400 ms); a pencil ring is drawn on (180 ms on the map, 160 ms round a control or a row); `Fit` glides (200 ms). Things arrive easing out; only what sinks or is lost eases in. No shimmer, breathing, glow or flash. Under reduced motion each is an instant swap.

### Controls

**The State Rule.** A control's state differs from every other by more than colour.

| State | Drawn |
|---|---|
| Unavailable | Soft ink, a dashed outline in thinned ink |
| Available | Ink, the solid 1.5px outline |
| Pointed at | A pencil ring drawn round it, loose and a little off level; it takes no room |
| Pressed | The outline a step heavier, inside the control |
| On | Filled with ink, its words in the sheet's ground and a step heavier (600) |
| On and waiting | Filled with soft ink inside the dashed outline (the chosen push during focus) |
| The session's control | Filled with honey, its words in ink: the one honey fill |
| Focus by keyboard | A heavy straight ink ring (2.5px, 2px off the control), never the pencil ring |

- **Buttons**: transparent, ink outline, 3px corner, padding 0.2rem 0.75rem; in the panel a row's controls are one small size (`--control`, 2px under the row).
- **A segmented choice** (push, length, sheet): buttons sharing their rules, the one on filled.
- **The tick box**: a 1rem outlined square; on, it is filled with ink and the tick is cut out of it.
- **Fields**: the sheet behind, the ink outline, 3px corner, 2rem tall; a select's arrow is drawn, a number has no spinner; pointed at, the pencil's line set 4px off. The caret is ink and the selection honey.
- **The slider**: a ruled ink line with one dot of paint in an ink outline, as a bee is drawn.
- **The screens**: words on the strip in soft ink; the one open in ink, a step heavier, over a 6px bar of honey along the strip's foot. Pointed at, the pencil ring keeps to the word, inside its own tab.
- **A disclosure's summary**: its label with a drawn line chevron, turning down when open.

### The Inspector

One block, 32rem by 8rem, in the ink outline with a 3px corner: the only box on the sheet. A band down its left edge is the cell's side (honey for the hive's, paint for the Heart, her hue for hers), and the heading names the side in words. The heading leads with what the cell is and holds what may be done there at its right (`Rally here`, `Move`, `Take down`); under it, label and value rows, two short rows to a line; then, on a cell that would take a building, `Place` and a button a kind. It holds a heading and four lines, or three and the line of kinds. Blank with nothing selected, its outline thinned. Hekate's lines are shown in it while it is blank.

### The tending panel

Rows of `name · number · effect` under four captions. A caste's row carries its map mark in paint. A line that belongs to the row over it (what a caste is hatched to, a tick box) is set in under that row's name in soft ink. Building kinds are buttons two to a line, name at the left and points at the right, filled while armed. A row ringed is drawn with the pencil's loop.

### The session's control

One box at the strip's right in every mode. In tending: a banked breather at its left (`Take breather`), `Begin focus` in honey with the plan under its name, and a button that opens the plan. In focus: the clock, which is the pause control, over the habit and plan, and `End`. In a breather: the clock and `Return early`. In the bivouac: `Take flight`. The Begin focus dialog drops from it: habit, length as a segmented choice, `Close` and `Begin`.

### Reports

The honesty report and the return report are a modal card (at most 29rem) centred on a scrim of the sheet. The return report is set as the panel sets a row, name at the left and numbers at the right, under a header in the ledger's figure.

### The other screens

- **The Almanac** leads with its three totals as ledger figures; the counts and each planet's time follow under a rule, a planet's symbol in ink. The 30 days are thin ink bars, the day's strip a ruled line with each session a block in its planet's line pattern (never a hue), with a key under it. History is a ruled table.
- **The Grimoire**: the index in groups under a rule and a caption (The hive, Buildings, Strength, Push back, Shells, The ladder, Focus), a quiet dot before an entry not yet read. A page is its title, its words and, under `On the map`, its marks: each drawn 5.5rem tall with one line, `name · what is drawn`.
- **The bivouac's panel** leads with the royal jelly as a ledger figure, then the Tree of shells: each shell her sigil in a small cell on her sphere's place, the paths thin ink lines, an unopened shell soft ink in a dashed outline of her hue, the chosen one filled with ink. Under it each group under a rule and a caption; a row is its name and number over its effect, its button at the right.
- **The Opening** reads down one edge: the Heart as the map draws it, the name, the words, `Begin`.

## Do's and Don'ts

### Do:

- **Do** draw a new element in ink on the sheet first, under a rule and a caption, and ask whether it needs anything more.
- **Do** give every new reading on the map its own mark with its own shape, one place in the cell (The Channel Rule), and a figure on its Grimoire page.
- **Do** check every mark on both sheets, at 1280×800, at the size the map draws it.
- **Do** express a control's state with The State Rule.
- **Do** say the side in words wherever it is named.
- **Do** set every changing number in the `name · number · effect` shape, in a slot as wide as its longest run.
- **Do** keep every action reachable by keyboard, and every motion an instant swap under reduced motion.

### Don't:

- **Don't** use hue for state, emphasis, warning or decoration, or give anything but the hive and the shell a hue.
- **Don't** write a word on the map, or a fifth number.
- **Don't** add a shadow, a gradient, a glow, a blur or a surface behind a group.
- **Don't** box a group. The Inspector is the one box.
- **Don't** add a tooltip, a floating card, explanatory text on hover or a legend over the map. Pointing at a cell previews it in the fixed Inspector and a click selects it (The Pointing Rule); the Grimoire is the key.
- **Don't** animate what isn't changing, loop anything, or run a flourish of 600 ms or more.
- **Don't** draw a face, a mascot or scenery.
- **Don't** copy a sigil from an occult source or another game.
- **Don't** add a second text face, an italic, or a colour outside the tokens.
- **Don't** let a number, a mode, a selection or a disclosure move anything (The No-Shift Rule).
