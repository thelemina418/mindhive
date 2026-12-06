---
# The source of truth for the design: DESIGN.md wins. .impeccable/design-full.md holds the long form and a copy of this frontmatter; change a token in both (src/ui/design-files.test.ts checks they agree).
name: Mindhive
description: An alchemical emblem plate in honey-gold line on near-black, where only moving qi carries colour.
colors:
  ground: "#0b0a08"
  gold: "#c9a45c"
  qi-raw: "#f1e3b4"
  element-fire: "#d4466a"
  element-water: "#4f8fd6"
  element-air: "#e67e22"
  element-earth: "#3d7f35"
  element-spirit: "#bee9f4"
  highlight: "#a47de0"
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
    height: "6.5rem min"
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
Colors: primary: gold #c9a45c; tertiary: qi-raw #f1e3b4; neutral: ground #0b0a08; tertiary: element-water #4f8fd6; tertiary: element-air #e67e22; tertiary: element-earth #3d7f35 (+3 more in the sidecar)
Fonts: EB Garamond (body, readout, label, clock); Noto Sans Symbols with Noto Sans Symbols 2 (symbol); monospace (save-text)
Spacing: hairline 0.15rem, xs 0.2rem, sm 0.5rem, md 0.75rem, lg 1rem, xl 2rem
Radius: none 0
North Star: "The Engraved Plate"
Rules:
- The Reagent Rule. Hue means element and nothing else. Beyond qi in motion, an element-locked qliphah's symbol and its broken stroke (no fill) take its element's hue: the hue still means element, and the symbol is present.
- The Highlight Exception. Violet means a highlighted path and nothing else; it appears only while a highlight is on. It is the one named exception to the Reagent Rule (spec 13).
- The One Gold Rule. There is one gold.
- The Glyph Rides With the Hue Rule. An element's colour never appears without its alchemical glyph somewhere it can be read, so colour is never the only signal.
- The Single Face Rule. One serif family, one weight, three sizes (clock, label, body).
- The Tabular Rule. Every element that shows a changing number sets `font-variant-numeric: tabular-nums`, so counts tick without the line jittering.
- The Burin Rule. Depth is a stroke, not a shadow.
- The Mote Check. The six qi hues stay apart as motes: by CIEDE2000, each ≥ 40 off the ground and every pair ≥ 15 (nearest Spirit–raw qi 25.4), Earth ≥ 35 off raw qi (38.4), and every element hue ≥ 15 off gold (nearest Air 17.1); `src/ui/qi-hues.test.ts` guards it.
Elevation:
- Line weight carries importance: unmapped 0.3, qliphah 0.5, ordinary cell 0.6, open 0.9, Heart 1.1, available 1.4, inspected 1.6 (all in SVG units).
- Size carries amount (spec 18): a qi dot's radius follows the qi on its step on a log scale against the map's strongest flow, 0.06 to 0.15 of a hex; drained qi fades out beside the qliphoth that take it.
- Opacity carries distance: unmapped cells at 0.08, a qliphah's hatching and averse glyph at 0.24 (its outline, lock and resistance at full strength).
- A warded qliphah (the Wards vow, #197) carries an unbroken inner hex, gold only, at 0.4 and full strength, inside its broken stroke; its Inspector's resistance line ends ` · bound by Wards`.
- A lit decan (#208) is drawn while lit as a gold line, 0.4 wide at 0.45, through the centres of the cells forming its shape: open for a line of three, closed for a triangle or a ring of six. It sits over the cells and beneath the paths and the qi, and takes no clicks; the Inspector of a cell forming it names it. Decans are found, never bought: the Zodiac table has no decan columns.
- Paths are drawn on highlight alone (spec 13): none by default; a highlighted path, through a hovered or inspected cell or by its letter hovered or inspected, is drawn in violet, its line at 0.9 and its letter at full strength, and its letter by the map takes violet with it. Nothing else dims.
- Hovering a readout highlights what it acts on (spec 18). A mouse or pen over a planet's Dignity multiplier in the planet bar keeps that planet's glyphs at full strength with their outline at the available weight (1.4), and the cells of every route through them at full strength; every other mapped cell, and the qi of every other route, drops to 0.25 over the usual 150ms. It is drawn in weight and opacity alone, so it takes no hue and no violet. An element's readout (#199) does the same for the glyphs of its affinity. An open sign's cell (#211) does the same by its modality: a cardinal sign, each glyph tinting its element; a fixed sign, where each route first takes that tint, and the route on; a mutable sign, the cells where its element's qi is tinted another. A sealed sign acts on nothing and highlights nothing. Touch has no hover, so it shows nothing there.
- A click on a glyph or sigil on the map inspects it and nothing else (spec 16); a double-click picks it up, as it targets a qliphah, and on touch so does a second tap on the selected glyph. A press drags it; a held glyph clicked onto another swaps. The planet row still picks up on a click.
- A held glyph is a whole hex at the map's zoom, its glyph and variety inside; over a cell it may go to it snaps there as a ghost placement, a dashed hex with its marks at 0.7. Its preview draws every path the placed glyph would be on (lit, strengthened, or already lit through that cell) highlighted; a path it would break is dashed and faint, line and letter at 0.25, in gold. Among the letters by the map an unlit letter is at 0.4, a lit or gained one at full strength, and a lost one at 0.2.
- While a glyph is held, each free cell it may go to shows at its centre the honey/s placing it there would add in a focus session (`+3.2/s`, `−0.4/s`, `±0/s`), gold at the resistance's size; a loss at 0.55 and no change at 0.4. The best cell (every one tied for it) is engraved with a second line just inside its outline, 0.4 wide. The cell the held glyph is snapped into shows its label on the ghost instead, above the glyph, at the ghost's 0.7.
- The planet bar (spec 14): the arc block (the arc's name in small caps over what the next arc needs at the label size, a gold rule after it), then the planets. Under a planet's `left/allowance`, its Dignity as its multiplier in text at the label size (`×1.2`, #193), never as tokens a level could be mistaken for; at `×1` and 0.45 while it has none, ☉'s too, so the row never shifts as it grows. The habit's planet has a small gold lozenge before it. The Inspector names the next step and the time to it (`next ×1.3 in 4.0 h`). A rectified planet wears a second, thin ring outside its level ring until the swarm. Its name carries the Dignity factor and `rectified ×1.5`, so neither rests on the drawing alone.
- The Hour's planet (spec 15, #188): at full stroke in every mode, its level ring drawn whole, and a short gold bar (1rem by 2px) beneath it on the button's bottom edge, like a tab's underline. No box: the bar sits out of the flow, so the row never shifts as the Hour moves. Its name ends `Hour` and its glyph, so the mark never rests on the drawing alone.
- The path letters stand by the map, not in the bar: a column over its left edge, grouped by arc under gold rules; on phones (below 768×600) a row across its top. Each letter sits on the ground, so a cell beneath it never reads through.
- On the Grimoire's Tree, a path possible in this arc is at 0.45 and one locked to a later arc at 0.25, dashed; an active one is at full strength.
Don't:
- Don't use hue for state, emphasis, warnings or decoration.
- Don't add tints or shades of gold as tokens; vary opacity and stroke width instead.
- Don't fill hexes, panels or buttons with colour, and don't add drop shadows, gradients or glows.
- Don't round corners on any HTML element.
- Don't add hover tooltips; inspection is a click into the Inspector (an element level, zodiac sign or Queen item also previews there on hover or keyboard focus, and only its click buys; on touch the first tap selects and the second, or the Inspector's `Buy · <cost>`, buys). Two SVG `<title>`s are the named exceptions (spec 14): a revealed path on the Grimoire's Tree names itself, and the fog names what lifts it.
- Don't add a second text typeface, bold weights, or sizes beyond clock, label and body.
- Don't leave controls in the browser's default grey button style.
Do:
- Do draw every new element as gold line on the ground first, and ask whether it needs anything more.
- Do express state with the outline grammar (muted, clear, inset, engraved, broken), changing stroke width, dash and opacity.
- Do keep element hues on qi in motion, and pair every hue with its element glyph where it is named.
- Do set every changing number with tabular numerals, in the `name · number · effect` shape.
- Do let the focus clock be the pause control: a boxless button named Pause or Resume, with an engraved two-bar or outline-triangle mark beside the digits. There is no separate Pause button.
- Do let Begin focus start a session at once from the plan (habit and length kept between sessions), with `▾` beside it to change the plan; in tending the clock shows the plan's length with its habit beside it at the label size, and in focus the status word carries the habit (`In focus · Writing ☉`). On phones the habit yields first.
- Do keep the hive's standing settings in the map-edge toolbar (spec 16), never in the side column: `Tithe · Light Even Heavy`, `Auto-buy · on`, `Auto-swarm at N jelly`, then the zoom cluster, in words at the label size (an icon may sit beside the words, never in their place; the chosen tithe takes the double rule). From 768×600 it takes its own line under the map, right-aligned left of the column, the map giving it the height; on phones it falls under the map. Each appears as disclosed and is drawn disabled outside tending.
- Do let the docked Inspector fill the side column (spec 16): from 768×600 it takes all the height the panel beneath it leaves, cut to whole lines, and never less than its 6.5rem minimum.
- Do keep the planet bar to one line: the arc block, the planets, the sigils. It fits without scrolling from 768 wide and scrolls sideways as one on phones. The path letters live by the map.
- Do keep the phone bar to one row (status · clock · main action), with the views as a tab-grammar strip under the ledger; the two-column, no-scroll layout holds from 768×600.
- Do style form fields once, globally: ground behind, a 1px gold rule, square corners, the serif, a drawn line chevron on a select, no number spinner. Lay a form on a grid, labels (small caps) in one column and controls aligned in the next, actions right under a faint rule.
- Do give a browsing view two panes from 768px (an index at the left in the tabs' grammar, the item at the right, each scrolling inside itself); on a phone, the index or the item, with a way back.
- (+4 more)
Map: src/ui/style.test.ts
Map: docs/design/philosophy.md
Map: assets/icon.svg
Full: .impeccable/design-full.md (read a section when you need its detail)
