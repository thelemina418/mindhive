# 03: Cadence

*Amended by spec 10: the flow session is now the **focus session**, with a kept plan, one-press Begin and untimed sessions; the first screen holds eight things (the Zodiac joins); the flow panel is the focus panel, with per-sign counts in place of `Ready to tend · N`.*

*Amended by spec 14 (ADR 0011): a planet holds one practice. ☉ takes no habit and levels from all credited focus; each other planet holds at most one habit; a planet's practice changes only in the bivouac; a session may run on no habit; the Almanac creates habits.*

## Habits

- A habit is a name plus one attuned planet, and nothing else. It is that planet's one practice.
- Only unsealed planets can be chosen, and never ☉: ☉ takes no habit, since all focus feeds it.
- Each other planet holds at most one habit. A new habit is offered only the planets that hold none.
- A planet's practice changes only in the bivouac. Re-attuning a habit happens there. Archiving can happen at any time, but the freed planet takes a new habit only in the bivouac. A planet that has held no habit since the last bivouac takes one at any time. Restoring an archived habit follows the same rules. Planet level already earned stays with the planet.
- A focus session may run on no habit: it feeds ☉ alone.
- Habits can be created inline in the Begin focus dialog, and in the Almanac's `New habit` row. A name another habit has is refused.

```
Begin focus
Habit   [ Writing · ☽ ▾ ]   + New habit
Length  [25] [50] [90] [custom]
                                   [Begin]
```

## Flow session

- Lengths are 25, 50 or 90 minutes, or a custom 10–180. Pause is allowed, and paused time is not credited.
- Credited minutes go to ☉'s level, and to the level of the habit's planet. Thresholds are 0.5, 1.5, 3, 5, 8, 12, 17h, continuing roughly quadratically. ☉ has its own table, in hours of all credited focus: 0.5, 2, 5.5, 9, 15.5, 24, 34, 45.5, 59, 80.5, 108, 140, 190, 250h (`TUNING.sunLevels`, spec 14).
- Each level grants +1 allowance of that planet. Levels 3, 7 and 12 grant a variety instead. (Nigredo has one variety per planet, so in Nigredo levels 3, 7 and 12 grant +1 allowance and a Grimoire entry for the variety to come.)
- The flow screen shows only these:

```
                      ⬡ hive (qi moving toward the Heart)

Honey  48 210        ☉ Sun · Lv 2 ▕██████░░░▏ 1.1h / 1.5h
Conquest  ▕████░░░░░░▏ 61%          Ready to tend · 3
                         31:04   [Pause] [End]
```

  - `Ready to tend · N` counts affordable zodiac levels plus unplaced allowance.
  - The flow screen has no other controls and never prompts the player.

## End of session

1. Honesty report, only if provisional time is owed.
2. Summary, with no paragraphs. Example: `+48 210 honey · ☉ +50 min · Conquest +38%`.
3. If at least 10 credited minutes: `Breather banked · 10 min`.
4. → Tending.

## Breather

- Length is credited ÷ 5, from a 5-minute minimum to a 15-minute maximum, plus Resh. At most one is banked, and a newer one replaces it.
- Tending shows `Take breather · 10 min` while one is banked.
- Taking it shows a calm screen: `Step away. The hive is working. 9:41`. The hive runs ×2 and Luna releases its Tide, with Samekh's multiplier if active.
- The breather ends by itself. The next time the app is opened, it shows `Breather complete · +31 400 honey · Tide released 1 840`.
- An abandoned breather pays nothing beyond the time already elapsed. Nothing already credited is taken back.

## Tending

The hive is frozen. Available actions: arrange the hive, choose the conquest target, buy upgrades, take the breather, Begin flow, open the Almanac or Grimoire.

## Goal line

There is always exactly one Goal, chosen by a fixed priority list per arc. Examples in order:
1. `Place Sol where its qi reaches the Heart`
2. `Conquer the shell beside the Heart`
3. `Reach the ☿ sanctum`
4. `Unseal ☿`
5. `Reach the ♀ sanctum`
6. `Unseal ♀`
7. `Swarm`

A Goal names a thing the player can see.

## The first screen (exactly seven things)

1. The hive with the Heart
2. Sol, unplaced
3. Luna, unplaced
4. The bordering qliphah
5. Honey `0`
6. The Goal
7. `Begin flow`

The zodiac row appears when the first sign is affordable. The planet panel appears when a second planet is unsealed. The Almanac and Grimoire entries appear after the first session ends.

## Almanac

A planning view with **no effect on the hive**. It contains:
- **Per habit**: total credited time, the last 7 and 30 days as a small bar strip, and its planet (re-attuned only in the bivouac).
- **New habit**: a name and a planet free to take one.
- **Intentions**: an optional daily minutes target per habit, shown as `Writing · 40 / 60 min today`.
- **History**: a list of sessions and breathers (date, habit, credited minutes, honey).

## Grimoire

- Voluntary concept entries: Heart, Route, Tint, each planet, Qliphoth, Breather, Swarm…
- The entries are grouped in sections (spec 15): The Heart, Conquest, Planets (varieties nested beneath their planet), The Tree, Qi, Zodiac, Swarm, The Stone. Paths have no entries of their own: each revealed path is a row under the Tree.
- An entry appears when its concept first appears in play. Hidden entries stay hidden; a toggle, off by default, shows only a nameless count per section.
- One quiet dot marks unseen entries. There are no popups and no tours.
- Each entry is at most about 80 words and includes one small diagram where it helps.

## Acceptance

- A full loop works: Begin → 25 minutes → honesty report → summary → tending → breather → reopen → result shown → Begin.
- With the first session not yet started, the screen contains exactly the seven things.
