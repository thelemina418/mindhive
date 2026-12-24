# The deeper hive (PROTOTYPE, throwaway)

The third prototype ADR 0019 asks for. It plays the design in `docs/design/deeper-hive-ledger.md` before any spec, glossary or game code changes. Its only output is the verdict at the foot of this file. The player's real save is never touched.

Run: `python3 -m http.server --bind 127.0.0.1 4480 -d prototypes/deeper-hive`, or open `index.html` directly.

- `sim.js`: the simulation, pure (no DOM, no clock), every number in `T` at its top. Sets `globalThis.DH`.
- `index.html`: the page over it. Saved in localStorage under `PROTOTYPE-deeper-hive-1 (wipe me)`.
- `players.mjs`: scripted players. `./all.sh` runs them all; `node players.mjs full plain` shows one, session by session, and its retake.
- The planet hours in every round's files are stand-ins (☉ 14, the rest 2). The results in the three READMEs were measured with other hours, so a run now gives somewhat different times.
- `scan.mjs`: tries grids of numbers. `drive.mjs <out dir>`: plays the page through in a headless browser.

## Round 1's question

**Gamaliel, with every lever but Mercury's: is the Moon's magic its own thing to decide about, or a second copy of strike?** And under it: with no caps, does each tending have more than one good thing to buy?

## What round 1 plays

- Six planets, each a lever, a bee and a building with endless levels bought in honey. Practice gives free levels (`8 + 3`, priced as 8), half again in a session of that planet's own.
- Extras crowd: past the places at an edge or a cell, a bee does a quarter, never nothing.
- Cell levels are endless and strengthen whatever happens on the cell. Combs cost bees and show their net honey.
- Cells have a hold that heals. Some have a ward, which soldiers can't strike. Melissae work on **every** ward within two cells of the hive at once, and a broken ward stays broken. With no ward in reach they slow what her cells heal.
- Her raids strike several cells; a lost cell keeps half its levels, and a building on it stops.
- Royal jelly multiplies a lever by 3. The hive arrives with 16, as if Lilith had paid it.
- After the fall: spend the jelly, swarm, face her again.

## Where it differs from the ledger

- Buildings are bought at once; builders raise cells only. The ledger has them raise both.
- No pollen, scouts or abilities (they come with Samael), no vows, no bivouac, no choice of next shell.
- Her husks never strike the Heart or the cells touching it, so a hive can always come back.
- The arriving hive is made up: 20 bees, 740 honey, six cells, 16 jelly.
- The page and its look are only good enough to play. They are not a proposal.

## What to watch for

- **Magic.** Did you ever choose the Shrine over the Armoury for a reason? Once the wards near you are open, does slowing her healing feel like anything?
- **The builders' choice.** Scripted players finish 45 minutes sooner with "Under the buildings". If you find that and never change it, it isn't a choice.
- **Even buying.** The scripted player buys whatever is cheapest and does well. Do you find yourself doing the same without thinking?
- **Raids.** Did a loss change what you bought, or was it only noise?
- **The last hour.** The approach to her heart is slow, and little new ground is left.

## What the scripted players showed

`plain` buys the cheapest lever, trains shares of its bees and tends every 25 minutes. The others are `plain` with one thing changed.

| Player | Falls | Cells lost |
|---|---|---|
| plain | 4:08 (4:04 at one-second steps) | 9 |
| all bees at "All" (the page's default) | 4:05 | 2 |
| builders: the front | 4:04 | 19 |
| builders: under the buildings | 3:20 | 2 |
| aim: deposits / her heart | 4:02 / 4:03 | 17 / 38 |
| tends every 50 minutes | 4:31 | 11 |
| no combs | 4:01 | 3 |
| half the specialists | 4:39 | 34 |
| Armoury / Shrine three levels ahead | 5:36 / 5:28 | 110 / 24 |
| honey and hatching ahead | 5:14 | 21 |
| all jelly on honey | 5:47 | 0 |
| no Chandlery | 4:50 | 147 |
| no Heart levels / no Nursery | 6:48 / 7:22 | 40 / 116 |
| no Lodge | not in 8 h, 2 cells short | 73 |
| no Shrine | never, 13 cells short | 0 |

Facing her again with the jelly from the fall takes 1:19, a third of the first time. Wax takes 13% of a session's honey at most.

Two weak spots they already show: combs barely matter here (no combs is no slower), and "Under the buildings" beats the other two orders.

## Verdict

**Stopped by the author on 2026-12-24 after 42 minutes of hive time, for round 2.** Not a verdict on the length or the last hour, which were not reached.

- **Raising everything at once ruined the honey, unseen.** Six buildings at level 1, every kind on "All": one worker was left for the whole first session. It made 5,085 honey and spent 5,105 on wax. The note above that "All" is safe was wrong: the scripted player that showed it had its jelly on hatching.
- **The bees can't be read.** A building and its bees were one row, so what the population is and what each bee is doing did not come across.
- **Shield, ward and wall can't be told apart** on the map.
- The proposal that became round 2: one hold a cell, with defence split from resistance.
