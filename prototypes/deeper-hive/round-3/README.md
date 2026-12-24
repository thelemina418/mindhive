# The deeper hive, round 3: Samael (PROTOTYPE, throwaway)

Built on 2026-12-24 after round 2's verdict; the author agreed all six points of the plan. Rounds 1 and 2 are unchanged and keep their own saves. This one is saved under `PROTOTYPE-deeper-hive-3 (wipe me)`. If the browser holds a round 2 hive that has beaten Gamaliel, its hours, royal jelly and powers carry over.

Run: `python3 -m http.server --bind 127.0.0.1 4480 -d prototypes/deeper-hive`, then `/round-3/`.

## Questions

1. **Does the ground now change what you build and train?**
2. **Do scouts, pollen and abilities add a choice worth making, or only more to click?**

## What is new

- **Training order.** A "First" switch on each kind of bee: those fill up before the rest, and the rest share evenly. Exact numbers are behind the "All" button.
- **Honey as a whole.** One bar: what is kept, what goes to wax, and what this ground would make with bees enough. No red text on the chandlers' row.
- **Ratings and classes.** Each cell turns away a percentage of strike and of magic: Plain 0/0, Stone 90/0, Bulwark 97/25, Veiled 0/90, Shrouded 25/97, Guarded 50/50. All in `T.classes`. The shaft is stone, the neck and the tine to her heart veiled, the lower tine stone, a dead end, and rich in pollen.
- **Deposits in two rows**, ×8 and ×4, each with its best next comb; "Each" opens the list.
- **Scouts and pollen.** Scouts work her marked cells within two of the hive's ground, without end while the cell is hers. Taking the cell wins a lump and ends the flow.
- **Abilities.** At level 5 a building takes one of two, each dearer than the last (5 pollen, then double). The other can be swapped in at the going price. The Shrine may have both, for Gamaliel's fall.

Changed along the way, not in the plan:

- **Levels mostly add room now**, less work a bee. Round 2's buildings were full from 1:45 and training stopped being a choice.
- **Melissae work from the Shrine, so its cell's level counts for them in full.** Before, builders strengthened strike through the front's cells and did almost nothing for magic, and soldiers beat melissae even on stone.

## What the scripted players showed

One jelly plan (magic, hatching, honey, cells) unless said; purchases even, nurses first, builders under the buildings.

| Player | Falls | Lost |
|---|---|---|
| base | 2:29 | 12 |
| every kind trained evenly | 2:48 | 16 |
| no Shrine | 3:17 | 5 |
| no Armoury | 3:11 | 1 |
| Armoury and Shrine a level or so apart, with the ground / against it | 2:30 / 2:29 | 7 / 10 |
| the page, played through by a crude driver | 3:10 | 0 |

With jelly on magic, hatching, wax and pollen, so a slower hive: 4:28; without abilities 6:46; without a Dance floor 6:21. A retake takes 0.42 of the first time.

`decide.mjs`, two more Armoury levels against two more Shrine levels at each tending (Armoury / Shrine / even): jelly on magic 1 / 8 / 4, jelly on strike 6 / 3 / 4.

Each ability alone, against 3:29 with none:

| Building | First | Second |
|---|---|---|
| Heart | Rich ground 3:25 | Open meadow 3:25 |
| Nursery | Brood song 3:05 | Quick studies 3:11 |
| Lodge | Foundations 3:03 | Scaffolding 3:23 |
| Armoury | Spearhead 3:24 | Rams 3:26 |
| Chandlery | Thick wax 3:27 | Burning wax 3:14 |
| Shrine | Choir 3:08 | Unveiling 3:28 |
| Dance floor | Full baskets 3:29 (it only buys the others) | Waggle dance 3:27 |

Known and not solved:

- **Both arms are needed now, but a level more of one or the other still hardly matters.** A level costs 3.5 times the last, so buying evenly is nearly always right. Jelly still steers more than ground.
- All jelly on strike and magic, none on hatching: the hive had not won after eight hours. The opening text says to leave some for hatching.
- Bees are short for about the first hour and a half; after that workers crowd.
- Once every ability is bought, pollen has only swaps to pay for.

## Verdict

Played to the end by the author on 2026-12-24. Samael fell at 2:16, with 7 cells lost (the aim was 3 to 8). "Overall feels like things are coming together and I can feel the power fantasy."

- **Abilities stay, and there should be more generations of them.** At key levels a building offers one of two. That takes the place of the swap.
- **Question 2, yes**: the abilities were fun.
- **Question 1, not by the play log**: the ground did not steer what was built.
  - The seven buildings were never more than four levels apart after the first half hour, and at the last tending stood between 13 and 15.
  - Nurses were put first at 0:00 and the training order was never touched again. Every kind stayed on "All".
- Pollen: 1,257 brought, 635 spent. Six choices were made by 1:34; the next, at 320, waited until 2:09, and the one after would have cost 640.
- No ability was swapped, and the Dance floor's was never taken, though it was offered from 0:35.
