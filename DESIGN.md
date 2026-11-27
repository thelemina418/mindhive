---
name: Mindhive
description: An alchemical emblem plate in honey-gold line on near-black, where only moving qi carries colour.
colors:
  ground: "#0b0a08"
  gold: "#c9a45c"
  qi-raw: "#f1e3b4"
  element-water: "#4f8fd6"
  element-air: "#d8d27a"
  element-earth: "#7a9a52"
  element-spirit: "#bee9f4"
typography:
  body:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "1rem"
    fontWeight: 400
  readout:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "1rem"
    fontWeight: 400
    fontFeature: "tnum"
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
    width: "36rem"
    height: "6.5rem"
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

Colour is not decoration in this world; it is a reagent. **Hue means element, and nothing else.** Raw qi is a pale gold, and each element carries one colour, but colour only ever appears on qi in motion: the small dots travelling a route toward the Heart. A still hive in tending is entirely monochrome gold. When flow begins, colour enters the plate as movement.

Density is low and deliberate. The first screen shows exactly seven things, and the plate grows only as the player earns it. Copy is dry readout (`name · number · effect`); the mystical voice lives in the names and glyphs (☉ ☽ ☿ ♀, the Hebrew path letters), never in sentences.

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
- **Air** (`element-air`): a pale straw yellow, qi tinted 🜁.
- **Earth** (`element-earth`): a mossy green, qi tinted 🜃.
- **Spirit** (`element-spirit`): a pale, luminous ice blue, qi tinted 🜀 (spec 07). Used by `.qi.spirit` and nothing else; `src/ui/style.test.ts` guards that. Colour-vision check (Machado et al. 2009 simulation at full severity, CIEDE2000 against raw qi, Water, Air, Earth, Gold and Plate Black): the nearest pair is ΔE00 23.1 (Water, tritanopia); under protanopia and deuteranopia the nearest is raw qi at 24.2 and 27.1. Spirit was first `#b48be8`, a violet, which failed: under protanopia it sat ΔE00 3.5 from Water, under deuteranopia 7.9.
- **Fire 🜂**: owed. `docs/design/philosophy.md` gives it one colour, but no chunk has given it a hue yet. When it lands, it must stay distinguishable from the existing qi hues, Spirit included, under common colour-vision deficiencies, by the same check.

### Named Rules
**The Reagent Rule.** Hue means element and nothing else. An element hue may appear only on qi in motion (and, when it is written as a tint, beside its element glyph). No button, border, state, warning or chart takes a hue. The one exception (spec 04, #34): an element-locked qliphah's element symbol, drawn inside its broken stroke, takes that element's hue, since the lock names the element it accepts. The hue stays on the symbol; the qliphah's stroke, its resistance bar and everything else about it stay gold. The exception covers the four element locks only: the Supernals' Spirit lock (spec 07) draws no symbol. Their three-circle mark already tells them apart, and the Inspector names the lock (`Spirit only`), so a 🜀 in Spirit's hue would add nothing and would put Spirit's hue on something other than Spirit qi.

**The One Gold Rule.** There is one gold. Emphasis, dimness and state come from stroke width and opacity (from 0.08 for unmapped cells to full strength), never from a lighter or darker gold token.

**The Glyph Rides With the Hue Rule.** An element's colour never appears without its alchemical glyph somewhere it can be read, so colour is never the only signal.

## Typography

**Body Font:** Georgia (with Times New Roman, serif)
**Label/Mono Font:** the system monospace, only inside the save text field.

**Character:** One bookish serif carries everything, like captions set beneath an engraving. Hierarchy comes from position and the symbols in the text, not from size or weight changes.

### Hierarchy
- **Readout** (400, 1rem, tabular numerals): honey count, allowance lines, Inspector lines. Shape is `name · number · effect`, e.g. `☉ Sol · 0 of 1 placed`.
- **Body** (400, 1rem): plain instructions and buttons (`Begin flow`, `Reload`).
- **Map glyph** (planet symbols, 8 units in the hive's SVG space, where a hex is 10 units centre-to-corner): the dominant mark in a cell.
- **Sanctum glyph** (7 units, dimmed): the planet a sealed cell holds, shown faintly as a lure.
- **Averse glyph** (7 units, dimmed, turned 180°; 5 units and raised 3.5 units on a locked shell, so the lock's 4-unit symbol keeps the centre): the planet whose averse shell a ring-4 corner holds (spec 07, #35). Gold only, as dim as a sanctum glyph, so it adds no hue and passes the colour-vision check by having none; it differs from a sanctum glyph by orientation, never by colour. Legibility check: ☉ turned over looks like ☉ upright and ☽ like ☾, but no planet's sanctum is sealed in a hive that lays shells (every planet is unsealed by then), so neither can be taken for a sanctum, and the Inspector names the shell (`Thagirion · averse of ☉`). A zodiacal shell (#45) shows its sign's glyph the same way, on rings 3 and 4. No sign's glyph stands upright anywhere on the map, so an inverted one cannot be taken for anything else, though ♊, ♋ and ♓ look much the same turned over; the Inspector names it (`Shalehbiron · averse of ♌`).
- **Supernal points** (the Supernals sanctum's three-point mark, spec 07, #36): gold at 45% opacity while dark; a lit point (Binah, Chokmah, then Kether) rises to full opacity, the same gold. Lit is told by opacity, never by hue, so the mark keeps the Reagent Rule.
- **Path letter** (3.6 units, 70% opacity): the Hebrew letter at the midpoint of an active path.
- **Variety name** (2.6 units, letter-spacing 0.1 unit): the small caption under a placed planet glyph.
- **Save text** (monospace, inherits size): the export/import blob only.

### Named Rules
**The Single Face Rule.** One serif family, one weight. Don't add a display face, bold, or italics to build hierarchy; use placement, symbols and the hive itself.

**The Tabular Rule.** Every element that shows a changing number sets `font-variant-numeric: tabular-nums`, so counts tick without the line jittering.

## Layout

A single left-aligned column inside `main`, padded 2rem top/bottom and 1rem at the sides. The order is fixed: honey readout, the hive map, the Inspector, the allowance list, then the session control (Begin flow / End flow, or the honesty question). The save controls fold away beneath, behind a `<details>` summary.

The hive map and the Inspector share a 36rem maximum width, so the caption block lines up under the figure; the save field may run to 40rem. Below that width the map scales fluidly (`width: 100%`), so nothing overflows at phone width.

Spacing is small and quiet: 1rem between blocks, 0.5rem to 0.75rem inside the Inspector, 0.15rem between Inspector lines. There is no grid system, no sidebar and no card layout.

## Elevation & Depth

Flat. There are no drop shadows and no layered surfaces. Depth is drawn the way an engraver draws it: with line weight and with how present a line is.

- **Line weight** carries importance: unmapped 0.3, qliphah 0.5, ordinary cell 0.6, open 0.9, Heart 1.1, available 1.4, inspected 1.6 (all in SVG units).
- **Opacity** carries distance: unmapped cells at 0.08, qliphoth at 0.4, active paths at 0.35.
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
- **Broken** (dashed 1.6/1.4, with a point-down triangle inside): a qliphah, sealed.

Lines between cells (active paths) are straight, thin and faint, with their Hebrew letter at the midpoint.

## Components

### The Hive Map (signature)
The plate's figure, an SVG of flat-top hexes. Each cell is a gold outline with no fill, but the whole hex is hit-tested so a click or drop anywhere inside lands. Cells use the Shapes grammar above. A placed glyph is its planet symbol with the variety name beneath. Qi in motion is a small dot (radius 0.12 of a hex) per route step, coloured by its tint, crossing one cell every 0.9s. The map suppresses touch panning and text selection so glyphs can be dragged.

### Inspector
- **Character:** a fixed engraved cartouche for readouts, never a tooltip.
- **Shape:** a 1px gold rule on all sides, square corners, minimum height 6.5rem so the column doesn't jump when it fills.
- **Content:** at most five readout lines, wrapped with `pre-wrap` so the spaces in readouts hold. A sanctum's name line is dimmed to 0.6, matching its dim glyph on the map.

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
- Used by `Begin flow`, `End flow`, the honesty answers, `Reload`, `Export` and `Import`. Adjacent buttons with no separator between them sit 0.5rem apart.

### Browser surfaces
Text selection is gold with ground-coloured text. The caret in the save field is gold. The `Save` summary takes a pointer cursor.

### Save field
A transparent textarea with a 1px gold rule, monospace text, up to 40rem wide, inside the folded `Save` details.

### Icon
`assets/icon.svg`, also the page favicon, is the Heart engraved: a flat-top gold hex with a second hex inside it and a solid honey dot at the centre, on a square of the ground. Its strokes (4 and 2.5 in a 64-unit box) are heavier than the map's so it still reads at 16px.

## Do's and Don'ts

### Do:
- **Do** draw every new element as gold line on the ground first, and ask whether it needs anything more.
- **Do** express state with the outline grammar (muted, clear, inset, engraved, broken), changing stroke width, dash and opacity.
- **Do** keep element hues on qi in motion, and pair every hue with its element glyph where it is named.
- **Do** set every changing number with tabular numerals, in the `name · number · effect` shape.
- **Do** keep the Inspector a fixed panel with a stable minimum height.
- **Do** keep the map fluid to 100% width with a 36rem cap, so phones never overflow.

### Don't:
- **Don't** use hue for state, emphasis, warnings or decoration. Hue is element (The Reagent Rule).
- **Don't** add tints or shades of gold as tokens; vary opacity and stroke width instead.
- **Don't** fill hexes, panels or buttons with colour, and don't add drop shadows, gradients or glows.
- **Don't** round corners on any HTML element.
- **Don't** add hover tooltips; inspection is a click into the Inspector.
- **Don't** add a second typeface, bold weights or a size scale for hierarchy.
- **Don't** leave controls in the browser's default grey button style.
