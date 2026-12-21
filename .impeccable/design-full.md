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
  nurse: "#f2a7a0"
  builder: "#8c6c3c"
  builder-dark: "#957546"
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
  planet-saturn: "#5b59a6"
  planet-jupiter: "#2f6fd0"
  planet-mars: "#c2343a"
  planet-sun: "#f2c230"
  planet-venus: "#2f9a5c"
  planet-mercury: "#e2752b"
  planet-moon: "#a3a6cc"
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
    height: "10rem"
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

Written from the game as built at the end of the redraw (#365, tickets #366 to #372) on [ADR 0024](../docs/adr/0024-the-look-is-the-dance-floor.md), and again at the end of its second pass (#381, tickets #382 to #388) on [ADR 0025](../docs/adr/0025-the-dance-floors-second-pass.md). `GLOSSARY.md` binds every name here; `docs/design/philosophy.md` binds the words and the disclosure.

## Overview

**Creative North Star: "The Dance Floor"**

The game is drawn the way bee researchers drew a hive: a plain matte sheet, dark ink rules, every bee a dot of paint, every reading a ruled line or a ring, a dotted path for whatever travels, a loose pencil ring for whatever is pointed at. It is a diagram of a hive at work, and it is read as one. The sheet is pale paper with dark ink; the player may turn it to a dark sheet, and every mark is drawn to read on both.

Colour names a side and nothing else. Honey and paint are the hive's. Each shell has her own cold hue and her own sigil, an original drawing for the game. Nothing else on screen takes a hue, except that honey fills the one control that is on for the session. One sans serif sets every word. Planets are known by symbol.

The map is read at a glance during a focus session, so it writes almost nothing: four numbers, and every other reading a mark with its own shape. Every motion on it is something happening: the soldiers striking an edge lean across it in a slow wave, a builder bobs where work lands, a worker swells and settles as honey is made, a cell won turns honey from the edge it was struck across. Nothing moves for decoration. Playful stops short of characters: no faces, no mascots, no scenery.

Copy is dry readout, `name · number · effect`. The mystical voice lives in names and symbols (☉ ☽ ☿ ♀, Lilith) and never in sentences. Nothing is explained on hover: pointing previews in the fixed Inspector, and the Grimoire explains each mark once, on the page of the thing it marks.

**Key Characteristics:**
- One sheet, light by default, dark by choice; the same drawing on both.
- Hue means side: honey and paint for the hive, one cold hue for the shell on the map.
- Every reading on the map is a mark with its own shape; four numbers are written and no others.
- Rules divide and captions name; the panel is rows of marks and bars; the one boxed region is the Inspector's card.
- A control's state differs by more than colour: outline, fill, ring.
- Nothing shifts, nothing moves without a cause, and nothing floats over the map.

### The sheet

- **Light is the default**, chosen from where the game is played: a side window in a lit room through a working day. The sheet follows the system's setting (`color-scheme: light dark`) unless the player picks `system`, `light` or `dark` in the Almanac's settings, which sets `data-sheet` on the root (`src/ui/sheet.ts`). The choice is saved with the others.
- **Every colour is a token** on `:root` in `src/ui/style.css`, each written once as `light-dark(light, dark)` where the sheets differ. No stylesheet names a colour outside the tokens (`src/ui/sheet.test.ts`).
- **The browser must know `light-dark()` and `color-mix()`**: Chrome and Edge 123, Firefox 120, Safari 17.5, all from 2024 or earlier. The map's inline fills use `light-dark()` too (`src/ui/sigils.ts`), so there is no older-browser path. This is the one place the supported browsers are stated.

## Colors

Two neutrals, four warm colours for the hive (two of them the castes' alone), one cold hue for whichever shell is on the map. The frontmatter holds each value; a token that differs on the dark sheet is recorded again as `<name>-dark`.

### Primary

- **Honey** (`honey`): the hive's cells, paler as warmth falls; the bar under the screen that is open; the fill of the session's control (`Begin focus`, `End`, `Return early`, `Take flight`, `Begin`, a report's `Swarm`); the workers' fill and mark in the caste mix and on their row; honey's mark before a price; the plate of the Inspector's card on a cell of the hive's; a cell won, as it turns and as its tick on the session's line; text selection. The same on both sheets.
- **Paint** (`paint`, `paint-dark`): the bees, the Heart (the one painted cell) and the plate of its card, the soldiers' and the champions' mark beside their row in the panel, the soldiers' fill in the caste mix and on their bar. A step lighter on the dark sheet.
- **The nurses' salmon** (`nurse`) and **the builders' umber** (`builder`, `builder-dark`) (#412): those castes' fill in the caste mix, on the strip and on their bar, and their mark beside their row, off the map alone (on the map every bee is paint, its caste its shape). Salmon is a light fill, as honey is, the same on both sheets, with the dark mark on it; umber stands 3:1 off both sheets, a step lighter on the dark one. By CIEDE2000 the four caste fills (paint, honey, salmon, umber) are at least 20 apart and at least 25 from every shell's hue (`src/ui/side-hues.test.ts`).

### Secondary

- **Her hue** (`shell-<id>`): the ground of the shell on the map, her sigil, her husks, her bite, the plate of the Inspector's card and the symbol behind it when it reads a cell of hers, a cell lost as it drains and as its wedge on the session's line, her cell in the bivouac's Tree. One colour a shell, the same on both sheets (`src/ui/sigils.ts`). Only one shell is ever on the map, so a hue a shell still means side.

### Neutral

- **Ground** (`ground`, `ground-dark`): the sheet. Also what cases a mark that lies across both sides.
- **Ink** (`ink`, `ink-dark`): text, rules, outlines, building marks, walls, the fill of a control that is on.
- **Soft ink** (`soft`, `soft-dark`): captions, effects, what is unavailable.
- **On honey** (`on-honey`) and **on her** (`on-her`): the colour of a mark drawn on the hive's honey and on her ground. The same on both sheets, since the honey and her hue are.
- **The ink thinned**, never a second ink: a ruled line between groups is ink at 22% (`--rule`), an unavailable control's outline ink at 45% (`--faint`), the pencil ring ink at 85% (`--pencil`).

### Named Rules

**The Side Rule.** On the map and the hive screen, hue means side and nothing else; the Almanac alone adds the planets' hues. Warm is the hive's: honey and paint. A cold hue is the shell's, hers alone. Hue is never used for state, emphasis or warning. Off the map a hue is still a side's: honey on the session's control, under the open screen, in honey's mark, on a cell won on the session's line and on the Almanac's 30 days, the time the hive is fed; the castes' four warm hues as their marks and fills (soldiers and champions paint, workers honey, nurses salmon, builders umber); the side's colour on the Inspector's plate; her hue on a cell lost. The Almanac draws each planet's focus time flat in that planet's own hue (`planet-<id>`), its symbol beside it; never on the map. Hue is never the only signal: every hued thing also differs in shape or mark (a caste's fill also carries its caste's mark, a shape of its own; a cell won is a bar over the line and one lost a wedge under it), and the Inspector names the side in words (`Lilith’s · depth 5`).

**The Both Sheets Rule.** Every mark reads on the light sheet and on the dark. Text on the sheet, on honey and on her ground at every depth meets WCAG AA (4.5:1); paint stands 3:1 off the sheet, and ink 3:1 off paint and off honey; every shell's hue stands 3:1 off both sheets (`src/ui/sheet.test.ts`). By CIEDE2000 every shell's hue is at least 30 from honey and from paint and at least 20 from the sheet and the ink, on both sheets (`src/ui/side-hues.test.ts`). What lies across both sides (the selected cell's outline, a pencil ring, an edge's count, a husk's ring, the focus ring) is cased in the sheet's ground so it reads over either.

**Her ground.** Her hue darkens with depth by sinking toward black: by 34% at her deepest on the light sheet and 14% on the dark, so her deepest ground still stands off the dark sheet. Her heart sinks 62% and 26%. The hive's honey pales with falling warmth toward the pale of the marks on her ground (from all honey at warmth 1 to 40% honey at 0), the same on both sheets, so a cool cell never sinks into the dark one.

## Typography

**Text face:** Jost, self-hosted (`src/ui/fonts/Jost-subset.woff2`, SIL OFL), weights 400 to 600, with `'Century Gothic', sans-serif` behind it.
**Symbol faces:** Noto Sans Symbols and Noto Sans Symbols 2, self-hosted subsets, listed first in the stack. Their ranges hold only the planet and alchemical symbols and the arrows, so every word falls through to Jost.
**Save text:** the browser's monospace, for the export and import blob only.

**Character:** a geometric sans with lining tabular figures, set plainly. Size and weight carry the hierarchy; nothing is italic (none is bundled, and emphasis is weight).

### Hierarchy

- **Ledger figure** (500, `clamp(1.75rem, 2.5vw, 2.375rem)`, line-height 1, tracking −0.01em): honey and bees on the top strip; the Almanac's three totals; the royal jelly leading the bivouac's panel; a report's header.
- **Clock** (500, `clamp(1.625rem, 1.2vw + 0.875rem, 1.875rem)`): the session's one clock, on the strip.
- **Title** (500, 1.5rem, line-height 1.2, balanced): a Grimoire entry's title, a dialog's. A Grimoire section's name is 2rem. The Opening's name is `clamp(2.25rem, 5vw, 3rem)`.
- **Body** (400, 0.9375rem, line-height 1.35): instructions, the Grimoire's words (measure held to about 34rem), control labels at 500.
- **Readout** (400, 0.875rem; its number 600, its effect 0.8125rem in soft ink): every `name · number · effect` line in the reports and the bivouac. In the panel a row is 0.8125rem, its name 500, its count 600 with what it is of at 0.6875rem in soft ink; in the Inspector's card a fact is its label in soft ink and its value at 600.
- **Caption** (500, 0.6875rem, tracking 0.14em, capitals, soft ink): a group's name, a ledger slot's name, a table's column heads.
- **On the map** (600, 2.75 map units; an edge's count 2.5, the time to her next husk 2.3): the four numbers.

### Named Rules

**The One Face Rule.** One text family at three weights: 400 for words, 500 for names and controls, 600 for the number that matters and for what is on. No second text face, no italic, no small caps.

**The Tabular Rule.** Every figure is lining and tabular (`font-variant-numeric: tabular-nums lining-nums`, set on the body), so a count ticks without its line moving.

## Layout

The hive screen is one frame (`src/ui/frame.css`, `layout.css`). From 768×600 it never scrolls; from 1280×800 an ordinary tending needs no scrolling inside the panel either.

- **The top strip** (4.25rem, over the sheet's heavy 2px ink rule) holds four things and the screens: honey with its rate a second and the bee count with its hatching a minute (`+0.2/min`, none once the shell has fallen) as ledger figures, each in a slot as wide as its number's longest run; under the bee count, as wide as its slot, the caste mix as a bar 0.5625rem tall, a segment a caste, at all times of an attempt; the Goal, on two lines at most; the screens (`Hive`, `Almanac`, `Grimoire`), which close the strip's left part so their arrival after the first session moves no slot; and at the right, over the panel's column and never narrower than 23rem, the session's control. Under 1152px the figures are a step smaller (1.5rem) and the Goal and the screens take a second line inside the strip.
- **The map** takes everything at the left. It opens fitted to the shell's whole ground, her heart in view; the wheel or a pinch zooms, a drag pans, `Fit` glides back over 200 ms. It does not move or change size between tending, focus and a breather.
- **The session's line** is a row between the map and its foot in every mode: its name, a ruled line with a tick each step of its length, and its length. Empty in tending, it fills through focus and a breather, stays full in overrun, and has nothing to fill in an untimed session. A cell that changes hands in the session drops a tick on it where the session stood: a bar in honey standing on the line for a cell won, a wedge in her hue hanging under it for one lost. A new session or a breather starts the ticks again. A tick pointed at, focused or tapped rings its cell on the map in ink, a circle marked like a sight, and writes over itself what it was and when (`Gained · 4:12`); a click pins it until a click elsewhere or Escape. The ticks are one stop in the tab order, walked with the arrows. Under the line, from its left end, the cells gained and lost are counted, each beside its tick's mark; the row is kept, empty, in tending.
- **The map's foot** is a band the map's box stops short of: the Inspector's card at its left (32rem by 10rem), `Fit` and the planet row at its right. The Inspector covers no cell. A deposit, a demon or a heart won or lost names itself there for four seconds (`Took a deposit ×8`), beside the Inspector on a wide window and in the map's own line at `Fit`'s left on a narrower one, over room that is always there. Once her heart is taken the same place holds `<Shell>’s heart is taken` until the swarm, beside the heart's mark, a ring round a dot in ink on honey; the session's line of the session that saw it carries that mark where the run then stood, and while a session runs on, the strip says `<Shell> has fallen · swarm when you’re done` under the plan, in ink (#400).
- **The column** at the right (`clamp(20rem, 30vw, 25rem)`), set off by a 2px ink rule, holds the tending panel in four groups in this order: **Bees**, **Front**, **Build**, **Strength**, then royal jelly beside `Swarm`. Each group sits under a ruled line and a caption, its one fact beside the caption in ink. A row is one line of five places (The Row Rule). The row's height follows the window's (`clamp(1.3125rem, (100dvh − 11rem) / 30, 1.875rem)`), so a full panel on Lilith with six buildings in the build-up order fits 1280×800. Under 1152px the count's and the steps' places close up, and a strength kind's rate is left to its mark and name.
- **In focus and a breather** the panel is the tending panel: the same groups and rows in the same places, their controls gone and their bars and counts live. A tick stays on its bar, `1st`, `2nd`, `every` and a toggle that is on stay as plain marks, the aim in effect is one word, the kinds held stand in soft ink in their buttons' room, and a control no column holds leaves a stand-in of its own size. The clock that pauses, the habit, its planet and the plan appear once, on the strip, with `End`; a long plan runs left into the strip's middle. The cells gained and lost are counted under the session's line, beside the marks its ticks are drawn with, and the ticks are kept in the save, each with its cell. The full tally is the report's.
- **The bivouac** keeps the frame: the chosen shell's ground drawn faint at the left, its panel in the column.
- **The Almanac and the Grimoire** take the whole sheet under the strip. The Grimoire's index is a column of its own (15rem), scrolling by itself, and its page scrolls beside it; on a phone the index is a row of the sections' names held at the top as the page scrolls under it. From 80rem each entry's marks stand beside its words.
- **A phone** (under 768px wide, or under 600px tall): one column, the page scrolling. The session's control first, then the ledger at a smaller figure (1.5rem) with the caste mix under the bee count, the Goal and the screens; the map in the formation's own aspect; the Inspector under it at 11.5rem; then the panel at a finger's row height (2.5rem), a strength kind's price and buys on a line under its name. Nothing overflows at 390px. A dedicated phone pass is not done; the build log's entry for #388 lists what one would need.

### Named Rules

**The No-Shift Rule.** Nothing on the hive screen changes size or position when a number, a mode or a selection changes, or a group is disclosed: fixed slots, never rows that come and go. The strip is one height in every mode; each ledger slot keeps its width (empty in the bivouac); the session's control is one box whatever it holds; the Inspector is always there at one size, blank with nothing selected; the panel keeps every row in its place through tending, focus and a breather, a control that is gone leaving its room; a group disclosed takes its place at its turn in the order and never above one already shown; a report owed is a modal over the whole screen and pushes nothing. `npm run measure -- --layout` guards it.

**The Ruled Line Rule.** Rules divide; boxes don't. Groups are separated by a ruled line and a caption. The one boxed region on the sheet is the Inspector's card, and a report or the sheet that begins a session is the sheet again in the ink outline.

## Elevation & Depth

There is none. The sheet is flat: no shadow, no gradient, no glow, no blur, no surface behind a group. What stands in front of the sheet (the sheet that begins a session, a report) is the sheet's ground again inside the 1.5px ink outline, centred on a scrim of the ground at 78%. Order is given by rules, captions, weight and size. The one thing drawn behind anything is the side's symbol, large and faint, behind the Inspector's card. The hatching and the dots that tell the builders' and the champions' fills from the nurses' ink are flat pattern, not shading.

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
| A bee hatching | A faint fill rising inside the Heart's ring as the next bee grows; a bee rising out of it as one hatches |
| A cell's level | One to three pips at the foot of the cell |
| A level being built | The next pip an empty ring, filled clockwise as far as its work has come, while work is done toward it or builders stand on the cell |
| A wall | One side of the hexagon inked thick, inside the honey, counted clockwise from the top; walls side by side meet in one mitred corner. Six walls ink every side |
| A wall the cell could hold | That side dotted |
| A scaffold being filled | That side thin, with the wax laid so far inked along it |
| A cell that would not stand the next husk | Her bite: a notch in her hue cut into a side that faces her |
| A husk | A dart in her hue on a dotted path, and a ring in her hue round the cell it flies at |
| Alarm | Ticks round her sigil in her heart, the steps reached inked heavy |
| Her ground | Her hue, darker with depth; her heart her darkest, her sigil on it |
| Her heart, taken | Her sigil in ink on the hive's honey |
| A deposit | Two small hexagons at the head of the cell for ×4, three for ×8. Plain ground carries none |
| Malphas | A solid block in the middle |
| Bael | Two brackets: a narrow gate |
| Buer | A cross in a dotted ring |
| Vepar | A crescent |
| Amdusias | Two chevrons rising |
| Valefor | A deposit's hexagon struck through |
| Focalor | A six-armed star |
| Halphas | A husk's dart in a ring |
| Raum | A wedge pressed down on a bar |
| Vinea | Three walls, the middle one broken |
| A reaching demon asleep | Its mark faint; in full ink awake |
| A demon's husk | As hers, flying from the demon's cell |
| A site | The building's mark in dashed outline |
| A struck cell | Two lines that follow the hexagon. Inner: the strike, with a tick where her recovery stands; past the tick the cell is falling. Outer: the hold left |
| A bee | Paint with an ink outline. Worker a dot, builder a diamond, soldier a dart pointing where it strikes, nurse a square. Small for one, small and ringed for five, large for ten, large in a broken ring for fifty, large and ringed for a hundred |
| Soldiers striking | A line of darts along the edge they strike across, on the hive's side of it, pointing in; one line an edge |
| The champions | One star, how many beside it (none written for one) |
| Soldiers that harry | Hollow darts across the edge, on her side of it |
| The beeline | One ink line through its cells, faint through those taken, to a pennant on its staff on the last; both in thinner dashed line while the aim is not the beeline |
| The strike of the cell the Inspector reads | An arrow across each edge struck over, into a cell of hers or out of a cell of the hive's: ink cased in the sheet, heavier for more soldiers |
| A cell won | It turns honey from the edge it was struck across, and one ring in honey goes out |
| A cell lost | It drains to her hue from the edge nearest her heart |
| A building | One ink mark a kind (nursery a cradle, lodge a peaked house, armoury a barred sting, chandlery a candle, nectary a drop), with one to three bars under it for its level; a deposit's comb is three cells holding the deposit, a bar a level |
| Pointed at | A loose pencil ring |
| Selected | A full ink outline, cased in the sheet's ground |
| Focused by keyboard | A heavy straight outline set off from the cell, outside the selected one |

**The Four Numbers Rule.** Nothing is written over a cell but a number, and four numbers are drawn and no others: warmth, on the hive's cells of the front; the time left, in a struck cell, only while it is falling, as `M:SS` under 100 minutes and in whole hours from there (`12h`; the Inspector gives it to the second); soldiers striking against how many may, on a disc of the sheet just inside her cell behind an edge, only where soldiers strike across it and fewer than may; the time to her next husk, at the foot of her heart, when she sends husks, in her hue with a husk's dart before it so it is never read as her heart's own time to fall (#418). Beside the champions' star stands how many there are: a count of bees, as the Tier Rule's marks are, not a reading of the cell. `src/ui/map-numbers.test.tsx` guards it.

**The Channel Rule.** One reading, one mark, one place. Every cell keeps the same places: drops at its head, its own mark in the middle (a building, a site, a demon, a heart, the beeline's pennant), its number below the middle, pips at its foot, walls on its sides. Soldiers stand at the edge they strike across, on the hive's side of it and facing in, a line an edge: a cell striking two cells has two lines, and the champions stand in the line of the edge from their post into the cell the aim leads to. Soldiers with nothing to strike, workers, builders and nurses keep the middle, in the room the lines leave, or stand beside a mark that is there. An edge's count stands just inside her cell: behind the middle of an edge at her cell's side, and in her cell's corner across a slanted edge, its rim on the seam, so it is clear of her drops and of the widest time written in her cell. A cell's level is pips and a building's level is bars, so neither is taken for the walls on a cell's sides. A mark keeps one size and one place through tending, focus and a breather.

**The Contest Rule.** A wall is wax, and the hive's: on each of its cells of the front, one side inked thick for each full wall, the walls one line mitred round the corners where they meet (one path, `Walls` in `src/ui/frontArt.tsx`), a scaffold thin with its wax inked along it, a wall it could hold dotted. A cell that would not stand her next husk carries her bite. A cell of hers the hive strikes carries two lines along its hexagon, each starting at the top corner and running clockwise: the outer is the hold left, the inner the strike measured against the most the cell's edges can carry, with a tick at her recovery's share of that. Past the tick the cell is falling, and only then is the time left written in it. A cell short of its hold that nothing strikes draws the outer line alone. Nothing strikes the hive's ground across an edge: her husks do. The mark for a cell struck short of the tick (`Struck, holding`) is drawn and explained, though no play reached it in the review (#372); whether it can occur is a rule of play, left as it is.

**The Tier Rule.** Bees are counted like change: a mark for each hundred, fifty, ten, five and one of a caste at a post, three to a row like dice pips where the cell has room, a row holding several tiers; the champions one star with their number beside it (#418). In the middle of a cell the castes' blocks stand side by side in one order, or in two bands when that fits larger, and beside a mark in the middle one block under another. A line at an edge is one rank, or two when one would be drawn too small. A stack or a line too large for its room leaves out its small change, a tier at a time from the ones, before it is drawn under 0.85 of its size, so a bee keeps about one size however many share its cell (#418); only a count too large even for its largest marks is drawn smaller, every mark of it by the same amount, so no mark covers another (`src/ui/stacks.ts`). A line may stand two ranks of tens deep. The Inspector and the panel give the exact counts. Over the Heart a bee is honey, since paint on paint would read hollow, which is how a soldier that harries is drawn. Every other bee on the map is paint, so shape alone tells caste there; off the map the same marks take their caste's hue (the Side Rule; #412). A mark keeps its identity (`src/ui/marks.ts`): it travels to a new post along held ground at about a cell a second and never jumps.

**The Pointing Rule.** Pointing at a cell with a mouse draws a pencil ring round it and previews it in the Inspector. For the cell the Inspector reads (pointed at, focused by keyboard, or selected) the map draws the strike: an arrow across each edge struck over, into a cell of hers or out of a cell of the hive's, 0.75 map units wide for one soldier and 2 for six or more. An arrow writes no number and takes the place of its edge's count while it is drawn; the counts are then the Inspector's (`Edges · 4 of 4 · 2 of 4`). A building draws a lighter ring with no tail round each cell it acts on. A click selects a cell: a full ink outline, held until another is chosen. A touch selects and never points. The panel and the map point at each other: pointing at or focusing a row rings its cells on the map with the full ring and no tail, pointing at a choice of the aim rings the cells it would rank first, and selecting a cell rings the rows that act on it. By keyboard the map is one stop in the tab order; the arrows walk its cells, Enter or Space does what a click does, focus previews as pointing does and draws the focus ring, never the pencil's, and a cell focused off the edge of a zoomed-in map is panned into view. A building is placed from either side: the kind and then the cell, or the cell and then the kind (`here` on the kind's button, `Place` in the Inspector). No tooltip, no floating card, no legend.

**The Motion Rule.** Every motion is something happening, and none pulls the eye; nothing moves for decoration. *Simulation*: bee marks travel between posts at about a cell a second. A husk flies from her heart to the cell it flies at in one even glide, drawn every frame between the simulation's steps from the step under way (`huskAlong` in `src/ui/mapReading.ts`): it leaves her heart in the step it is sent, reaches its cell in the step it lands, follows a breather's rate, and holds with a pause. At its post, while the hive plays (a focus session or a breather), a mark whose bees are at work moves in one continuous, slow wave, eased both ways (ADR 0026; `src/ui/work.ts`): a soldier in a line, or a harrier, leans across its edge and back (6 s a wave), champions standing still over the line; a builder bobs on the cell where work lands (3.2 s); a worker on a cell making honey, and a nurse while bees hatch, swells and settles (6 s). Each soldier in a line leans in a beat (0.45 s) after the one beside it, so the line ripples; the rest start by their place along one diagonal of the map, so the workers roll across the hive. Nothing restarts on a step. Champions, idle soldiers and builders, travelling marks, tending, the bivouac and a shell fallen (#400) are still, and a pause holds each wave where it is. The next bee grows at the Heart as a faint fill rising inside its ring, following the clock and not the step, and as one hatches a bee rises out of the ring and fades (2.8 s, once; none where bees hatch quicker than one in 4 s), held by a pause (`src/ui/NextBee.tsx`). *Change*: one short mark for a change on the map, under 600 ms and never looping: a cell won turns honey from the edge it was struck across (520 ms) and one ring in honey goes out (560 ms); a cell lost drains to her hue from the edge nearest her heart (520 ms); a building rises (480 ms) or is lost (540 ms); her heart falls, a ring widening (560 ms) as her sigil sinks (540 ms). *Response*: a struck cell's line grows or shrinks along the hexagon (400 ms); a pencil ring is drawn on (180 ms on the map, 160 ms round a control or a row); `Fit` glides (200 ms). Things arrive easing out; only what sinks or is lost eases in. No shimmer, glow or flash. Under reduced motion each is still, or an instant swap; a husk stands where its step puts it.

### Controls

**The State Rule.** A control's state differs from every other by more than colour.

| State | Drawn |
|---|---|
| Unavailable | Soft ink, a dashed outline in thinned ink |
| Available | Ink, the solid 1.5px outline |
| Pointed at | A pencil ring drawn round it, loose and a little off level; it takes no room |
| Pressed | The outline a step heavier, inside the control |
| On | Filled with ink, its words in the sheet's ground and a step heavier (600) |
| A control gone in a session | What it had chosen in its place, in soft ink with no outline (`1st`, `every`, the aim's word); a toggle that was off leaves nothing |
| The session's control | Filled with honey, its words in ink: the one honey fill |
| Focus by keyboard | A heavy straight ink ring (2.5px, 2px off the control), never the pencil ring |

- **Buttons**: transparent, ink outline, 3px corner, padding 0.2rem 0.75rem; in the panel a row's controls are one small size (`--control`, 2px under the row).
- **A segmented choice** (aim, sheet): buttons sharing their rules, the one on filled. The aim's `beeline` carries the pennant, and stands unavailable in its place with no beeline in effect.
- **A tag**: the small control after a row's name in the panel, a step under the row's control in height: a turn (`1st`, `2nd`) or a toggle with a line mark or a word (`every`). On, it is filled. Where it is no control (a building's turn in the build-up order, every tag in a session) it is soft ink with no outline.
- **A chip** (the sheet that begins a session): a habit with its planet's symbol, in the button's outline; the chosen one filled; `New habit` in a dashed outline with a drawn plus.
- **A large choice** (a session's length): a figure over its word (`25` over `min`), the chosen one filled.
- **The tick box**
- **Fields**: the sheet behind, the ink outline, 3px corner, 2rem tall; a select's arrow is drawn, a number has no spinner; pointed at, the pencil's line set 4px off. The caret is ink and the selection honey.
- **The slider**: a ruled ink line with one dot of paint in an ink outline, as a bee is drawn (the Almanac's). In the panel a slider is a tick stepped along its row's bar: an ink line through the bar, the row's height its target.
- **The screens**: words on the strip in soft ink; the one open in ink, a step heavier, over a 6px bar of honey along the strip's foot. Pointed at, the pencil ring keeps to the word, inside its own tab.
- **A disclosure's summary**: its label with a drawn line chevron, turning down when open.

### The Inspector

One card, 32rem by 10rem, in the ink outline with a 3px corner: the only box on the sheet (`src/ui/InspectorCard.tsx`, `inspector.css`). At its left a plate 3rem wide in the side's colour holds the side's one symbol: her sigil in her hue; the Heart's ring and dot on honey for a cell of the hive's and on paint for the Heart; a planet's symbol in ink on the sheet, since a planet is no side. The same symbol stands large and faint behind the card. The heading is what is particular about the cell (`Malphas`, `Deposit ×8`, `Armoury`, `Heart`, `Lilith’s heart`, or `Cell`) with a short note beside it (`level 2 of 3`), and what may be done there at its right (`Beeline` with the pennant, `Move`, `Take down`). A small line under it says whose the cell is, its depth and a few words where there is something to say. One lead follows, its label a caption with its numbers at the right over a bar, the panel's bar (`Hold`, `To level 3`, `Hatching`); then at most four facts on one line, a label in soft ink and its value heavier; a second line only where it is the point of the cell (`Gives`, `Edges`, `Alarm`); and `Place` with a button a kind as the foot. `Ground`, and a shell's name as a kind of cell, are never written. Blank with nothing selected, its outline thinned. Hekate's lines are shown in it while it is blank. `docs/spec/02-shell.md` has what each kind of cell shows.

### The tending panel

Rows of marks and bars under four captions (`src/ui/MarkRow.tsx`, `mark-rows.css`; what only Build and Strength draw is in `buildings.css`).

**The Row Rule.** One grammar for the four groups. A row is five places on one line: its mark (1.125rem), its name with a small tag after it (5.5rem), a bar, its count (4.5rem) and its steps (4.75rem), in columns every row shares, so the names, the bars and the counts each read down the panel and an absent control leaves its place empty. A row says in its accessible name what its marks show, as a readout (`Soldiers · 40% · 46 · strike 2.8/s · the front can use 46`). A row with no bar keeps the mark's and the name's places and lays the rest out its own way.

- **A bar** is a count against its room: a faint track (ink at 13%) 0.4375rem tall, filled from the left in ink or in its caste's own fill. The Inspector's lead has the same bar.
- **The caste mix** leads Bees: one bar in the ink outline, a segment a caste as wide as its share, its mark and count on a slip of the sheet where they fit. A caste's fill is its own in the mix, on its row's bar and on the strip: soldiers paint, workers honey, nurses salmon, builders umber, champions ink dotted; a caste's mark is filled in the same hue.
- **Bees**: a row a caste, its mark the map's. The soldiers' bar is the workers and soldiers together: filled to the soldiers there are, faint on to the share asked for, notched at what the front can use, with the toggle after the name that stops the share there. A kept caste's bar carries the tick of what it is hatched to, and `1st` or `2nd` after its name: which is offered a new bee first.
- **Front**: its word beside the caption. The aim is one row of four choices. The champions' row is the star, a bar of those held against their room, the toggle that trains them in a session, and the button that trains one. The walls' row is a bar of those kept against what a cell can hold, with `every`. `Alarm` is its number, her next husk and its wax small beside the name.
- **Build**: the allowance's count beside the caption. The allowance is a row of points, a dot a point and a diamond a planet's, filled once spent, and the next point's button. The kinds held are buttons two or three to a line: mark, name, the points it costs. The build-up order is a row a building: its kind's mark, its name with its turn after it (`1st`), a bar of segments, one a level (built filled, the one being built filled as far as its work has come, ordered outlined) with the honey the next level takes small under it, the next level's work (`0 / 300`) before any is ordered, and −/+. A building at its top level keeps its row: every segment filled, `top` where the work's numbers stand, no price and no −/+, their places kept.
- **Strength**: what a level adds beside the caption (`+5% a level`). A row a kind: the mark of what it strengthens (foragers the workers' dot, craft the builders' diamond, stingers the soldiers' dart, brood the Heart's ring and dot, wax processing the wall), its name, its level as a number (a level has no top, so no bar), the next level's price, then `1`, `5` and `All`; under its name, on a small line of its own in soft ink, what one bee of the caste it serves does now and with the next level (`a worker makes 0.1 honey/s → 0.105`; a worker's honey on plain ground, the rest at full warmth, a nurse's hatching an hour).
- **Honey's mark** is a hexagon filled with honey in an ink outline, before every price in the panel; a button that cannot buy draws it empty. A button that buys one more (the allowance's next point, a champion) is a plus, honey's mark and the price.
- **A row ringed** is drawn with the pencil's loop.

### The session's control

One box at the strip's right in every mode. In tending: a banked breather at its left, a cup and its minutes in a place 5.5rem wide that is kept while none is banked; `Begin focus` in honey with the plan under its name; and a button that opens the sheet that begins a session. In focus: the one clock, which is the pause control, over the habit, its planet and the plan, standing against `End`, a long plan running left into the strip's middle. In a breather: the clock and `Return early`. The cells gained and lost are on the session's line. In the bivouac: `Take flight`.

**The sheet that begins a session** is a modal centred on a scrim, under its name: habits as chips, each with its planet's symbol, `No habit` first and `New habit` last; five lengths as large choices in one row (`25`, `50`, `90`, `custom`, `untimed`); one line for what the session will do (`Banks · 10 min breather` with the cup, `Feeds · ☽ Moon`), which is also where it says why `Begin` waits; then `Begin` in honey with `Close` quiet beside it.

### Reports

The honesty report and the return report are a modal card (at most 29rem) centred on a scrim of the sheet, the same dialog as the sheet that begins a session (`src/ui/Modal.tsx`). The return report is set name at the left and numbers at the right, under a header in the ledger's figure. One whose session saw the shell fall leads with the fall and offers `Swarm` first, in honey, and `Keep tending` second; any other has `Tend` alone. A breather banked is read in its line and taken from the strip, never offered here (#400).

### The other screens

- **The Almanac** is drawn in the hive's idiom (#407): each planet's focus time in the planet's own hue (`planet-<id>`: Saturn indigo, Jupiter blue, Mars crimson, the Sun gold, Venus green, Mercury orange, the Moon silver), the same on both sheets, flat (#412); its symbol in ink beside it, so the hue is never the only sign; the 30 days in honey, the time the hive is fed. `Focus` leads under its caption, the session count and the longest session beside it as its fact, then the three totals as ledger figures, the day's the heaviest. `Planets` is a row a planet in the panel's grammar: its symbol and name, a bar against the fullest planet flat in its hue, its time. The 30 days are honey columns on an ink baseline, the last 7 full and the older paler, today in honey's ink outline, the day shown marked by a heavy tick under the line; they begin on the player's first day and fill rightwards, the days not yet come a faint tick, `first day` and `today` under the axis, until they span the last 30 (#412). The day's strip is a ruled line with each session a block flat in its planet's hue in an ink outline under its symbol, with a key under it (swatch, symbol, name). `Habits` are rows of marks: the planet's symbol large at the left as the row's mark; the habit's line; today against its intention as a bar in its planet's hue, its end marked once met (none without an intention); its planet and total beside its 30 days as small columns in its hue, from its first session, filling rightwards; its fields. History is a ruled ledger: a day's rows under one rule, its date written once (kept for a screen reader on the rest), a session its planet's symbol and a bar in its hue (the Sun's for no habit) against the longest session before its minutes, a breather a cup, in soft ink; `Breathers` at the caption's right shows or hides the breathers' rows, remembered by the browser.
- **The Grimoire**: the index is its sections (The Opening, The hive, Buildings, Strength, Push back, Shells, The ladder, Focus), each under a rule, its name a caption over its entries; the open section's name in ink with a heavy ink rule at its side, its entries in ink, the others' soft; a quiet dot before a section or an entry not yet read. A section opens as one page to scroll through: its name at 2rem over a heavy ink rule, then every entry of it under a rule, each its title (1.5rem), its words and, under `On the map`, its marks: each drawn 5.5rem tall with one line, `name · what is drawn`. An entry's name in the index links to it: the page scrolls to it, focus goes to it, and a heavy ink rule stands in the gutter at its left. Opening a section reads its entries; their dots stay on its page while the view is open.
- **The bivouac's panel** leads with the royal jelly as a ledger figure, then the Tree of shells: each shell her sigil in a small cell on her sphere's place, the paths thin ink lines, an unopened shell soft ink in a dashed outline of her hue, the chosen one filled with ink. Under it each group under a rule and a caption; a row is its name and number over its effect, its button at the right.
- **The Opening** reads down one edge: the Heart as the map draws it, the name, the words, `Begin`.

## Do's and Don'ts

### Do:

- **Do** draw a new element in ink on the sheet first, under a rule and a caption, and ask whether it needs anything more.
- **Do** give every new reading on the map its own mark with its own shape, one place in the cell (The Channel Rule), and a figure on its Grimoire page.
- **Do** check every mark on both sheets, at 1280×800, at the size the map draws it.
- **Do** express a control's state with The State Rule.
- **Do** say the side in words wherever it is named.
- **Do** set every changing number in the `name · number · effect` shape, in a slot as wide as its longest run; in the panel the row's marks and bars show it and the row's accessible name says it.
- **Do** give a new row of the panel the five places (The Row Rule), and put honey's mark before a new price.
- **Do** keep every action reachable by keyboard, and every motion an instant swap under reduced motion.

### Don't:

- **Don't** use hue for state, emphasis, warning or decoration, or give anything but the hive and the shell a hue.
- **Don't** write a word on the map, or a fifth number.
- **Don't** add a shadow, a gradient, a glow, a blur or a surface behind a group.
- **Don't** box a group. The Inspector's card is the one box.
- **Don't** add a tooltip, a floating card, explanatory text on hover or a legend over the map. Pointing at a cell previews it in the fixed Inspector and a click selects it (The Pointing Rule); the Grimoire is the key.
- **Don't** move anything for decoration, loop anything without a cause in the simulation, or run a change's mark for 600 ms or more.
- **Don't** draw a face, a mascot or scenery.
- **Don't** copy a sigil from an occult source or another game.
- **Don't** add a second text face, an italic, or a colour outside the tokens.
- **Don't** let a number, a mode, a selection or a disclosure move anything (The No-Shift Rule).
