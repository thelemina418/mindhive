---
# The source of truth for the design: DESIGN.md wins. .impeccable/design-full.md holds the long form and a copy of this frontmatter; change a token in both (src/ui/design-files.test.ts checks they agree).
name: Mindhive
description: An alchemical emblem plate in honey-gold line on near-black, where colour means only side: warm honey for the hive, one cold hue for the shell.
colors:
  ground: "#0b0a08"
  gold: "#c9a45c"
  hive: "#f1e3b4"
  shell: "#7d9fc4"
typography:
  body:
    fontFamily: "'EB Garamond', Georgia, serif"
    fontSize: "1rem"
    fontWeight: 400
  readout:
    fontFamily: "'EB Garamond', Georgia, serif"
    fontSize: "1rem"
    fontWeight: 400
    fontFeature: "tnum"
  label:
    fontFamily: "'EB Garamond', Georgia, serif"
    fontSize: "0.8rem"
    fontWeight: 400
    fontFeature: "smcp"
  clock:
    fontFamily: "'EB Garamond', Georgia, serif"
    fontSize: "2.25rem"
    fontWeight: 400
    fontFeature: "tnum"
  symbol:
    fontFamily: "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'EB Garamond', serif"
  save-text:
    fontFamily: "monospace"
rounded:
  none: "0"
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
    textColor: "{colors.gold}"
    typography: "{typography.readout}"
    rounded: "{rounded.none}"
    padding: "0.5rem 0.75rem"
    height: "10rem"
  button:
    backgroundColor: "transparent"
    textColor: "{colors.gold}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0.2rem 0.75rem"
  allowance-readout:
    backgroundColor: "transparent"
    textColor: "{colors.gold}"
    typography: "{typography.readout}"
    rounded: "{rounded.none}"
    padding: "0.2rem 0.5rem"
  allowance-readout-picked:
    backgroundColor: "transparent"
    textColor: "{colors.gold}"
    rounded: "{rounded.none}"
    padding: "0.2rem 0.5rem"
  session-clock:
    backgroundColor: "transparent"
    textColor: "{colors.gold}"
    typography: "{typography.clock}"
    rounded: "{rounded.none}"
    padding: "0 0.25rem"
    height: "2.75rem"
  form-field:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.gold}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0.2rem 0.5rem"
    height: "2rem"
  save-field:
    backgroundColor: "transparent"
    textColor: "{colors.gold}"
    typography: "{typography.save-text}"
    rounded: "{rounded.none}"
    width: "40rem"
---

# Design System: Mindhive

<!-- impeccable:design-map -->
Name: Mindhive
Colors: primary: gold #c9a45c; neutral: ground #0b0a08; tertiary: hive #f1e3b4; tertiary: shell #7d9fc4
Fonts: EB Garamond (body, readout, label, clock); Noto Sans Symbols with Noto Sans Symbols 2 (symbol); monospace (save-text)
Spacing: hairline 0.15rem, xs 0.2rem, sm 0.5rem, md 0.75rem, lg 1rem, xl 2rem
Radius: none 0
North Star: "The Engraved Plate"
Rules:
- The Side Rule. Hue means side and nothing else. Warm honey (`hive`) is the hive's life, its bees and the hold of its own front ground; one cold hue (`shell`) is the shell's push back and its cells' hold. Ground, Heart, deposits and every outline are gold line on the ground.
- The One Gold Rule. There is one gold.
- The Single Face Rule. One serif family, one weight, three sizes (clock, label, body).
- The Tabular Rule. Every element that shows a changing number sets `font-variant-numeric: tabular-nums`, so counts tick without the line jittering.
- The Burin Rule. Depth is a stroke, not a shadow.
- The No-Shift Rule. Nothing on the hive screen changes size or position when a number, mode, selection or tab changes: fixed slots, not rows that come and go. The session bar is one row at one height in every mode (breather included), the ledger's strip one height, each ledger slot keeps its width (empty in the bivouac, so Royal jelly keeps its place), the Inspector is always there at one size (empty with nothing selected), each tab has its own slot in the strip from the first frame, the panel one box whatever tab it shows, and a return report covers the column rather than pushing anything; `npm run measure -- --layout` guards it.
- The State Rule (the chrome: buttons, tabs, the views, every choice). A muted outline is unavailable, a clear outline available, a faint gold wash pointed at, a **solid gold fill with near-black text selected or on** (the tab on show, the chosen push, the chosen view, the chosen length, the shell chosen, a pressed toggle, the building armed to move), an engraved double line owned. The fill means only "this one is on". One gold, no shadows, no rounded corners. The map keeps its own line grammar (Elevation).
- The Mote Check. The two side hues stay apart as motes: by CIEDE2000, each ≥ 40 off the ground (nearest shell 52.3), ≥ 15 off gold (nearest hive 17.0), and ≥ 15 off each other (39.7); `src/ui/side-hues.test.ts` guards it.
Elevation:
- Line weight carries importance: unmapped 0.3, qliphah 0.5, ordinary cell 0.6, open 0.9, Heart 1.1, available 1.4, inspected 1.6 (all in SVG units).
- Opacity carries distance: unmapped cells at 0.08, a qliphah's hatching at 0.24 (its outline and resistance at full strength).
- A warded qliphah (the Wards vow, #197) carries an unbroken inner hex, gold only, at 0.4 and full strength, inside its broken stroke; its Inspector's resistance line ends ` · bound by Wards`.
- The planet row (spec 07): the seven planets in Tree order (♄ ♃ ♂ ☉ ♀ ☿ ☽), each its symbol and level (`♂ 3`) at the label size, in gold line only: no hue, no arc, no ring, no fill (The Side Rule). The planet the next session's habit is attuned to has a small gold lozenge before it. It shows nothing until the first planet grants an option, then stays in tending, focus, breathers and the bivouac, readable in two seconds. A click opens the planet in the Inspector: level and hours to the next, its blessing, the options it has granted, its next.
Don't:
- Don't use hue for state, emphasis, warnings or decoration.
- Don't add tints or shades of gold as tokens; vary opacity and stroke width instead.
- Don't fill hexes, panels or buttons with colour, and don't add drop shadows, gradients or glows. The one fill in the chrome is the State Rule's solid gold: selected or on.
- Don't round corners on any HTML element.
- Don't add hover tooltips; inspection is a click into the Inspector (a zodiac sign, decan or Queen item also previews there on hover or keyboard focus, and only its click buys; on touch the first tap selects and the second, or the Inspector's `Buy · <cost>`, buys).
- Don't add a second text typeface, bold weights, or sizes beyond clock, label and body.
- Don't leave controls in the browser's default grey button style.
Do:
- Do draw every new element as gold line on the ground first, and ask whether it needs anything more.
- Do express a control's state with The State Rule (muted, clear, wash, fill, engraved), and the map's with line weight, dash and opacity.
- Do keep the two side hues on what belongs to a side (bees, a front cell's hold, its notches), and say the side in words wherever it is named, so hue is never the only signal.
- Do set every changing number with tabular numerals, in the `name · number · effect` shape.
- Do let the focus clock be the pause control: a boxless button named Pause or Resume, with an engraved two-bar or outline-triangle mark beside the digits. There is no separate Pause button.
- Do let Begin focus start a session at once from the plan (habit and length kept between sessions), with `▾` beside it to change the plan; in tending the clock shows the plan's length with its habit beside it at the label size, and in focus the status word carries the habit (`In focus · Writing ☉`). On phones the habit yields first.
- Do lay the hive screen out as one frame (#301): the session bar and the ledger's strip fixed at the top; beneath them the map takes everything at the left, with one fixed line under it (what one dot stands for, `Fit`); one fixed column at the right (`clamp(20rem, 27vw, 25rem)`) holds the Inspector at the top at its fixed height, then the tabs `Orders · Strength · Buildings` and one panel, which scrolls inside itself. The bivouac keeps the frame, its panel in the panel's place. From 768×600 the page never scrolls; on phones the column falls under the map.
- Do disclose the tabs as philosophy's Disclosure says: the column opens with the Inspector and the orders (the strip empty: one tab is not a choice); Buildings appears when the build plan would, Strength when strength would, each in its own slot, never moving after. Outside tending the tabs stay viewable and each panel draws its controls disabled.
- Do keep the phone bar to one row: in a session the clock leads and only End and what may be done now stay; in tending the plan yields first. The two-column, no-scroll layout holds from 768×600.
- Do style form fields once, globally: ground behind, a 1px gold rule, square corners, the serif, a drawn line chevron on a select, no number spinner. Lay a form on a grid, labels (small caps) in one column and controls aligned in the next, actions right under a faint rule.
- Do give a browsing view two panes from 768px (an index at the left in the tabs' grammar, the item at the right, each scrolling inside itself); on a phone, the index or the item, with a way back.
- (+4 more)
Map: src/ui/side-hues.test.ts
Map: docs/built/design/philosophy.md
Map: assets/icon.svg
Full: .impeccable/design-full.md (read a section when you need its detail)
