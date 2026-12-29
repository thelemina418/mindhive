---
# The source of truth for the design: DESIGN.md wins. .impeccable/design-full.md holds the long form and a copy of this frontmatter; change a token in both (src/ui/design-files.test.ts checks they agree).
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

<!-- impeccable:design-map -->
Name: Mindhive
Colors: neutral: ground #f4efe2 (dark sheet #1c1a16), ink #22201c (dark #efe8d6), soft #5e584c (dark #a69e8c); the hive: honey #e8a316, paint #d9542b (dark #e0603a); a Hero's own ground, warm as the hive is: hero-warrior #c23c34, the Architect's honey, hero-matriarch #f6e4b4; on a side's ground: on-honey #22201c, on-shell #f4efe2; each shell its own hue: shell-propylaia #5063ca, shell-lilith #a74696, shell-gamaliel #1a6fb2, shell-samael #047970, shell-aarab-zaraq #257a4b, shell-thagirion #616c80, shell-golachab #8954b2, shell-ghagsheblah #6e56d7, shell-choronzon #037687, shell-satariel #437186, shell-ghagiel #864bd3, shell-thaumiel #4a7274, shell-numbered #706783
Fonts: Jost 400 to 600 (body, readout, label, control, title, figure, clock); Noto Sans Symbols with Noto Sans Symbols 2 (symbol); monospace (save-text)
Spacing: hairline 0.15rem, xs 0.2rem, sm 0.5rem, md 0.75rem, lg 1rem, xl 2rem
Radius: none 0, control 3px
North Star: "The Dance Floor"
Split: one plain matte sheet, light by default and dark by choice, drawn the way bee researchers drew a hive. The map is a diagram read at a glance: flat honey, paint for the bees, the shell's hue for the shell, every reading a mark with its own shape, two numbers, and nothing moving but what is happening. Everything round it is ink on the sheet under ruled lines and captions, one sans serif, no shadows, no gradients; the panel is rows of marks and bars; the one box is the Inspector's card.
Browsers: the tokens are `light-dark()` and `color-mix()`, so Chrome and Edge 123, Firefox 120, Safari 17.5 or later (all from 2024 or earlier). There is no older-browser path.
Rules:
- The Side Rule. On the map and the hive screen, hue means side; the planets' hues are drawn only off the map, on the castes in the panel and on the strip, on the planets' levels over the Inspector and in the header (#571), and in the Almanac (below). Warm is the hive's: `honey` for its cells, `paint` for its bees and its Heart. Each shell is drawn in its own cold hue (`shell-<id>`, set on the map from `src/ui/sigils.ts`): its ground, its sigil, its husks, its bite. Only one shell is ever on the map, so a hue a shell still means side. Off the map a hue is still a side's: honey on the session's control, on an upgrade button that can be paid and along the foot of one being saved for (#500), under the open screen, in honey's mark before a price, on a cell won on the session's line and on the Almanac's 30 days (the time the hive is fed); the castes in their planets' hues as their marks and fills in the panel and in the castes' bar on the strip (nurses `planet-venus`, builders `planet-jupiter`, soldiers `planet-mars`, chandlers `planet-saturn`, melissae `planet-moon`; workers `honey`, the Sun's lever; #497), so the castes are told apart by hue there as well as by mark, where on the map every bee is paint and shape alone tells caste; the side's colour on the cell at the left of the Inspector's card; the shell's hue on a cell lost on the session's line. The Almanac draws each planet's focus time in that planet's own hue (`planet-<id>`: Saturn indigo, Jupiter blue, Mars crimson, the Sun gold, Venus green, Mercury orange, the Moon silver), flat (#412), its symbol in ink beside it naming the planet: its bars, a session's block in the day view, a session's bar in the history; a planet's hue is never drawn on the map, where a building's planet is its symbol in ink on honey, nor in the Inspector. A planet's hue may stand near a shell's (Jupiter's blue, Gamaliel's), so no row or bar of the panel draws a shell's hue. Hue is never the only signal: every hued thing also differs in shape or mark, and the Inspector names the side in words.
- The Both Sheets Rule. Every colour is a token on `:root` in `src/ui/style.css`, written once as `light-dark(light, dark)`; a new game is on the light one, and the Settings, behind the gear on the top strip, take the dark one or the system's (`data-sheet`). Every mark reads on both: text meets WCAG AA on the sheet, on honey and on the shell's ground at every depth; paint, every shell's hue and the hue of each planet a caste wears stand 3:1 off both sheets, and the symbol and count on a caste's fill meet AA (`src/ui/sheet.test.ts`); by CIEDE2000 every shell's hue is ≥ 30 from honey and from paint and ≥ 20 from the sheet and the ink, and the five castes' fills ≥ 20 from each other (`src/ui/side-hues.test.ts`). What lies across both sides is cased in the sheet's ground. The shell's ground darkens with depth by sinking toward black (34% at its deepest on the light sheet, 14% on the dark). The hive's honey is one honey on every cell.
- The Two Numbers Rule. Nothing is written over a cell but a number, and two are drawn and no others: the time left, in a struck cell, only while it is falling, or in a cell of the hive's a fallen demon comes back to under a vow (#623; three characters at most: seconds under 1000, `760`, then minutes, `40m`, then whole hours, `1h`; #552, #558), in the middle of its cell whatever stands there, the largest thing written on the map, its figures one width so it never sways; soldiers striking against the edge's places, on a disc of the sheet in the shell's cell, in the corner at that edge's clockwise end, only where fewer strike than it has places for. The time to the shell's next surge is the line's over the map, not its heart's (#518). `src/ui/map-numbers.test.tsx` guards it.
- The Channel Rule. One reading, one mark, one place. Every cell keeps the same places: a deposit in its corners, filled in small rhombs just inside its edge, three for ×4 and all six for ×8, the same under a comb and on either side's ground (#505), pale on the hive's, honey on a cell of the shell's in the hive's reach (beside a held one), and deeper in a lighter tone of the shell's own hue, so honey in the shell's ground says what the hive can win now and its demons and heart lead the rest (#547); its own mark in the middle (a comb, a demon, a heart, the beeline's pennant), a struck cell's rings under its edge and its time inside them, over that mark, its level at its foot, clear of its walls, walls on its sides. Every cell has one place more, the ground itself, under all of these: a shell cell's class is its grain (#482), and a Granary is a pale band round the inside of its rim, joining a deposit's corners. The other Works stand in ink at the head of their cell, its bees in a row or two under them, dashed until they stand and filled from the foot as they are built (#536, #597). A cell a Hero ability acts on has its six corners in ink on its outline, where the selected cell's runs all the way round (#537). Soldiers stand at the edge they strike across, on the hive's side of it and facing in, a line an edge, so a cell striking two cells splits them between two edges. Every other bee keeps the middle, or stands beside a mark that is there. An edge's count stands in the shell's cell, in the corner at the edge's clockwise end: a corner to each edge, clear of the number. A cell's level is counted like change, a dot for one, a pill for five, a hexagon for ten, a ringed one for fifty, the level being built an empty ring after them that fills; a comb's level is bars. A mark keeps one size and one place through tending, focus and a breather, and nothing in a cell moves, shrinks or is cleared to make room for anything else (#552): where two readings share the middle, one goes faint.
- The Contest Rule. A wall is the hive's: a side of its cell inked thick for each full wall, the walls one line mitred round the corners where they meet, one being laid thin with its wax inked along it, a wall it could hold dotted. Every cell the shell's next surge would strike carries its bite, a notch in its hue: in outline where a wall stands the husk, filled where none does and the cell would fall (#479). So where a surge lands, and what it takes, is read with nothing selected. A cell of the shell's the hive strikes says two things (#505): the line round its edge is the hold left, from the top corner clockwise, and three hexagons inside it, one in another, light in honey from the outside in for how fast it falls against the whole of its hold, none lit where it won't fall (#558; `ringsOf` in `src/ui/mapReading.ts`: from full, three within 3 minutes, two within 10). They stand at the same places in every cell, whatever is in it, under a deposit's corners, and leave the number room. While it falls its time is written in the middle, cased in the shell's darkest so no stroke or grain runs into it, and a demon, a casket or the shell's heart there keeps its place and size, at three tenths of its strength until the count ends. The strike and the magic are one reading, the two arms together; a cell melissae work deeper than the front draws it with no soldier beside it. A cell worn open that the hive does not touch yet is ringed whole in honey, with no class. A husk is a dart in the shell's hue on a dotted path, with a ring in its hue round the cell it flies at.
- The Tier Rule. Bees are counted like change: a mark for each one, five, ten, fifty, a hundred and on up in fives and tens without end, of a caste at a post, at most five sizes to a count, so a billion bees draw as few marks as a thousand (#476), three to a row where there is room, a row holding several tiers. A worker is a dot, a builder a diamond, a soldier a dart pointing where it strikes, a nurse a square, a chandler a taper, a melissa a crescent, a scout two wings, every one paint, so on the map shape alone tells caste (off the map the same marks take their planet's hue, the Side Rule); small for one, small and ringed for five, large for ten, large in a broken ring for fifty, large and ringed for a hundred, and past that a bead on the ring for each nought more: one for a thousand, four for a million, a broken ring always half of the whole one. A line at an edge is one rank, or two when one would be drawn too small. A stack or a line too large for its room leaves out its small change before it is drawn under 0.85 of its size, so a bee keeps about one size however many share its cell (#418); only a count too large for its largest marks is drawn smaller, every mark by the same amount, so none covers another (`src/ui/stacks.ts`). The Inspector gives the exact counts. Over the Heart a bee is honey. A mark keeps its identity and travels over held ground; it never jumps.
- The Motion Rule. Every motion is something happening, and none pulls the eye. Simulation: a mark travels to a new post at about a cell a second; a husk flies from the shell's heart to its cell in one even glide, drawn between the simulation's steps (`huskAlong` in `src/ui/mapReading.ts`), at a breather's rate in a breather and held by a pause; at its post, while the hive plays, a mark whose bees are at work moves in one continuous, slow, eased wave (ADR 0026; `src/ui/work.ts`): a soldier in a line leans across its edge and back (3.6 s a wave), a builder bobs where work lands (3 s), a worker on a cell making honey, a nurse while bees hatch or a melissa while its magic works swells and settles (6 s). The workers start by where they stand, so they roll across the hive; nothing restarts on a step. The whirl round the shell's heart turns inward, once in 90 s with no unrest and in 48 s at the most the shell reaches (#545, #564), and spreads or draws back in under a second as unrest changes. Idle bees, travelling bees, tending, the Tree and a shell fallen (#400) are still; a pause holds each wave where it is. The next bee grows at the Heart as a faint fill rising inside its ring, with the clock and not the step; as one hatches a bee rises out of the ring and fades (2.8 s, once; none where bees hatch quicker than one in 4 s). Change: one short mark, under 600 ms and never looping: a cell won turns honey from the edge it was struck across and one ring goes out, a cell lost drains to the shell's hue the same way, a building raised shows its sign swelling from the Heart, the shell's heart falls. Response: a struck cell's line grows along the hexagon, a pencil ring is drawn on (under 200 ms), `Fit` glides. Nothing moves for decoration: no shimmer, glow or flash. Under reduced motion each is still.
- The Pointing Rule. Pointing at a cell draws a loose pencil ring round it and previews it in the Inspector. Pointing at a cell of the shell's also draws an arrow across each edge striking it, heavier for more soldiers; at a cell of the hive's, its arrows out. An arrow writes no number, and takes the place of its edge's count while it is drawn: the counts are then the Inspector's. A click selects the cell: a full ink outline. A touch selects and never points. Pointing at or focusing a row of the panel rings its cells on the map; selecting a cell rings the rows that act on it. Pointing at, focusing or tapping a tick on the session's line rings the cell that changed hands in ink, a circle marked like a sight, and writes over the tick what it was and when (`Gained · 4:12`, from the session's start); a click pins it until a click elsewhere or Escape. The ticks are one stop, and the arrows walk them; a tick from a save before they kept their cells points to none. By keyboard the map is one stop, the arrows walk its cells, focus previews and draws the heavy straight focus ring, and a cell focused out of view is panned into it. No tooltips, and no legend on the map: the Grimoire draws each mark on the page of the thing it marks.
- The State Rule (buttons, the screens, every choice). Unavailable is soft ink in a dashed outline; available, ink in the solid 1.5px outline; pointed at, the pencil ring round it; pressed, the outline a step heavier; **on, filled with ink, its words in the sheet's ground and a step heavier**; the session's control, and an upgrade that can be paid now (#500), filled with honey; keyboard focus, a heavy straight ink ring. A state differs from every other by more than colour. Where a control is gone (the panel in focus and a breather) what it had chosen stays in its place as a plain mark in soft ink, with no outline.
- The One Face Rule. One text family at three weights: 400 for words, 500 for names and controls, 600 for the number that matters and for what is on. No second text face, no italic.
- The Tabular Rule. Every figure is lining and tabular (`font-variant-numeric: tabular-nums lining-nums` on the body), so counts tick without the line moving.
- The Ruled Line Rule. Rules divide; boxes don't. A group sits under a ruled line and a caption (0.6875rem capitals, tracked, soft ink), and a group's one fact stands beside its caption in ink (`Advancing`). The sheet is flat: no shadow, no gradient, no surface behind a group. The one box is the Inspector's card; a report or the sheet that begins a session is the sheet again in the ink outline, centred on a scrim of the sheet.
- The Cell Rule (#555, #557). What is a set of like things that fit together is drawn as cells sharing their edges, as the hive is, never as hexagons with air between: a Hero with its slots, at the panel's head and large on its page (`src/ui/abilityArt.tsx`, `heroes.css`, `hero-page.css`), and the shells on the Tree (`src/ui/ShellTree.tsx`, `tree.css`). A cell is a control: cut to its shape, so each takes only its own ground to the pointer, its icon in ink with no word in it, its words beside the figure, in room kept for the longest. Each draws its own half of the shared line. On is filled with ink; pointed at, its line is the pencil's; by keyboard, a heavier line inside its edge, never outside it, where its neighbour is; not had yet, soft with a lock, on the Hero's page and, for a Hero not won, on the Tree, where the three stand as cells and the one chosen leads the next hive (`src/ui/HeroPick.tsx`, `tree-plan.css`; #577). At the panel's head the emblem stands in a cell of the hive's honey against the shell's sigil in a cell of its hue, over the slots and no part of their figure, for it says who leads and sets nothing off (`src/ui/CellEmblem.tsx`; #579); on the Tree the Hero shown has its portrait beside the three. A Hero ability that pressing sets off is filled with honey, as an upgrade that can be bought; one ready that waits for a cell to be picked has a band of honey inside its edge; one cooling down fills from its foot; one acting is filled with ink and counts down. On the Tree a shell's cell is its hue, the next one, not open yet, a faint wash of it, the marked one ink, and one past the next a bare cell a shade darker than the sheet with a question mark. There the one chosen has a line round it, drawn over its neighbours: ink cased in the sheet's ground, so it reads the same on every cell; the one pointed at a lighter one. Each hive stands on its shell as a small cell at the shell's corner, its Hero's emblem on the Hero's colour, cased in the sheet's ground (#648).
- The Goods Rule (#587, #589, #593). Each is one plain shape: honey a cell full of it, royal jelly a crown, a bee a striped body under two wings, pollen the map's flower (`src/ui/goodsArt.tsx`, `src/ui/pollenArt.tsx`, `goods.css`). The cell and the body are honey, the crown and the wings on-shell, the line on-honey, the same on both sheets and on honey. One stands after every amount that is a total, a price or a pay, at the text's height, and in the top strip as tall as the figure's digits, in the caption's place. Down a column of prices the lines end at one edge, so the marks stand in one column (#591). A caste keeps its map mark where one caste is told from another. On a control that can't be pressed it is an outline in the control's ink. A control that only opens a sheet has neither a price nor a honey fill, or it reads as a purchase.
- The Row Rule. The panel is rows of marks and bars, one grammar for its groups (`src/ui/MarkRow.tsx`, `mark-rows.css`): a row is its mark, its name with a small tag after it, a bar, its count, its steps, each in a column every row shares, so the names, the bars and the counts read down the panel. A bar is a count against its room: a faint track 0.4375rem tall filled from the left, in ink or in its caste's own fill (its planet's hue, the workers honey: the Side Rule; a caste's mark before its row, its map shape, is filled in the same). The bar of all the castes is a segment a caste in that fill, its planet's symbol and its count straight on it; a segment too narrow drops the count, then the symbol. Under the bar of all the castes, the training queue is one line (`src/ui/TrainingQueue.tsx`, `training-queue.css`; #521): the next bees, first at the left, each a 1.5rem block cut from the bar above it, in its caste's fill and ink outline with its planet's symbol, those of one caste in a row together with their number; one with no room yet is dashed and hollow. At the right a plus and an outlined button for each caste whose building is raised add one at the end; pressing a block takes one out. In a session the buttons are gone and the line plays itself out. On a bar a tick is how many of the caste are wanted. A tag after a name is what is wanted when it is a word or a number (`All`, `12`) or a toggle (`every`). An entry of the Honey and Buildings groups (a yield's deposits, a building; `src/ui/HoneyGroup.tsx`, `Buildings.tsx`, `buildings.css`; #500) is one row of two lines that reads from what the hive has to what it can buy: its mark, centred on both lines (a building's planet's symbol); its name with its level in soft ink (`6 + 3`, `comb 2`), and under it what it makes now (`strike 5.4/s`, or `every wall stands`); its caste's mark, count and room (`20 / 31`), and under them the caste's name; and the **upgrade button** (`src/ui/Upgrade.tsx`), 6.75rem wide over both lines, in one column down the panel. The button says its price, the largest figure on it, over what the next level gains (`+1.65/s`, or `+12 room` where the caste would make no more; #503), and is the one thing in the panel filled with honey, while it can be paid. Not yet payable it is dashed, with a line of honey along its foot as far as the honey saved reaches; a comb that would lose honey for now is outlined and not filled. In a session the box is gone, the words and the line of honey stay, and the words turn from soft ink to ink once the price is there. The caste's count is a control with no box, a chevron before the name: it opens the caste's settings under the row, one caste's at a time (the number wanted, `All` or a tick on the bar and −/+; the builders' priority, three choices; when the next bee is trained; the next level in full, and what the chandlers' wax takes). What is set there and is not the default stands in ink in place of the caste's name (`25 wanted`, `to the front`). A yield's count of deposits opens its deposits the same way. A count and room too long for one line put the room under the count. The Honey group (`src/ui/HoneyGroup.tsx`, `honey.css`) opens with the honey whole, one bar in the bar of all the castes' ink outline: what is kept in honey, what goes to wax in ink hatching (never a hue of its own), and out to its end what the ground held would make with every place taken; where workers crowd past the places the bar is full and a tick stands where the places' part ends. Its numbers are on one line under it, and the places free, or the workers crowding, beside the caption. Under it an entry a yield, its button raising the comb that gains most next, priced in workers. A number the player has just raised in tending is written up into its place once, in 320 ms (`src/ui/Rising.tsx`); one that falls, or moves in a session, is not. Honey's mark, a hexagon filled with honey, stands after every price, empty on a button that cannot buy. A row with no bar (the builders' three choices in their settings) keeps the mark's and the name's places.
- A building's symbol in the panel, from the shell pollen is met on, stands in a cell that is a control (`src/ui/Abilities.tsx`, `abilities.css`; #486): dotted in faint before its abilities are offered, an ink outline while they wait, filled with honey once one can be paid for, filled with ink once it has what it may. It opens the pair under its row as two boxes of one width, honey where they can be paid for, dashed where not, an ink outline on the one taken.
- The No-Shift Rule. Nothing on the hive screen changes size or position when a number, a mode or a selection changes, or a group is disclosed: fixed slots, never rows that come and go. The top strip is one height in every mode, each ledger slot keeps its width for its number's ordinary run (six figures of honey; four of bees, and from 10 000 the longest the count and its rate run to, #614; a longer one widens it, and a count past its place in a panel's row takes the room from its bar, #471, #477), the session's control is one box whatever it holds, the session's line keeps its row, the Inspector is always there at one size (blank with nothing selected), the map does not move or resize between modes, the panel keeps every row in its place through tending, focus and a breather (a control that is gone leaves its room; only a caste's settings or a yield's deposits, opened by hand, move what is under them), a group disclosed takes its place at its turn in the order and never above one already shown, and a report owed is a modal over the whole screen; `npm run measure -- --layout` guards it.
Map:
- The hive's cells are flat honey, the sheet showing as a seam between them; the Heart is the one painted cell, a ring and a dot. Inside the ring a faint fill rises as the next bee grows, and a bee rises out of it as one hatches. In the Bees group's head, at its right, a small hex fills from the bottom the same way beside the time to that bee (`next in 0:42`); its place is kept, empty, once the shell has fallen. A cell's level stands at its foot without end, counted like change; one too long for its cell is drawn a little smaller, then leaves out its ones. The level being built is an empty ring that fills as work lands.
- The shell's ground is its hue, darker with depth; the shell's heart is a negative (#545): black on both sheets, a step larger than a cell, its sigil filling it, lit in its hue near white, 12.8 map units across and heavier than any demon's, so its heart is the first thing read on its ground (#518), an original drawing (never copied from an occult source or another game). A whirl of nine arms turns into it (`src/ui/heartArt.tsx`; #564), in the shell's hue: each opens as it goes and thins from the heart to a point, so it is fainter the farther out it is and ends in nothing. It keeps to the heart: on the bare sheet it reaches a cell and a half with no unrest and under five at the most, seen between the cells, and over the ground it lies on the cells beside the heart alone, thin and lit under their grain. The dark ground says how stirred the shell is; the whirl is the heart's. Woken ground is the shell's unrest, drawn: each step turns one more ring of its cells, along the ground from the heart, to a dark negative, the darker the nearer the heart; on the dark sheet each is edged in the shell's hue. A shell with no unrest has the heart and the winding round it alone. Where the next step comes is a mark of its own, the thorns (#550; `src/ui/Thorns.tsx`): the shell's own edge, barbed (#553). Along the edges between the nearest ground the hive has reached and the cells a step nearer the heart, three barbs an edge grow out of the shell's cell toward the hive, flush with its edge, hollow in the flank and true at the point, the sheet's seam round them as round any cell. Past them, taking a cell raises unrest. They are the shell's hue on honey, drawn over the cells so one is told across a wall, and its hue lit where both sides are the shell's, under those cells' marks. Two short ones stand either side of the next surge's notch. Nothing of theirs is rounded, and nothing runs past the end of its edge into the gap. Crossed, the line snaps and grows again a cell on, in one short mark. Taken, all of it goes, and the shell's sigil lies in ink on the hive's honey. The numbers of the shell's unrest and its next surge are said over the map and in the panel, never in its heart.
- The shell's class is the grain of a cell's ground (`ClassGrain` in `src/ui/classArt.tsx`, `map-classes.css`; #482, #516): `on-shell`, thinned, drawn on the ground under every other mark, and left out round what of the cell's own stands in the middle, never for the strike (#552). Its lines stop at the seam, so none shows in the gap between two cells (#553). The grain says who to send. Stone, which turns magic, is courses of brick, a wall for soldiers to break; Veiled, which turns strike, a mist of dots for melissae to lift. Ground that turns both is scaled like a dragon's hide: Guarded bare scales, Bulwark scales with a ridge (mostly soldiers'), Shrouded scales with an eye (mostly melissae's). Plain is bare. The grain runs on from cell to cell, so a region reads as one hide or one wall. None is told by hue.
- A demon (spec 02, Demons; #454, #516) is a sigil a kind in the middle of its cell, in the shell's mark colour, its points sharp, 11.6 map units across so it is told from afar (`src/ui/demonArt.tsx`): Malphas a horned tower with a rune in its door, Bael two horned heads and a gate between them, Buer a wheel of six legs, one reaching into each of the shell's cells it mends, on one pale disc that lies only on those and its own (#545; `src/ui/BuerWheel.tsx`), so a cell taken loses its leg, Vepar a barbed trident with a hooked tail, Amdusias a horn, its notes barbed on both sides, Valefor claws closed on a deposit's hexagon, Focalor torn wings on a falling spear, Halphas a bird of four blades, Raum a crow's head, its beak through a bar, Vinea a serpent through three broken walls. Each is an original drawing, copied from no occult source or other game, and hints at what the demon does. A demon that sleeps (Halphas, Valefor, Raum) is drawn faint until it wakes. A Halphas's or Vepar's husk flies from its own cell.
- A reliquary is drawn as a deposit is, by its cell's corners: all six, with a casket in the middle, filled while it pays royal jelly and in outline once it pays honey (`Reliquary` in `src/ui/frontArt.tsx`; #516). The casket is always pale; the corners are pale in the hive's reach and quiet deeper in, as a deposit's are (#547).
- A pollen cell is a flower of five petals in the middle of its cell (`Flower` in `src/ui/pollenArt.tsx`; #485), five where all else of the shell's goes by six: quiet out of the scouts' reach, `on-shell` within it, `honey` while scouts bring from it, the class's grain left out round it. It goes faint while the cell counts down, and is gone once the hive holds the cell.
- A building has no cell and no mark on the map: the buildings are the Heart's (ADR 0036). Its sign is its planet's symbol in ink (nursery ♀, lodge ♃, armoury ♂, chandlery ♄, shrine ☽, Dance floor ☿; the Heart's ring and dot is ☉), one drawing before its row in the panel, on the bar of all the castes and, as it is raised, on the map, where it swells once from the Heart (`Sign` in `src/ui/mapArt.tsx`; a new building is a row in its table). A deposit's comb is counted out on the corners that say what it yields, so the middle of its cell is the bees' (#597): each level fills the next corner round with ink, the round after puts honey in each, and the one after that a drop in the honey; past that the card has the number. Faint while the cell is lost (`Corners` in `src/ui/mapArt.tsx`). As a level is raised five bees fly into it. A reliquary (spec 06, Between shells) is a lozenge in its ground's mark colour where a demon's mark would stand, filled while its first take pays royal jelly, in outline once it pays honey, and gone once the attempt has taken it (`Reliquary` in `src/ui/frontArt.tsx`). The beeline (spec 04, The beeline; #455) is one ink line, cased in the sheet's ground, from the middle of a held cell beside its first cell through the middle of each of its cells, under the cells' marks, to a pennant (`src/ui/Pennant.tsx`) on its last cell; a step into a cell already taken is drawn done, thin and faint; while the aim is not the beeline the line and the pennant are dashed (`BeelineLine`, `BeelineEnd` in `src/ui/frontArt.tsx`). A beeline being dragged is drawn the same as it goes. Its readout (`Beeline · 6 cells · 2 taken · ends at depth 9`, `Beeline · none` once cleared) stands at the left of the map's line in soft ink from the first beeline drawn, one line cut short rather than wrapped. The same pennant stands on every control that draws it or aims along it. On the Tree (`src/ui/ShellTree.tsx`) a path between two spheres is a hairline in faint ink, as the ladder's way in from Propylaia is. It is a drawing: it carries nothing and takes no tap.
- The map takes everything at the left and opens fitted to the shell's whole ground, its heart in view; zoom and pan are never locked by the mode of play. The session's line runs between it and its foot, and takes a tick for each cell that changes hands in the session: a bar in honey standing on the line for one won, a wedge in the shell's hue hanging under it for one lost; the tick then stands still, on a whole pixel, and the return report draws the same line whole under its header, with a small map over it that plays the session back (`src/ui/Replay.tsx`, #594): plain cells, the hive's in honey and the shell's in its hue, no mark on them, the line inked by the same clock. A tick pointed at sets the map to that moment and rings its cell. Pressed, it plays again; with reduced motion it stands at its end until pressed. The line takes the width between its name and its length; the cells gained and lost are counted in a row under it, from its left end. The foot is a line of its own, `Keys` and `Fit` at its right, over the Inspector, as wide as the map; a deposit, a demon or a heart won or lost is named at the left of that line for four seconds, with no sound and no dialog. Once the shell's heart is taken the hive stops, and that is said and seen until the swarm: the line over the Inspector holds `Lilith is banished` beside the heart's mark (a ring round a dot, in ink on honey), and in tending a button to the Tree, where the swarm is (#577); the session that saw it carries the same mark on its line where the run then stood; the bees rest; while a session runs on, the strip says `Lilith is banished · swarm when you’re done` under the plan, in ink; and the report leads with the fall and offers `Swarm` first, `Keep tending` beside it.
- The Inspector is a card as wide as the map's foot (#569), one height for each layout: 9.5rem in three columns from 53rem, and in four from 76rem; 14rem in two from 34rem; 23rem in one. At its left a cell in the side's colour, outlined in ink, holds the side's emblem (#571): the shell's sigil on its hue; on honey the emblem of the Hero that leads the hive, or with none the Heart's ring and dot; those on paint for the Heart. Every stroke of it stands inside the cell. Its groups, ruled apart in columns, are read in one order. **Who**: what is particular about the cell (`Malphas`, `Deposit ×8`, `Heart`, or `Cell` and its level), whose it is and its depth, its class and what it turns (#482), what a demon does (#471), the Heart's Queen powers (#575), and what may be done there. **What decides it**: one bar for the cell's main number; then on the shell's cell the sum written out, each number over its name and a caste's mark by its own, `16 198 Strike + 173 Magic − 973 Recovers`, and under it the answer, the largest figure on the card, with what comes of it: `= 15 398/s falls in 26 s`. The numbers are rounded before they are added, so what is read adds up; where no bee is, it is what every place taken would do, in soft ink. On a held cell its walls, a block each, the one being laid filling, then its honey. **The bees**: a caste a line, its mark, its places on a bar in its planet's hue, and those crowding in a column. **What is happening**: a line each, the event in ink and its details in soft ink. Nothing is cut short: a line wraps, and a card longer than its box scrolls. With no cell inspected it reads the Heart, and marks no cell of the map for it (#573). `Ground`, and `shell` as a kind of cell, are never written there.
Don't:
- Don't use hue for state, emphasis, warning or decoration, or give anything but the hive and the shell a hue.
- Don't write a word on the map, or a fifth number.
- Don't add a shadow, a gradient, a glow, a blur or a surface behind a group, and don't box a group.
- Don't add a tooltip, a floating card, explanatory text on hover or a legend over the map. Pointing at a cell previews it in the fixed Inspector and a click selects it (The Pointing Rule); the Grimoire is the key.
- Don't move anything for decoration, loop anything without a cause in the simulation, or run a change's mark for 600 ms or more.
- Don't draw a face, a mascot or scenery. The one exception is a Hero's portrait, on its own page, at the crossroads, on the sheet that confirms a swarm and on a hive's own cell (`HiveCell.tsx`), never on the map (ADR 0039; #579, #609): a cell of the Hero's colour, its head in on-honey and its eyes in on-shell, so it reads the same on both sheets (`src/ui/heroArt.tsx`).
- Don't copy a sigil from an occult source or another game.
- Don't add a second text face, an italic, or a colour outside the tokens.
- Don't let a number, a mode, a selection or a disclosure move anything.
Do:
- Do draw a new element in ink on the sheet first, under a rule and a caption, and ask whether it needs anything more.
- Do give every new reading on the map its own mark with its own shape, one place in the cell, and a figure on its Grimoire page.
- Do check every mark on both sheets, at 1280×800, at the size the map draws it.
- Do say the side in words wherever it is named, so hue is never the only signal.
- Do set every changing number in the `name · number · effect` shape, in a slot as wide as its longest run; in the panel the row's marks and bars show it and the row's accessible name says it.
- Do let the focus clock be the pause control, and `Begin focus` start a session at once from the plan (planet, habit and length kept between sessions), with a button beside it that opens the sheet that begins a session: a centred sheet that opens on the seven planets as tiles (symbol over name, the planet's hue a band at the foot, the chosen one filled ink; `src/ui/PlanetChoice.tsx`), then what the chosen one means before what it gives (its line of myth, the player's own line or what it suits, what the session strengthens, and the way to its next free level on a bar, this session's part hatched; `src/ui/PlannedPlanet.tsx`), its habits as chips, lengths as large choices, one line for what the session banks. A banked breather is a cup and its minutes beside `Begin focus`, and is taken only from there: the report reads it and does not offer it, as that would skip the tending the report opens onto.
- Do lay the hive screen out as one frame: the top strip (honey, bees and, once any is held, royal jelly as ledger figures, honey's rate a second and the bees' hatching a minute beside them, the castes a bar under the bee count at all times, the Goal, the screens (up to 1727 px the Goal stands over them, so a long run of figures never squeezes it out; #471, #504; under 992 px the hatching rate goes, and under 864 px the honey's, for the panel says both), and the session's control over the panel's column); the map at the left, under one line of its own (`src/ui/Watch.tsx`, #504) and over the session's line and its foot; that line holds at its left, from the first defeat, the places to be (`HiveSlots`, #648): the crossroads by a signpost on a cell of ink, in honey once the hive may leave a shell banished, then each hive as its split cell, a slot with none a bare cell with a broken edge, and a line of honey under the one the player is at; the crossroads take the map's place with the panel kept beside them, and at its right the front's word with the cells falling and the time to the next (`Advancing · 2 falling · next 0:21`), then the shell's unrest in three marks with their numbers (#580): a whirl and its steps, a ring that fills to the next surge and its time, and a husk's dart with the wax each takes and how many come (`2 841 ×2`), words for a screen reader alone, one over the other on a narrow window, at one height always, and between the two the aim, a choice in tending and a word in a session (#556), and the limit on unrest: `Stop at thorns`, filled with ink when on (#563), and a number to go up to (#580); one column at the right (`clamp(20rem, 30vw, 25rem)`) holding the tending panel in its groups, **Bees**, **Honey** and **Buildings**, headed from the first defeat by this hive, under no caption: the Hero who leads it at the left against the shell at the right, each a cell of its side's colour with its name and the cells it holds, one bar between them shared as the ground is, and the Hero abilities on a row under them (The Cell Rule; #556, #579); nothing of the swarm is there (#577). On the Tree the Hero shown has a row for each ability, its icon in a cell, what it does and its cooldown; and under them the Queen, a portrait in a cell of paint, each power as it stands by its building's sign, and one control, honey while a power may be bought, that opens the sheet they are bought on (`src/ui/Queen.tsx`; #584). The Tree's foot, outside what scrolls, is one row: the next hive's shell and its Hero, each its mark beside its name, the largest; the bounty; the level of its vow, smaller; each over its word, and in room of its own; and at the right `Swarm`, with no other word, honey once the shell is banished and outlined while it stands (`src/ui/Swarm.tsx`; #579, #591). On the Tree the line over the page holds the two views and `Plan your next hive`, and nothing about the map (#591). It opens a sheet that sets the Hero's portrait beside the shell it flies to, tells what the hive earned in ink and what it leaves unearned in soft ink, and ends in `Stay` and `Swarm` (`src/ui/SwarmSheet.tsx`). Beside the two views, on both, each hive stands as a cell split down its middle, its Hero's emblem on honey at the left and its shell's sigil on its hue at the right (`src/ui/HiveCell.tsx`; #605), a line of honey under the one playing; pressing the other swaps them, and an open cell with a plus is a slot not filled, which turns the Tree to the second hive, with `Begin` for `Swarm`. A sheet beside them sets the two side by side, each pressed to play it, and holds the choice of when they swap in a session (`src/ui/SecondHive.tsx`), and the Goal says where a session swaps to, on every view. Once it has, the Inspector's block says where the hive is now, until it is closed (`src/ui/Moved.tsx`; #606). From the Lodge's first level the Works stand on a rail 3rem wide down the map's left edge, along its top on a phone: the count, then a control for each by its shape, with how many are placed (`src/ui/WorksRail.tsx`; #583). It stands three ways: ghosted, honey while one is free to pick up, and without a box once all are placed (#577, #579). The one pointed at is read on the card under the map, in the Inspector's place and at its size (`src/ui/WorkCard.tsx`). One in hand is filled with ink on the rail, turns that whole card to ink, stands beside the mouse in a cell of honey, dashed and soft where it can't be set down, and leaves only the cells that take it clear on the map, the rest under a veil of the sheet, the one pointed at showing it as it would lie. On the map's line, before `Keys` and `Fit`, the attempt's played time in soft ink, `3h 39m in A'arab Zaraq` (#471); where the line that names what happened lies over it, only `3h 39m`. At that line's left, from the first level any planet reaches, the seven planets' levels (#571): each its symbol and level over a bar of its hue as full as the way to the next, the one the session or the plan is given to in ink. The beeline's readout stands after them, and on a foot under 34rem they take its room and the time's. In focus and a breather the panel is the tending panel with its controls gone and its bars and counts live; the clock, the planet, its habit and the plan appear once, on the strip, a long plan running left into the strip's middle, and under it, as wide as it, a hairline filling toward the planet's next level, what the session has added in the hue whole and what stood before it paler (#571, #573); the cells gained and lost are counted under the session's line, from its left end, beside the marks its ticks are drawn with (the row kept, empty, in tending), and the full tally is the report's. The ticks are kept in the save, so a reload keeps them. From 768×600 the page never scrolls; from 1280×720 a full panel needs no scrolling (#577). On a phone, one scrolling column: the session's control, the ledger, the map, the Inspector, the panel.
- Do disclose the groups as philosophy's Disclosure says, each taking its place at its turn and never moving after. Outside tending every group stays in view with its controls gone.
- Do draw the Almanac in the hive's idiom (#407): each planet's focus time flat in its own hue (`planet-<id>`, no pattern over it, #412), its symbol in ink beside it, so the hue is never the only sign; the totals as ledger figures with the sessions and the longest beside the caption; today as a strip of the hours it has used, each session and breather at its real length, and what runs now drawn pale to a heavy edge at the present, growing (#471); the seven planets as rows of marks and bars (its symbol its mark, its time against the fullest, today against its intention a bar with its end marked once met), each opening on its 30 days, its intention and its habits; the 30 days as honey columns, the last 7 full and the older paler, today in honey's ink outline, beginning on the player's first day and filling rightwards, the days not yet come a faint tick on the baseline, until they span the last 30 (a planet's 30 days likewise from its first session; #412); the history a ruled ledger, a day's date written once over its rows, a session its planet's mark and name, then its habit, which is a control, and a bar of its time in the planet's hue, a breather a cup in soft ink, and `Breathers` beside its caption to show or hide the breathers' rows (the browser's choice, not the save's).
- Do style fields once, globally: the sheet behind, the ink outline, a 3px corner, a drawn chevron on a select, no number spinner.
- Do keep every action reachable by keyboard, and every motion an instant swap under reduced motion. The hive screen's keys (#524) are listed on one sheet, on the reports' scrim and card, that `?` and the map's `Keys` open: each key in ink in the 1.5px outline at a 3px corner, what it does beside it in soft ink. No key is written on a control. What was used last points: a cell walked or jumped to by keyboard is previewed and ringed over a mouse lying still on the map, until the mouse moves.
Map: src/ui/style.css
Map: src/ui/sigils.ts
Map: src/ui/mapArt.tsx
Map: src/ui/marks.ts
Map: src/ui/stacks.ts
Map: src/ui/work.ts
Map: src/ui/MarkRow.tsx
Map: src/ui/mark-rows.css
Map: src/ui/InspectorCard.tsx
Map: src/ui/GrimoireMarks.tsx
Map: src/ui/side-hues.test.ts
Map: src/ui/sheet.test.ts
Map: docs/design/philosophy.md
Map: docs/spec/02-shell.md
Map: assets/icon.svg
Full: .impeccable/design-full.md (read a section when you need its detail)
