# 03: Cadence

> **Spec 10** ([Pillars, the shells' words and the climb](10-pillars-and-the-climb.md), 2026-12-26) wins where the two differ: a session is given to a planet, a habit is a label under one, and the Almanac is by planet (built by #531, which took the habits' and the Almanac's old rules out of here); the Opening is Hekate's (not built).

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: all of it but these.
> - **Changed by spec 09**: the session planner shows the planet; the return report's lines follow what the hive now does (raids, wax, pollen, cells risen), and no line names a scaffold. #475 took out the lines for building levels, honey waited for and deployments, and `Bees` names what was trained. #477 took out the scaffolds' line: what wax cost is on the wax's own. #479 put raids in the place of husks and of walls emptied. Pollen's line comes with #485.

Put the simulation under the cadence. The hive plays itself out only in focus sessions and breathers, and is frozen in tending. The return report becomes the screen the player comes back for. Habits, the Almanac, the Grimoire and the Opening come back from the game as built, reworded for the rewrite. At the end of this chunk the game is a full day of play against Lilith, with nothing yet to decide in tending but the next session's plan.

Recover the built screens from the tag as starting points (`SessionBar`, `BeginFocusDialog`, `Almanac`, `Grimoire`, `SessionSummary`, `BreatherNote`, `Opening`, `SaveControls`, `Settings`), and keep their rules unless this spec changes them.

## Focus session

- The plan is a planet, a habit under it (or none) and a length: 25, 50 or 90 minutes, custom 10–180, or untimed. It is kept between sessions. When it is complete, `Begin focus` starts at once. Without one, `Begin focus` opens the Begin focus sheet, and so does the plan's change control: a centred sheet over the screen, a dialog, with the seven planets, what the chosen one means and strengthens (spec 10, part 1), its habits as chips, the lengths as five large choices, one line for the breather it banks, `Close` and `Begin` (ADR 0025, #387). A change on it is the plan's at once.
- An untimed session counts up and ends by itself at 180 minutes. Overrun (on by default) lets a planned session run on past its length, counting up, to 180 minutes.
- Pause is allowed, and paused time is neither credited nor played. In a session the clock is the pause control.
- Credited minutes go to the planet the session is given to, and to ☉ whatever it is.
- The hive plays at ×1: one simulated second per credited second.
- **Hidden time** follows the built game's trust accounting (spec 10): in a planned session, hidden time past the planned length is held; in an untimed one, any hidden stretch over 30 minutes. A gap of over 5 minutes in which the page was not running at all (a dead battery, a crash, a machine asleep) is hidden time too, though the page was last in view *(#509)*. Held time is played only once the honesty report credits it, and dropped otherwise. Nothing already credited is taken back.

The focus screen asks for nothing. While a session runs, the session bar holds the clock and `End`, and every tending control is shown disabled. The map, ledger and Inspector stay live. Viewing is never locked by the mode of play: once disclosed, the Hive, Almanac and Grimoire views open in focus, a paused focus and a breather as in tending, and a tending action inside a view is drawn disabled there.

*(#640)* On a phone a session shows the clock, the map whole, the session's line, `Pause` and `End`, and the screens' bar at the foot, paler, which leads to the rest. A session or a breather beginning turns to it.

## End of a session

1. The honesty report, only if time is held. It asks `Were you still focusing?`, says how long the game was out of sight, and that the rest of the session counts either way: `Yes, count it` or `No, leave it out` *(`Away 14 min · Working · Not working` until #697, which said neither what it asked nor what an answer did)*.
2. The **return report**.
3. → Tending.

A session with at least 10 credited minutes banks one breather. At most one is banked, and a newer one replaces it.

## The return report

*Revised on 2026-12-16 from the Naamah tending prototype (ADR 0019; spec 02, The tended hive), and built by #348 (**Made exact** below): the report gains what the tended hive does by itself, each line left out at zero as every line is. `Cells · +5` counts the levels builders added to held cells. The exact wording is the build's.*

The screen the player comes back for. It shows what the hive did, as readouts, with no sentences. It follows every session, every breather, and any reopening of the game after one of them ended unseen. It names the change, not the totals: a line that would read `+0` is left out.

Under its header stands the session's own line, whole, with every cell won and lost where it happened, played back in a second as the report opens (#512).

```
50 min of focus · Writing

Ground        31 → 38      +9 taken · 2 lost
Deposits      +1           ×4
Honey         +12 480
Bees          +36          97
Lilith        7 cells to her heart, was 9

Breather banked · 10 min
                                          [Tend]
```

- When the front stalled for the last part of the session, one line says where: `Stalled · 22 min · at depth 7`.
- When Lilith fell: `Lilith falls · 41 min in`. It is the report's first line.
- It is a modal over the whole screen, on every view (#324). `Tend`, Esc or a click outside it closes it. A report that banks a breather offers `Take breather · 10 min` first, which closes it and takes the breather, and `Keep tending` second, in `Tend`'s place (ADR 0025, #386). The map behind it already shows the hive as it now stands.
- The honesty report is the same modal, and closes only on its answer.

### Made exact: the return report of the tended hive (#348)

*Built by #348. It wins over the list above where the two differ. The italic note at the head of this section is settled here.*

Every line is a readout, `name · value · detail`, and is left out when it has nothing to say. Each number is the change since the session began or the breather was taken, read from the state: the hive's **tally** (`hive.tally`, `src/engine/tally.ts`), which `play` counts as it steps, against the copy kept in the report's start (`ReportStart.tally`). In this order:

| Line | Example | Says |
| --- | --- | --- |
| Fall | `Lilith falls · 41 min in` | first, when she fell during it |
| Header | `50 min of focus · Writing`, `Breather · 10 min` | always |
| Ground | `Ground · 31 → 38 · +9 taken · 2 lost` | ground held, and the cells taken and lost |
| Lost to her husks | `Lost to her husks · 3 · 7,0 ×2 · 11,2` | the cells her husks took back, by cell, the most often first |
| Deposits | `Deposits · +1 · ×4` | as before |
| Honey | `Honey · +12 480 · made` | the honey the workers made: **not** the net, since what the hive spent by itself has its own lines |
| Royal jelly, Achievement | `Royal jelly · +18 · bounty` | as before |
| Bees | `Bees · +12 · 24 · trained 2 builders, 3 soldiers` | bees hatched, the total now, and the workers trained into each caste (#475) |
| Cells | `Cells · +5 · levels raised` | levels builders added to held cells (#477 renamed it) |
| Wax laid | `Wax laid · 2 086 · 779 honey · 15% of the honey made` | whole wax laid, the honey it took, and its share of the honey made (left out when none was made). |
| Her raids | `Her raids · 10 · 17 husks struck, 17 died on the wax` | the raids sent, the husks of them that struck a cell of the front, and those whose cell had the wax (#479) |
| Distance | `Lilith · 7 cells to her heart · was 9` | as before |
| Stalled | `Stalled · 22 min · at depth 7` | as before |
| Planet levels | `☉ Sun · level 3` | as before |
| Breather banked | `Breather banked · 10 min` | last |

- Minutes are whole, rounded, in the report's own time: credited time for focus, real time for a breather. A line under half a minute is left out.
- The cells lost to her husks are drawn heavier, in ink: ground lost is said plainly, not as a warning (#479).
- A report kept by a version 19 save, from before the tally, counts from the load (`MIGRATIONS[19]`); older saves keep no report's start (#350).

## Breather

- Length is credited minutes ÷ 5, at most 15 (#528: it had a floor of 5, so a session ended at 12 minutes banked nearly half its length).
- Tending shows the banked breather beside `Begin focus` while one is banked: a cup and its minutes, a button named `Take breather · 10 min` (ADR 0025, #386).
- Taking it puts the session bar in breather: `Breather · hive ×2`, its clock counting down the time left (`9:41`), and `Return early` as the bar's one action. It is a mode of the bar, not a screen: the map, ledger and Inspector stay live, as in focus, and the planet row stays where it is. Stepping away is the player's choice. The hive plays at ×2. Every time ahead (her raid, the next cell to fall, a falling cell's, the next bee) is in real seconds, so it runs with the breather's clock (`secondsAhead`, `rates.ts`; #528); rates a second stay the hive's own.
- It ends by itself. On return, or the next time the game opens, the return report shows it: `Breather · 10 min`, then the same readouts.
- A breather left early pays only the time already elapsed.

## Tending

The hive is frozen: nothing hatches, harvests, strikes or falls, whatever time passes. In this chunk tending holds the plan, `Take breather`, `Begin focus`, the Almanac, the Grimoire, and inspecting any cell. Chunks 04 and 05 fill it.

## The Goal

Exactly one Goal line, from a fixed priority list that later chunks extend. It names a thing the player can see on the map. In this chunk there is one: `Take Lilith's heart`, and once she has fallen, `Lilith has fallen`. (Spec 06 replaces `Lilith has fallen` with `Swarm`.)

## Disclosure

- **The Opening**, once, before the first screen, kept as the Grimoire's first entry:

  ```
  Mindhive

  A hive that grows while you work.
  Begin a focus session and go to your work. The bees take ground,
  make honey and fight the shell beside them.
  Between sessions the hive is still, and you decide what it does next.
  Step away for a breather and it works harder.

                                              [Begin]
  ```

- *(#305, approved by the author on 2026-12-09: the first screen names Propylaia, not Lilith, and its Goal reads `Take Propylaia's heart`; spec 06, Propylaia, the threshold.)*
- **The first screen** in this chunk holds six things: the map (the Heart, its first ground, its bees), Lilith's ground and her heart, the front, the honey count, the Goal, and `Begin focus`. Chunk 04 adds the orders, the seventh.
- The Almanac and the Grimoire appear after the first session ends.
- **The Settings** are there from the first screen *(#543)*: a gear at the end of the top strip, on every screen *(before `Keys` and `Fit` on the map's line until 2026-12-29)*, opens one sheet with the sheet the game is drawn on (light in a new game, dark, or the system's), how large numbers are written, the chime (sounded once as it is turned on), Overrun and the single keys. Under them are a link to the author's feedback form *(#631)*, in a tab of its own, and the version *(#632)*, which the link fills in on it, where the player sees it and may change it: the game sends nothing by itself. Between the two stands **Save** *(under the Almanac until #657)*.
- **The profile** *(#690)*: the player's snake in a cell, beside the gear or under it, from when the Almanac is there. Spec 10, **The profile card**.
- **Save** *(#629)*, a row of the Settings, folded: a copy as a file or as text, and one read back in, then the two ways of starting over. Its line says how much focus no copy holds, and five hours of it put the quiet dot on Save and on the gear, in tending alone. A save the game can't read is set aside before a new one is written, and offered back there. A save imported or a game begun again closes the Settings, so the game that follows is seen. The browser is asked to keep the game's storage as a report is closed.
- **Patch notes** *(#697)*: `Patch notes`, beside the version, opens a sheet with what each release brought, newest first. The release's page on GitHub is printed from the same words (`npm run -s notes`), and a release's version must have its notes. After an update with notes not read yet, the quiet dot stands on the gear and on `Patch notes`, in tending alone, until they are opened *(#699)*; the browser remembers which were read, not the save, and someone new never sees it for the version they began on.
- **Offline play** *(#679)*, a line of the Settings, says whether this browser holds the game: `Ready`, `Not ready yet`, or `Not in this browser`. Opened once with a connection, the game opens again without one (ADR 0044).

## Almanac

A planning view with no effect on the hive:

- **Planets and their habits, intentions, and what history names**: spec 10, part 1.
- **The planets as one comb** *(#659)*, ☉ in the middle, each its level and the way to the next. Under it all focus: all time, 7 days, today, the sessions and the longest, how it is split between the planets, and today against each intention. A planet pressed takes that room with its own.
- **A calendar** *(#659, in place of the 30-day chart)*, a month at a time from the player's first day to today, weeks from Monday, each day filled by its focus, or by the pressed planet's alone.
- **History, a day at a time** *(#659)*: today when the Almanac is opened, else the day pressed on the calendar. Its strip, and its sessions with when each began and its credited minutes; its breathers are listed once `Breathers` is pressed.

Imported history (chunk 01) shows exactly as the rewrite's own.

## Grimoire

*Redrawn by #677 (2026-12-30): a page for each idea in place of an entry for each glossary term, 75 of them by then.*

- Voluntary: no popups, no tours; one quiet dot marks a page not yet read, and opening it reads it. A page is listed once what it explains has been met, and never leaves.
- **Twelve pages, in four groups.** *Playing*: How it plays · The map · Bees and buildings · Orders. *Hollows*: Wax and unrest · Ground and demons · Pollen and abilities · Combs and Works. *Lasting*: Heroes · The crossroads · Planets and habits. *The story*: The hollows. A new game lists the four of Playing, and Ground and demons.
- **A page** is a sentence; a drawing made of the map's own marks, with a numbered line to each part of it (or a small drawing beside each line, where the things don't stand together); and what to do. Its exact figures are folded under `The numbers`, and the marks its drawing leaves out under `More of its marks` (#371). Nothing on it names what isn't met.
- **The hollows** has one hollow at a time, chosen by its sigil from those come to: its woodcut, its gate, its animal and, once it is freed, what it means here. It says plainly what Hekate never does (ADR 0042), for a player who would rather be told.
- **A page is reached from the thing it tells of** (`About.tsx`): a caste's settings, a building's abilities, a Hero's sheet and the crossroads each lead to theirs, once the Grimoire is a screen.
- The words are `grimoireWords.ts` and `hollowWords.ts`; the drawings `GrimoireFigures.tsx`, `grimoireBoard.tsx` and `GrimoireMarks.tsx`. Version 65 of the save forgets which of the old entries were read.

## Pace runner

The plain player now plays the real cadence: a 50-minute session given to each planet in turn, the report answered as working, the breather taken in full, then tending (nothing to do yet). It reports the hour the front first stalls and the ground held at each hour, and checks that tending time never changes the hive.

## Acceptance

- A full loop works: Begin → 25 minutes → honesty report → return report → tending → breather → reopen → the breather's return report → Begin.
- `advance(s, 3600, 'tending')` leaves the hive exactly as it was.
- Hidden time held then answered `Not working` leaves the hive as it was before the hidden stretch.
- A breather of 10 minutes plays 20 minutes of the hive.
- With no session yet begun, the screen holds exactly the six things above.
- Nothing on the focus screen is enabled except the clock (pause), `End` and, once disclosed, the views.
- The return report leaves out every line that would read `+0`, and puts `Lilith falls` first when she fell.
- An imported save shows its habits and history in the Almanac with the same totals the built game showed, each habit's intention on its planet.
