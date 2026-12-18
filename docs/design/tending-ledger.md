# The tended hive: decisions ledger

Every decision the author made on the two tending prototypes (ADR 0019), and where each one stands. Built on 2026-12-17 from the prototypes' verdicts, for the tickets that build the tended hive. Nothing here binds: the specs and the glossary do. This file says which decisions have reached them.

**Primary sources**, on the branch `prototype/lilith-tending`, never to be merged:

- `prototypes/naamah-tending/README.md`: the threshold shell, played as Naamah, six rounds, 2026-12-15 and 16. Stopped by the author.
- `prototypes/lilith-tending/README.md`: Lilith, 2026-12-16 to 18. Six rounds played, the sixth to her fall at 209:24 with no cell lost. Round 7 was built and not played. Stopped by the author on 2026-12-18.

**Status words:**

- **Folded**: written into the document named.
- **Open**: decided by the author on a played round, and in no spec yet. None is left.
- **Played**: played in Lilith's round 6, with what the author said of it. In no spec.
- **Unplayed**: built for Lilith's round 7 on the author's verdict, and not played.
- **Superseded**: a later decision replaced it.
- **Parked**: in `parked.md`.

**Keeping it:** when a decision is folded in, change its status here in the same commit. When the last row is Folded, Superseded or Parked, delete this file.

## Folded: decided on Lilith, rounds 1 to 5

Folded on 2026-12-18, when the author stopped Lilith's prototype. None is built.

| # | Decision | Round | Where |
|---|---|---|---|
| L1 | **Push back is her husks.** Her heart sends a husk at a cadence; it strikes the hive's cell of the front with the least wax, once; a cell with enough wax loses what the husk takes and the husk dies; a cell with less is hers again. The Heart is never struck. | 3 verdict; played 4, 5 | ADR 0023; glossary Push back, Husk; spec 02, Push back |
| L2 | **Her press on fresh ground, guards and kept ground are dropped.** "It feels very abstract to me why or how a cell is getting taken back." | 3 verdict | ADR 0023; glossary (Guard removed) |
| L3 | **No building keeps ground.** A building on a cell she takes stands down to a site, and rises again at its level when the cell is retaken. The author on round 2: placing a building to save a cell "encourages ending a session early to move a building". | 2 verdict; played 3 to 5 | Spec 04, The allowance, placement and sites; glossary Site |
| L4 | **Workers lay the wax**, not soldiers, and always before making honey. The switch between wax and honey was never touched in round 5 and is gone. | 4 verdict; played 5 | Spec 02, Push back; glossary Wax |
| L5 | **A cell she takes back has half its hold.** | 4 verdict; played 5 | Spec 02, Push back and Lilith as played; glossary Hold |
| L6 | **Her husks scale with nearness to her heart**: they come sooner and take more wax (played: every 4:00 taking 100 at the start, every 2:32 taking 250 beside her heart). | 4 verdict; played 5 | Spec 02, Push back; glossary Alarm (see U3) |
| L7 | **The chandlery**: a building, one point, three levels, raising what every cell can hold wherever it stands. The cap is never a matter of placement. | 4 verdict; played 5 | Spec 04, Building kinds; glossary Chandlery |
| L8 | **Wax processing** is the strength kind (5% more wax laid by each worker a level). It replaces the kind called wax. | 4 verdict; played 5 | Spec 05; glossary Wax processing |
| L9 | **No building's place matters to the front.** The author does not want adjacency for it: "having these required things needing to be on the front seems like an anti-pattern". | 4 and 5 verdicts | Spec 04, Building kinds and Guardrails; ADR 0023 |
| L10 | **Placing needs a point free, and a site holds its point from the moment it is placed.** | 1 note; played 2 on | Spec 04; glossary Placement, Site |
| L11 | **The hive comes to Lilith with one Queen power**, chosen from Fecund, Viaticum and Quickening. | 1 verdict; played 2 to 5 | Spec 06, Lilith, as played. What Propylaia's first defeat opens stays open (spec 06, Redeemed spheres) |
| L12 | **Naamah's played rules carry Lilith's length.** "The play from naamah holds." "Time felt good." | 1 verdict | Nothing to fold: it confirms the specs |

## Folded: played in Lilith's round 6

Folded on 2026-12-18.

Round 6's verdict, in full: "Wallkeep and champion training need automation during focus. I kept forgetting to do it. Overall though the wax walls seem to do their job. I didn't get taken but got close and I was playing trying not to be." Where a row says "no word", the author played it and said nothing of it; the log is the only evidence.

| # | Decision | Replaces | Round 6 | Where |
|---|---|---|---|---|
| U1 | **A slider sets the soldiers' share** of workers and soldiers together, in steps of 5%, kept every second. A tick box stops soldiers at what the front can use. | N14 and N15 below, for soldiers and workers only. Nurses and builders hatch as before. | No word. The slider stayed at 40% all attempt; from 125:00 the tick box set the soldiers, not the share. Asked of the author. | Spec 04, Orders, Caste mix; glossary Caste. To be judged again in the app: the slider never moved |
| U2 | **Champions are trained for honey**, from soldiers, one to an armoury level (played price: 250, and 80% more for each the hive has). | N18: an armoury keeps one champion | Kept, and it "needs automation": room stood unfilled for 133 of 209 minutes. See U10. | Spec 04, Building kinds; glossary Champion, Armoury |
| U3 | **Her alarm**: one number, a step for each cell the hive has come nearer her heart, shown with what the next step brings. It carries L6's scaling. "Heat" is a word to avoid. | Nothing | No word. Played to alarm 16. | Spec 02, Push back; glossary Alarm |
| U4 | **Wax stands in walls of 100**, three to a cell and one more for each chandlery level. A husk empties walls from the outside in. | Round 5's single cap | "The wax walls seem to do their job." | Spec 02, Push back; glossary Wall |
| U5 | **A wall's scaffold costs honey; laying wax costs none.** A scaffold costs more for a higher wall and with her alarm. An emptied wall loses its scaffold. | Round 5's quarter of a honey for each wax | No word. 118,281 honey of 1,023,350 made, 11.6%. | Spec 02, Push back; glossary Scaffold |
| U6 | **A cell just taken starts with walls for one husk**, and one more for each chandlery level, scaffolds given. | Round 5, where it started full | No word. | Spec 02, Push back |
| U7 | **Walls to keep** is one number for the whole hive. | Nothing | Kept, and it "needs automation": the number was under what a cell could hold for 42 minutes. See U9. | Spec 04, Orders, Walls to keep; glossary Wall |
| U8 | **The aim**: a well-tended attempt loses three to eight cells, each at a stall, and wax costs about a tenth of the honey made. | Round 5, where no cell was lost and wax cost 0.4% | Half met. Wax cost a tenth. No cell was lost; the nearest husk landed on 1.23 husks' worth of wax, and the author was "playing trying not to be" taken. A number to tune in the app. | Spec 02, Push back, as open: a number to tune when it is built |

## Folded: decided on round 6, built for round 7, not played

The author stopped the prototype without playing round 7: "I don't think the need the feel of the boxes". Folded on 2026-12-18 as decided and not played.

| # | Decision | Replaces | Where |
|---|---|---|---|
| U9 | **The hive keeps every wall a cell can hold**, by a tick box that is on to begin with; unticked, the number is the player's. | U7's number set by hand | Spec 04, Orders, Walls to keep. Decided, not played |
| U10 | **The hive trains its champions in a session**, one whenever an armoury has room, the honey covers it and there is a soldier, after the scaffolds. A tick box, on to begin with. Never in tending, where the player trains by hand. With scaffolds and ordered building levels, it spends honey while a session runs. | U2's training by hand only | Spec 04, Orders, Champions' training; glossary Champion. Decided, not played |

Round 6's log run again with U9 and U10 falls at about 185 minutes, 24 sooner than played, with one or two cells lost.

## Not decided

- **The fort.** Left out of every round, and now left out of the tended hive (spec 04; ADR 0023). The author's thought after round 4 was a building near which her husks take less wax; L9, after round 5, rules out anything that must stand on the front. It returns only with a job.
- ~~**Housing.**~~ Decided on 2026-12-18: no limit on the bees (spec 04, Not decided on Lilith; `parked.md`). Food is not adopted.
- **The level caps.** Kept for round 6. The author wants them looked at again for the game: "that's a major power growth lever" (`parked.md`).
- ~~**Lilith's numbers.**~~ Folded on 2026-12-18: about 3:10, within 2:45 to 3:30 (spec 02, Lilith as played; spec 06, Lilith, as played; the progression map).
- **The Unwalled vow, ♄'s blessing and Votum**, which the specs rest on guard, forts and the old wax kind. No round touched them. Named as open in spec 02 (Push back) and spec 06 (Lilith, as played).
- **One cell takes every husk**, how many cells a well-tended attempt loses, and what the contest's mark shows on the hive's side: open in spec 02 (Push back) and ADR 0023.
- **What Propylaia's first defeat opens** (spec 06, Redeemed spheres).
- **Sites paid in points alone**, the allowance as a budget, and `deposits` as a push: in the specs, never played.

## Folded: from the threshold shell's prototype

All folded on 2026-12-16 (PR #336), as **The tended hive** sections. None is built.

| # | Decision | Round | Where |
|---|---|---|---|
| N1 | Builders cost no honey; honey is spent only in tending. | 2 | Spec 02 |
| N2 | Plentiful honey is not a fault. One weighty choice a tending, then small levels; a handful is the norm. | 2 | Spec 05, guardrail |
| N3 | The workers' strength kind comes back, as foragers. Four kinds, one a caste: foragers, craft, stingers, brood. | 2 | Spec 05; glossary |
| N4 | Strength may be bought several levels at once, a kind at a time. Never one button across kinds. | 2 | Spec 05 |
| N5 | Warmth: what the Heart gives the hive's ground, less with each cell crossed. | 2 | Glossary; spec 02 |
| N6 | Soldiers strike across an edge, a fixed number to an edge. | 1 note; played 2 | Spec 02; glossary Edge |
| N7 | The builders' order is dropped: they build the way to the front first. | 2 | Spec 04 |
| N8 | The things honey opens are buildings on the map, and a building takes its cell from the workers. | 3 | Spec 04; ADR 0018 |
| N9 | A building costs a point of the allowance and no honey. The allowance's base is 1. | 3 verdict; played 4 | Spec 04; ADR 0018 |
| N10 | A building's level costs honey and builders' time, and only when the player orders it. It may be ordered without the honey to finish it. | 3 | Spec 04 |
| N11 | Builders work on a building in whole stretches. | 6 verdict; not played | Spec 04 |
| N12 | A building that has to follow the front is a chore. | 3 verdict | Spec 04's guardrail, rewritten. L9 goes further. |
| N13 | Builders and nurses are castes from the first tending. ♃'s level 3 grants an allowance point. | fold-in | Specs 02 and 07 |
| N14 | New bees join by a number for each caste, with a tick box for "all its room". | 3; played 4 | Spec 04. U1 replaces it for workers and soldiers. |
| N15 | The order the castes are offered new bees is the player's. Never changed in rounds 5 and 6. | 4 verdict; played 5 | Spec 04. U1 leaves it to nurses and builders. |
| N16 | Moving bees by hand stays, beside the numbers. | 4 verdict | Spec 04 |
| N17 | Buildings from the start: nursery, lodge, armoury, comb. The spur and the nectary stay ♂'s and ♀'s grants. | fold-in | Spec 04 |
| N18 | An armoury keeps a champion, which goes to the front by itself and follows the rally marker. | 3 verdict; played 4 | Spec 02; glossary. U2 replaces how it is got. |
| N19 | Elites: kinds of cell a formation places (stout, close, mending). Shells differ by layout and by their elites; Choronzon keeps the only rule for a whole shell. | 4 note; played 5, 6 | Glossary Shell; specs 02 and 06 |
| N20 | Room: a worker's room grows with its cell's level. A soldier with no room at the front harries the cell the push points at. | 5 verdict; played 6 | Spec 02; glossary Room, Harry |
| N21 | The comb is the chosen way to more workers on a cell. Played once, on Lilith. | fold-in | Spec 04 |
| N22 | The threshold shell presses nothing, as a value in her table. | fold-in | Spec 02 |
| N23 | The threshold shell's numbers as played: about 1:20, within 1:10 to 1:45. | 6 | Spec 06; progression map |
| N24 | Words: builders build up a building; the list is one of the orders; the wax works is the lodge. | fold-in | Glossary |

## Folded: for the game, from Lilith's round 5

Folded on 2026-12-17. None is built and none was played in a prototype.

| # | Decision | Where |
|---|---|---|
| G1 | The threshold shell is Propylaia. Hekate is the guide who speaks there and when something is first met; her heart is never taken. | ADR 0020; glossary; spec 06 |
| G2 | A shell's first defeat redeems its sphere and opens that sphere's Queen power. No fifth layer of permanence. Lilith's is Malkuth's, for every habit. | ADR 0021; spec 06 |
| G3 | A blessing is stronger during a session of its own habit, about half again. | ADR 0022; spec 07 |
| G4 | No food. | `parked.md` |

## Parked on these prototypes

In `parked.md`: glyphs as a planet's lasting gift; a long session worth its length; workers with no free ground building it up; Hekate's own stages off the Tree; food and housing; level caps as a lever; things that raise and lower warmth; the lodge and builders scaling further.
