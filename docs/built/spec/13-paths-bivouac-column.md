# 13: Paths on highlight, the bivouac, a lighter column

This spec comes from about six hours of play and the first swarm, on Next.
- **Paths:** they crowd the map all the time, and the held glyph's preview is hard to read among them.
- **The Planet row:** nothing marks the planet a session feeds; in focus every planet is dimmed below a sealed one.
- **The Plan:** the session bar's habit label ignores edits to the Plan until Begin.
- **Hues:** Air's yellow-green sits too close to the grid's gold.
- **The Conduit:** the one ☿'s sanctum grants is lost at the first swarm, and can never come back.
- **The side column:** it scrolls, and the session report crowds it.
- **The swarm:** there is no moment to spend royal jelly before the new hive is founded.

Settled in a design interview on 2026-12-01. docs/built/GLOSSARY.md was amended in the same interview:
- **New:** **Bivouac**.
- **Changed:** **Plan**, **Swarm**, **Queen row**, **Conduit**, **Auto-swarm**, **Auto-buy**, **Ledger**, **Tending panel** and **Planet row**.

ADR 0010 records the bivouac.

## Fixed

### Colours and the Highlight Exception

- **Air becomes orange and Fire moves toward crimson rose.** Rough targets are Air about `#e08a2e` and Fire about `#d4466a`. Orange is Mercury's colour in the Golden Dawn scales, and every ☿ variety tints Air.
- **Gold joins the tested set.** `qi-hues.test.ts` checks every element hue against gold as well as against each other and the ground, so no element colour comes near the grid again.
- **The Highlight Exception.** One hue, violet (about `#a47de0`), means *a highlighted path* and nothing else. It appears only while a highlight is on.
  - It is the one named exception to the Reagent Rule.
  - DESIGN.md records it as a rule and a token.
  - It is tested against every element hue, gold and the ground.

### Paths are drawn on highlight

- **By default the map draws no paths**, neither lines nor letters, in any mode.
- **A path is highlighted, and drawn, while any of these holds:**
  - the hovered or inspected cell lies on it, as an end or a link
  - its letter in the Paths strip is hovered or inspected
  - a held glyph is previewing a placement that lights, strengthens or breaks it

  When a cell is highlighted, every path through it is drawn. On touch, inspecting (a tap) stands in for hover.
- **A highlighted path is drawn in violet**, its lines and its letter both, and its letter in the Paths strip takes violet with it. The rest of the map is not dimmed.
- **The Paths strip is unchanged.** It stays the one place that always shows which paths are lit: lit at full stroke, unlit muted, `+`/`−` in a preview.

### The held glyph is a hex

- **The whole hex follows the pointer**, at the map's current zoom, with the glyph and its variety name inside. The honey change stays beside it.
- **Over a cell it may go to, it snaps into that cell** as a ghost placement. Over anywhere else it floats.
- **The preview shows every path the placed glyph would be on**, in the highlight style:
  - paths it newly lights
  - paths it strengthens
  - paths already lit that it would be on

  Paths it would break are drawn dashed and faint. The strip's `+`/`−` say which is which.
- On touch, nothing follows a finger, as today.

### Planet row and Plan

- **The planet being fed is marked in every mode.** In tending that is the Plan's planet; in focus and breathers, the session's. The mark is full stroke with a heavier outline, drawn in the outline grammar.
- **Disabled planets are never dimmer than a sealed one.** In focus and breathers every unsealed planet is drawn at 0.45, below a sealed planet's 0.6; that inversion goes.
- **The Plan is saved as it changes.** Each change in the Begin focus sheet writes the Plan, so the session bar's habit label follows at once. The sheet's `Cancel` becomes `Close`.
- **Sigils sit at the end of the row, set apart** by a rule and a `Sigils` label. They get no menu of their own until a second sigil kind exists.
- **The breather note shows only in the Begin focus sheet.** `Banks a breather · ~N min` leaves the focus panel.

### The side column

- **The session report becomes a banner** across the top of the map. It shows on returning to tending, after the honesty question is answered. It stays until the player dismisses it (×) or begins a focus session or breather. There is no timer. Once dismissed, the Almanac's history is where it lives.
- **The Ledger only reports.** Swarm is the one action left in it. The Tithe and Auto-swarm leave for the column.
- **The tending column, top to bottom:**
  1. **The Inspector.**
  2. **The standing settings**, each line appearing when disclosed:
     - `Tithe · Light Even Heavy`, while a target exists
     - `Auto-buy · on/off`, from Citrinitas; it leaves the Zodiac header
     - `Auto-swarm at N jelly`, from Rubedo
  3. **The Zodiac table.** With the Queen tab gone it is the only panel, so the tab strip goes.
- **The focus panel** shows the same column with its actions disabled, plus the Stone bar. **A breather** puts the calm line above it.
- **It fits.** In tending, focus and breathers the column does not scroll at 1280×800 and above. This is checked by screenshots at spec 09's sizes. Below 800px tall (1366×768, 1024×768) the column may scroll, but the standing settings and the first Zodiac rows are on the first screen.

### The bivouac

- **A swarm leads into the bivouac** (ADR 0010):
  1. The old hive is gone.
  2. The new hive's arrangement (qliphoth, sanctums, shells) is drawn faintly on the map from its seed.
  3. The side column holds the Queen row.
  4. Each purchase shows its effect at once: Starting kit levels light their ring-1 cells, and the Conduit count appears at the end of the Planet row.
- **The session bar** reads `Bivouac`, and its one action is `Found the hive`. No focus session or breather starts from the bivouac. A breather banked before the swarm stays banked.
- **The bivouac is saved.** A reload returns to it.
- **The Queen row is spent here and nowhere else**, and the Queen tab leaves tending. Clicking royal jelly in the Ledger opens the Inspector on the Queen levels bought and what each does, read-only.
- **Auto-swarm passes through the bivouac.** It buys Queen levels one at a time, the cheapest affordable first, skipping items at their cap, then founds the hive. Auto-buy then runs on the new hive. A swarm the player takes always stops in the bivouac.

### The Conduit stays

- **Unsealing ☿ grants one Conduit for good.** The Conduit allowance is that one plus the Queen level, kept by every swarm. The Swarm dialog's Resets list stops implying the sanctum's Conduit is lost.

## Improvise within

- The exact Air, Fire and violet values, provided each passes the hue tests against every element, gold and the ground.
- The planet mark's stroke weights.
- How the ghost hex snaps, and the held hex's variety caption size.
- The banner's layout and how it sits over the map.
- How faint the bivouac's map is drawn, and where `Found the hive` sits beside the bar's clock.
- The order in which auto-swarm breaks ties between Queen items of equal cost.

## Delivery

One parent issue, then six tickets in order:

1. **Colours and the Highlight Exception:** Air, Fire, violet, the hue tests and DESIGN.md.
2. **Paths on highlight:** hidden by default, the highlight rule, the held hex, and the preview.
3. **Planet row and Plan:** the planet mark, the Plan saved as it changes, the sigil section, and the breather note.
4. **The side column:** the report banner, the standing settings, the Ledger reporting only, and the fit checks.
5. **The bivouac:** the engine state, the save migration, the Queen row moving, the bar, the faint map, and the jelly Inspector.
6. **The Conduit kept, and auto-swarm through the bivouac:** includes a rerun of the pace tables.

Ticket 5 needs ticket 4's column. Ticket 6 needs ticket 5.

Pacing changes only in ticket 6. The permanent Conduit and the auto-spent Queen levels move the plain player's Albedo-onward hours, and the pace tables are re-derived and the pins re-checked there.
