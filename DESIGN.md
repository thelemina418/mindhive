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
    fontFeature: "tnum, lnum"
  readout:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "0.9375rem"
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
  clock:
    fontFamily: "'Jost', 'Century Gothic', sans-serif"
    fontSize: "2.25rem"
    fontWeight: 400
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
    rounded: "{rounded.none}"
    padding: "0.25rem 1rem"
    height: "5rem"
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
  allowance-readout:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.readout}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.5rem"
  allowance-readout-picked:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.control}"
    padding: "0.2rem 0.5rem"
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
Colors: primary: gold #c9a45c; neutral: ground #0b0a08; the hive: hive #f1e3b4 (honey), wax #a0742f, brood #2a1806; each shell its own hue: shell-propylaia #d4808c, shell-lilith #b9a6d4, shell-gamaliel #8fa8d8, shell-samael #7fc4b0, shell-aarab-zaraq #8cc490, shell-thagirion #b4b8c4, shell-golachab #d085a8, shell-ghagsheblah #7f8ee0, shell-choronzon #6fbcc0, shell-satariel #9aa6b8, shell-ghagiel #c09ae0, shell-thaumiel #d4dcec, shell-numbered #a29ab0
Fonts: EB Garamond (body, readout, label, clock); Noto Sans Symbols with Noto Sans Symbols 2 (symbol); monospace (save-text)
Spacing: hairline 0.15rem, xs 0.2rem, sm 0.5rem, md 0.75rem, lg 1rem, xl 2rem
Radius: none 0
North Star: "The Living Hive"
Split: the map is the centrepiece and the only living thing on screen, filled and textured; everything around it (the session bar, ledger, Inspector, tending panel, Grimoire, Almanac) is chrome, gold line on near-black, one serif, no shadows, no rounded corners.
Rules:
- The Side Rule. Hue means side and nothing else. Warm is the hive's: honey (`hive`) for its walls and teeth on the front, beeswax (`wax`) for its comb, brood-dark (`brood`) for its buildings, Heart and bees. Each shell is drawn in her own cold hue (`shell-<id>`, set on the map from `src/ui/sigils.ts`): her ground, her walls, her teeth, her sigil. Only one shell is ever on the map, so a hue per shell still means side. Hue is never the only signal: the hive is comb and the shell one mass, every hued thing also differs in shape or mark, and the Inspector names the side in words. The chrome takes no hue.
- The Channel Rule. On the map one channel carries one meaning: hue is side; fill is held ground (the hive's cells wax, the shell's fill darkening with depth, where she holds harder); inner texture is a deposit's yield (pits: three for ×4, six for ×8); walls and teeth along the edges where the sides meet are the contest; a centre silhouette is a building, one shape per kind; the same silhouette in outline only is a site; tiered marks are bees, caste by shape.
- The Contest Rule. Every front cell shows its hold from the first second: on each edge where it meets the other side, a wall in its side's colour as long as its hold (a whole edge at full hold). Teeth go only on the side being struck (#319): the hive's teeth bite in across a struck shell cell's walls from the first second it is struck, one to three by strike ÷ recovery (one holds, two falls slowly, three falls); her teeth bite in across a hive cell's walls only where her push back beats its recovery (two falls slowly, three falls). A wall with no teeth is ground not being felled.
- The Tier Rule. Bees are counted like change: a mark for each one, ten and hundred of a caste at a post, three to a row like dice pips. A worker is a dot, a soldier a triangle pointing on, a nurse a diamond; a ten is larger, a hundred hollow round a core. Workers are drawn quieter than soldiers and nurses. A mark keeps its identity and travels over held ground; it never jumps.
- The Motion Rule. Three layers and nothing else. Simulation: marks travel at about a cell a second and drift slightly at their posts. Flourish: one short mark, under 600 ms and never looping, for each change on the map (a cell changing side recedes from the edge it was taken across, a building rises or is lost, her heart falls). Response: the map answering the pointer. No shimmer, breathing, glow, flash or idle animation. Under reduced motion every flourish and response is an instant swap and the marks don't drift.
- The Pointing Rule. On desktop, pointing at a cell lifts it slightly (about 4–5%, over about 100 ms, its outline one step brighter and thicker, above its neighbours; never a shadow), previews it in the Inspector, and lightly marks the cells it affects. A click pins it. On touch the tapped cell keeps the brighter outline without the lift. No tooltips, and no legend on the map: the Grimoire's plate "The map" is its key.
- The State Rule (the chrome: buttons, the views, every choice). A muted outline is unavailable, a clear outline available, a faint gold wash pointed at, a **solid gold fill with near-black text selected or on** (the chosen push, the chosen view, the chosen length, the shell chosen, a pressed toggle, the building armed to move), an engraved double line owned. The fill means only "this one is on". One gold, no shadows, no rounded corners. The map keeps its own grammar (the Channel Rule); the cell selected for the Inspector takes one bright line round it in its own side's light colour (the honey on the comb, her hue on her ground).
- The One Gold Rule. There is one gold.
- The Single Face Rule. One serif family, one weight, three sizes (clock, label, body).
- The Tabular Rule. Every element that shows a changing number sets `font-variant-numeric: tabular-nums`, so counts tick without the line jittering.
- The Burin Rule. In the chrome, depth is a stroke, not a shadow.
- The No-Shift Rule. Nothing on the hive screen changes size or position when a number, mode or selection changes, or a section is disclosed: fixed slots, not rows that come and go. The session bar is one row at one height in every mode (breather included), the ledger's strip one height, each ledger slot keeps its width (empty in the bivouac, so Royal jelly keeps its place), the Inspector is always there at one size (blank with nothing selected, keeping its height, so the map never jumps; its actions never scroll out of it), the tending panel one box whatever it holds (a section disclosed takes its place at its turn in the order, never above one already shown), and a report owed is a modal over the whole screen (#324), so it pushes nothing; `npm run measure -- --layout` guards it.
- The Mote Check. The side colours stay apart as motes, by CIEDE2000: the honey and every shell's hue each ≥ 40 off the ground and ≥ 15 off gold, every shell's hue ≥ 15 off the honey (nearest: A'arab Zaraq 20.7), and the brood ≥ 25 off the wax it is drawn on (35.6); `src/ui/side-hues.test.ts` guards it.
Map:
- The hive's ground is beeswax comb: each cell a soft wall of wax (`wax`, drawn at 88% with a round 1.5 stroke), the ground showing between cells. A deposit is pitted, the pits a darker wax.
- The shell's ground is one unbroken mass: her hue sunk toward the ground (62% shallow, 90% at her deepest), its cells told apart only by a faint seam. Her sigil, an original drawing (never copied from an occult source or another game), is cut large and faint through her ground, so the hive erases it as it takes the ground, and drawn on her heart in her hue; once her heart is taken it lies brood-dark on the wax.
- The Heart is two brood-dark hex lines inside its comb. Buildings are solid brood-dark silhouettes, their cut (a gate, a hub, a fleck) in the wax; a site is the same silhouette in outline only, brood-dark on the comb, honey on her ground. One function draws both (`Building` in `src/ui/mapArt.tsx`).
- The rally marker is a small pennant, brood-dark on the comb, honey on her ground.
- The map fills its space and opens fitted to the ground in play, her heart in view; zoom and pan are never locked by the mode of play. Under it one fixed line holds `Fit`.
Don't:
- Don't use hue for state, emphasis, warnings or decoration, and don't give the chrome a hue.
- Don't add tints or shades of gold as tokens; vary opacity and stroke width instead.
- Don't fill panels or buttons with colour, and don't add drop shadows, gradients or glows anywhere. The one fill in the chrome is the State Rule's solid gold: selected or on. Fills belong to the map.
- Don't round corners on any HTML element.
- Don't add a tooltip, a floating card, explanatory text on hover or a legend over the map. Pointing at a cell previews it in the fixed Inspector and a click pins it (The Pointing Rule); the Grimoire's plate "The map" is the key.
- Don't animate what isn't changing: no shimmer, breathing or idle motion, and no flourish of 600 ms or more.
- Don't copy a sigil from an occult source or another game.
- Don't add a second text typeface, bold weights, or sizes beyond clock, label and body.
- Don't leave controls in the browser's default grey button style.
Do:
- Do draw every new element of the chrome as gold line on the ground first, and ask whether it needs anything more.
- Do give every new mark on the map one channel of the Channel Rule, and a figure on the Grimoire's plate "The map".
- Do express a control's state with The State Rule (muted, clear, wash, fill, engraved).
- Do say the side in words wherever it is named, so hue is never the only signal.
- Do set every changing number with tabular numerals, in the `name · number · effect` shape.
- Do let the focus clock be the pause control: a boxless button named Pause or Resume, with an engraved two-bar or outline-triangle mark beside the digits. There is no separate Pause button.
- Do let Begin focus start a session at once from the plan (habit and length kept between sessions), with `▾` beside it to change the plan; in tending the clock shows the plan's length with its habit beside it at the label size, and in focus the status word carries the habit (`In focus · Writing ☉`). On phones the habit yields first.
- Do lay the hive screen out as one frame (#301): the session bar and the ledger's strip fixed at the top; beneath them the map takes everything at the left, with one fixed line under it (`Fit`); between the ledger and the map, across the frame, the Inspector (#323): an unboxed strip at one fixed height, a heading that leads with what the cell is (`Deposit ×8 · Lilith’s · depth 4`) and two lines of aligned label/value rows flowing across in columns, its actions at its right end in tending only; one fixed column at the right (`clamp(20rem, 27vw, 25rem)`) holds the tending panel (#322): one box, scrolling inside itself, of three headed sections, `Orders`, `Buildings`, `Strength`, in that order, and `Swarm` under them once a shell has fallen. No section collapses. The session bar keeps only the cadence. The bivouac keeps the frame, its panel in the panel's place; the panel opens with the ladder drawn as the Tree of Life (#327): each shell a small cell of her ground in her hue on her sphere's place, the paths plain gold line, an unopened shell faint, the chosen one gold-filled, the selected one ringed in her hue, a readout under it. From 768×600 the page never scrolls; on phones the Inspector falls under the map, unboxed, its rows stacked, 11rem tall, and the column under it; the map's box takes the formation's own aspect (bounded, so its height changes only between shells, #319).
- Do disclose the sections as philosophy's Disclosure says: the panel opens with the orders; Buildings appears under them when buildings would (spec 04, Placement and sites), Strength under Buildings when strength would, each never moving after. Outside tending every section stays viewable and draws its controls disabled.
- Do keep the phone bar to one row: in a session the clock leads and only End and what may be done now stay; in tending the plan yields first. The two-column, no-scroll layout holds from 768×600.
- Do style form fields once, globally: ground behind, a 1px gold rule, square corners, the serif, a drawn line chevron on a select, no number spinner. Lay a form on a grid, labels (small caps) in one column and controls aligned in the next, actions right under a faint rule.
- Do give a browsing view two panes from 768px (an index at the left in the State Rule's grammar, the item at the right, each scrolling inside itself); on a phone, the index or the item, with a way back.
Map: src/ui/side-hues.test.ts
Map: src/ui/sigils.ts
Map: src/ui/mapArt.tsx
Map: docs/design/philosophy.md
Map: docs/spec/02-shell.md
Map: assets/icon.svg
Full: .impeccable/design-full.md (read a section when you need its detail)
