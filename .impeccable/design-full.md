---
# The full design file. DESIGN.md wins: it is the source of truth, and this frontmatter is a copy of its frontmatter (src/ui/design-files.test.ts checks they agree).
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

## Overview

**Creative North Star: "The Engraved Plate"**

The screen is a 17th-century emblem plate: thin honey-gold lines cut into a near-black ground, precise and restrained, never ornamental for its own sake. The hive is the plate's single figure, a field of flat-top hexagons in gold line art. Everything around it (the honey count, the Inspector, the allowance) is set in the same gold serif, as captions engraved beneath the figure. There are no fills, no gradients, no surfaces stacked on surfaces. Depth and state come from line weight, dash and opacity alone, as they would on a copper plate.

Colour is not decoration in this world; it names a side. **Hue means side, and nothing else.** The hive's life is warm honey: its bees and the hold of its own front ground. The shell's push back and its cells' hold are one cold hue. Ground, the Heart, deposits and every outline stay gold line on near-black, so a glance at the colour on the map is a glance at the contest.

Density is low and deliberate. The first screen shows exactly eight things (spec 10), and the plate grows only as the player earns it. Copy is dry readout (`name · number · effect`); the mystical voice lives in the names and symbols (☉ ☽ ☿ ♀, Lilith), never in sentences.

**Key Characteristics:**
- Two-colour plate: one gold voice on one near-black ground.
- Hue is reserved for the two sides: honey for the hive, one cold hue for the shell.
- A control's state is drawn with the State Rule (muted outline, clear outline, a faint gold wash, a solid gold fill for selected or on, engraved for owned); the map's with line weight, dash and opacity. Never with colour alone.
- Square corners everywhere; the only shape language is the hexagon and the line.
- One serif, set with tabular numerals for every readout.

## Colors

A two-tone engraving palette, plus two reserved hues that each name a side.

### Primary
- **Honey Gold** (`gold`): the engraver's line. Every stroke, every symbol, every word of text, every border. Its strength is varied through stroke width and opacity rather than through additional gold tints.

### Neutral
- **Plate Black** (`ground`): the ground of the plate, the page background and the inside of every hex. Warm, faintly brown, never pure black. It is also the text colour on the solid gold fill of a control that is selected or on.

### Tertiary: Side hues
- **Hive Honey** (`hive`, `#f1e3b4`): warm honey, the hive's side. Its bees, the hold arc of its own front cells, and the notches cut into a struck shell cell's arc. Kept from the game as built's palette: a pale parchment gold that stands 17.0 off Gold.
- **Shell Cold** (`shell`, `#7d9fc4`): one cold, greyed blue, the shell's side. A shell cell's hold arc on the front, and the notches of its push back on a hive cell.

**The mote check (spec 02).** The two side hues are told apart as motes, bee dots a few pixels across, where differences of hue shrink. By CIEDE2000, each stands at least ΔE00 40 off Plate Black (hive 86.2, shell 52.3), at least 15 off Gold, so neither reads as the grid (hive 17.0, shell 38.0), and the two stand at least 15 apart (39.7). Both starting values passed unchanged. `src/ui/side-hues.test.ts` guards these floors against `style.css`, and that the values here match it.

### Named Rules
**The Side Rule.** Hue means side and nothing else. `hive` may appear only on what is the hive's (its bees, its front cells' hold, the strike notched into a shell cell), and `shell` only on what is the shell's (its front cells' hold, the push back notched into a hive cell). No button, border, state, warning, deposit or chart takes a hue. A side's hue is never the only signal: shell ground is also drawn broken, dim and inverted, held ground engraved, and the Inspector names the side in words.

**The One Gold Rule.** There is one gold. Emphasis, dimness and state come from stroke width and opacity (from 0.08 for unmapped cells to full strength), never from a lighter or darker gold token.

## Typography

**Body Font:** EB Garamond, bundled with the build (Georgia as the fallback)
**Symbol Font:** Noto Sans Symbols, bundled with Noto Sans Symbols 2, for every planet symbol (Symbols 2 alone lacks ☽–♄; it draws ☉ and ◇). A symbol with an emoji form is followed by U+FE0E so it is drawn as text, never as colour emoji.
**Label/Mono Font:** the system monospace, only inside the save text field.

**Character:** One bookish serif carries everything, like captions set beneath an engraving. Hierarchy comes from position, the symbols in the text, and three sizes (spec 09), never from weight.

### Hierarchy
- **Clock** (400, 2.25rem, tabular numerals): the session bar's clock, the largest text on the screen.
- **Label** (400, 0.8rem, small caps): tab names, the session bar's status word, the ledger's names.
- **Readout** (400, 1rem, tabular numerals): honey count, allowance lines, Inspector lines. Shape is `name · number · effect`, e.g. `Honey · 12 480 · +4.2/s`.
- **Body** (400, 1rem): plain instructions and buttons (`Begin focus`, `Reload`).
- **Save text** (monospace, inherits size): the export/import blob only.

### Named Rules
**The Single Face Rule.** One serif family, one weight, three sizes (clock, label, body). Don't add a display face, bold, or italics to build hierarchy; use placement, size, symbols and the hive itself. The symbol font draws symbols only, never words.

**The Tabular Rule.** Every element that shows a changing number sets `font-variant-numeric: tabular-nums`, so counts tick without the line jittering.

## Layout

#301 sets the hive screen's frame, as follows.

- **Session bar** at the top of every view but the Finale, with a fixed height: status word left, clock centre (in focus, the clock itself pauses and resumes), the main action right, and a gold progress hairline along its bottom edge. It reports state; its buttons name their action.
- **Ledger strip** beneath it, at one fixed height: the ledger's slots across its first line; the Goal at the left of its second, the planet row and the views (`Hive · Almanac · Grimoire`) at its right.
- **The map** takes everything at the left under the strip, with one fixed line under it: what one dot stands for at the left once a dot stands for more than one bee, `Fit` at the right.
- **The column**, one fixed column at the right (`clamp(20rem, 27vw, 25rem)`), set off by a faint full-height rule: the Inspector at the top at its fixed height (10rem); beneath it the tab strip, three equal slots `Orders · Strength · Buildings`, and one panel that scrolls inside itself. The column opens with the Inspector and the orders, the strip empty (one tab is not a choice); Buildings appears when the build plan would, Strength when strength would, each in its own slot, so a tab never moves after it appears, and stays while the page is open. Outside tending the tabs stay viewable and each panel draws its controls disabled. The honesty and return reports cover the column while owed, the map beside them. In the bivouac the panel is the bivouac's and the strip stays empty.
- **From 768×600 up** (48rem wide, 37.5rem tall): the page never scrolls.
- **Below that, the phone column**: the bar, the ledger strip with its parts one under another (the honey and the front's word first, the views a segmented row), the map at a fixed height, then the column. The bar is one row: in a session the clock leads and only End stays beside it; in tending the plan yields first.

Spacing is small and quiet: 1rem between blocks, 0.5rem to 0.75rem inside the Inspector, 0.15rem between Inspector lines. There is no card layout; the column is divided by faint gold rules, not by surfaces.

### Named Rules
**The No-Shift Rule.** Nothing on the hive screen changes size or position when a number, mode, selection or tab changes: fixed slots, not rows that come and go. The session bar is one row at one height in every mode, the breather's included (status word, clock, its one action), and the ledger strip one height, its rows fixed. The Inspector is always on the hive screen at one size, empty while nothing is selected. Each ledger slot reserves the width of its number's realistic run in tabular figures, so a digit gained moves no other slot; a value not yet disclosed takes no slot until it is, and arrives where it moves no other; in the bivouac the honey, bees and front slots stand empty, so Royal jelly keeps its place. Each tab has its own slot in the strip from the first frame, and the panel is one box whatever it shows. A return report covers the column; it pushes nothing. `npm run measure -- --layout` (`scripts/measure-layout.ts`) plays tending → focus → breather → tending, inspecting and clearing a cell in each, opening each return report and switching each tab, the honey crossing a digit boundary, and fails if the session bar, ledger, map, its line, Inspector, tab strip or panel moves or resizes.

**The State Rule.** The chrome (buttons, tabs, the views, every choice) speaks one grammar: a muted outline (the whole control at 0.4) is unavailable; a clear 1px gold outline available; a faint gold wash (the gold at 12%, 22% while pressed) pointed at; a **solid gold fill with near-black text** selected or on: the tab on show, the chosen push, the chosen view, the chosen length, the shell chosen, a pressed toggle, the building armed to move; an engraved double line owned. The fill means only "this one is on", and a choice that waits (the chosen push in focus) keeps its fill, muted with the rest. The build plan's next kind takes a clear outline round its row, not a fill: it is the plan's next, not a choice. One gold, no shadows, no rounded corners. This replaces "inset = selected", which could not be seen.

## Elevation & Depth

Flat. There are no drop shadows and no layered surfaces. Depth is drawn the way an engraver draws it: with line weight and with how present a line is.

- **Line weight** carries importance: unmapped 0.3, qliphah 0.5, ordinary cell 0.6, open 0.9, Heart 1.1, available 1.4, inspected 1.6 (all in SVG units).
- **Opacity** carries distance: unmapped cells at 0.08, a qliphah's hatching at 0.24. A qliphah's broken outline and resistance draw at full strength, so its marks read (#100).
- There is no `box-shadow` in the system. A control that is on takes the State Rule's solid gold fill.

### Named Rules
**The Burin Rule.** Depth is a stroke, not a shadow. If something must stand forward, give it a heavier or doubled line; if it must recede, thin it, dash it or dim it.

## Shapes

Square corners on every HTML element (0 radius). The hexagon is the only figure, flat-top, drawn at 94% of its cell so a hairline of ground separates neighbours.

The map's state grammar is a vocabulary of hex lines (the chrome's is the State Rule):
- **Muted** (thin, dim): unavailable or unmapped.
- **Clear** (heavier solid): open and available.
- **Inset** (a second hex at 78%): picked up.
- **Engraved** (a second hex at 70%, both at 1.1): the Heart, owned.
- **Broken** (dashed 1.6/1.4): a qliphah, sealed. The point-down inner triangle was removed in spec 09; the dashed outline alone says sealed.
- **Lattice** (a single dot at each corner, fading toward the map's edge): unmapped.

## Components

### The Hive Map (signature)
The plate's figure, an SVG of hexes. Each cell is a gold outline with no fill, but the whole hex is hit-tested so a click anywhere inside lands. Cells use the Shapes grammar above. Colour on the map is the contest and nothing else (The Side Rule): bees are dots in `hive`, and every cell on the front draws its hold as an arc around its rim in its side's hue. Spec 02's "Drawing it" gives the rest.

### Session bar
- **Character:** the instrument panel of the cadence. The only place the mode and the clock are read.
- **States:** `Tending` (Begin focus with `▾` when a plan is set, Take breather when banked), `In focus · Writing ☉` (the clock, named Pause; End), `Paused · Writing ☉` (the clock, named Resume; End), `Breather` (Return early). The honesty question replaces the centre and right until answered (the whole row on a phone). With a plan of both habit and length, Begin focus starts the session at once and `▾` opens the sheet that drops down from the bar; with none, Begin focus opens the sheet. In tending the clock shows the plan's length (`0:00` for untimed) with its habit beside it at the label size. An untimed session's clock counts up and its progress line stays empty. On phones the habit yields before the controls.
- **The clock as the pause control:** in focus the clock is a button with no box, named for its action. A small engraved gold mark sits beside the digits: two thin bars while running, an outline triangle while paused. Outline only: no fill, glow or colour for mode. A 1px gold focus ring and a 44px hit area. Outside focus it is a plain timer.
- **Views:** `Hive · Almanac · Grimoire` as one segmented row at the label size on the ledger strip's second line, the view on screen filled (the State Rule).
- **Progress line:** a gold hairline along the bottom edge that fills as a planned session runs, holds while paused, and runs down through a breather. Mode is never shown by hue.

### The column's tabs and panels
- **Tabs:** `Orders · Strength · Buildings`, three equal slots in a segmented row at the label size (small caps), sharing their rules; the tab on show filled (the State Rule). A slot not yet disclosed stands empty.
- **Panels:** one on show. Each is a list of rows in the ledger's `name · number · effect` form, its controls at the row's right, wrapping beneath the readout when the column is too narrow for both. The push words are one segmented row. The build plan's next kind is outlined, not filled.
- **Reports:** the honesty and return reports are a card in a thin gold rule over the column, the map beside them already showing the hive as it now stands.

### Inspector
- **Character:** a fixed engraved cartouche for readouts, never a tooltip. At the top of the column, at a fixed height (10rem); with nothing selected it is empty, at the same size (The No-Shift Rule). A second click on the cell inspected clears it.
- **Shape:** a 1px gold rule on all sides, square corners, one fixed height whatever it holds; anything longer scrolls inside it. Empty, its rule is fainter (0.35).
- **Content:** at most five readout lines, wrapped with `pre-wrap` so the spaces in readouts hold. A sanctum's name line is dimmed to 0.6.

### Planet row
- **Character:** a quiet readout of the player's real practice, never a meter. Seven planets in Tree order (♄ ♃ ♂ ☉ ♀ ☿ ☽), each its symbol and level (`♂ 3`) at the label size, in tabular figures.
- **Line:** gold line only: no hue, no arc, no ring, no fill (The Side Rule). The planet the next session's habit is attuned to has a small gold lozenge before it.
- **Disclosure:** nothing until the first planet grants an option (spec 07); from then on in tending, focus, breathers and the bivouac, readable in two seconds.
- **Click:** opens the planet in the Inspector: level and hours to the next, its blessing, the options it has granted, its next.

### Allowance readouts (buttons)
- **Character:** readouts that happen to be pressable, not buttons that look like buttons.
- **Rest:** transparent, with a 1px transparent border, inheriting the serif and gold.
- **Hover:** the rule appears in full gold (a clear outline, meaning available).
- **Picked:** the State Rule's solid gold fill, near-black text.

### Buttons
- **Character:** engraved controls, the same serif and gold as every readout.
- **Shape:** a 1px gold rule on all sides, square corners, padding 0.2rem 0.75rem, transparent ground.
- **Hover:** a faint gold wash behind the words (the gold at 12%), never a shadow.
- **Pressed:** the wash deepens (22%) while held. A toggle or a choice that is on (`aria-pressed`, a tab `aria-selected`) takes the solid gold fill with near-black text.
- **Focus:** a 1px gold outline offset 2px, on every focusable element.
- **Disabled:** 40% opacity, no hover line.
- Used by `Begin focus`, `End focus`, the honesty answers, `Reload`, `Export` and `Import`. Adjacent buttons with no separator between them sit 0.5rem apart.

### Browser surfaces
Text selection is gold with ground-coloured text. The caret in the save field is gold. The `Save` summary takes a pointer cursor.

### Form fields
- **Once, globally** (`style.css`): every `input`, `select` and `textarea` sits on the ground with a 1px gold rule, square corners, the serif at body size with tabular figures, and a gold caret, at least 2rem tall. `appearance: none` strips the browser's chrome: a select's arrow is a drawn line chevron (two gold strokes) at its right, a number field has no spinner, a placeholder is gold at 0.5. Disabled is 40% opacity, as a button is.
- **Disclosure:** a `summary` drops the browser's triangle for a drawn line chevron (a corner of two 1px gold strokes) that points right when closed and down when open.

### Sheet form (Begin focus)
A form on a two-column grid: labels in small caps (0.72) in the first column, controls aligned in the second. A choice among a few values is one **segmented row**: equal-width segments sharing their rules, the chosen one filled (the State Rule). A follow-up field (custom minutes) sits inline after the segments and wraps under them when narrow. The actions sit at the right under a faint rule (1px gold at 0.3): the primary action is the engraved button, Cancel a **quiet control**.

### Quiet control
`button.quiet`: no rule at rest and gold at 0.72; the rule appears on hover, as an allowance readout's does. For secondary actions beside an engraved one (Cancel, `+ New habit`, the Grimoire's way back).

### Two-pane view (Grimoire)
From 48rem an index pane (`clamp(13rem, 24vw, 17rem)`) at the left and the item at the right, divided by a faint full-height rule. The index lists names in the tabs' grammar: no boxes, gold at 0.72, the opened one filled (the State Rule). Each pane scrolls inside itself; the view never scrolls. On a phone the index and the item take turns: opening an entry shows it alone, led by a quiet `All entries` control with a drawn left chevron. Nothing opened shows one quiet line in the item pane.

### Almanac
Each habit is a block under a faint rule: its two readout lines across, then labelled rows (7 days, 30 days, Intention, Planet) with values aligned in one column. A day strip is a baseline with a 1px gold stroke per day, scaled to the fullest day; a day with no time is a short tick at 0.35, so the strip reads as days. The history is a table: small-caps column heads over a gold rule, day and habit left, time and yield right-aligned in tabular figures. From 64rem the history stands beside the habits, the Save disclosure under them; in one column Save comes before the history.

### Save field
A textarea in the form-field grammar, monospace text, up to 40rem wide, inside the folded `Save` details.

### Icon
`assets/icon.svg`, also the page favicon, is the Heart engraved: a flat-top gold hex with a second hex inside it and a solid honey dot at the centre, on a square of the ground. Its strokes (4 and 2.5 in a 64-unit box) are heavier than the map's so it still reads at 16px.

## Do's and Don'ts

### Do:
- **Do** draw every new element as gold line on the ground first, and ask whether it needs anything more.
- **Do** express a control's state with the State Rule (muted, clear, wash, fill, engraved), and the map's with line weight, dash and opacity.
- **Do** keep the two side hues on what belongs to a side (bees, a front cell's hold, its notches), and say the side in words wherever it is named, so hue is never the only signal.
- **Do** set every changing number with tabular numerals, in the `name · number · effect` shape.
- **Do** keep the Inspector a fixed panel with a stable minimum height.
- **Do** keep the map fluid, filling its area on desktop and 100% width on phones, so nothing overflows.
- **Do** draw every symbol from the symbol font with text presentation (U+FE0E where it has an emoji form), never leaving it to emoji fallback.
- **Do** keep motion to what is changing: bees on the map, the progress line, 150ms state fades, the Inspector cross-fade. Under `prefers-reduced-motion` only the progress line moves.

### Don't:
- **Don't** use hue for state, emphasis, warnings or decoration. Hue is side (The Side Rule).
- **Don't** add tints or shades of gold as tokens; vary opacity and stroke width instead.
- **Don't** fill hexes, panels or buttons with colour, and don't add drop shadows, gradients or glows. The one fill in the chrome is the State Rule's solid gold: selected or on.
- **Don't** round corners on any HTML element.
- **Don't** add hover tooltips; inspection is a click into the Inspector (a zodiac sign, decan or Queen item also previews there on hover or keyboard focus, and only its click buys).
- **Don't** add a second text typeface, bold weights, or sizes beyond clock, label and body.
- **Don't** leave controls in the browser's default grey button style.
