---
# The full design file. DESIGN.md wins: it is the source of truth, and this frontmatter is a copy of its frontmatter (src/ui/design-files.test.ts checks they agree).
name: Mindhive
description: The dance floor, a research diagram of a hive on a plain matte sheet, light or dark. Dark ink, honey and paint for the hive, each shell its own cold hue, and one sans serif for every word.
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
  hero-warrior: "#c23c34"
  hero-matriarch: "#f6e4b4"
  on-honey: "#22201c"
  wood-black: "#1b1916"
  wood-paper: "#efe6d0"
  on-shell: "#f4efe2"
  shell-propylaia: "#5063ca"
  shell-lilith: "#94568d"
  shell-gamaliel: "#1a6fb2"
  shell-samael: "#7756cc"
  shell-aarab-zaraq: "#04786c"
  shell-thagirion: "#606a7e"
  shell-golachab: "#b53a8c"
  shell-ghagsheblah: "#33774a"
  shell-choronzon: "#037687"
  shell-satariel: "#6163a9"
  shell-ghagiel: "#3f7268"
  shell-thaumiel: "#9a44c2"
  shell-numbered: "#706783"
  planet-saturn: "#6d5fb1"
  planet-jupiter: "#3f87e6"
  planet-mars: "#c5363c"
  planet-sun: "#f2c230"
  planet-venus: "#2f9a5c"
  planet-mercury: "#d9671e"
  planet-moon: "#a7a9ca"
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
    padding: "0.5rem 0.875rem"
    height: "9.5rem"
    width: "100%"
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

Colour names a side and nothing else. Honey and paint are the hive's. Each shell has its own cold hue and its own sigil, an original drawing for the game. Nothing else on screen takes a hue, except that honey fills the one control that is on for the session. One sans serif sets every word. Planets are known by symbol.

The map is read at a glance during a focus session, so it writes almost nothing: two numbers, and every other reading a mark with its own shape. Every motion on it is something happening: the soldiers striking an edge lean across it in a slow wave, a builder bobs where work lands, a worker swells and settles as honey is made, a cell won turns honey from the edge it was struck across. Nothing moves for decoration. Playful stops short of characters: no faces, no mascots, no scenery.

Copy is dry readout, `name · number · effect`. The mystical voice lives in names and symbols (☉ ☽ ☿ ♀, Lilith) and never in sentences. Nothing is explained on hover: pointing previews in the fixed Inspector, and the Grimoire explains each mark once, on the page of the thing it marks.

**Key Characteristics:**
- One sheet, light by default, dark by choice; the same drawing on both.
- Hue means side: honey and paint for the hive, one cold hue for the shell on the map.
- Every reading on the map is a mark with its own shape; two numbers are written and no others.
- Rules divide and captions name; the panel is rows of marks and bars; the one boxed region is the Inspector's card.
- A control's state differs by more than colour: outline, fill, ring.
- Nothing shifts, nothing moves without a cause, and nothing floats over the map.

### The sheet

- **Light is the default**, chosen from where the game is played: a side window in a lit room through a working day. The sheet follows the system's setting (`color-scheme: light dark`) unless the player picks `system`, `light` or `dark` in the Almanac's settings, which sets `data-sheet` on the root (`src/ui/sheet.ts`). The choice is saved with the others.
- **Every colour is a token** on `:root` in `src/ui/style.css`, each written once as `light-dark(light, dark)` where the sheets differ. No stylesheet names a colour outside the tokens (`src/ui/sheet.test.ts`).
- **The browser must know `light-dark()` and `color-mix()`**: Chrome and Edge 123, Firefox 120, Safari 17.5, all from 2024 or earlier. The map's inline fills use `light-dark()` too (`src/ui/sigils.ts`), so there is no older-browser path. This is the one place the supported browsers are stated.

## Colors

Two neutrals, two warm colours for the hive, one cold hue for whichever shell is on the map, and the planets' seven, off the map alone. The frontmatter holds each value; a token that differs on the dark sheet is recorded again as `<name>-dark`.

### Primary

- **Honey** (`honey`): the hive's cells; the bar under the screen that is open; the fill of the session's control (`Begin focus`, `End`, `Return early`, `Take flight`, `Begin`, a report's `Swarm`); the workers' fill and mark in the castes' bar and on their row; honey's mark before a price; the cell at the left of the Inspector's card on a cell of the hive's; a cell won, as it turns and as its tick on the session's line; text selection. The same on both sheets.
- **Paint** (`paint`, `paint-dark`): the bees, the Heart (the one painted cell) and the cell on its card. A step lighter on the dark sheet.
- **The castes' planets** (`planet-venus` nurses, `planet-jupiter` builders, `planet-mars` soldiers, `planet-saturn` chandlers, `planet-moon` melissae; #497, #482): those castes' fill in the castes' bar, on the strip and on their bar, and their mark beside their row, off the map alone (on the map every bee is paint, its caste its shape). The workers wear honey, the Sun's lever. Each but the Moon's, a light fill as honey is, stands 3:1 off both sheets, and every one under the dark outline; words on Venus, Jupiter, the Moon and honey are in the dark mark (`on-honey`), on Mars and Saturn in the pale one (`on-shell`), at AA. By CIEDE2000 the six caste fills are at least 20 apart (`src/ui/side-hues.test.ts`). The Almanac draws the same tokens.

### Secondary

- **The shell's hue** (`shell-<id>`): the ground of the shell on the map, its sigil, its husks, its bite, the cell at the left of the Inspector's card when it reads one of the shell's, a cell lost as it drains and as its wedge on the session's line, its cell on the Tree. One colour a shell, the same on both sheets (`src/ui/sigils.ts`). Only one shell is ever on the map, so a hue a shell still means side.

### Neutral

- **Ground** (`ground`, `ground-dark`): the sheet. Also what cases a mark that lies across both sides.
- **Ink** (`ink`, `ink-dark`): text, rules, outlines, building marks, walls, the fill of a control that is on.
- **Soft ink** (`soft`, `soft-dark`): captions, effects, what is unavailable.
- **The Heroes' colours** (`hero-warrior`, `hero-matriarch`; the Architect's is honey; #609): the ground of a Hero's portrait, and of the Hero's cell at the panel's head. Warm, as the hive's side is. Never on the map.
- **On honey** (`on-honey`) and **on the shell** (`on-shell`): the colour of a mark drawn on the hive's honey and on its ground. The same on both sheets, since the honey and the shell's hue are.
- **The ink thinned**, never a second ink: a ruled line between groups is ink at 22% (`--rule`), an unavailable control's outline ink at 45% (`--faint`), the pencil ring ink at 85% (`--pencil`).

### Named Rules

**The Side Rule.** On the map and the hive screen, hue means side; the planets' hues are drawn only off the map, on the castes, on the planets' levels over the Inspector and in the header (#571), and in the Almanac. Warm is the hive's: honey and paint. A cold hue is the shell's alone. Hue is never used for state, emphasis or warning. Off the map a hue is still a side's: honey on the session's control, under the open screen, in honey's mark, on a cell won on the session's line and on the days of the Almanac's calendar, the time the hive is fed; the castes' marks and fills in their planets' hues (nurses Venus's green, builders Jupiter's blue, soldiers Mars's crimson, chandlers Saturn's indigo, melissae the Moon's silver, workers honey; #497); the side's colour on the cell at the left of the Inspector's card; the shell's hue on a cell lost. The Almanac draws each planet's focus time flat in that planet's own hue (`planet-<id>`), its symbol beside it; never on the map. Hue is never the only signal: every hued thing also differs in shape or mark (a caste's row also carries its caste's mark, a shape of its own, and its segment of the castes' bar its planet's symbol; a cell won is a bar over the line and one lost a wedge under it), and the Inspector names the side in words (`Lilith’s · depth 5`).

**The Both Sheets Rule.** Every mark reads on the light sheet and on the dark. Text on the sheet, on honey and on the shell's ground at every depth meets WCAG AA (4.5:1); paint stands 3:1 off the sheet, and ink 3:1 off paint and off honey; every shell's hue stands 3:1 off both sheets (`src/ui/sheet.test.ts`). By CIEDE2000 every shell's hue is at least 30 from honey and from paint and at least 20 from the sheet and the ink, on both sheets (`src/ui/side-hues.test.ts`). What lies across both sides (the selected cell's outline, a pencil ring, an edge's count, a husk's ring, the focus ring) is cased in the sheet's ground so it reads over either.

**The shell's ground.** Its hue darkens with depth by sinking toward black: by 34% at its deepest on the light sheet and 14% on the dark, so its deepest ground still stands off the dark sheet. The shell's heart sinks 62% and 26%. The hive's honey is one honey on every cell, the same on both sheets.

## Typography

**Text face:** Jost, self-hosted (`src/ui/fonts/Jost-subset.woff2`, SIL OFL), weights 400 to 600, with `'Century Gothic', sans-serif` behind it.
**Symbol faces:** Noto Sans Symbols and Noto Sans Symbols 2, self-hosted subsets, listed first in the stack. Their ranges hold only the planet and alchemical symbols and the arrows, so every word falls through to Jost.
**Save text:** the browser's monospace, for the export and import blob only.

**Character:** a geometric sans with lining tabular figures, set plainly. Size and weight carry the hierarchy; nothing is italic (none is bundled, and emphasis is weight).

### Hierarchy

- **Ledger figure** (500, `clamp(1.75rem, 2.5vw, 2.375rem)`, line-height 1, tracking −0.01em): honey, bees and royal jelly on the top strip; the Almanac's three totals; a report's header.
- **Clock** (500, `clamp(1.625rem, 1.2vw + 0.875rem, 1.875rem)`): the session's one clock, on the strip.
- **Title** (500, 1.5rem, line-height 1.2, balanced): a hollow's name in the Grimoire, a dialog's. A Grimoire page's name is 2rem, and its sentence 1.25rem (400). The Opening's name is `clamp(2.25rem, 5vw, 3rem)`.
- **Body** (400, 0.9375rem, line-height 1.35): instructions, the Grimoire's words (measure held to about 42rem), control labels at 500.
- **Readout** (400, 0.875rem; its number 600, its effect 0.8125rem in soft ink): every `name · number · effect` line in the reports and on the Tree. In the panel a row is 0.8125rem, its name 500, its count 600 with what it is of at 0.6875rem in soft ink; in the Inspector's card a fact is its label in soft ink and its value at 600.
- **Caption** (500, 0.6875rem, tracking 0.14em, capitals, soft ink): a group's name, a ledger slot's name, a table's column heads.
- **On the map** (600, 2.75 map units; an edge's count 2.5): the two numbers.

### Named Rules

**The One Face Rule.** One text family at three weights: 400 for words, 500 for names and controls, 600 for the number that matters and for what is on. No second text face, no italic, no small caps.

**The Tabular Rule.** Every figure is lining and tabular (`font-variant-numeric: tabular-nums lining-nums`, set on the body), so a count ticks without its line moving.

## Layout

The hive screen is one frame (`src/ui/frame.css`, `layout.css`). From 768×600 it never scrolls; from 1280×800 an ordinary tending needs no scrolling inside the panel either.

- **The top strip** (4.25rem, over the sheet's heavy 2px ink rule) holds four things and the screens: honey with its rate a second and the bee count with its hatching a minute (`+0.2/min`, none once the shell has fallen), and the royal jelly once any is held (#504), as ledger figures, each in a slot as wide as its number's longest run; under the bee count, as wide as its slot, the castes as a bar 0.5625rem tall, a segment a caste, at all times of an attempt; the Goal, on two lines at most; the screens (`Hive`, `Almanac`, `Grimoire`), which close the strip's left part so their arrival after the first session moves no slot; and at the right, over the panel's column and never narrower than 23rem, the session's control. Up to 1727px the Goal stands over the screens; under 1248px the figures are a step smaller (1.5rem) and the Goal and the screens take a second line inside the strip; under 992px the hatching rate goes, and under 864px the honey's, for the panel says both.
- **The line over the map** (`src/ui/Watch.tsx`, 2rem, #504) is at one height on both views and in every mode: at its left the hive's two views, `Map` and `Tree`, from the first defeat; at its right the front's word with the cells falling and the time to the next, then the shell's unrest in three marks with their numbers, one over the other under 85rem (#580).
- **The map** takes everything at the left. It opens fitted to the shell's whole ground, its heart in view; the wheel or a pinch zooms, a drag pans, `Fit` glides back over 200 ms. It does not move or change size between tending, focus and a breather.
- **The session's line** is a row between the map and its foot in every mode: its name, a ruled line with a tick each step of its length, and its length. Empty in tending, it fills through focus and a breather, stays full in overrun, and has nothing to fill in an untimed session. A cell that changes hands in the session drops a tick on it where the session stood: a bar in honey standing on the line for a cell won, a wedge in the shell's hue hanging under it for one lost. A new session or a breather starts the ticks again. A tick pointed at, focused or tapped rings its cell on the map in ink, a circle marked like a sight, and writes over itself what it was and when (`Gained · 4:12`); a click pins it until a click elsewhere or Escape. The ticks are one stop in the tab order, walked with the arrows. A tick stands still from the moment it drops, and every mark on the line stands on a whole pixel. Under the line, from its left end, the cells gained and lost are counted, each beside its tick's mark; the row is kept, empty, in tending.
- **The map's foot** is a band the map's box stops short of: the map's own line, the planets' levels at its left (`src/ui/PlanetLevels.tsx`; #571) and `Keys` and `Fit` at its right, and under it the Inspector's card, as wide as the map. The Inspector covers no cell. A deposit, a demon or a heart won or lost names itself after them, or over them on a foot under 52rem, for four seconds (`Took a deposit ×8`), over room that is always there. Once the shell's heart is taken the same place holds `Lilith is banished` until the swarm, beside the heart's mark, a ring round a dot in ink on honey; the session's line of the session that saw it carries that mark where the run then stood, and while a session runs on, the strip says `Lilith is banished · swarm when you’re done` under the plan, in ink (#400).
- **The column** at the right (`clamp(20rem, 30vw, 25rem)`), set off by a 2px ink rule, holds the tending panel in four groups in this order: **Bees**, **Honey**, **Buildings**, **Front**, then the next swarm's line beside `Swarm`. Each group sits under a ruled line and a caption, its one fact beside the caption in ink. A row is one line of five places (The Row Rule). The row's height follows the window's (`clamp(1.3125rem, (100dvh − 24rem) / 17, 1.875rem)`), so a full panel on Lilith fits 1280×800. Under 1152px the name's, the count's and the steps' places and the gaps close up, a building's level and price take their room from the columns before them, the caste's name leaves its mark to say it, and the upgrade buttons narrow to 5.5rem, so seven figures against eight fit the narrowest column.
- **In focus and a breather** the panel is the tending panel: the same groups and rows in the same places, their controls gone and their bars and counts live. A tick stays on its bar, `All`, `every` and a building's price stay as plain marks, the aim in effect is one word, and a control no column holds leaves a stand-in of its own size. The clock that pauses, the habit, its planet and the plan appear once, on the strip, with `End`; a long plan runs left into the strip's middle. The cells gained and lost are counted under the session's line, beside the marks its ticks are drawn with, and the ticks are kept in the save, each with its cell. The full tally is the report's.
- **The Tree, the Almanac and the Grimoire** take the whole sheet under the strip. The Grimoire's index is a column of its own (14rem), scrolling by itself, and its page scrolls beside it, 56rem at most; on a phone the index is a row of the pages' names held at the top as the page scrolls under it.
- **A phone** (under 768px wide; #640; `phone.css`, `phone-session.css`): a strip of one line over the page and, at the foot, a bar of the five screens with `Begin focus` over it. The map fills its half of the hive screen and a cell's card rises from the foot; the panel is the other half, `Hive`, at a finger's row height (2.5rem). In a session, the clock, the map, `Pause` and `End`. Nothing overflows at 320px.
- **A window under 600px tall**, 768px wide or more: one column, the page scrolling. The session's control first, then the ledger at a smaller figure (1.5rem) with the castes' bar under the bee count, the Goal and the screens; the map in the formation's own aspect; the Inspector under it at 23rem; then the panel.

### Named Rules

**The No-Shift Rule.** Nothing on the hive screen changes size or position when a number, a mode or a selection changes, or a group is disclosed: fixed slots, never rows that come and go. The strip is one height in every mode; each ledger slot keeps its width; the session's control is one box whatever it holds; the Inspector is always there at one size, reading the Heart with nothing selected; the panel keeps every row in its place through tending, focus and a breather, a control that is gone leaving its room; a group disclosed takes its place at its turn in the order and never above one already shown; a report owed is a modal over the whole screen and pushes nothing. `npm run measure -- --layout` guards it.

**The Ruled Line Rule.** Rules divide; boxes don't. Groups are separated by a ruled line and a caption. The one boxed region on the sheet is the Inspector's card, and a report or the sheet that begins a session is the sheet again in the ink outline.

## Elevation & Depth

There is none. The sheet is flat: no shadow, no gradient, no glow, no blur, no surface behind a group. What stands in front of the sheet (the sheet that begins a session, a report) is the sheet's ground again inside the 1.5px ink outline, centred on a scrim of the ground at 78%. Order is given by rules, captions, weight and size. The hatching that tells the builders' fill from the nurses' ink is flat pattern, not shading.

## Shapes

- **The hexagon** is the map's: pointy-top cells, the sheet showing as a thin seam between them.
- **Controls** have a 1.5px ink outline and a 3px corner. Segments of one choice share their rules.
- **The pencil ring** is the one loose shape: an ellipse a little off level, its end running past its start.
- **Marks** are drawn in line and flat fill, each with its own silhouette. Outlines are ink; nothing is modelled.

## Components

### The map

The key is the Grimoire: each mark is drawn through the map's own functions on the page of the thing it marks, in its drawing (`src/ui/GrimoireFigures.tsx`) or folded under it (`src/ui/GrimoireMarks.tsx`). There is no legend on the map.

| Reading | Mark |
|---|---|
| The hive's cell | Flat honey |
| The Heart | The one painted cell: a ring and a dot |
| A bee hatching | A faint fill rising inside the Heart's ring as the next bee grows; a bee rising out of it as one hatches |
| A cell's level | Marks at the foot of the cell, counted like change without end: a dot for one, a pill for five, a hexagon for ten, a ringed hexagon for fifty. One too long for its cell is drawn a little smaller, then leaves out its ones |
| A level being built | An empty ring after them, filled clockwise as far as its work has come, while work is done toward it or builders stand on the cell |
| A wall | One side of the hexagon inked thick, inside the honey, counted clockwise from the top; walls side by side meet in one mitred corner. Six walls ink every side |
| A wall the cell could hold | That side dotted |
| A wall being laid | That side thin, with the wax laid so far inked along it |
| A cell the shell's next surge would strike | Its bite: a notch in its hue cut into a side that faces it, in outline where a wall stands the husk, filled where none does and the cell would fall |
| A husk | A dart in the shell's hue on a dotted path, and a ring in its hue round the cell it flies at |
| The shell's ground | Its hue, darker with depth; the shell's heart a negative, black on both sheets, its sigil lit and filling it, larger and heavier than any demon's (#518, #545) |
| Woken ground (#545) | One ring of the shell's cells out from its heart, along the ground, for each step of its unrest: a dark negative, darker toward the heart, the heart's winding thin over it |
| The winding (#545) | Nine even arms turning into the shell's heart, in its hue on the bare sheet round it; it turns while the hive plays, quicker as unrest rises |
| Plain ground (#482) | Bare |
| Stone | Courses of brick: it turns magic, for soldiers to break (#516) |
| Veiled | A mist of dots: it turns strike, for melissae to lift |
| Bulwark | Scales, each with a ridge: it turns nearly all magic, mostly soldiers' |
| Shrouded | Scales, each with an eye: it turns nearly all strike, mostly melissae's |
| Guarded | Bare scales: half of each |
| The shell's heart, taken | Its sigil in ink on the hive's honey |
| A deposit | The corners of its cell filled in, small rhombs just inside its edge: three for ×4, all six for ×8, the same under a comb (#505). Plain ground carries none |
| Malphas | A horned tower with a rune in its door |
| Bael | Two horned heads and a gate between them |
| Buer | A wheel of six legs, one reaching into each of the shell's cells it mends, on a pale disc lying only on those and its own (#545) |
| Vepar | A barbed trident with a hooked tail |
| Amdusias | A horn, its notes barbed on both sides |
| Valefor | Claws closed on a deposit's hexagon |
| Focalor | Torn wings on a falling spear |
| Halphas | A bird of four blades |
| Raum | A crow's head, its beak through a bar |
| Vinea | A serpent through three broken walls |
| A reaching demon asleep | Its sigil faint; in full ink awake |
| A reliquary | All six corners of its cell filled in pale and a casket in the middle, filled while it pays royal jelly, in outline once it pays honey (#516) |
| A demon's husk | As the shell's, flying from the demon's cell |
| A struck cell | A line round its edge: the hold left. Three hexagons inside it, lit in honey from the outside in: how fast it falls against its whole hold, none lit where it won't (#505, #516) |
| Magic on a cell | Its rings, the two arms together; on a cell deeper than the front with no soldier beside it |
| A cell worn open | A line in honey all the way round, its class gone |
| A bee | Paint with an ink outline. Worker a dot, builder a diamond, soldier a dart pointing where it strikes, nurse a square, chandler a taper, melissa a crescent. Small for one, small and ringed for five, large for ten, large in a broken ring for fifty, large and ringed for a hundred; past that a bead on the ring for each nought more, a broken ring half of the whole one |
| Soldiers striking | A line of darts along the edge they strike across, on the hive's side of it, pointing in; one line an edge |
| The beeline | One ink line through its cells, faint through those taken, to a pennant on its staff on the last; both in thinner dashed line while the aim is not the beeline |
| The strike of the cell the Inspector reads | An arrow across each edge struck over, into a cell of the shell's or out of a cell of the hive's: ink cased in the sheet, heavier for more soldiers |
| A cell won | It turns honey from the edge it was struck across, and one ring in honey goes out |
| A cell lost | It drains to the shell's hue from the edge nearest its heart |
| A building raised | Its planet's symbol in ink (nursery ♀, lodge ♃, armoury ♂, chandlery ♄, shrine ☽) swelling once from the Heart, whose the buildings are (ADR 0036); none stands on a cell |
| A comb | Its deposit's corners filled with ink, one more a level; the next time round honey in each, then a drop in that (#597) |
| Pointed at | A loose pencil ring |
| Selected | A full ink outline, cased in the sheet's ground |
| Focused by keyboard | A heavy straight outline set off from the cell, outside the selected one |

**The Two Numbers Rule.** Nothing is written over a cell but a number, and two numbers are drawn and no others: the time left, in a struck cell, only while it is falling, as `M:SS` under 100 minutes and in whole hours from there (`12h`; the Inspector gives it to the second); soldiers striking against the edge's places, on a disc of the sheet just inside the shell's cell behind an edge, only where soldiers strike across it and fewer than it has places for. The time to the shell's next surge is the line's over the map, not its heart's (#518). `src/ui/map-numbers.test.tsx` guards it.

**The Channel Rule.** One reading, one mark, one place. Every cell keeps the same places: a deposit in its corners, its own mark in the middle (a demon, a heart, the beeline's pennant), a Work at its head, or the rings of a struck cell with its time inside them, its number below a mark that has the middle, its level at its foot, clear of its walls, walls on its sides. A cell of the shell's has one place more, the ground itself: its class is its grain (#482). Soldiers stand at the edge they strike across, on the hive's side of it and facing in, a line an edge: a cell striking two cells has two lines. Soldiers with nothing to strike, workers, builders and nurses keep the middle, in the room the lines leave, or stand beside a mark that is there. An edge's count stands just inside the shell's cell: behind the middle of an edge at that cell's side, and in its corner across a slanted edge, its rim on the seam, so it is clear of the widest time written in it. A cell's level is counted like change, a dot for one, a pill for five, a hexagon for ten, a ringed one for fifty, and a comb's level is bars, so neither is taken for the walls on a cell's sides. A mark keeps one size and one place through tending, focus and a breather.

**The Contest Rule.** A wall is wax, and the hive's: on each of its cells of the front, one side inked thick for each full wall, the walls one line mitred round the corners where they meet (one path, `Walls` in `src/ui/frontArt.tsx`), one being laid thin with its wax inked along it, a wall it could hold dotted. Every cell the shell's next surge would strike carries its bite, in outline where a wall stands the husk, filled where none does and the cell would fall. A cell of the shell's the hive strikes carries the hold left as a line round its edge, from the top corner clockwise, and three hexagons inside it, one in another, lit in honey from the outside in for how fast it falls against the whole of its hold, the strike and the magic together (#505, #516): from full, three within 3 minutes, two within 10, one slower, none lit where it won't fall. Where a demon or another mark stands in the middle the rings draw close under its edge. While it falls the time left is written in its middle, or below that mark. A cell worn open that the hive does not touch yet is ringed whole in honey, with no class. A cell short of its hold that nothing strikes draws the line alone. Nothing strikes the hive's ground across an edge: the shell's husks do. The mark for a struck cell that won't fall (`Struck, holding`, no ring lit) is drawn and explained, though no play reached it in the review (#372); whether it can occur is a rule of play, left as it is.

**The Tier Rule.** Bees are counted like change: a mark for each one, five, ten, fifty, a hundred and on up in fives and tens without end, of a caste at a post, at most five sizes to a count, so a billion bees draw as few marks as a thousand (#476), three to a row like dice pips where the cell has room, a row holding several tiers. In the middle of a cell the castes' blocks stand side by side in one order, or in two bands when that fits larger, and beside a mark in the middle one block under another. A line at an edge is one rank, or two when one would be drawn too small. A stack or a line too large for its room leaves out its small change, a tier at a time from the ones, before it is drawn under 0.85 of its size, so a bee keeps about one size however many share its cell (#418); only a count too large even for its largest marks is drawn smaller, every mark of it by the same amount, so no mark covers another (`src/ui/stacks.ts`). A line may stand two ranks of tens deep. The Inspector and the panel give the exact counts. Over the Heart a bee is honey, since paint on paint would read hollow. Every other bee on the map is paint, so shape alone tells caste there; off the map the same marks take their caste's hue (the Side Rule; #412). A mark keeps its identity (`src/ui/marks.ts`): it travels to a new post along held ground at about a cell a second and never jumps, over the others and a small one a third larger, moved on every frame between two drawings of the page (`BeeMarks.tsx`). In a cell a mark steps to a new place slowly at first, each in its own moment of the second, so a cell never shuffles on the beat. At the Heart its ring and dot stand small at the left, and the bees waiting there, of every caste, have the rest of the cell, in up to three rows. A figure in a ring keeps clear ground between the two, wider than a pixel on a plain screen (`figureSize` in `src/ui/mapArt.tsx`).

**The Pointing Rule.** Pointing at a cell with a mouse draws a pencil ring round it and previews it in the Inspector. For the cell the Inspector reads (pointed at, focused by keyboard, or selected) the map draws the strike: an arrow across each edge struck over, into a cell of the shell's or out of a cell of the hive's, 0.75 map units wide for one soldier and 2 for six or more. An arrow writes no number and takes the place of its edge's count while it is drawn; the counts are then the Inspector's, over all its edges (`Soldiers 6/8`). A click selects a cell: a full ink outline, held until another is chosen. A touch selects and never points. The panel and the map point at each other: pointing at or focusing a row rings its cells on the map with the full ring and no tail, pointing at a choice of the aim rings the cells it would rank first, and selecting a cell rings the rows that act on it. By keyboard the map is one stop in the tab order; the arrows walk its cells, Enter or Space does what a click does, focus previews as pointing does and draws the focus ring, never the pencil's, and a cell focused off the edge of a zoomed-in map is panned into view. A building is the Heart's: it is raised from its button in the panel, and no cell is chosen for it. No tooltip, no floating card, no legend.

**The Motion Rule.** Every motion is something happening, and none pulls the eye; nothing moves for decoration. *Simulation*: bee marks travel between posts at about a cell a second. A husk flies from the shell's heart to the cell it flies at in one even glide, drawn every frame between the simulation's steps from the step under way (`huskAlong` in `src/ui/mapReading.ts`): it leaves its heart in the step it is sent, reaches its cell in the step it lands, follows a breather's rate, and holds with a pause. At its post, while the hive plays (a focus session or a breather), a mark whose bees are at work moves in one continuous, slow wave, eased both ways (ADR 0026; `src/ui/work.ts`): a soldier in a line leans across its edge and back (6 s a wave); a builder bobs on the cell where work lands (3.2 s); a worker on a cell making honey, and a nurse while bees hatch, swells and settles (6 s). A bee drawn under 6 of the screen's pixels to a map unit does it in whole pixels, a worker, nurse or melissa lifting by one in place of swelling, for part of a pixel only softens its edge. Each soldier in a line leans in a beat (0.45 s) after the one beside it, so the line ripples; the rest start by their place along one diagonal of the map, so the workers roll across the hive. Nothing restarts on a step. Idle soldiers and builders, travelling marks, tending, the Tree and a shell fallen (#400) are still, and a pause holds each wave where it is. The next bee grows at the Heart as a faint fill rising inside its ring, following the clock and not the step, and as one hatches a bee rises out of the ring and fades (2.8 s, once; none where bees hatch quicker than one in 4 s), held by a pause (`src/ui/NextBee.tsx`). *Change*: one short mark for a change on the map, under 600 ms and never looping: a cell won turns honey from the edge it was struck across (520 ms) and one ring in honey goes out (560 ms); a cell lost drains to the shell's hue from the edge nearest its heart (520 ms); a building raised shows its sign swelling from the Heart (540 ms); the shell's heart falls, a ring widening (560 ms) as its sigil sinks (540 ms). *Response*: a struck cell's line grows or shrinks along the hexagon (400 ms); a pencil ring is drawn on (180 ms on the map, 160 ms round a control or a row); `Fit` glides (200 ms). Things arrive easing out; only what sinks or is lost eases in. No shimmer, glow or flash. Under reduced motion each is still, or an instant swap; a husk stands where its step puts it.

### Controls

**The State Rule.** A control's state differs from every other by more than colour.

| State | Drawn |
|---|---|
| Unavailable | Soft ink, a dashed outline in thinned ink |
| Available | Ink, the solid 1.5px outline |
| Pointed at | A pencil ring drawn round it, loose and a little off level; it takes no room |
| Pressed | The outline a step heavier, inside the control |
| On | Filled with ink, its words in the sheet's ground and a step heavier (600) |
| A control gone in a session | What it had chosen in its place, in soft ink with no outline (`All`, `every`, the aim's word); a toggle that was off leaves nothing |
| The session's control | Filled with honey, its words in ink: the one honey fill |
| Focus by keyboard | A heavy straight ink ring (2.5px, 2px off the control), never the pencil ring |

- **Buttons**: transparent, ink outline, 3px corner, padding 0.2rem 0.75rem; in the panel a row's controls are one small size (`--control`, 2px under the row).
- **A segmented choice** (aim, sheet): buttons sharing their rules, the one on filled. The aim's `beeline` carries the pennant, and stands unavailable in its place with no beeline in effect.
- **A tag**: the small control after a row's name in the panel, a step under the row's control in height: what is wanted of a caste (`All`, or a number) or a toggle with a word (`every`). On, it is filled. Where it is no control (every tag in a session) it is soft ink with no outline.
- **A chip** (the sheet that begins a session): a habit by its name, in the button's outline; the chosen one filled; `New habit` in a dashed outline with a drawn plus.
- **A large choice** (a session's length): a figure over its word (`25` over `min`), the chosen one filled.
- **The tick box**
- **Fields**: the sheet behind, the ink outline, 3px corner, 2rem tall; a select's arrow is drawn, a number has no spinner; pointed at, the pencil's line set 4px off. The caret is ink and the selection honey.
- **The slider**: a ruled ink line with one dot of paint in an ink outline, as a bee is drawn (the Almanac's). In the panel a slider is a tick stepped along its row's bar: an ink line through the bar, the row's height its target.
- **The screens**: words on the strip in soft ink; the one open in ink, a step heavier, over a 6px bar of honey along the strip's foot. Pointed at, the pencil ring keeps to the word, inside its own tab.
- **A disclosure's summary**: its label with a drawn line chevron, turning down when open.

### The Inspector

One card, as wide as the map's foot, in the ink outline with a 3px corner: the only box on the sheet (`src/ui/InspectorCard.tsx`, `inspector.css`; #569). Its height is one for each layout, chosen by the foot's own width (a container query): 9.5rem in three columns from 53rem and in four from 76rem, 14rem in two from 34rem, 23rem in one. At its left a cell in the side's colour, outlined in ink, holds the side's emblem, every stroke inside it (#571): the shell's sigil on its hue; on honey the emblem of the Hero that leads the hive, its own honey turned to the pale, or with no Hero the Heart's ring and dot; those on paint for the Heart. It is 7rem wide in four columns, 5.375rem in three, 4.5rem in two and one, 3.25rem on a phone. Four groups follow, ruled apart. *Who*: the heading, what is particular about the cell (`Malphas`, `Deposit ×8`, `Heart`, `Lilith’s heart`, or `Cell`) with a short note beside it (`level 12 + 3`), what may be done there at its right (`Beeline` with the pennant, `Build a Work`), whose the cell is and its depth, its class, a demon's rule, and the Heart's Queen powers (#575). *What decides it*: a lead, its label a caption with its numbers at the right over a bar (`Hold`, `To level 3`, `Hatching`); on the shell's cell the sum of what wears it, its net the card's largest figure at 1.25rem, and when it falls; on a held one its walls, a block each, and its honey. *The bees*: a table of castes, each its mark, its places on a small bar in its planet's hue, and those crowding. *What is happening*: a line each (`Breach acts 12:40`, `Raises unrest to 15`, `Falls to the next surge`). `Ground`, and a shell's name as a kind of cell, are never written. With no cell inspected it reads the Heart, and no cell of the map is marked for it (#573). Hekate's lines are shown in it while no cell is inspected. `docs/spec/02-shell.md` has what each kind of cell shows.

### The tending panel

Rows of marks and bars under three captions (`src/ui/MarkRow.tsx`, `mark-rows.css`; what only Buildings draws is in `buildings.css`).

**The Row Rule.** One grammar for every group. A row is five places on one line: its mark (1.375rem), its name with a small tag after it (5.5rem), a bar, its count (4.5rem) and its steps (4.75rem), in columns every row shares, so the names, the bars and the counts each read down the panel and an absent control leaves its place empty. A row says in its accessible name what its marks show, as a readout (`Soldiers · 7 · room 14 · wanted All`). A row with no bar keeps the mark's and the name's places and lays the rest out its own way. A count or a number wanted past its place takes its room from its own bar.

- **A bar** is a count against its room: a faint track (ink at 13%) 0.4375rem tall, filled from the left in ink or in its caste's own fill. The Inspector's lead has the same bar.
- **Bees** is one bar in the ink outline, a segment a caste as wide as its share, its planet's symbol and its count straight on its fill where they fit (the count goes first, then the symbol). A caste's fill is its planet's hue there, on its row's bar and on the strip, the workers' honey; a caste's mark is filled in the same hue.
- **Upgrades lead** (#500). An entry of the Honey and Buildings groups (a yield's deposits, a building; `src/ui/HoneyGroup.tsx`, `Buildings.tsx`, `buildings.css`; #500) is one row of two lines that reads from what the hive has to what it can buy: its mark, centred on both lines (a building's planet's symbol); its name with its level in soft ink (`6 + 3`, `comb 2`), and under it what it makes now (`strike 5.4/s`, or `every wall stands`); its caste's mark, count and room (`20 / 31`), and under them the caste's name; and the **upgrade button** (`src/ui/Upgrade.tsx`), 6.75rem wide over both lines, in one column down the panel. The button says its price, the largest figure on it, over what the next level gains (`+1.65/s`, or `+12 room` where the caste would make no more; #503), and is the one thing in the panel filled with honey, while it can be paid. Not yet payable it is dashed, with a line of honey along its foot as far as the honey saved reaches; a comb that would lose honey for now is outlined and not filled. In a session the box is gone, the words and the line of honey stay, and the words turn from soft ink to ink once the price is there. The caste's count is a control with no box, a chevron before the name: it opens the caste's settings under the row, one caste's at a time (the number wanted, `All` or a tick on the bar and −/+; the builders' priority, three choices; the next level in full, and what the chandlers' wax takes). What is set there and is not the default stands in ink in place of the caste's name (`25 wanted`, `to the front`). Under the bar of all the castes, the training queue is one line (`src/ui/TrainingQueue.tsx`, `training-queue.css`; #521): the next bees, first at the left, each a 1.5rem block cut from the bar above it, in its caste's fill and ink outline with its planet's symbol, those of one caste in a row together with their number; one with no room yet is dashed and hollow. At the right a plus and an outlined button for each caste whose building is raised add one at the end; pressing a block takes one out. In a session the buttons are gone and the line plays itself out. A yield's count of deposits opens its deposits the same way. A count and room too long for one line put the room under the count. The workers' count has nothing to set: they are every bee not trained, against the ground's places.
- **Front**: its word beside the caption. The aim is one row of four choices. `Unrest` is its number, with the shell's next surge small beside the name: when it comes, its husks and the wax each takes; pointed at, it rings the cells the surge would strike.
- **Honey's mark** is a hexagon filled with honey in an ink outline, before every price in the panel; a button that cannot buy draws it empty, and one filled with honey in ink.
- **A row ringed** is drawn with the pencil's loop.

### The session's control

One box at the strip's right in every mode. In tending: a banked breather at its left, a cup and its minutes in a place 5.5rem wide that is kept while none is banked; `Begin focus` in honey with the plan under its name; and a button that opens the sheet that begins a session. In focus: the one clock, which is the pause control, over the planet's symbol, the habit (or the planet's name) and the plan, standing against `End`, a long plan running left into the strip's middle. In a breather: the clock and `Return early`. The cells gained and lost are on the session's line.

**The sheet that begins a session** is a modal centred on a scrim, under its name: the seven planets as tiles in one row, symbol over name, the planet's hue a band at the foot, the chosen one filled; what the chosen one means, then what it strengthens (while none is chosen, what each of the seven suits, a line each); its habits as chips, `No habit` first and `New habit` last; five lengths as large choices in one row (`25`, `50`, `90`, `custom`, `untimed`); one line for what the session will do (`Banks · 10 min breather` with the cup), which is also where it says why `Begin` waits; then `Begin` in honey with `Close` quiet beside it.

### Reports

The honesty report and the return report are a modal card (at most 36rem) centred on a scrim of the sheet, the same dialog as the sheet that begins a session (`src/ui/Modal.tsx`). Under its header the return report plays the session back on a small map of plain cells, the hive's in honey and the shell's in its hue, over the session's own line, whole, its marks twice as tall: the run is inked from its start by the same clock and each mark drops as it is passed (whole at once with reduced motion, until pressed). Where a shell fell in the session a choice of two under it plays the whole hive. A card taller than the window opens at its top, its buttons held at the window's foot. The return report is set name at the left and numbers at the right, under a header in the ledger's figure. One whose session saw the shell fall leads with the fall and offers `Swarm` first, in honey, and `Keep tending` second; any other has `Tend` alone. A breather banked is read in its line and taken from the strip, never offered here (#400).

### The other screens

- **The Almanac** is drawn in the hive's idiom (#407): each planet's focus time in the planet's own hue (`planet-<id>`: Saturn indigo, Jupiter blue, Mars crimson, the Sun gold, Venus green, Mercury orange, the Moon silver), the same on both sheets, flat (#412); its symbol in ink beside it, so the hue is never the only sign; the calendar's days in honey, the time the hive is fed (#659). The seven stand as one comb of flat-sided cells, the Sun in the middle and the six where they stand on the Tree, each with its symbol, its level and its name in it, filled from its foot in a paler shade of its hue (62% on the light sheet, 42% on the dark, so its words are read on it) with the way to the next level, the one pressed an ink line inside its edge. Under it `All focus`: its sessions and the longest as its fact, three ledger figures, the day's the heaviest, one bar split between the planets with symbol and percent under each part that has room, and today against each intention set, a bar whose end is marked once met. A planet pressed takes that room: its level and the way to the next, its three figures, its 30 days as small columns from its first session (the days not yet come a faint tick, #412), its intention's field, and its habits, each with its time and a menu. Beside them, from 64rem, the calendar: a month in six weeks from a Monday always, so nothing under it moves, each day filled from its foot against the month's fullest, in honey or in the pressed planet's hue, the day shown in a heavy ink outline, today underlined, the days that cannot be opened faint with no outline. Under it one day, today unless another is pressed: its strip, a ruled line with each session a block flat in its planet's hue in an ink outline under its symbol, then its ledger, a row a session: when it began, its planet's symbol and name, its habit (pressed to change it, `Add habit` in soft ink where it has none), and a bar in its hue against the day's longest before its minutes. A breather is a cup, in soft ink, in the ledger once `Breathers` at the day's head is pressed, remembered by the browser.
- **The Grimoire** (#677): the index is its pages under four captions (Playing, Hollows, Lasting, The story), the open one 600 with a heavy ink rule at its side, a quiet dot before one not yet read. A page is its name (2rem), a sentence (1.25rem), and a drawing as wide as the page, 24rem tall at most: a piece of the map with a number in an ink disc by each thing the lines under it tell of, the same number before the line. Where the things don't stand together each line has a small drawing at its left instead. Then `What to do.` under a rule, and two folds, each under a rule: `The numbers`, and `More of its marks`, each mark 5.5rem tall with one line, `name · what is drawn`. The hollows' page is a row of sigils in bare cells, the one read filled with ink, and under it the woodcut (22rem) beside its words. Nothing is boxed.
- **The Tree** is the hive screen's other view (#504): it takes the map's place, the panel kept beside it, and scrolls there. Across its foot, the next hive, the second hive's slot and `Swarm` (#579, #602). Under them the Tree of shells: each shell its sigil in a small cell on its sphere's place, the paths thin ink lines, an unopened shell soft ink in a dashed outline of its hue, the marked one filled with ink. Under it each group under a rule and a caption; a row is its name and number over its effect, its button at the right.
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
