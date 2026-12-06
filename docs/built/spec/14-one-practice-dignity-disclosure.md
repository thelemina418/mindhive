# 14: One practice per planet, Dignity, and disclosure

This spec comes from the feedback round of 2026-12-01, played into Albedo.
- **Fire lock:** raw qi seemed to enter a Fire-locked qliphah. It was Lamed, but nothing said so.
- **The Ledger:** it shifts whenever honey gains a digit.
- **The Grimoire's Tree:** it never shows what a path does.
- **Hidden numbers:** gates such as "Swarm until 615 royal jelly has been paid in all" show no progress, and the arc is never named.
- **Fog:** it doesn't say how to unlock more cells.
- **The Almanac:** it can't create a habit.
- **Habits as a lever:** a habit can be moved to whichever planet unlocks the next glyph, which empties it of meaning. Seven habits are also too many for a player who wants to go deeper.
- **The planet bar:** it is crowded with planets, sigils and path letters.
- **Swarms:** a swarm makes the next hive harder, but by how much, and with what bonuses, is never shown.

Settled in a design interview on 2026-12-01. docs/built/GLOSSARY.md was amended in the same interview:
- **New:** **Dignity**.
- **Changed:** **Planet level**, **Attunement**, **Habit**, **Fog** and **Bivouac**.

ADR 0011 records one practice per planet. "Era" stays out of the copy; the game's word is **arc**.

## Fixed

### Small fixes

- **The Ledger holds still.** Each Ledger value gets a fixed width, sized to `fmt`'s longest output (about `9ch`), right-aligned in tabular figures. Honey gaining a digit moves nothing beside it.
- **Lamed is named where it acts.** While Lamed is lit and the target is element-locked, the target's Inspector and the Ledger's conquest entry say `Lamed · other qi counts at N%`. The Element lock text in the Grimoire and Inspector says that raw qi is not Fire there, even though it counts as Fire for honey.
- **The Tree reveals paths.** Every revealed path gets its own Grimoire entry: its letter, trump, ends, effect and current strength, built from `PATHS`. Clicking a path on the Tree opens its entry. Hovering one shows a single line, for example `ל Lamed · Justice — Locked qliphoth take other qi at 25%`. Unrevealed paths stay dim and show no effect.

### Disclosure

- **The arc is named.** The current arc (Nigredo, Albedo, Citrinitas, Rubedo) shows in the UI, together with what the next arc needs. Crossing into an arc is a milestone the player sees. Where the name sits is settled by the layout pass below.
- **Gates show progress.** Every Goal that waits on a total shows it live, for example `Swarm until 615 royal jelly has been paid in all · 410 / 615`. This covers the saturn and abyss jelly gates, the Stone's jelly stages, the planetary shells and the Stone count.
- **Jelly paid in all is readable.** The Royal jelly Inspector shows the total paid in all, beside the amount held.
- **The fog says what maps it.** Hovering or clicking the fog, as a whole, opens one readout naming what maps the next ring in this arc, for example `Beyond this arc. Ring 3 is mapped in a hive founded once ♄ is unsealed.` Fogged cells still can't be inspected or targeted one by one.
- **The swarm shows its cost.** The Swarm dialog gains a **Next hive** block:
  - qliphoth ×`swarmFactor` harder, with the total after this swarm (`×1.22 after 4 swarms`)
  - the royal jelly gained
  - progress on the next jelly gate
  - Dignity among the things a swarm resets
- **Standing modifiers are always readable.** The Royal jelly Inspector lists what applies to this hive: swarm hardening, the Queen honey and conquest multipliers, Multiplicatio, and each planet's Dignity.

### One practice per planet (ADR 0011)

- **☉ levels from all credited focus time**, including sessions with no habit. ☉ takes no habit, and its level thresholds are re-derived against the plain player.
- **Each other planet holds at most one habit.** Creating a habit, in the Begin focus sheet or the Almanac, offers only unsealed planets other than ☉ that hold no habit.
- **A planet's practice changes only in the bivouac**, unless the planet has none:
  - Re-attuning happens in the bivouac.
  - Archiving can happen at any time, but the freed planet takes a new habit only in the bivouac.
  - A planet with no habit (a newly unsealed one, or a first habit) takes one at any time.
  - Earned planet level always stays with the planet (ADR 0002).
- **The Almanac creates habits.** It gets a `New habit` row with a name and a planet. Duplicate names are refused on create, as they are on rename.
- **Old saves migrate once.** A save that breaks these rules (a habit on ☉, or a planet with several habits) opens a one-time **Re-attunement** dialog on load. It allows re-attuning and archiving outside the bivouac until the save complies. Archived habits keep their history.

### Dignity

- **Dignity is a planet's standing in this hive.** It is built by credited focus time on that planet's habit since the hive was founded, and a swarm clears it. ☉ has none.
- **It multiplies routes.** The qi on every route passing one of the planet's glyphs is multiplied by `1 + k·log₂(1 + h)`, where `h` is that planet's credited hours this hive. It applies once per route however many of the planet's glyphs the route passes, as a ruler's signs do. The factor shows in the honey breakdown.
- **Away time held for the honesty report counts toward Dignity only when answered Working**, the same as planet level.
- **Pacing.** The plain player rotates evenly across its habits, as now, and builds modest Dignity everywhere. `k` is set so that Dignity is noticeable without moving the arc targets. The tables are re-derived only if the plain player's hours move past them. The searching player gains one rule: work one habit only. Its runs are reported and nothing is tuned to them.

### The planet bar

- **A throwaway prototype first.** Two or three arrangements are compared in the browser before anything is built. Each must fit:
  - each planet's level ring, allowance left, Dignity, and the fed and rectified marks
  - the sigils
  - the path letters
  - the arc name and what the next arc needs

  One arrangement moves the path letters out of the bar to sit by the map.
- **Then the chosen one is built.** It is checked with screenshots at spec 09's sizes.

## Improvise within

- The Ledger's exact widths, provided nothing shifts as values grow to their longest form.
- The wording of the fog readout, the arc line and the Next hive block, in the game's dry register.
- How the Re-attunement dialog lays out its choices.
- How Dignity is drawn on a planet, within the chosen layout.
- The exact `k`, and ☉'s new thresholds, set by the pace runs.

## Delivery

One parent issue, then six tickets:

1. **Small fixes:** the Ledger's widths, Lamed and the Element lock text, and a Grimoire entry for each path on the Tree.
2. **Disclosure:** the arc named, gate progress on the Goal, jelly paid in all, the fog readout, the Swarm dialog's Next hive block, and the standing modifiers.
3. **One practice per planet:** ☉ from all focus, the one-habit cap, the bivouac rule, creating habits in the Almanac, the save migration, and a rerun of ☉'s thresholds.
4. **Dignity:** engine, breakdown, swarm reset, the standing-modifier line, and the pace rules and runs.
5. **Planet bar prototype:** throwaway. The player picks an arrangement.
6. **Planet bar build:** the chosen arrangement, including the arc name and Dignity on each planet.

Tickets 1, 2, 3 and 5 can start at once. Ticket 4 needs ticket 3. Ticket 6 needs tickets 2, 4 and 5.

Pacing changes only in tickets 3 and 4.
