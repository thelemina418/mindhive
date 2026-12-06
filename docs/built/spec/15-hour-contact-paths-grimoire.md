# 15: The Hour, paths by contact, and the Grimoire's sections

This spec comes from the feedback round of 2026-12-01 (round 15), played into Albedo.
- **The Hour is missing:** spec 14 was meant to let a session's planet be chosen apart from its habit, with that planet earning level. Nothing in the Begin sheet sets it. ADR 0012 records how the split was lost.
- **Dignity can't be read:** the planet bar shows its diamonds, but nothing says how much has built up or when the next diamond fills.
- **Paths are too easy:** any connected chain links a path's ends. One hive is usually one chain, so every path whose two planets have a glyph is lit. In Albedo the map's path lines are already hard to read, and paths are trivial to max out.
- **Targeting is fiddly:** hovering a sign on the way from the map to the Inspector's Target button replaces the selected qliphah.
- **The Grimoire is flat:** every path has its own entry, and related entries aren't kept together.
- **The arc line's wording:** `Citrinitas needs ♄ unsealed` should read as a next step.
- **The Almanac has no view of a day:** what was done, and when.

Settled in a design interview on 2026-12-02. docs/built/GLOSSARY.md was amended in the same interview:
- **New:** **Hour**.
- **Changed:** **Path** (the contact rule and its anchors), **Planet level**, **Plan**, **Planet row** and **Dignity**.
- **Retired:** *fed*.

ADR 0012 records the Hour and replaces the levels part of ADR 0011.

## Fixed

### The Hour (ADR 0012)

- **A session has two planets.** Its habit's planet builds Dignity, as now. Its **Hour** earns planet level. ☉ still levels from all credited focus time.
- **The Hour is part of the Plan,** kept between sessions and saved as soon as it changes. It lists the unsealed planets other than ☉. A new plan, or a habit with no Hour chosen yet, starts on the habit's planet. Changing the habit afterwards leaves the Hour as it is.
- **A session with no habit still has an Hour.** It builds no Dignity.
- **Held away time** counts toward the Hour's level, and the habit's Dignity, only once answered Working.
- **The Begin sheet names both planets**, for example `Running · ♂ Dignity ×1.12 · Hour ♃ (3 → 4 in 1.6 h)`. It shows the habit's planet and its Dignity, and the Hour with its level progress.
- **The planet row marks both.** The Hour's planet is ringed at its level and the habit's planet gets a lozenge by its Dignity diamonds, in every mode. *Fed* leaves the copy.
- **Old saves:** past sessions take their habit's planet as their Hour. Sessions with no habit took none.
- **Pacing:** the plain player always takes its habit's planet as its Hour, so its runs and the level tables don't move. The searching player aims its Hour greedily at the planet nearest its next variety or allowance. Its runs are reported in the build log and nothing is tuned to them.

### Paths by contact

- **A path is active where its two ends touch:** a glyph of one borders a glyph of the other, or Conduits alone join them. A Thoth jump or a Nogah link counts as bordering. A chain through any other glyph no longer counts.
- **Strength** keeps `1 + 0.5·ln(links)`. Links now count the touching pairs only. There is no cap.
- **Anchors (Rubedo)** are touched by a glyph of the path's other end on them or beside them, or joined to them by Conduits alone:
  - **Kether:** a glyph beside the Heart.
  - **Chokmah:** a glyph on or beside the Supernals cell.
  - **Malkuth:** a glyph on any ring-5 cell other than the Supernals cell.

  Aleph (Heart–Supernals) becomes a deliberate Conduit run across the rings.
- **The map** draws each link as now. Links are now short, so the lines stay readable.
- **The held glyph's preview** (lit, strengthened, broken) follows the new rule.
- **The Grimoire's Paths entry,** `mechanics-nigredo.md`, `02-hive.md` step 5 and `08-rubedo.md`'s anchor rule are updated to the contact rule.
- **Pacing:** the plain player's placement learns to seek touching pairs, and the pace runs are redone. Path effect numbers and resistance tables are re-derived only if a plain-player arc hour leaves its target.

### Targeting

- **A clicked selection stays.** Hovering or focusing a sign or decan previews it in the Inspector only while nothing has been clicked. A clicked selection stays put until something else is clicked or Esc clears it.
- **Targeting on the map:** double-clicking a qliphah that may be targeted targets it. On touch, tapping a selected one again does the same. The same rules apply as for the Inspector's Target button: tending only, and never while an honesty report is owed.

### The Grimoire

- **Sections,** in this order, each holding its entries:
  - **Basics:** Opening, Heart, Route, Tint, Tide, Breather, Away time
  - **Conquest:** Qliphoth, Element lock, Sanctum, Conquest, Tithe, Averse shells, Abyss
  - **Planets:** each planet, with its varieties nested beneath it, then Conduit
  - **The Tree:** the Tree, with Paths merged into it
  - **Qi:** Spirit, meetings, Dignity
  - **Upgrades:** Zodiac, Decans
  - **Swarm:** Swarm, Royal jelly, Queen row, Bivouac, Auto-swarm
  - **The Work:** Stone, Multiplicatio
- **Paths live on the Tree's entry.** Each revealed path gets a row under the Tree: letter, trump, ends, effect and current strength. The path entries of spec 14 go. Clicking a path on the Tree scrolls to its row. A newly revealed path marks the Tree entry with the unseen dot.
- **Hidden entries stay hidden** (docs/built/PRODUCT.md: disclosure is binding). A toggle, off by default, shows a nameless count at the foot of each section, for example `· 3 yet to appear`.

### Readouts

- **Dignity in full.** The planet Inspector always shows Dignity for every planet but ☉, even at none:
  - With some: `Dignity ×1.18 · 2.4 h this hive · next ◆ at 3 h · cleared by a swarm`
  - With none: `Dignity none · built by focus on <habit>`, or `· no habit` when the planet holds none
- **The arc line** reads `Next: Citrinitas · unseal ♄`. The others match: `Next: Albedo · swarm once` and `Next: Rubedo · cross the Abyss`.

### The Almanac's day view

- **A throwaway prototype first.** Two treatments on a real day of sessions:
  - **(a)** each planet's own engraved hatching or stipple in gold, with its glyph
  - **(b)** an Almanac-only exception to the hue rule: each planet's traditional colour, always with its glyph

  The player picks one. If (b) wins, DESIGN.md and `philosophy.md` gain the exception, scoped to the Almanac.
- **Then the day view is built:**
  - A 24-hour strip, opened by clicking a day in the 30-day chart. It starts on today.
  - Each session is a block at the time it ran, in its habit's planet's treatment, with a small Hour glyph when the Hour differs.
  - Breathers are thin ticks. Held away time is drawn hollow until it is answered.

## Improvise within

- The Begin sheet's exact layout for the Hour, and the two marks on the planet row, within the planet bar's fixed sizes.
- The Grimoire's section titles, in the game's register.
- Which hatching or colour goes with which planet in the prototype.
- How the plain player's placement seeks touching pairs, provided its play stays plain.

## Delivery

One parent issue, then seven tickets:

1. **The Hour:** engine, Plan, Begin sheet, the two marks on the planet row, save migration, and the pace rules and runs.
2. **Paths by contact:** engine, anchors, map links and preview, docs, and the plain player's placement and pace runs.
3. **Targeting:** a clicked selection that hover doesn't replace, Esc, and double-click or a second tap to target.
4. **The Grimoire:** sections, paths on the Tree, and the hidden-entry count.
5. **Readouts:** Dignity in full, and the `Next:` wording.
6. **Day view prototype:** throwaway. The player picks a treatment.
7. **Day view build:** the chosen treatment.

Tickets 1 to 6 can start at once. Ticket 7 needs tickets 1 and 6. Tickets 4 and 5 touch the Grimoire and the Inspector that tickets 2 and 1 also touch, so merge them in order.

Pacing changes only in tickets 1 and 2.
