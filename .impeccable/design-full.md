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

## Overview

**Creative North Star: "The Living Hive"**

The screen is a living hive set in an engraver's frame. The map is the centrepiece and the only living thing on it: a warm hive of beeswax comb, honey and brood pressing into a cold, wrong shell, each drawn filled and textured, with bees that travel and a front whose balance can be read from the first second. Everything around the map (the session bar, the ledger, the Inspector, the tending panel, the Grimoire, the Almanac) is the frame, and keeps the engraver's restraint: thin honey-gold lines on a near-black ground, one serif, no fills but the State Rule's, no shadows, no rounded corners.

Colour names a side and nothing else. Warm is the hive's: honey, wax and brood. Each shell is drawn in her own cold hue, with her own sigil, an original drawing for the game; only one shell is ever on the map, so a hue per shell still means side. The chrome takes no hue at all.

Restraint holds on the map too: it may be filled and textured, but nothing glows, flashes, shimmers or breathes. Motion comes in three layers (simulation, flourish, response) and nothing else.

Density is low and deliberate. The first screen shows exactly seven things (philosophy's Disclosure), and the frame grows only as the player earns it. Copy is dry readout (`name · number · effect`); the mystical voice lives in the names and symbols (☉ ☽ ☿ ♀, Lilith), never in sentences.

**Key Characteristics:**
- The map and the chrome are two worlds: the map filled and living, the chrome gold line on near-black.
- On the map, one channel carries one meaning (the Channel Rule, below).
- A control's state is drawn with the State Rule (muted outline, clear outline, a faint gold wash, a solid gold fill for selected or on, engraved for owned). Never with colour alone.
- Square corners on every HTML element; on the map, the pointy-top hexagon.
- One serif, set with tabular numerals for every readout.

## Colors

The chrome is two tones, the engraver's gold on the ground. The map adds the hive's three warm colours and each shell's one cold hue.

### Primary
- **Honey Gold** (`gold`): the engraver's line. Every stroke, every symbol, every word of text, every border of the chrome. Its strength is varied through stroke width and opacity rather than through additional gold tints. It is not drawn on the map.

### Neutral
- **Plate Black** (`ground`): the page background, the ground between the hive's comb cells, and what every shell's fill sinks toward with depth. Warm, faintly brown, never pure black. It is also the text colour on the solid gold fill of a control that is selected or on.

### The hive's colours
- **Hive Honey** (`hive`, `#f1e3b4`): the hive's light. Its walls on the front, its teeth biting into a struck shell cell's wall, a site on her ground, the selected cell's line on the comb. A pale parchment gold that stands 17.0 off Gold and 86.2 off the ground.
- **Beeswax** (`wax`, `#a0742f`, warmed toward amber in #311 so the comb reads as wax rather than flat mustard): the hive's held ground, each cell a soft wall of wax; a building's cut (the nursery's egg, the lodge's door, the armoury's chevron, the nectary's fleck) is the wax showing through. A deposit's pits are a darker wax.
- **Brood** (`brood`, `#2a1806`): the hive's dark. Its buildings' silhouettes, its Heart's lines, its bee marks, a site's outline on the comb, the rally marker on the comb, and a taken heart's sigil. It stands 35.6 off the wax it is drawn on.

### Each shell's hue
Every named shell has one cold hue (`src/ui/sigils.ts`), and the numbered shells share one: Propylaia `#d4808c` (#305, for the author's review), Lilith `#b9a6d4`, Gamaliel `#8fa8d8`, Samael `#7fc4b0`, A'arab Zaraq `#8cc490`, Thagirion `#b4b8c4`, Golachab `#d085a8`, Gha'agsheblah `#7f8ee0`, Choronzon `#6fbcc0`, Satariel `#9aa6b8`, Ghagiel `#c09ae0`, Thaumiel `#d4dcec`, the numbered shells `#a29ab0`. The map sets it as `--shell`, with `--shell-dark` (her hue 58% of the way to the ground) for her teeth on the hive's walls where she presses past their recovery. Her ground is her hue sunk toward the ground, 62% at her shallowest and 90% at her deepest; her sigil through it is her hue at 0.13.

**The mote check.** The side colours are told apart as motes, a bee's mark or a tooth a few pixels across, where differences of hue shrink. By CIEDE2000, the honey and every shell's hue each stand at least ΔE00 40 off Plate Black and at least 15 off Gold, so none reads as the chrome; every shell's hue stands at least 15 off the honey (the nearest, A'arab Zaraq, 20.7); and the brood stands at least 25 off the wax. Only one shell is on the map at a time, so the shells' hues are not judged against each other. `src/ui/side-hues.test.ts` guards these floors against `style.css` and `sigils.ts`, and that the values in the frontmatter match them.

### Named Rules
**The Side Rule.** Hue means side and nothing else. Warm (honey, wax, brood) is the hive's and her hue is the shell's. No button, border, state, warning or chart takes a hue. A side's hue is never the only signal: the hive is comb and the shell one mass, every hued mark also differs in shape, and the Inspector names the side in words.

**The One Gold Rule.** There is one gold. Emphasis, dimness and state in the chrome come from stroke width and opacity, never from a lighter or darker gold token.

## Typography

**Body Font:** EB Garamond, bundled with the build (Georgia as the fallback)
**Symbol Font:** Noto Sans Symbols, bundled with Noto Sans Symbols 2, for every planet symbol (Symbols 2 alone lacks ☽–♄; it draws ☉ and ◇). A symbol with an emoji form is followed by U+FE0E so it is drawn as text, never as colour emoji.
**Label/Mono Font:** the system monospace, only inside the save text field.

**Character:** One bookish serif carries everything, like captions set beneath an engraving. Hierarchy comes from position, the symbols in the text, and three sizes (spec 09), never from weight.

### Hierarchy
- **Clock** (400, 2.25rem, tabular numerals): the session bar's clock, the largest text on the screen.
- **Label** (400, 0.8rem, small caps): the tending panel's section heads, the session bar's status word, the ledger's names.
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
- **The map** takes everything at the left under the strip, with one fixed line under it: `Fit` at the right.
- **The Inspector's strip** (#323), between the ledger and the map, across the whole frame at one fixed height (5rem), a faint gold rule beneath it: see Inspector below.
- **The column**, one fixed column at the right (`clamp(20rem, 27vw, 25rem)`) under the Inspector's strip, set off by a faint full-height rule: the tending panel (#322), one box that scrolls inside itself, holding three headed sections in this order: `Orders`, `Buildings`, `Strength`, then `Swarm` at its foot once a shell has fallen. The panel opens with the orders; Buildings appears under them when the buildings section would, Strength under Buildings when strength would, so a section never moves after it appears, and stays while the page is open. No section collapses. Outside tending every section stays viewable and draws its controls disabled. The honesty and return reports are not in the column: they are a modal over the whole screen (#324). In the bivouac the panel is the bivouac's. The panel opens with the ladder drawn as the Tree of Life (#327): each named shell on her sphere's cell of a small pointy-top lattice (Propylaia below Malkuth, the numbered shells sharing one cell above Kether), the paths between the spheres plain gold lines at 0.4; each cell her ground in small, her hue sunk toward the ground with her outline and sigil in her hue; an unopened shell at 0.32; the chosen shell the solid gold fill with her sigil near-black; the selected one a bright ring in her hue. Under it a three-line readout: name and sphere (with ‹ › on the numbered cell), defeats and bounty, Choose.
- **From 768×600 up** (48rem wide, 37.5rem tall): the page never scrolls.
- **Below that, the phone column**: the bar, the ledger strip with its parts one under another (the honey and the front's word first, the views a segmented row), the map's box in the formation's own aspect (its fitted frame, bounded 11rem to `min(32rem, 70svh)`, #319: no bands round a fitted shell, and its height changes only between shells), then the Inspector 11rem tall, then the column. The bar is one row: in a session the clock leads and only End stays beside it; in tending the plan yields first.

Spacing is small and quiet: 1rem between blocks, 0.25rem to 0.5rem round the Inspector's readout, 1rem between it and its actions, its rows on a 1.5rem line. There is no card layout; the column is divided by faint gold rules, not by surfaces.

### Named Rules
**The No-Shift Rule.** Nothing on the hive screen changes size or position when a number, mode or selection changes, or a section is disclosed: fixed slots, not rows that come and go. The session bar is one row at one height in every mode, the breather's included (status word, clock, its one action), and the ledger strip one height, its rows fixed. The Inspector is always on the hive screen at one size, blank while nothing is selected, so the map never jumps. Each ledger slot reserves the width of its number's realistic run in tabular figures, so a digit gained moves no other slot; a value not yet disclosed takes no slot until it is, and arrives where it moves no other; in the bivouac the honey, bees and front slots stand empty, so Royal jelly keeps its place. The tending panel is one box whatever it holds; a section disclosed takes its place in the order, never above one already shown. A report owed is a modal over the whole screen (#324); it pushes nothing. `npm run measure -- --layout` (`scripts/measure-layout.ts`) plays tending → focus → breather → tending, inspecting and clearing a cell in each and pointing the mouse at others while it is pinned, opening each return report and scrolling the tending panel, the honey crossing a digit boundary, and fails if the session bar, ledger, map, its line, Inspector or panel moves or resizes.

**The State Rule.** The chrome (buttons, the views, every choice) speaks one grammar: a muted outline (the whole control at 0.4) is unavailable; a clear 1px gold outline available; a faint gold wash (the gold at 12%, 22% while pressed) pointed at; a **solid gold fill with near-black text** selected or on: the chosen push, the chosen view, the chosen length, the shell chosen, a pressed toggle, the building armed to move; an engraved double line owned. The fill means only "this one is on", and a choice that waits (the chosen push in focus) keeps its fill, muted with the rest. The build plan's next kind takes a clear outline round its row, not a fill: it is the plan's next, not a choice. One gold, no shadows, no rounded corners. This replaces "inset = selected", which could not be seen.

## Elevation & Depth

The chrome is flat. There are no drop shadows and no layered surfaces in it: depth and state are drawn the way an engraver draws them, with line weight and with how present a line is. There is no `box-shadow` in the system. A control that is on takes the State Rule's solid gold fill.

The map has depth of its own, from fill alone: the shell's ground darkens the deeper it lies, where she holds harder. A cell pointed at lifts slightly above its neighbours (the Pointing Rule), never with a shadow.

### Named Rules
**The Burin Rule.** In the chrome, depth is a stroke, not a shadow. If something must stand forward, give it a heavier or doubled line; if it must recede, thin it, dash it or dim it.

## Shapes

Square corners on every HTML element (0 radius). The map's figure is the pointy-top hexagon: the hive's cells drawn at 88% with a soft round wall of wax, so the ground shows between them; the shell's at full size, merged into one mass. Inside a cell, every mark is drawn round its centre (`src/ui/mapArt.tsx`).

## Components

### The Map (signature)
The living hive, an SVG of pointy-top cells. Each cell takes a click anywhere inside it. Spec 02's "Drawing it" gives the drawing in full; in short:

**The Channel Rule.** One channel, one meaning:

| Channel | Means |
|---|---|
| Hue | Side: warm the hive's, her hue the shell's |
| Fill | Held ground: the hive's cells wax; the shell's one mass darkening with depth |
| Inner texture | A deposit's yield: three pits for ×4, six for ×8 |
| Walls and teeth | The contest, on the edges where the sides meet |
| Centre silhouette | A building, one shape per kind, solid brood-dark |
| Outline only | A site: the same silhouette |
| Tiered marks | Bees, caste by shape |

**The Contest Rule.** Every front cell shows its hold from the first second. On each edge where it meets the other side it stands a wall in its own colour (the honey for the hive's, her hue for hers), as long as its hold: a whole edge at full hold, half an edge at half. Teeth go only on the side being struck (#319), biting in across its walls from the attacker's side, by strike (or push back) ÷ recovery: one holds, two falls slowly, three falls. A struck shell cell carries the honey's teeth, one to three, from the first second it is struck. A hive cell carries hers, in her darker hue, only where her push back beats its recovery: two or three, never the one that would say it holds. A wall with no teeth is ground not being felled, so a shared edge carries one side's teeth at most where the hive holds, and the front stays quiet.

**The Tier Rule.** Bees are counted like change: per caste at a post, a mark for each hundred, ten and one, three to a row like dice pips, centred in the cell, or low in it under a building. A worker is a dot, a soldier a triangle pointing on, a nurse a diamond; a ten is larger than a one, a hundred hollow round a core. All are brood-dark on the wax, the workers at 0.6 so the soldiers and nurses read first. A mark keeps its identity: when a post changes it travels there over held ground at about a cell a second, and a new one appears where coins were changed or at the Heart. It never jumps or crosses her ground.

**Hearts and sigils.** The Heart is two brood-dark hex lines inside its comb. A shell's heart carries her sigil in her hue; taken, the sigil lies brood-dark on the wax. Her sigil is also cut large and faint through her ground, clipped to it, so the hive erases it cell by cell.

**Buildings and sites.** One function draws both (`Building`, taking the kind and whether it is a site): the nursery a brood cell with an egg laid in it, the lodge a peaked roof with its door open, the armoury a shield with a chevron across it, the comb three cells of honeycomb, the nectary a drop with a fleck of light. A site is the same silhouette in outline only.

**The Motion Rule.** Three layers and nothing else. *Simulation*: marks travel and drift slightly at their posts. *Flourish*: one short mark for each change on the map, under 600 ms, never looping: a cell changing side, its old ground receding from the edge it was taken across toward the far edge (500 ms); a building raised, rising from a third of its size (480 ms); a building lost, swelling and fading (540 ms); her heart falling, a ring widening as her sigil sinks (560 ms). *Response*: the map answering the pointer. No shimmer, breathing, glow, flash or idle animation. Under `prefers-reduced-motion` every flourish and response is an instant swap and the marks don't drift.

**The Pointing Rule.** On desktop, pointing at a cell lifts it slightly (about 4–5%, over about 100 ms, its outline one step brighter and thicker, above its neighbours; never a shadow), previews it in the Inspector, and lightly marks the cells it affects (a nectary's deposits, a front cell's attackers, or, with a kind armed to place, what it would affect from there). A click pins it, the cell then drawn with one bright line in its own side's light. On touch the tapped cell keeps the brighter outline without the lift. There are no tooltips and no legend on the map: the Grimoire's plate "The map" draws every mark with its words.

**Fitting.** The map fills its space and opens fitted to the ground in play, her heart in view; the wheel or a pinch zooms and a drag pans, never locked by the mode of play, and `Fit` glides back. In the bivouac the chosen shell's ground is drawn faint (0.45), with no bees and no front.

### Session bar
- **Character:** the instrument panel of the cadence. The only place the mode and the clock are read.
- **States:** `Tending` (Begin focus with `▾` when a plan is set, Take breather when banked), `In focus · Writing ☉` (the clock, named Pause; End), `Paused · Writing ☉` (the clock, named Resume; End), `Breather` (Return early). The honesty question replaces the centre and right until answered (the whole row on a phone). With a plan of both habit and length, Begin focus starts the session at once and `▾` opens the sheet that drops down from the bar; with none, Begin focus opens the sheet. In tending the clock shows the plan's length (`0:00` for untimed) with its habit beside it at the label size. An untimed session's clock counts up and its progress line stays empty. On phones the habit yields before the controls.
- **The clock as the pause control:** in focus the clock is a button with no box, named for its action. A small engraved gold mark sits beside the digits: two thin bars while running, an outline triangle while paused. Outline only: no fill, glow or colour for mode. A 1px gold focus ring and a 44px hit area. Outside focus it is a plain timer.
- **Views:** `Hive · Almanac · Grimoire` as one segmented row at the label size on the ledger strip's second line, the view on screen filled (the State Rule).
- **Progress line:** a gold hairline along the bottom edge that fills as a planned session runs, holds while paused, and runs down through a breather. Mode is never shown by hue.

### The column's tending panel
- **Section heads:** `Orders`, `Buildings`, `Strength`, each at the label size (small caps), gold at 0.72, over its rows; each section after the first, and `Swarm`, under a faint gold rule (the gold at 20%). `Swarm` sits at the foot, under the last section, its ask from a standing shell (`Swarm · Gamaliel stands · no bounty`, `Swarm`, `Stay`) taking its line in place.
- **Sections:** all shown at once in one scrolling box. Each is a list of rows in the ledger's `name · number · effect` form, its controls at the row's right, wrapping beneath the readout when the column is too narrow for both. The push words are one segmented row. The build plan's next kind is outlined, not filled.

### Reports (#324)
- **Form:** the honesty and return reports are one modal over the whole screen, on every view (the hive, the Almanac, the Grimoire): a dimming scrim (the ground at 78%) over everything, the session bar included, and centred on it a card in a thin gold rule on the ground, 29rem wide at most. The map behind the scrim already shows the hive as it now stands.
- **Dismissal:** the return report closes on `Tend`, Esc or a click on the scrim, each the same `dismiss`. The honesty report closes only on its answer (`Working`, `Not working`): Esc and the scrim do nothing, and the return report follows it in the same card.
- **Focus:** a real dialog (`role="dialog"`, `aria-modal`): focus moves to the card's first control as each report opens, Tab stays inside the card, and focus goes back where it was when the last report closes.

### Inspector
- **Character:** a fixed readout, never a tooltip and never a panel (#323; was a boxed cartouche at the top of the column). On desktop an unboxed strip between the ledger and the map, across the frame, at a fixed height (5rem): a heading line and two lines of rows; with nothing selected it is blank, at the same height (The No-Shift Rule), so the map never jumps. On a phone it sits under the map, unboxed, its rows stacked, 11rem tall (#319), selected or not, so a tap never moves the tending panel; there the worst case scrolls its rows, never its actions. On desktop it previews the cell pointed at, and shows the clicked (pinned) cell again when the pointer leaves the map; a preview changes only its lines, never its size. A second click on the cell inspected clears it.
- **Shape:** no box: on desktop only a faint gold rule beneath the strip, as under the ledger. The readout at the left, the actions (`Rally here` / `Clear rally`, `Move`, `Take down`) at the right end, in tending only. On desktop the rows fill two lines and then flow across in columns, each a label and its value; a readout wider than the strip scrolls sideways inside it, never moving its actions. On a phone the actions come right under the rows.
- **Content:** a heading that leads with what the cell is, then whose and its depth (`Deposit ×8 · Lilith’s · depth 4`, `Ground · the hive’s · depth 1`, `The Heart · depth 0`; a planet's heading is its level, `☉ Sun · level 3 · 3 h to 4`), then aligned label/value rows: the label at the label size in small caps, gold at 0.72, the value in the readout's `number · effect` form (`Workers  4 · 0.48 honey/s`, `Building  Comb · ×3 honey · +2 workers`, `Hold  100 · pressed 0.9/s · recovers 1.1/s`, `Strike  21/s · falls in 2:36`, `Push back  1.2/s on the hive beside it`). A value wraps only between its parts, never inside one.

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
- **Pressed:** the wash deepens (22%) while held. A toggle or a choice that is on (`aria-pressed`) takes the solid gold fill with near-black text.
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
From 48rem an index pane (`clamp(13rem, 24vw, 17rem)`) at the left and the item at the right, divided by a faint full-height rule. The index lists names in the State Rule's grammar: no boxes, gold at 0.72, the opened one filled (the State Rule). Each pane scrolls inside itself; the view never scrolls. On a phone the index and the item take turns: opening an entry shows it alone, led by a quiet `All entries` control with a drawn left chevron. Nothing opened shows one quiet line in the item pane. The Grimoire's plate "The map" is listed after the Opening, always there and never dotted: under a few plain words, rows of small figures (Ground, Deposits, Hearts, The front, Buildings, Sites, Bees), each a cell drawn by the map's own functions in the shell's hue now, its caption beneath at the label size.

### Almanac
Each habit is a block under a faint rule: its two readout lines across, then labelled rows (7 days, 30 days, Intention, Planet) with values aligned in one column. A day strip is a baseline with a 1px gold stroke per day, scaled to the fullest day; a day with no time is a short tick at 0.35, so the strip reads as days. The history is a table: small-caps column heads over a gold rule, day and habit left, time and yield right-aligned in tabular figures. From 64rem the history stands beside the habits, the Save disclosure under them, the pair centred in the screen with even margins; a report owed there heads the page across both columns. In one column Save comes before the history.

### Save field
A textarea in the form-field grammar, monospace text, up to 40rem wide, inside the folded `Save` details.

### Icon
`assets/icon.svg`, also the page favicon, is the Heart engraved: a flat-top gold hex with a second hex inside it and a solid honey dot at the centre, on a square of the ground. Its strokes (4 and 2.5 in a 64-unit box) are heavier than the map's so it still reads at 16px.

## Do's and Don'ts

### Do:
- **Do** draw every new element of the chrome as gold line on the ground first, and ask whether it needs anything more.
- **Do** give every new mark on the map one channel of the Channel Rule, and a figure on the Grimoire's plate "The map".
- **Do** express a control's state with the State Rule (muted, clear, wash, fill, engraved).
- **Do** say the side in words wherever it is named, so hue is never the only signal.
- **Do** set every changing number with tabular numerals, in the `name · number · effect` shape.
- **Do** keep the Inspector a fixed readout at one height.
- **Do** keep the map fluid, filling its area on desktop and 100% width on phones, so nothing overflows.
- **Do** draw every symbol from the symbol font with text presentation (U+FE0E where it has an emoji form), never leaving it to emoji fallback.
- **Do** keep motion to what is changing: the marks on the map, the flourishes, the progress line, 150ms state fades. Under `prefers-reduced-motion` the flourishes are instant swaps, the marks don't drift, and only the progress line and the marks' travel move.

### Don't:
- **Don't** use hue for state, emphasis, warnings or decoration, and don't give the chrome a hue. Hue is side (The Side Rule).
- **Don't** add tints or shades of gold as tokens; vary opacity and stroke width instead.
- **Don't** fill panels or buttons with colour, and don't add drop shadows, gradients or glows anywhere. The one fill in the chrome is the State Rule's solid gold: selected or on. Fills belong to the map.
- **Don't** round corners on any HTML element.
- **Don't** add a tooltip, a floating card, explanatory text on hover or a legend over the map. Pointing at a cell previews it in the fixed Inspector and a click pins it (The Pointing Rule); the Grimoire's plate "The map" is the key.
- **Don't** animate what isn't changing: no shimmer, breathing or idle motion, and no flourish of 600 ms or more.
- **Don't** copy a sigil from an occult source or another game.
- **Don't** add a second text typeface, bold weights, or sizes beyond clock, label and body.
- **Don't** leave controls in the browser's default grey button style.
