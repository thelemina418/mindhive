---
# The full design file. DESIGN.md wins: it is the source of truth, and this frontmatter is a copy of its frontmatter (src/ui/design-files.test.ts checks they agree).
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

## Overview

**Creative North Star: "The Engraved Plate"**

The screen is a 17th-century emblem plate: thin honey-gold lines cut into a near-black ground, precise and restrained, never ornamental for its own sake. The hive is the plate's single figure, a field of flat-top hexagons in gold line art. Everything around it (the honey count, the Inspector, the allowance) is set in the same gold serif, as captions engraved beneath the figure. There are no fills, no gradients, no surfaces stacked on surfaces. Depth and state come from line weight, dash and opacity alone, as they would on a copper plate.

Colour is not decoration in this world; it is a reagent. **Hue means element, and nothing else.** Raw qi is a pale gold, and each element carries one colour, but colour only ever appears on qi in motion: the small dots travelling a route toward the Heart. A still hive in tending is entirely monochrome gold. When focus begins, colour enters the plate as movement.

Density is low and deliberate. The first screen shows exactly eight things (spec 10), and the plate grows only as the player earns it. Copy is dry readout (`name · number · effect`); the mystical voice lives in the names and glyphs (☉ ☽ ☿ ♀, the Hebrew path letters), never in sentences.

**Key Characteristics:**
- Two-colour plate: one gold voice on one near-black ground.
- Hue is reserved for qi in motion and always encodes element.
- State is drawn with outline grammar (muted, clear, inset, engraved, broken), never with fills or colour alone.
- Square corners everywhere; the only shape language is the hexagon and the line.
- One serif, set with tabular numerals for every readout.

## Colors

A two-tone engraving palette, plus a small reserved set of element hues that appear only as moving qi.

### Primary
- **Honey Gold** (`gold`): the engraver's line. Every stroke, every glyph, every word of text, every border. Its strength is varied through stroke width and opacity rather than through additional gold tints.

### Neutral
- **Plate Black** (`ground`): the ground of the plate, the page background and the inside of every hex. Warm, faintly brown, never pure black. It is also the "gap" colour in the inset ring of a picked allowance readout.

### Tertiary: Element hues (qi only)
- **Raw Qi** (`qi-raw`): pale parchment gold for untinted qi leaving a source.
- **Water** (`element-water`): a clear mid blue, qi tinted 🜄.
- **Air** (`element-air`, `#e67e22`): an orange, Mercury's colour in the Golden Dawn scales, qi tinted 🜁; every ☿ variety tints Air (spec 13). It was `#cdd332`, a lemon yellow, and before that `#d8d27a`, a pale straw only ΔE00 9.8 from raw qi (#100). The spec's rough target `#e08a2e` sat ΔE00 12.9 from Gold, under the floor; `#e67e22` stands 17.1 off Gold and 30.0 off raw qi.
- **Earth** (`element-earth`, `#3d7f35`): a deep leaf green, qi tinted 🜃. It was `#7a9a52`, a mossy green ΔE00 26.0 from raw qi, which read as raw qi at mote size in play; now 38.4, deeper (L* 60 → 48) and more saturated (C* 42 → 50) (#100).
- **Spirit** (`element-spirit`): a pale, luminous ice blue, qi tinted 🜀 (spec 07). Used by `.qi.spirit` and nothing else; `src/ui/style.test.ts` guards that. Colour-vision check (Machado et al. 2009 simulation at full severity, CIEDE2000 against raw qi, Water, Air, Earth, Gold and Plate Black): the nearest pair is ΔE00 23.1 (Water, tritanopia); under protanopia and deuteranopia the nearest is raw qi at 24.2 and 27.1. Spirit was first `#b48be8`, a violet, which failed: under protanopia it sat ΔE00 3.5 from Water, under deuteranopia 7.9.
- **Fire** (`element-fire`, `#d4466a`): a crimson rose, qi tinted 🜂 (#80, spec 13). Used by Fire-tinted qi and motes and by the 🜂 symbol. It was `#d9734a`, a burnt orange, ΔE00 22.4 from Gold and only 5.0–5.9 from Earth under red-green colour-vision simulation (Machado et al. 2009, full severity); moving it toward crimson rose takes it away from Gold (now 42.8) and from the new orange Air (34.1). The colour-vision figures have not been re-measured for the new value; the Glyph Rides With the Hue Rule keeps the 🜂 symbol beside it wherever it is named.

### Tertiary: Highlight (not an element)
- **Highlight Violet** (`highlight`, `#a47de0`): a highlighted path's lines and letter, only while a highlight is on (The Highlight Exception, spec 13). Not a qi hue.

**The mote check (#100, spec 13).** The six qi hues (raw qi, Fire, Water, Air, Earth, Spirit) are told apart as motes, dots a few pixels across and smaller at 0.8× zoom, where differences of hue shrink. With normal vision, by CIEDE2000: each stands at least ΔE00 40 off Plate Black (nearest: Earth 40.6), and every pair at least 15 apart (nearest: Spirit–raw qi 25.4, then Water–Spirit 28.4, Air–raw qi 30.0); Earth stands at least 35 off raw qi. Every element hue also stands at least 15 off Gold, so no element colour reads as the grid (nearest: Air 17.1, then Earth 32.5). `src/ui/qi-hues.test.ts` guards these floors against `style.css`, and that the values here match it.

### Named Rules
**The Reagent Rule.** Hue means element and nothing else. An element hue may appear only on qi in motion (and, when it is written as a tint, beside its element glyph). No button, border, state, warning or chart takes a hue. Two permitted uses beyond qi. The first (spec 04, #34): an element-locked qliphah's element symbol, drawn inside its broken stroke, takes that element's hue, since the lock names the element it accepts. The second (#93): that qliphah's broken stroke takes the same hue, with no fill, so the qi it wants reads at a glance; the hue still means element, and its symbol is present inside the stroke. Its hatching, resistance and everything else about it stay gold. Both cover the four element locks only: the Supernals' Spirit lock (spec 07) draws no symbol. Their three-circle mark already tells them apart, and the Inspector names the lock (`Spirit only`), so a 🜀 in Spirit's hue would add nothing and would put Spirit's hue on something other than Spirit qi.

**The Highlight Exception.** Violet means a highlighted path and nothing else; it appears only while a highlight is on. It is the one named exception to the Reagent Rule (spec 13): it is not an element and never tints qi. It is drawn on a highlighted path's lines and its letter, on the map and in the Paths strip, and goes when the highlight goes. It stands at least ΔE00 15 off every qi hue and Gold and 40 off Plate Black (nearest: Water 21.4); `src/ui/qi-hues.test.ts` guards it.

**The One Gold Rule.** There is one gold. Emphasis, dimness and state come from stroke width and opacity (from 0.08 for unmapped cells to full strength), never from a lighter or darker gold token.

**The Glyph Rides With the Hue Rule.** An element's colour never appears without its alchemical glyph somewhere it can be read, so colour is never the only signal.

## Typography

**Body Font:** EB Garamond, bundled with the build (Georgia as the fallback)
**Symbol Font:** Noto Sans Symbols, bundled with Noto Sans Symbols 2, for every planet, sign, element and alchemical glyph (Symbols 2 alone lacks ☽–♄, ♈–♓ and the alchemical block; it draws ☉ and ◇). Each sign is followed by U+FE0E so it is drawn as text, never as colour emoji (spec 09: before this, browsers drew ♈–♓ from Noto Color Emoji as filled coloured discs).
**Label/Mono Font:** the system monospace, only inside the save text field.

**Character:** One bookish serif carries everything, like captions set beneath an engraving. Hierarchy comes from position, the symbols in the text, and three sizes (spec 09), never from weight.

### Hierarchy
- **Clock** (400, 2.25rem, tabular numerals): the session bar's clock, the largest text on the screen.
- **Label** (400, 0.8rem, small caps): tab names, the session bar's status word, the ledger's names.
- **Readout** (400, 1rem, tabular numerals): honey count, allowance lines, Inspector lines. Shape is `name · number · effect`, e.g. `☉ Sol · 0 of 1 placed`.
- **Body** (400, 1rem): plain instructions and buttons (`Begin focus`, `Reload`).
- **Map glyph** (planet symbols, 8 units in the hive's SVG space, where a hex is 10 units centre-to-corner): the dominant mark in a cell.
- **Sanctum glyph** (7 units, full opacity, #93): the planet a sealed cell holds, in full gold above its dim qliphah so the planet reads at a glance. The sealed planet stays dim in the planet row.
- **Averse glyph** (7 units, dimmed, turned 180°; 5 units and raised 3.5 units on a locked shell, so the lock's 4-unit symbol keeps the centre): the planet whose averse shell a ring-4 corner holds (spec 07, #35). Gold only and dim, where a sanctum glyph is full gold, so it adds no hue and passes the colour-vision check by having none; it differs from a sanctum glyph by orientation, never by colour. Legibility check: ☉ turned over looks like ☉ upright and ☽ like ☾, but no planet's sanctum is sealed in a hive that lays shells (every planet is unsealed by then), so neither can be taken for a sanctum, and the Inspector names the shell (`Thagirion · averse of ☉`). A zodiacal shell (#45) shows its sign's glyph the same way, on rings 3 and 4. No sign's glyph stands upright anywhere on the map, so an inverted one cannot be taken for anything else, though ♊, ♋ and ♓ look much the same turned over; the Inspector names it (`Shalehbiron · averse of ♌`).
- **Supernal points** (the Supernals sanctum's three-point mark, spec 07, #36): gold at 45% opacity while dark; a lit point (Binah, Chokmah, then Kether) rises to full opacity, the same gold. Lit is told by opacity, never by hue, so the mark keeps the Reagent Rule.
- **Path letter** (3.6 units, 70% opacity): the Hebrew letter at the midpoint of an active path.
- **Variety name** (2.6 units, letter-spacing 0.1 unit): the small caption under a placed planet glyph.
- **Save text** (monospace, inherits size): the export/import blob only.

### Named Rules
**The Single Face Rule.** One serif family, one weight, three sizes (clock, label, body). Don't add a display face, bold, or italics to build hierarchy; use placement, size, symbols and the hive itself. The symbol font draws glyphs only, never words.

**The Tabular Rule.** Every element that shows a changing number sets `font-variant-numeric: tabular-nums`, so counts tick without the line jittering.

## Layout

Spec 09 sets the frame, as follows.

- **Session bar** at the top of every view but the Finale, with a fixed height: status word left, clock centre (in focus, the clock itself pauses and resumes), the main action then the views right, and a gold progress hairline along its bottom edge. It reports state; its buttons name their action.
- **Ledger** strip beneath it: the hive's stores and the Goal, with Swarm.
- **From 768×600 up** (48rem wide, 37.5rem tall): the page never scrolls. The map fills the left and centre to the height left under the bar and ledger. A side column (`clamp(18rem, 30vw, 24rem)`) on the right holds the docked Inspector, then the tending panel (tending), the focus panel (focus) or the calm line (breather), and scrolls inside itself.
- **The map-edge toolbar** (spec 16) along the map's lower edge: the standing settings (`Tithe · Light Even Heavy`, `Auto-buy · on`, `Auto-swarm at N jelly`), each as disclosed and drawn disabled outside tending, then the zoom cluster, in words at the label size, each on the ground. From 768×600 it takes its own line under the map, right-aligned left of the side column, and the map gives it the height, so it covers no cell at fit; on phones it falls under the map. The side column holds no setting.
- **Below that, the phone column** (bar, ledger, views strip, map, Inspector, panel). The bar is one row, status · clock · main action, stuck to the top. The views (Hive · Almanac · Grimoire) leave the bar for a quiet strip under the ledger in the panel tabs' grammar; they return to the bar from 72rem (1152px) wide. The panel's tabs scroll sideways.

Spacing is small and quiet: 1rem between blocks, 0.5rem to 0.75rem inside the Inspector, 0.15rem between Inspector lines. There is no card layout; the side column is divided by 1px gold rules, not by surfaces.

## Elevation & Depth

Flat. There are no drop shadows and no layered surfaces. Depth is drawn the way an engraver draws it: with line weight and with how present a line is.

- **Line weight** carries importance: unmapped 0.3, qliphah 0.5, ordinary cell 0.6, open 0.9, Heart 1.1, available 1.4, inspected 1.6 (all in SVG units).
- **Opacity** carries distance: unmapped cells at 0.08, a qliphah's hatching and an averse shell's glyph at 0.24, active paths at 0.35. A qliphah's broken outline, lock and resistance draw at full strength, so its marks read (#100).
- The only `box-shadow` in the system is an inset double ring on a picked allowance readout, and it reads as a second engraved line rather than a shadow.

### Named Rules
**The Burin Rule.** Depth is a stroke, not a shadow. If something must stand forward, give it a heavier or doubled line; if it must recede, thin it, dash it or dim it.

## Shapes

Square corners on every HTML element (0 radius). The hexagon is the only figure, flat-top, drawn at 94% of its cell so a hairline of ground separates neighbours.

The state grammar is a vocabulary of hex lines:
- **Muted** (thin, dim): unavailable or unmapped.
- **Clear** (heavier solid): open and available.
- **Inset** (a second hex at 78%): picked up.
- **Engraved** (a second hex at 70%, both at 1.1): the Heart, owned.
- **Broken** (dashed 1.6/1.4): a qliphah, sealed. The point-down inner triangle was removed in spec 09; the dashed outline alone says sealed.
- **Lattice** (a single dot at each corner, fading toward the map's edge): unmapped.

A cell carries **one mark at its centre**: a sanctum's planet glyph, else a shell's averse glyph, else an element lock. When a cell is element-locked, the lock keeps the centre and the sanctum or averse glyph moves to a small mark at the cell's top corner, so marks never overlap.

Lines between cells (active paths) are straight, thin and faint, with their Hebrew letter at the midpoint.

## Components

### The Hive Map (signature)
The plate's figure, an SVG of flat-top hexes. Each cell is a gold outline with no fill, but the whole hex is hit-tested so a click or drop anywhere inside lands. Cells use the Shapes grammar above. A placed glyph is its planet symbol with the variety name beneath. Qi in motion is a small dot per route step, coloured by its tint (Spirit in its own hue), sized by the qi on that step on a log scale (spec 18): radius 0.15 of a hex for the map's strongest flow, the same less for each tenfold weaker, down to 0.06 three tenfolds below and never smaller, so a strong route reads apart from a trickle without a trickle vanishing. The size is relative to the map, not absolute, so it reads the same in the first hive and the last. The drain shows beside the qliphoth: from each drained glyph, a dot in the qi's hue toward each qliphah bordering it, crossing their shared edge and fading out (peak 0.7), sized on the same scale by that qliphah's share of what it drains; under reduced motion or a paused session it holds still just past the edge at 0.35. The steps' dots run as a relay: each is seen only during its own step, appearing as the previous step's dot reaches its cell, so each route shows one dot travelling from its source to the Heart at a constant 1.6s per cell, changing colour as it is tinted. It fades in at the source and out at the Heart, so its return to the source is never seen, and each route runs in its own phase (from a hash of its source cell), so routes don't set out together. The map suppresses touch panning and text selection so glyphs can be dragged.

### Session bar
- **Character:** the instrument panel of the cadence. The only place the mode and the clock are read.
- **States:** `Tending` (Begin focus with `▾` when a plan is set, Take breather when banked), `In focus · Writing ☉` (the clock, named Pause; End), `Paused · Writing ☉` (the clock, named Resume; End), `Breather` (Return early). The honesty question replaces the centre and right until answered (the whole row on a phone). With a plan of both habit and length, Begin focus starts the session at once and `▾` opens the sheet that drops down from the bar; with none, Begin focus opens the sheet. In tending the clock shows the plan's length (`0:00` for untimed) with its habit beside it at the label size. An untimed session's clock counts up and its progress line stays empty. On phones the habit yields before the controls.
- **The clock as the pause control:** in focus the clock is a button with no box, named for its action. A small engraved gold mark sits beside the digits: two thin bars while running, an outline triangle while paused. Outline only: no fill, glow or colour for mode. A 1px gold focus ring and a 44px hit area. Outside focus it is a plain timer.
- **Views:** `Hive · Almanac · Grimoire` in the panel tabs' grammar (small caps, an underline rule for the current one, no boxes): in the bar from 72rem, a strip under the ledger below it.
- **Progress line:** a gold hairline along the bottom edge that fills as a planned session runs, holds while paused, and runs down through a breather. Mode is never shown by hue.

### Tending panel and focus panel
- **Tending panel:** a Last session card, then tabs (Glyphs, Zodiac, Queen, Planets), each shown once disclosed. Glyphs are tiles grouped by planet (`glyph · name · N left`); a fully placed tile is muted in place. Zodiac is the element levels above one 12-row table of signs: sign, level, cost and gain. Decans are not bought; a lit decan is drawn on the map.
- **Focus panel:** level, Conquest, Stone, Ready to tend. It only reads.

### Inspector
- **Character:** a fixed engraved cartouche for readouts, never a tooltip. Docked at the top of the side column; with nothing selected it shows the Heart.
- **Shape:** a 1px gold rule on all sides, square corners, minimum height 6.5rem so the column doesn't jump when it fills.
- **Content:** at most five readout lines, wrapped with `pre-wrap` so the spaces in readouts hold. A sanctum's name line is dimmed to 0.6.

### Allowance readouts (buttons)
- **Character:** readouts that happen to be pressable, not buttons that look like buttons.
- **Rest:** transparent, with a 1px transparent border, inheriting the serif and gold.
- **Hover:** the rule appears in full gold (a clear outline, meaning available).
- **Returning:** while a glyph from the hive is held, every readout's border turns gold, showing the allowance can take it back.
- **Picked (inset):** a gold border plus an inset double ring (2px ground, then 1px gold), the "inset = selected" grammar in HTML.

### Buttons
- **Character:** engraved controls, the same serif and gold as every readout.
- **Shape:** a 1px gold rule on all sides, square corners, padding 0.2rem 0.75rem, transparent ground.
- **Hover:** the rule doubles (an inset 1px gold line), a heavier line, never a fill.
- **Pressed:** inset, as a picked glyph is (2px ground, then 1px gold, inside the rule).
- **Focus:** a 1px gold outline offset 2px, on every focusable element.
- **Disabled:** 40% opacity, no hover line.
- Used by `Begin focus`, `End focus`, the honesty answers, `Reload`, `Export` and `Import`. Adjacent buttons with no separator between them sit 0.5rem apart.

### Browser surfaces
Text selection is gold with ground-coloured text. The caret in the save field is gold. The `Save` summary takes a pointer cursor.

### Form fields
- **Once, globally** (`style.css`): every `input`, `select` and `textarea` sits on the ground with a 1px gold rule, square corners, the serif at body size with tabular figures, and a gold caret, at least 2rem tall. `appearance: none` strips the browser's chrome: a select's arrow is a drawn line chevron (two gold strokes) at its right, a number field has no spinner, a placeholder is gold at 0.5. Disabled is 40% opacity, as a button is.
- **Disclosure:** a `summary` drops the browser's triangle for a drawn line chevron (a corner of two 1px gold strokes) that points right when closed and down when open.

### Sheet form (Begin focus)
A form on a two-column grid: labels in small caps (0.72) in the first column, controls aligned in the second. A choice among a few values is one **segmented row**: equal-width segments sharing their rules, the chosen one drawn with the pressed double rule. A follow-up field (custom minutes) sits inline after the segments and wraps under them when narrow. The actions sit at the right under a faint rule (1px gold at 0.3): the primary action is the engraved button, Cancel a **quiet control**.

### Quiet control
`button.quiet`: no rule at rest and gold at 0.72; the rule appears on hover, as an allowance readout's does. For secondary actions beside an engraved one (Cancel, `+ New habit`, the Grimoire's way back).

### Two-pane view (Grimoire)
From 48rem an index pane (`clamp(13rem, 24vw, 17rem)`) at the left and the item at the right, divided by a faint full-height rule. The index lists names in the tabs' grammar: no boxes, gold at 0.72, the opened one full gold and underlined. Each pane scrolls inside itself; the view never scrolls. On a phone the index and the item take turns: opening an entry shows it alone, led by a quiet `All entries` control with a drawn left chevron. Nothing opened shows one quiet line in the item pane.

### Almanac
Each habit is a block under a faint rule: its two readout lines across, then labelled rows (7 days, 30 days, Intention, Planet) with values aligned in one column. A day strip is a baseline with a 1px gold stroke per day, scaled to the fullest day; a day with no time is a short tick at 0.35, so the strip reads as days. The history is a table: small-caps column heads over a gold rule, day and habit left, time and yield right-aligned in tabular figures. From 64rem the history stands beside the habits, the Save disclosure under them; in one column Save comes before the history.

### Save field
A textarea in the form-field grammar, monospace text, up to 40rem wide, inside the folded `Save` details.

### Icon
`assets/icon.svg`, also the page favicon, is the Heart engraved: a flat-top gold hex with a second hex inside it and a solid honey dot at the centre, on a square of the ground. Its strokes (4 and 2.5 in a 64-unit box) are heavier than the map's so it still reads at 16px.

## Do's and Don'ts

### Do:
- **Do** draw every new element as gold line on the ground first, and ask whether it needs anything more.
- **Do** express state with the outline grammar (muted, clear, inset, engraved, broken), changing stroke width, dash and opacity.
- **Do** keep element hues on qi in motion, and pair every hue with its element glyph where it is named.
- **Do** set every changing number with tabular numerals, in the `name · number · effect` shape.
- **Do** keep the Inspector a fixed panel with a stable minimum height.
- **Do** keep the map fluid, filling its area on desktop and 100% width on phones, so nothing overflows.
- **Do** draw every glyph from the symbol font with text presentation (U+FE0E after signs), never leaving it to emoji fallback.
- **Do** keep motion to what is changing: qi in focus, the progress line, 150ms state fades, the Inspector cross-fade. Under `prefers-reduced-motion` only the progress line moves.

### Don't:
- **Don't** use hue for state, emphasis, warnings or decoration. Hue is element (The Reagent Rule).
- **Don't** add tints or shades of gold as tokens; vary opacity and stroke width instead.
- **Don't** fill hexes, panels or buttons with colour, and don't add drop shadows, gradients or glows.
- **Don't** round corners on any HTML element.
- **Don't** add hover tooltips; inspection is a click into the Inspector (an element level, zodiac sign or Queen item also previews there on hover or keyboard focus, and only its click buys). Two SVG `<title>`s are the named exceptions (spec 14): a revealed path on the Grimoire's Tree names itself, and the fog names what lifts it.
- **Don't** add a second text typeface, bold weights, or sizes beyond clock, label and body.
- **Don't** leave controls in the browser's default grey button style.
