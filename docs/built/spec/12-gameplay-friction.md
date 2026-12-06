# 12: Gameplay friction

After about four hours of play, the paths are illegible, the Conduit's purpose is unclear, ☉ seems to overpower every other planet, the zodiac's readouts are cryptic, there is no way to push conquest harder early on, Earth's green is hard to tell from raw qi, and the qliphoth are too faint to read. Settled in a design interview on 2026-12-01. docs/built/GLOSSARY.md was amended in the same interview: **Tithe** is new, **Diversion** is now the qi rather than the share, and **Conduit** is sharpened.

## What the interview found

- **Paths are never drawn in tending.** They show only in focus and breathers, as faint lines, so the player never sees them while arranging. The rule that lights them (one chain holding both ends) is kept.
- **☉ is not overpowered; its value is the only one that shows.** The engine's own rates, on seed 1 with the best layout for each case, put an added Hermes at +77% honey in a small hive against +34% for an added Sol. All of Hermes' value comes through Ayin. Luna and Aphrodite are worth little until their signs have levels, then they are the best pieces (Aphrodite +84% at 7.5h, Sol +4%). Each planet's signs act once on every route through one of its glyphs, so a route that winds through more planets collects more. Laid out to wind like this, the plain player's pieces earn about 5× more at 5h and 45× more at 7.5h than they do clustered against the Heart. **No planet is buffed.** The fix is legibility, and ADR 0004 stands.
- **Luna earns nothing while every source borders the Heart**, because no route passes her. The opening hive invites exactly that layout.
- **Tide gets no bonus for its delay.** It is about a fifth of Luna's value. Samekh already releases it ×1.5, and the breather already runs the hive ×2.

## Fixed

### Paths in view

- **Active paths are drawn in tending too**, as they are in focus. The `tending ? [] : rates.paths` gate goes.
- **A paths strip** sits beside the planet row and shows every path of the current arc (Nigredo 6, plus Albedo's 5, and so on), each as its Hebrew letter. A lit path shows full gold. An unlit one is dim.
  - Clicking a letter shows its readout in the Inspector in any mode: name, trump, its two ends, its effect, its strength and links when lit, and what would light it when unlit (`Needs a ☿ glyph in one chain with ☉`).
  - A later arc's paths are not in the strip; the Grimoire's Tree shows them.
- **The Tree of Life in the Grimoire.** A new entry, **The Tree**, draws the ten sephiroth and the 22 paths. Each path is lit, possible in this arc or locked to a later arc, and links to its own entry. Anchors are labelled as copy names them: `Heart`, `Supernals`, `ring 5`.
- **The Conduit's readout says why to place one.** In both the Inspector and the Grimoire it says the Conduit joins glyphs into one chain, so paths reach across it, without changing their qi. Because it is never drained, it can run along the qliphoth where a glyph would lose qi. It also adds nothing to a route's honey.

### The held glyph

- **A held glyph follows the cursor.** A glyph picked up by a click draws at the pointer, as a dragged one already does. On touch it stays where it is, since there is no hover.
- **Holding a glyph over a cell previews the placement:**
  - On the map, paths it would light or strengthen are drawn as ghost lines. Paths it would break, by moving a glyph out of a chain, are shown dimmed.
  - In the strip, those paths' letters brighten with a `+`, or dim with a `−`.
  - The honey change the placement would make appears beside the held glyph: `+78%`, or `−12%`. It is read from the same rates as the ledger, in the current mode's terms.

### The honey breakdown

- **Clicking the Heart, or the honey rate in the ledger, shows how honey is made** in the Inspector, grouped by factor rather than by route:

```
sources       4 ☉ · 4/s
Sulphur       ×16 on the longest route
☉ signs       ×3.4 · 5/5 routes
☽ signs       ×4.75 · 2/5 routes
paths         Ayin +50% emission · Samekh Tide ×1.5
drain         −12%
diverted      −8% to the target
element honey 🜄 +20% · 🜁 +10%
honey         38/s
```

  - A factor that acts on no route still shows, at `0/5 routes`, so the player can see a planet that is going unused.
  - Seeing one route's own chain, by clicking a route on the map, is a follow-up and not part of this spec.
- **Sign readouts in plain words.** `ruled by ☽ · +25% a level · ☽ ×4.75 once per route` becomes:
  - `Every route through a ☽ glyph ×4.75 · 2/5 routes`
  - `+25% for each level of a ☽ sign`

  The line for the element's honey stays as it is.
- **A Grimoire entry, Routes.** It says that a route is the chain qi follows from a source to the Heart. Each planet's signs act once on every route that passes one of its glyphs, so a route that winds through more planets collects more. It also says that a glyph beside the Heart can cut a route short.

### The opening teaches the winding route

- Nigredo's Goal list gains an item after `place-sol`: **`Route Sol's qi through ☽`**. It is done when some Sol's route passes a Luna. The plain player's own layout must still satisfy it, so the pace pins hold.
- Its Grimoire hint points to **Routes**.

### The tithe

- **A tithe sets how much qi conquest takes.** Every glyph that diverts sends its tithe's share of the qi leaving it, after drain, into the target: **Light 25%**, **Even 50%**, **Heavy 75%**. Light is today's `divertShare`.
- It is set in tending only, never mid-session and never while an honesty report is owed, on a three-step control beside the target's conquest bar in the ledger.
- It applies to every glyph that diverts, Ishtar's and Enyalios's reach included. Ares' ×2 and the conquest multiplier act on top of it.
- It is a setting kept across swarms, like auto-buy, and the hive's own targeting never changes it. Saves without one load as Light.
- The plain pace player keeps Light, so every pace pin holds. The searching player may try all three. A searching player who finishes hours ahead at Heavy is reported, not tuned.

### Hues and qliphoth

- **Earth is made deeper and more saturated**, so it reads apart from raw qi's pale gold at dot size. Air is checked against raw qi at the same time, and moved if it fails the same test. All six qi hues must stay distinct from each other on the ground colour at mote size and at 0.8× zoom.
- **A qliphah's marks are no longer dimmed.** Its broken outline, its lock symbol and its resistance draw at full strength. Only the hatching stays faint. An averse shell's inverted glyph stays dim, as the mark that it is not a sanctum.

## Improvise within

- The paths strip's exact placement beside the planet row, provided the row never reflows. On phones it scrolls with the row.
- How the Tree is drawn, provided it is engraved in gold on ground like the rest, and hue still means only element.
- The ghost lines' dash and strength, and where the honey-change number sits beside the held glyph.
- The breakdown's exact row labels, provided it shows the factor and how many routes it reaches.
- Earth's and Air's new values.

## Delivery

One parent issue, then six tickets. Paths come first, because the held glyph's preview draws into the strip.

1. **Paths in view:** drawn in tending, the strip, unlit readouts, the Tree, the Conduit's copy.
2. **The held glyph:** it follows the cursor, previews paths on the map and in the strip, and previews the honey change.
3. **The honey breakdown:** the breakdown, plain sign readouts, and the Routes entry.
4. **The opening's Goal item** (`Route Sol's qi through ☽`).
5. **The tithe:** the engine, the control, saves, and a re-check with the searching player.
6. **Hues and qliphoth:** Earth and Air, and the undimmed qliphah marks.

The engine changes only for the tithe and the new Goal item. Pacing is untouched for the plain player, and every pace pin holds.

## Separately

- **Is the Heart Kether or Malkuth?** Outward through the rings reads as upward to the Supernals, which would make the Heart Malkuth. Honey and the Stone made there read as Malkuth too, while growth outward from it reads as Kether. This is tracked as its own issue for a later interview and is not part of this spec.
