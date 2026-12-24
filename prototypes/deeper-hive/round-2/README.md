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

After round 1's verdict, before this round was played:

- **At least 40% of the bees stay workers.** Training waits rather than take them.
- **A free bee goes to the kind furthest behind.** Before, the buildings that trained quickest took them all.
- **Bees have their own group**, apart from the buildings: a bar of the whole hive by kind, then a row a kind with what it is doing this second. Chandlers say what share of the honey they burn, and a building says what its next level takes from the honey.
- **The ground is told by colour and name**: plain (blue), stone (grey, solid outline, turns soldiers), veiled (violet, dashed, turns magic), with a legend under the map. `sim.js` still calls them `walled` and `warded`.

Everything else is round 1's, its weak spots included (combs barely matter; "Under the buildings" is the best builders' order).

## What to watch for

- **Did the ground ever change what you bought?** Or did you settle on one arm and stay there?
- **Jelly.** Scripted players say where the jelly goes steers the better buy more than the ground does. Is that a build, or a decision made once and over?
- **Aim.** Did you ever go around walled ground on purpose, or push through it?
- **Magic's character.** Leaning magic takes ground in bursts and loses more of it. Did it feel different from strike?
- **Reading it.** Can you tell stone from veiled, and what your bees are doing, without clicking?
- **Raising everything at once.** Is it safe now, and is it too safe?

## What the scripted players showed

Falls, and cells lost. `plain` buys evenly with jelly on strike, hatching and honey; a lean puts one arm a level ahead and the other a level behind, and its jelly with it.

| Player | Falls | Lost |
|---|---|---|
| plain | 4:14 | 0 |
| leans strike | 4:26 | 10 |
| leans magic | 4:46 | 19 |
| leans magic, aims at her heart | 5:05 | 33 |
| no Shrine at all | 4:42 | 8 |
| no Armoury at all | 5:55 | 17 |
| no Chandlery | 5:38 | 214 |
| the author's opening in round 1 (jelly on cells, strike and honey; "All"; "Under the buildings") | 3:11 | 0 |

`decide.mjs` asks the question directly. At each tending it copies the hive, gives one copy two Armoury levels and the other two Shrine levels, plays a session on both, and compares the ground worn down. Aim "Quickest cell":

| Jelly on | Round 1: Armoury / Shrine / even | Round 2: Armoury / Shrine / even |
|---|---|---|
| strike and magic | 11 / 1 / 4 | 1 / 9 / 4 |
| strike | 11 / 0 / 1 | 7 / 1 / 4 |
| magic | 12 / 0 / 2 | 1 / 7 / 6 |
| raising cells, strike and honey | | 8 / 0 / 3 |

- In round 1 the Shrine was a lock to open once, not something to invest in.
- In round 2 the ground counts: with jelly on both arms, mirroring the map (mostly veiled) turns 1 / 9 / 4 into 8 / 3 / 4.
- Jelly counts for more: with it on strike alone, the Shrine is hardly ever the better buy.
- With the aim "Her heart", mirroring made no clear difference (measured before the changes to training).
- Even buying is still the quickest of these by a little, and an even hive loses nothing to raids. Neither is solved here.

## Verdict

Played to the end by the author on 2026-12-24: her heart fell at 3:04, four cells lost. "Continued to feel engaging throughout and already seems like this new design will scale much better throughout the game."

**The question: not yet.** One hold a cell is kept, but the ground did not steer what was bought. The Armoury and the Shrine stayed within one level of each other from the first minute to the last, 10 and 10 at the end.

What the author said:

- **Training wants an order.** Bees were the limit. The choice would have been nurses until full, then the rest evenly. Setting five numbers by hand is awkward.
- **Show the whole picture, not only this second.** What honey is made and where it goes, and what the hive or a deposit would make once there are bees enough. It may replace the red text on the chandlers' row. Perhaps more for the full game.
- **Resistance as a rating.** Each kind of damage has one, and her cells come in classes with their own spread of ratings, so both can be tuned.
- **The deposits list gets long.**

What the log adds (`sim.js` replayed with the same purchases falls at 3:06, so it is a fair stand-in; one order of purchases, so read small differences as noise):

| Training | Falls |
|---|---|
| as played | 3:06 |
| as played, nurses first from 0:25 | 3:02 |
| everything on "All", never touched | 3:25 |
| "All", nurses first from 0:25 | 3:23 |

- Changing the numbers at 1:00 (fewer builders, soldiers and chandlers, more melissae) was worth about 20 minutes. Nurses first was worth about 4.
- Honey now, against what the same ground would make with every full-strength place taken: 60% at 1:00, 60% at 1:35, 72% at 2:10, 88% at 2:45, 95% at the end. Bees are the limit for the first two and a half hours, and the page never said so.
- From 1:45 on nearly every building was full, so training stopped being a choice.
- All 14 deposits were held by the end, one row each.
- A slip in the play log: it wrote "wants -1 chandlers". The hive itself stopped at 0.
