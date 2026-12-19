---
# The source of truth for the design: DESIGN.md wins. .impeccable/design-full.md holds the long form and a copy of this frontmatter; change a token in both (src/ui/design-files.test.ts checks they agree).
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

<!-- impeccable:design-map -->
Name: Mindhive
Colors: neutral: ground #f4efe2 (dark sheet #1c1a16), ink #22201c (dark #efe8d6), soft #5e584c (dark #a69e8c); the hive: honey #e8a316, paint #d9542b (dark #e0603a); on a side's ground: on-honey #22201c, on-her #f4efe2; each shell her own hue: shell-propylaia #5063ca, shell-lilith #a74696, shell-gamaliel #1a6fb2, shell-samael #047970, shell-aarab-zaraq #257a4b, shell-thagirion #616c80, shell-golachab #8954b2, shell-ghagsheblah #6e56d7, shell-choronzon #037687, shell-satariel #437186, shell-ghagiel #864bd3, shell-thaumiel #4a7274, shell-numbered #706783
Fonts: Jost 400 to 600 (body, readout, label, control, title, figure, clock); Noto Sans Symbols with Noto Sans Symbols 2 (symbol); monospace (save-text)
Spacing: hairline 0.15rem, xs 0.2rem, sm 0.5rem, md 0.75rem, lg 1rem, xl 2rem
Radius: none 0, control 3px
North Star: "The Dance Floor"
Split: one plain matte sheet, light by default and dark by choice, drawn the way bee researchers drew a hive. The map is a diagram read at a glance: flat honey, paint for the bees, her hue for the shell, every reading a mark with its own shape, four numbers. Everything round it is ink on the sheet under ruled lines and captions, one sans serif, no shadows, no gradients; the one box is the Inspector.
Browsers: the tokens are `light-dark()` and `color-mix()`, so Chrome and Edge 123, Firefox 120, Safari 17.5 or later (all from 2024 or earlier). There is no older-browser path.
Rules:
- The Side Rule. Hue means side and nothing else. Warm is the hive's: `honey` for its cells, `paint` for its bees and its Heart. Each shell is drawn in her own cold hue (`shell-<id>`, set on the map from `src/ui/sigils.ts`): her ground, her sigil, her husks, her bite. Only one shell is ever on the map, so a hue a shell still means side. Off the map the only hue is honey, on the session's control and under the open screen, paint on a caste's mark in the panel, and the side band down the Inspector's edge. Hue is never the only signal: every hued thing also differs in shape or mark, and the Inspector names the side in words.
- The Both Sheets Rule. Every colour is a token on `:root` in `src/ui/style.css`, written once as `light-dark(light, dark)`; the sheet follows the system unless the Almanac's setting picks one (`data-sheet`). Every mark reads on both: text meets WCAG AA on the sheet, on honey and on her ground at every depth; paint and every shell's hue stand 3:1 off both sheets (`src/ui/sheet.test.ts`); by CIEDE2000 every shell's hue is ≥ 30 from honey and from paint and ≥ 20 from the sheet and the ink (`src/ui/side-hues.test.ts`). What lies across both sides is cased in the sheet's ground. Her ground darkens with depth by sinking toward black (34% at her deepest on the light sheet, 14% on the dark); the hive's honey pales as warmth falls.
- The Four Numbers Rule. Nothing is written over a cell but a number, and four are drawn and no others: warmth, on the hive's cells of the front; the time left, in a struck cell, only while it is falling; soldiers striking against how many may, across an edge, only where fewer strike than may; the time to her next husk, at the foot of her heart. `src/ui/map-numbers.test.tsx` guards it.
- The Channel Rule. One reading, one mark, one place. Every cell keeps the same places: drops at its head, its own mark in the middle (a building, a site, an elite, a heart, the rally marker), its number below the middle, pips at its foot, walls on its sides; bees in the middle, or to the right of a mark that is there. A cell's level is pips and a building's level is bars. A mark keeps one size and one place through tending, focus and a breather.
- The Contest Rule. A wall is the hive's: a side of its cell inked thick for each full wall, a scaffold thin with its wax inked along it, a wall it could hold dotted. A cell that would not stand her next husk carries her bite, a notch in her hue. A cell of hers the hive strikes carries two lines along its hexagon, from the top corner clockwise: the outer the hold left, the inner the strike, with a tick where her recovery stands. Past the tick it is falling, and only then is its time written. A husk is a dart in her hue on a dotted path, with a ring in her hue round the cell it flies at.
- The Tier Rule. Bees are counted like change: a mark for each hundred, ten and one of a caste at a post, three to a row where there is room; a champion a star, each singly. A worker is a dot, a builder a diamond, a soldier a dart pointing where it strikes, a nurse a square; small for one, large for ten, ringed for a hundred; soldiers that harry are hollow, across the edge. A stack too large for its room is drawn smaller, every mark by the same amount, so none covers another; under half size it leaves out its small change (`stack` in `src/ui/marks.ts`), and the Inspector gives the exact counts. Over the Heart a bee is honey. A mark keeps its identity and travels over held ground; it never jumps.
- The Motion Rule. Three layers and nothing else, and nothing idles. Simulation: marks travel at about a cell a second and stand still at their posts. Flourish: one short mark, under 600 ms and never looping, for a change on the map (a cell taken waggles once, a building rises or is lost, her heart falls). Response: a struck cell's line grows along the hexagon, a pencil ring is drawn on (under 200 ms), `Fit` glides. No shimmer, breathing, glow or flash. Under reduced motion each is an instant swap.
- The Pointing Rule. Pointing at a cell draws a loose pencil ring round it, previews it in the Inspector, and draws a lighter ring round each cell it acts on. A click selects it: a full ink outline. A touch selects and never points. Pointing at or focusing a row of the panel rings its cells on the map; selecting a cell rings the rows that act on it. By keyboard the map is one stop, the arrows walk its cells, focus previews and draws the heavy straight focus ring, and a cell focused out of view is panned into it. No tooltips, and no legend on the map: the Grimoire draws each mark on the page of the thing it marks.
- The State Rule (buttons, the screens, every choice). Unavailable is soft ink in a dashed outline; available, ink in the solid 1.5px outline; pointed at, the pencil ring round it; pressed, the outline a step heavier; **on, filled with ink, its words in the sheet's ground and a step heavier**; the session's control, filled with honey; keyboard focus, a heavy straight ink ring. A state differs from every other by more than colour.
- The One Face Rule. One text family at three weights: 400 for words, 500 for names and controls, 600 for the number that matters and for what is on. No second text face, no italic.
- The Tabular Rule. Every figure is lining and tabular (`font-variant-numeric: tabular-nums lining-nums` on the body), so counts tick without the line moving.
- The Ruled Line Rule. Rules divide; boxes don't. A group sits under a ruled line and a caption (0.6875rem capitals, tracked, soft ink). The sheet is flat: no shadow, no gradient, no surface behind a group. The one box is the Inspector; a dialog or a report is the sheet again in the ink outline.
- The No-Shift Rule. Nothing on the hive screen changes size or position when a number, a mode or a selection changes, or a group is disclosed: fixed slots, never rows that come and go. The top strip is one height in every mode, each ledger slot keeps its width (empty in the bivouac), the session's control is one box whatever it holds, the session's line keeps its row, the Inspector is always there at one size (blank with nothing selected), the map does not move or resize between modes, a group disclosed takes its place at its turn in the order and never above one already shown, and a report owed is a modal over the whole screen; `npm run measure -- --layout` guards it.
Map:
- The hive's cells are flat honey, the sheet showing as a seam between them; the Heart is the one painted cell, a ring and a dot. A cell's level is one to three pips at its foot.
- The shell's ground is her hue, darker with depth; her heart her darkest with her sigil on it, an original drawing (never copied from an occult source or another game); taken, her sigil lies in ink on the hive's honey. Her alarm is ticks round her sigil, the steps reached inked heavy.
- A deposit is two small hexagons at the head of the cell for ×4, three for ×8. Stout is a solid block, close two brackets, mending a cross in a dotted ring.
- A building is one ink mark a kind (nursery, lodge, armoury, comb, chandlery, nectary) with one to three bars under it for its level; a site is the same mark in dashed outline. One function draws both (`Building` in `src/ui/mapArt.tsx`). The rally marker is the waggle dance: a dotted figure of eight with a zigzag through it.
- The map takes everything at the left and opens fitted to the shell's whole ground, her heart in view; zoom and pan are never locked by the mode of play. The session's line runs between it and its foot; the foot holds the Inspector at its left, `Fit` and the planet row at its right.
Don't:
- Don't use hue for state, emphasis, warning or decoration, or give anything but the hive and the shell a hue.
- Don't write a word on the map, or a fifth number.
- Don't add a shadow, a gradient, a glow, a blur or a surface behind a group, and don't box a group.
- Don't add a tooltip, a floating card, explanatory text on hover or a legend over the map. Pointing at a cell previews it in the fixed Inspector and a click selects it (The Pointing Rule); the Grimoire is the key.
- Don't animate what isn't changing, loop anything, or run a flourish of 600 ms or more.
- Don't draw a face, a mascot or scenery.
- Don't copy a sigil from an occult source or another game.
- Don't add a second text face, an italic, or a colour outside the tokens.
- Don't let a number, a mode, a selection or a disclosure move anything.
Do:
- Do draw a new element in ink on the sheet first, under a rule and a caption, and ask whether it needs anything more.
- Do give every new reading on the map its own mark with its own shape, one place in the cell, and a figure on its Grimoire page.
- Do check every mark on both sheets, at 1280×800, at the size the map draws it.
- Do say the side in words wherever it is named, so hue is never the only signal.
- Do set every changing number in the `name · number · effect` shape, in a slot as wide as its longest run.
- Do let the focus clock be the pause control, and `Begin focus` start a session at once from the plan (habit and length kept between sessions), with a button beside it that opens the plan.
- Do lay the hive screen out as one frame: the top strip (honey and bees as ledger figures, the Goal, the screens, and the session's control over the panel's column); the map at the left over the session's line and its foot; one column at the right (`clamp(20rem, 30vw, 25rem)`) holding the tending panel in four groups, **Bees**, **Front**, **Build**, **Strength**, then royal jelly beside `Swarm`. In focus and a breather the session view takes the panel's box: the clock, large, then **Gained**, **Built** and **Lost**. From 768×600 the page never scrolls; from 1280×800 an ordinary tending needs no scrolling inside the panel. On a phone, one scrolling column: the session's control, the ledger, the map, the Inspector, the panel.
- Do disclose the groups as philosophy's Disclosure says, each taking its place at its turn and never moving after. Outside tending every group stays viewable and draws its controls unavailable.
- Do style fields once, globally: the sheet behind, the ink outline, a 3px corner, a drawn chevron on a select, no number spinner.
- Do keep every action reachable by keyboard, and every motion an instant swap under reduced motion.
Map: src/ui/style.css
Map: src/ui/sigils.ts
Map: src/ui/mapArt.tsx
Map: src/ui/marks.ts
Map: src/ui/GrimoireMarks.tsx
Map: src/ui/side-hues.test.ts
Map: src/ui/sheet.test.ts
Map: docs/design/philosophy.md
Map: docs/spec/02-shell.md
Map: assets/icon.svg
Full: .impeccable/design-full.md (read a section when you need its detail)
