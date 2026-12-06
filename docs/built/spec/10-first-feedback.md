# 10: First feedback

The first playthrough after spec 09 found that the opening has nothing to buy, the map doesn't show what is happening on it, focus sessions are missing conveniences Flowsynth had, and two open tabs corrupt each other's sessions. Settled in a design interview on 2026-11-30. docs/built/GLOSSARY.md and ADR 0009 were amended in the same interview.

## Fixed

### One tab holds the hive (ADR 0009)

- Exactly one tab holds the hive: it runs the clock, advances the engine and writes the save. A tab opening the game takes the hive over, by announcing it on a `BroadcastChannel`, with a `storage` event as the fallback. The latest claim wins.
- Every other tab freezes behind an overlay, `Open in another tab · Use here`. A frozen tab never writes, never runs a clock and never shows an honesty prompt. `Use here` re-reads the save and takes the hive back.
- The overlay sits over the page and never shifts the layout. The `Newer save in another tab · Reload` bar is removed.
- The holder saves at once on Begin, End, pause, resume, the honesty answer, taking a breather and returning early, and on `pagehide`, as well as on the 10-second autosave. A tick that changes nothing does not bump the revision.
- The `revision` stays as a guard. A write that finds a higher revision in storage freezes the tab instead of writing, and import goes through the same guard.
- The scenarios that must pass:
  - Begin in tab A, open tab B, end in B, reload B: tending, no Away prompt.
  - Tab A hidden mid-session never overwrites tab B.
  - A frozen tab's clock stands still.

### Focus sessions (renamed from flow)

- **Flow** now means qi moving through the hive and nothing else. The session is the **focus session** everywhere: copy, docs and code identifiers. Copy reads `Begin focus`, `In focus`, the **focus panel**, *hidden focus*. Save field names stay as they are, and `state.ts` notes the mapping once, so no migration is needed.
- **The plan** is a habit plus a length, kept in the save between sessions. With nothing set, the sheet opens as it does today.
  - Before a session, the bar's clock shows the plan: `50:00` with `Writing · ☉` beside it, or `0:00` counting up for an untimed plan.
  - **`Begin focus` starts the session at once when the plan has both a habit and a length.** A `▾` beside it opens the sheet to change the plan.
  - Pressing `Begin focus` while the sheet is open with both fields set starts the session. It never only re-opens the sheet.
- **Untimed** joins the lengths: `25 · 50 · 90 · custom · untimed`.
  - The clock counts up, and the progress line stays empty.
  - An untimed session ends by itself at 180 minutes, as a planned one ends at its length.
  - Away time follows the existing trust accounting. With no planned end, away time past the trust floor is provisional, and the honesty report settles it.
  - A breather is banked as usual (credited ÷ 5, 5–15 minutes).
- **The habit in view:** during a session the bar shows `In focus · Writing ☉` (and `Paused · Writing ☉`). On phones the habit yields before the controls.

### Something to buy from the start

- **The first screen has eight things:** the Zodiac joins the seven of spec 03.
  - The Zodiac tab shows from the first screen. ♌ Leo and ♋ Cancer show their cost, muted until affordable. The other ten are dim sealed signs as today.
  - Auto-buy and decans are disclosed as before.
- **Per-sign counts replace `Ready to tend · N`.** In a focus session and a breather, the focus panel shows the Zodiac table read-only. Each row reads `♌ Leo · 3 · ×2`, where ×2 is how many levels the current honey buys now, bought one at a time at rising cost. Rows that can't afford a level show no count. Nothing in it can be clicked, and decan cells show their count the same way.

### Planet row

- A **planet row** sits under the ledger in every mode and holds all seven planets in order ☽ ☿ ♀ ☉ ♂ ♃ ♄, then the sigils.
  - An unsealed planet shows its glyph inside a radial ring of its level progress, then `N left`, its shared allowance unplaced. In focus the attuned planet's ring fills live.
  - A sealed planet shows its dim glyph, the same treatment as its sanctum on the map, and nothing else.
  - Clicking an unsealed planet in tending picks up its glyph. A planet with one variety picks up straight away. A planet with more than one expands in place to its varieties (glyph and name), and clicking one picks it up. Dragging works from either. With nothing left, it is muted but stays in place.
  - Clicking any planet, sealed or not, in any mode, shows its readout in the Inspector: name, level, progress, allowance, and its sanctum if sealed.
  - Dropping a glyph from the hive onto the row returns it, as the Glyphs tab did.
- The **Glyphs** and **Planets** tabs are removed. The tending panel holds the Zodiac (first, and open by default) and the Queen row.
- The focus panel loses its level bar, which the row now carries.
- On phones the row scrolls sideways.

### The map

- **Pan and zoom**, ported from Flowsynth before its design reset:
  - Zoom runs from 0.8 to 3× of fit, anchored under the cursor or at the midpoint of two fingers.
  - Ctrl+wheel and trackpad pinch zoom. A plain wheel and a two-finger trackpad scroll pan.
  - Two-finger touch pinches and pans. A second finger cancels a glyph drag already under way.
  - A mouse or single-touch drag pans when it starts on the background or on an empty or unmapped cell, or with Space held. A drag from a glyph moves the glyph. A pan begins after 5px and swallows its click.
  - The pan is clamped so the hive never leaves the frame. Wheel input is batched once per frame.
  - A cluster at the map's bottom-right holds a slider (`100%`) and `Reset`. Reset and slider changes glide over 200ms, and `prefers-reduced-motion` jumps instead.
  - Pan and zoom work in every mode and are not saved.
- **Fog.** Unmapped cells lie under fog, a soft veil over the existing lattice that fades toward the map's edge. They are inert: no click, no Inspector readout, default cursor. The `Unmapped · beyond this arc` readout goes.
- **Hatching.** Every sealed cell is cross-hatched in dim gold line, the engraver's way of drawing a dark mass, so the qliphoth read as held ground. The target's hatching is denser. The hatching does not change as resistance falls. It is still line work: no fills.
- **Remaining resistance in the cell.** Every targetable qliphah shows its remaining resistance as a short `fmt` number below its centre mark. Sealed cells deeper in the shell show none. On the target, a heavier stroke traces around the hex outline from its top corner, clockwise, as the share absorbed. It replaces the target's thin bar.
- **Diversion motes.** During a focus session and a breather, motes in the diverted qi's element hue travel from each glyph diverting into the target, into it, and its centre mark pulses faintly as they arrive. Mote rate follows the diversion rate in steps, as qi dots follow routes. `prefers-reduced-motion` stops them.
- **Selection.** The inspected cell is drawn with a second, full-gold outline just outside the hex, at full opacity whatever the cell (the Heart, a sealed qliphah, an open cell). This replaces the heavier outline and the inset as the selection mark. The picked glyph's cell and the target keep their own marks.

### Smaller things

- **Element hue.** An element's symbol takes that element's qi hue wherever it is shown: the Inspector, the Grimoire, lock marks on the map, the Zodiac's triplicity marks. Hue still means element and nothing else.
- **Intention field.** Typed digits stay in the field. The value is committed on input when it is a whole number from 1 to 1440, and an empty field clears the intention. The field is not re-bound to the stored value on every frame while it has focus.
- **Rename a habit** from its Almanac row: the name becomes an inline field, and Enter or blur saves it. An empty or duplicate name is refused, and the old name stays. Attunement and history are unchanged.
- **The Grimoire's unseen dots.** Each unseen entry in the Grimoire's list carries the same quiet dot as the Grimoire tab, until it is opened.

### The Opening

- Shown once, before the first screen of a new game. One quiet plate in the Finale's manner. A click on `Begin` or Enter leaves it for the first screen. It does not start a session.

```
Mindhive

Work on something real. While you focus, your hive works too:
qi flows from your glyphs to the Heart and becomes honey.

Between sessions, tend it. Spend honey, place glyphs,
push back the shells that seal the hive.

Rest when a breather is banked. The hive works harder while you're away.

                                                    [Begin]
```

- It is then the Grimoire's first entry, **Opening**, already seen, with the same text.

## Improvise within

- The fog's density and fade, the hatching's angle and spacing (it must read at phone width and at 0.8× zoom), and the motes' size and speed.
- The selection outline's offset and weight, provided it reads on the Heart's engraved inset.
- The radial ring's size in the planet row, and how the varieties expand, provided the row never reflows its other planets.
- Where the zoom cluster sits on phones, clear of the bottom of the map.

## Delivery

One parent issue, then seven tickets in order. Bugs come first. The map work comes after the planet row, because the planet row changes what stands beside the map.

1. One tab holds the hive, with immediate saves.
2. Small fixes: Intention typing, habit rename, the Grimoire's entry dots, element hue.
3. Focus sessions: the rename, the plan, one-press Begin, untimed sessions, the habit in the bar.
4. The planet row, the Zodiac from the first screen, and the focus panel's per-sign counts.
5. Pan and zoom.
6. Map legibility: fog, hatching, resistance in the cell, diversion motes, the selection outline.
7. The Opening.

The engine changes only for the plan, untimed sessions, habit rename and the focus rename. Pacing is untouched, and every pace pin holds.
