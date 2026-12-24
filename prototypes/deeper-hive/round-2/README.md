# The deeper hive, round 2 (PROTOTYPE, throwaway)

Built while round 1 was still being played, on the author's proposal of 2026-12-24: one pool a cell, with physical defence and magical resistance split, as Fire Emblem does. Round 1 (`../`) is unchanged and has its own save. This one is saved under `PROTOTYPE-deeper-hive-2 (wipe me)`.

Run: `python3 -m http.server --bind 127.0.0.1 4480 -d prototypes/deeper-hive`, then `/round-2/`.

## Question

**With one hold a cell and two ways to resist, is choosing between the Armoury and the Shrine a real decision?**

## What changed from round 1

- **One hold a cell.** Wards as a second pool are gone, and so is "a broken ward stays broken". Strike and magic wear down the same hold, and it heals.
- **Cells lean.** Strike gets 25% through a walled cell, magic 25% through a warded one, both in full on plain ground. Demons are the extremes (10%). Her heart halves both.
- **The map has routes.** Her upper arm is mostly walled, her lower arm plain and warded, and the stem to her heart has a walled lane beside a warded one.
- **They work differently.** Soldiers strike only cells touching the hive's, harder from raised cells and with more edges. Melissae reach two deep, six places to a cell, and a cell they wear out ahead stays open until the hive reaches it.
- **The panel** says how many cells of the front each arm could beat alone, now and a level later.
- Numbers moved to suit: hold base 850 to 700, raids harder by 1.29 a step (was 1.36), magic 1.05.

Everything else is round 1's, its weak spots included (combs barely matter; "Under the buildings" is the best builders' order).

## What to watch for

- **Did the ground ever change what you bought?** Or did you settle on one arm and stay there?
- **Jelly.** Scripted players say where the jelly goes steers the better buy more than the ground does. Is that a build, or a decision made once and over?
- **Aim.** Did you ever go around walled ground on purpose, or push through it?
- **Magic's character.** Leaning magic takes ground in bursts and loses more of it. Did it feel different from strike?
- **Reading the map.** Could you tell walled from warded without clicking?

## What the scripted players showed

Falls, and cells lost. `plain` buys evenly with jelly on strike, hatching and honey; a lean puts one arm a level ahead and the other a level behind, and its jelly with it.

| Player | Falls | Lost |
|---|---|---|
| plain | 4:13 | 0 |
| leans strike | 4:21 | 9 |
| leans magic | 4:48 | 10 |
| leans magic, aims at her heart | 4:32 | 27 |
| no Shrine at all | 4:41 | 8 |
| no Armoury at all | 6:01 | 22 |
| all jelly on strike / on magic, no growth | 7:05 / 8:03 | 226 / 359 |
| no Chandlery | 5:34 | 208 |
| no Lodge | not in 8 h, 1 cell short | 10 |

The second time, with her jelly: plain 1:15, leaning strike 1:15, leaning magic 1:01 (64 lost).

`decide.mjs` asks the question directly. At each tending it copies the hive, gives one copy two Armoury levels and the other two Shrine levels, plays a session on both, and compares the ground worn down. Aim "Quickest cell":

| Jelly on | Round 1: Armoury / Shrine / even | Round 2: Armoury / Shrine / even |
|---|---|---|
| strike and magic | 11 / 1 / 4 | 0 / 10 / 4 |
| strike | 11 / 0 / 1 | 6 / 2 / 4 |
| magic | 12 / 0 / 2 | 1 / 7 / 6 |

- In round 1 the Shrine was a lock to open once, not something to invest in.
- In round 2 it depends. With the map mirrored (mostly warded) and jelly on both, 0 / 10 / 4 becomes 3 / 2 / 10: the ground counts.
- With the aim "Her heart" mirroring makes no clear difference (6 / 6 / 2 against 4 / 6 / 4).
- Even buying is still the quickest of these by a little, and an even hive loses nothing to raids. Neither is solved here.

## Verdict

Not played yet.
