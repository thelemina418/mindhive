# 03: Cadence

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: all of it but these.
> - **Changed by spec 09**: the session planner shows the habit's planet; the return report's lines follow what the hive now does (raids, wax, pollen, cells risen), and no line names a champion, a scaffold or a deployment.

Put the simulation under the cadence. The hive plays itself out only in focus sessions and breathers, and is frozen in tending. The return report becomes the screen the player comes back for. Habits, the Almanac, the Grimoire and the Opening come back from the game as built, reworded for the rewrite. At the end of this chunk the game is a full day of play against Lilith, with nothing yet to decide in tending but the next session's plan.

Recover the built screens from the tag as starting points (`SessionBar`, `BeginFocusDialog`, `Almanac`, `Grimoire`, `SessionSummary`, `BreatherNote`, `Opening`, `SaveControls`, `Settings`), and keep their rules unless this spec changes them.

## Habits

- A habit is a name and one planet, and nothing else: that planet's one practice (ADRs 0011, 0013). ☉ holds a habit too.
- A habit is offered only the planets that hold none. A name another habit has is refused.
- Re-attuning a habit waits for the bivouac, which comes in chunk 06; until then a habit's planet doesn't change. Archiving can happen at any time. A planet with no habit takes one at any time, and a planet freed by archiving takes one only at the bivouac.
- A focus session may run on no habit.
- Habits are created in the Begin focus sheet and in the Almanac's `New habit` row.

## Focus session

- The plan is a habit (or none) and a length: 25, 50 or 90 minutes, custom 10–180, or untimed. It is kept between sessions. When it is complete, `Begin focus` starts at once. Without one, `Begin focus` opens the Begin focus sheet, and so does the plan's change control: a centred sheet over the screen, a dialog, with the habits as chips, the lengths as five large choices, one line for the breather the session banks and the planet it feeds, `Close` and `Begin` (ADR 0025, #387). A change on it is the plan's at once.
- An untimed session counts up and ends by itself at 180 minutes. Overrun (on by default) lets a planned session run on past its length, counting up, to 180 minutes.
- Pause is allowed, and paused time is neither credited nor played. In a session the clock is the pause control.
- Credited minutes go to the habit's planet's time, and to ☉'s time whatever the habit. Planet levels aren't shown until chunk 07.
- The hive plays at ×1: one simulated second per credited second.
- **Hidden time** follows the built game's trust accounting (spec 10): in a planned session, hidden time past the planned length is held; in an untimed one, any hidden stretch over 30 minutes. Held time is played only once the honesty report credits it, and dropped otherwise. Nothing already credited is taken back.

The focus screen asks for nothing. While a session runs, the session bar holds the clock and `End`, and every tending control is shown disabled. The map, ledger and Inspector stay live. Viewing is never locked by the mode of play: once disclosed, the Hive, Almanac and Grimoire views open in focus, a paused focus and a breather as in tending, and a tending action inside a view is drawn disabled there.

## End of a session

1. The honesty report, only if time is held: `Away 14 min · Working · Not working`.
2. The **return report**.
3. → Tending.

A session with at least 10 credited minutes banks one breather. At most one is banked, and a newer one replaces it.

## The return report

*Revised on 2026-12-16 from the Naamah tending prototype (ADR 0019; spec 02, The tended hive), and built by #348 (**Made exact** below): the report gains what the tended hive does by itself, each line left out at zero as every line is. `Levels · +5` counts the levels builders added to held cells. `Built up · nursery 2 · armoury 2` names each building's level finished. `Waited for honey · 8 min` is the time the first building in the build-up order had no honey for its work. `Harried · 12 min` is the time soldiers the front had no room for harried a cell. `Bees` names the castes the new bees joined. The exact wording is the build's.*

The screen the player comes back for. It shows what the hive did, as readouts, with no sentences. It follows every session, every breather, and any reopening of the game after one of them ended unseen. It names the change, not the totals: a line that would read `+0` is left out.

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
| Bees | `Bees · +12 · 24 · 2 builders · 10 workers and soldiers` | bees hatched, the total now, and the castes they joined (the hive never loses a bee) |
| Levels | `Levels · +5 · cells built up` | levels builders added to held cells |
| Built up | `Built up · +3 · nursery +1 · armoury +2 · 1 400 honey` | building levels finished, by kind, and the honey their stints took |
| Waited for honey | `Waited for honey · 8 min · building up` | the time the build-up order's first building had builders but not the honey for their stint |
| Deployed, Buildings lost | `Deployed · 2 · nursery · armoury` | as before; a kind counted twice in its plural (`2 nurseries`) |
| Wax laid | `Wax laid · 2 086` | whole wax laid |
| Scaffolds | `Scaffolds · 21 raised · 779 honey · 15% of the honey made` | scaffolds raised, their honey, and its share of the honey made (left out when none was made) |
| Her husks | `Her husks · 15 came · 14 died on the wax` | husks that struck a cell of the front, and those whose cell had the wax |
| Walls emptied | `Walls emptied · 16 · by her husks` | walls a husk left empty, those of a cell it took included |
| Champions | `Champions · +2 · 2 by the hive · 700 honey` | champions trained, those the hive trained by itself, and their honey |
| Harried | `Harried · 12 min · soldiers the front had no room for` | the time soldiers past the front's room harried a cell |
| Distance | `Lilith · 7 cells to her heart · was 9` | as before |
| Stalled | `Stalled · 22 min · at depth 7` | as before |
| Planet levels | `☉ Sun · level 3 · allowance +1` | as before |
| Breather banked | `Breather banked · 10 min` | last |

- Minutes are whole, rounded, in the report's own time: credited time for focus, real time for a breather. A line under half a minute is left out.
- The cells lost to her husks are drawn heavier, as the wax section draws a cell that falls to the next husk.
- A report kept by a version 19 save, from before the tally, counts from the load (`MIGRATIONS[19]`); older saves keep no report's start (#350).

## Breather

- Length is credited minutes ÷ 5, at least 5 and at most 15.
- Tending shows the banked breather beside `Begin focus` while one is banked: a cup and its minutes, a button named `Take breather · 10 min` (ADR 0025, #386).
- Taking it puts the session bar in breather: the status word `Breather`, its clock counting down the time left (`9:41`), and `Return early` as the bar's one action. It is a mode of the bar, not a screen: the map, ledger and Inspector stay live, as in focus, and the planet row stays where it is. Stepping away is the player's choice. The hive plays at ×2.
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

## Almanac

A planning view with no effect on the hive:

- **Per habit**: total credited time, the last 7 and 30 days as a small bar strip, and its planet.
- **New habit**: a name, and a planet free to take one.
- **Intentions**: an optional daily minutes target per habit, shown as `Writing · 40 / 60 min today`.
- **History**: sessions and breathers, each with its date, habit and credited minutes.

Imported history (chunk 01) shows exactly as the rewrite's own.

## Grimoire

- Voluntary entries of at most about 80 words, with one small diagram where it helps. An entry appears when its concept first appears in play. No popups, no tours; one quiet dot marks unseen entries.
- Entries in this chunk: the Opening, Heart, Bee, Caste, Front, Stall, Deposit, Honey, Shell, Lilith, Focus session, Breather, Habit.
- An entry whose thing the map draws shows its marks beside its words, each drawn by the map's own function with one line (#371). Cell, Warmth, Demon (Elite until #454; each of the seven shells' demons has its own page and mark) and Harry have entries for the marks they carry: the first three from the first screen, Harry from the first second soldiers harry.
- Lilith's entry names her sphere in one line, `Averse to Malkuth`, and nothing more. No entry teaches the Tree: symbolism names things, it adds no system.

## Pace runner

The plain player now plays the real cadence: a 50-minute session on its habits in rotation, the report answered as working, the breather taken in full, then tending (nothing to do yet). It reports the hour the front first stalls and the ground held at each hour, and checks that tending time never changes the hive.

## Acceptance

- A full loop works: Begin → 25 minutes → honesty report → return report → tending → breather → reopen → the breather's return report → Begin.
- `advance(s, 3600, 'tending')` leaves the hive exactly as it was.
- Hidden time held then answered `Not working` leaves the hive as it was before the hidden stretch.
- A breather of 10 minutes plays 20 minutes of the hive.
- With no session yet begun, the screen holds exactly the six things above.
- Nothing on the focus screen is enabled except the clock (pause), `End` and, once disclosed, the views.
- The return report leaves out every line that would read `+0`, and puts `Lilith falls` first when she fell.
- An imported save shows its habits, intentions and history in the Almanac with the same totals the built game showed.
