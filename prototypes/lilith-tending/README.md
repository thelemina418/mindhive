# Lilith's tending (PROTOTYPE, throwaway)

**Stopped by the author on 2026-12-18**, after six played rounds; its rules are folded into the specs (ADR 0023). The second prototype ADR 0019 asks for. Naamah's (`prototypes/naamah-tending/`, branch `prototype/naamah-tending`) settled the tended hive over six played rounds, and its rules are the specs' **The tended hive** sections. This one plays those rules on Lilith, the first shell of about three hours, and plays what Naamah's left out. Its only output is the verdicts at the foot of this file. Nothing here is the rewrite's code.

Run: `python3 -m http.server --bind 127.0.0.1 4471 -d prototypes/lilith-tending`, or open `index.html` directly.

- `sim.js`: the simulation, pure (no DOM, no clock), every number in `T` at its top. It sets `globalThis.LT`.
- `index.html`: the page over it. Saved in localStorage under `PROTOTYPE-lilith-tending-7 (wipe me)`.
- `round-6/`: the rules round 6's verdict was played on (her alarm, wax in walls on scaffolds that cost honey, walls to keep set by hand, the soldiers' share, champions trained by hand). Saved under `PROTOTYPE-lilith-tending-6 (wipe me)`.
- `round-4/`: the rules round 4's verdict was played on (her bees, wax laid by soldiers, a switch between laying wax and striking). Saved under `PROTOTYPE-lilith-tending-4 (wipe me)`.
- `round-5/`: the rules round 5's verdict was played on (workers lay wax for a little honey, a switch between wax and honey first, a chandlery that raises what a cell holds). Saved under `PROTOTYPE-lilith-tending-5 (wipe me)`.
- `round-3/`: the rules round 3's verdict was played on (her press on fresh ground, guards the player posts, wax that makes fresh ground last). Saved under `PROTOTYPE-lilith-tending-3 (wipe me)`, so a hive begun on round 3 goes on at `round-3/index.html`.
- `round-2/`: the rules round 2's verdict was played on (guards post themselves, a building keeps its ground). Saved under `PROTOTYPE-lilith-tending-2 (wipe me)`.
- `round-1/`: the rules round 1's verdict was played on (no push back). Saved under `PROTOTYPE-lilith-tending-1 (wipe me)`.

## Round 7's question

**With the hive keeping its walls and training its champions by itself, does an attempt run without those two being remembered, and does honey spent in a session leave enough for tending?**

Round 6's verdict: the walls do their job, and the two things the player had to remember, raising the walls to keep and training champions, were forgotten for most of the attempt (**Verdict**, round 6). Round 7 is round 6 with those two done by the hive. It was built on the verdict alone, before the questions on it were answered, because the author asked for both.

## What round 7 plays

Everything round 6 played, and:

- **The hive keeps every wall a cell can hold.** A tick box under Walls to keep, on to begin with. A new chandlery level is used from the second it stands. Unticked, the number is the player's again, as in round 6, starting from what was being kept.
- **The hive trains its champions.** A tick box under Champions, on to begin with: in a session, whenever an armoury has room, the honey in hand covers the price and there is a soldier, one is trained. Scaffolds are paid first in the same second. In tending nothing is trained without the `Train` button, so the honey there is the player's to plan with.
- The report gives the honey spent on training and how many the hive trained; the play log says which way each box stands.

Nothing else is changed: no number in `T`, no rule of her husks, the walls or the share.

## What to watch for (round 7)

- **Honey in hand at a tending.** The hive now spends on scaffolds and on champions while a session runs. The seventh to ninth champions cost 8,503 to 27,550 each; does a tending still open with enough to buy what you wanted?
- **Whether either box is ever unticked**, and why.
- **Cells lost.** Round 6's aim was three to eight in a well-tended attempt, and none was lost. With champions trained on time the hive reaches the ground where her husks strike hardest sooner, with less strength bought.
- **Length.** Round 6 fell at 209:24.

## What the scripted players showed (round 7)

25-minute sessions, Fecund, the same players as round 6.

- **The reference player** (every wall, champions by the hive): falls at **183:43**, one cell lost (`11,2`, at 171:53), 120 scaffolds for 142,452 honey of 939,994 made (15.2%).
- **The same player with both boxes off**, raising the walls to keep and training in tending only: 193:36, two lost, 10.0%. This is round 6's reference to the second, so round 7 with the boxes off is round 6. The ten minutes between the two are inside the scripts' noise (about twelve minutes either way).
- **Round 6's played log with the two boxes on** is the better measure, since it is a person's play: she falls at about **185** (183:43 to 185:55 over three ways of running it), 24 minutes sooner than played, with one or two cells lost. Training alone brings 25 of those minutes; keeping every wall alone brings none (211:23). The log's later purchases do not all fit, since the honey differs, so this is a rough figure.
- Keeping three or four walls by the number: 180:14 and 181:31, one lost, 3.1% and 4.2% of the honey. As in round 6, walls past the third buy little in the scripts.
- Share 25%: 191:41. Share 60%: 189:34, two lost. Past what the front can use: 192:57.
- No champions trained, and no armoury: she stands, two cells from her heart, as in round 6.
- 50-minute sessions: 210:10, two lost. No Queen power: 208:34. Buildings on the front: 175:25.
- The page was driven in a headless browser through a whole attempt (185:49, three lost): no errors; the walls to keep went from 3 to 6 with the chandlery by themselves; the hive trained 7 of 9 champions, the other two by the button; a box unticked stayed off until ticked.

## Round 6

Kept as it was written before it was played.

### Its question

**Wax stands in walls, and each wall's scaffold costs honey. Is holding the front a scramble the player can steer, and does it cost enough to feel?**

Round 5's verdict: her husks never took a cell, wax cost four parts in a thousand of the honey made, and the switch was never touched. Fourteen questions were asked and answered before this round was built (**Verdict**, round 5).

### What round 6 plays

Round 5's push back stands: her heart sends a husk at a cadence, it flies to the hive's cell on the front with the least wax and strikes it once, a cell with enough wax loses what the husk takes and the husk dies, and a cell with less is hers again at half its hold. Changed:

- **Her alarm.** One number, 0 at the start, one step for each cell the hive has come nearer her heart, 15 beside it. With each step her husks come sooner and take more wax (round 5's numbers: every 4:00 taking 100 at alarm 0, every 2:32 taking 250 at 15), and scaffolds cost more. It is in the header, and the panel says what the next step brings.
- **Walls.** A cell's wax stands in walls of 100. A cell holds three walls, and one more for each chandlery level. A husk empties walls from the outside in.
- **Scaffolds.** A wall needs a scaffold before any wax is laid in it. A scaffold costs honey: 8 for the first wall, 30% more for each wall out, and more with her alarm (× (1 + half the alarm) to the power 2.5: 2.8 times at alarm 1, 56 times at 8, 210 times at 15). A cell's sixth wall costs 30 honey at the start and 6,200 beside her heart. A wall a husk empties loses its scaffold. Laying wax costs no honey now.
- **Walls to keep.** One number for the whole hive, 3 to start, up to what a cell can hold. When a cell of the front has its walls full and fewer than that, the hive raises the next scaffold as soon as the honey in hand covers it, the cell with the least wax first.
- **A cell just taken** starts with walls enough for one husk (one at alarm 0, two from alarm 1, three from alarm 12) and one more for each chandlery level, full, scaffolds given.
- **Workers lay wax first, always.** The switch is gone. Three workers to a cell, each laying 0.3 a second × the cell's warmth.
- **Workers and soldiers are one pool, split by a slider**: the soldiers' share, in steps of 5%, 40% to start. The hive keeps to it every second, and moving the slider in tending moves bees at once. It replaces the soldiers' "new bees until", their "all the front has room for", and the "rest of the new bees join" switch. Nurses and builders take new bees first, as before.
- **Champions are trained.** An armoury has room for one champion a level. A champion is trained from a soldier for honey: 250, and 80% more for each the hive has. Each lets one more soldier strike across every edge where the champions stand, as an armoury level did. An armoury that stands down sends its champions back to the soldiers.

Where this differs from what was agreed, each because of what the scripted players showed:

- **The tick box stops soldiers at what the front can use, not at its room**: its room, and ten more to harry the cell the push points at. Stopping at the room ended all harrying, and the scripted attempts ran about fifty minutes longer.
- **Three workers lay wax on a cell, not six.** Six at a slower rate had half the hive's workers laying wax in the first hour.
- **The share is kept every second**, not only as bees hatch: when the front narrows, soldiers past what it can use are workers again.
- **Walls to keep does not follow the chandlery.** It starts at 3 and the player raises it.

Left as they were: the level caps, nurses and builders hatching into their castes, the fort.

How this differs from the glossary: Alarm, wall, scaffold and husk are not in it. Its Armoury keeps one champion, whose reach grows with the armoury's level; here a level is room for one champion, and each is paid for. Its Push back, Guard and Wax are as round 4's section says.

### What to watch for (round 6)

1. **The scramble.** After taking a cell, did you watch its walls? Did a cell ever feel in danger, and could you do anything about it?
2. **Walls to keep.** Did you raise it, and could you tell what the extra walls bought? The scripted players get as far keeping three as keeping six.
3. **The honey.** The return report says what the scaffolds cost. Did it cost enough to feel, and did it ever stop you buying something you wanted?
4. **Her alarm.** Did the number help you see her getting stronger? Did you ever hold back from a cell because of it?
5. **The slider.** Did you move it, and when? Did one share for the whole session feel like a decision?
6. **Champions for honey.** Was training one a choice, or a button to press whenever it lit?
7. **The length.** The scripted players take 175 to 220 minutes. Round 5 took you 169.

### What the scripted players showed (round 6)

Not a verdict. Sessions of 25 minutes and Fecund. The player all the others vary: a nursery, an armoury, a lodge, a chandlery and a comb, then more of the first four but the chandlery; every wall kept; champions trained when the honey is there; all five strength kinds; the share at 40% with the box ticked; buildings kept off the front; all its honey spent at each tending.

- **That player: Lilith falls at 194 minutes**, with 2 cells lost (the cell beside her heart, twice, from 175 minutes). 100 scaffolds cost 133,922 honey of 1,335,476 made: 10.0%. By session the scaffolds took 15%, 12%, 10%, 9%, 17%, 14%, 8% and 7% of the honey made. With sessions of 24 and 26 minutes the same player falls at 201 both times.
- **Keeping three walls: 184**, 1 lost, 2.6% of the honey (206 and 190 with sessions of 24 and 26 minutes). Keeping four: 192, 2 lost, 4.0%. Keeping one: 227, 20 lost, the first at 12:31.
- **No wax processing: 193**, 4 lost, the first at 140 minutes.
- **No chandlery: 327**, 35 lost, 28 of them the cell beside her heart. With no wax processing either: 308, 36 lost.
- **A chandlery placed after the first cell is lost: 183**, 2 lost. The chandlery placed sixth: 181, 1 lost.
- **The share at 25%: 213. At 60%: 213**, 3 lost. At 40% with the box not ticked: 208.
- No champions trained: she stands, two cells from her heart. No armoury: the same. The six champions cost 10,316 honey.
- 50-minute sessions: 220. No Queen power: 201. Buildings on the front: 174, and none stood down.
- A hive never tended stands with 44 cells after 400 minutes and loses one cell 13 times, from 248 minutes.
- In the click test: a cell taken at alarm 1 started with 2 walls when a husk took 106; the slider at 80% made 12 of 15 bees soldiers, and at 40% six; a champion was trained for 250 and the pool went from 104 to 103; an armoury at level 2 on the front, its cell's wax held at none, stood down when a husk took the cell, its two champions were soldiers again, and it rose at level 2 a minute later with room for two. Raising the walls to keep from 4 to 6 took 54% of that session's honey.

Known weak spots, before anyone has played it:

- **One cell takes every husk.** Her husks strike the cell with the least wax, so the same cell is struck each time until it falls, is taken again with its given walls, and is struck again. Nearly every loss is the cell beside her heart.
- **Keeping more walls buys little.** Whether a cell stands is decided by whether three workers lay as fast as her husks take, and by the walls a cell is given when taken. The walls kept above three cost more than three times the honey and change little.
- **Raising the walls to keep is paid all at once**: every cell of the front raises its new scaffolds in the same minutes. The panel says what one more wall would cost on the front as it stands.
- **Without a chandlery the last ring is a wall**: about thirty-five losses. A player who builds one after the first loss is fine.
- **It is longer**: 175 to 220 minutes, where round 5's scripted players with a chandlery or wax processing took 166 to 175.
- **Nothing is lost before about 140 minutes** by a player with a chandlery, as in round 5.
- **The share has one good setting in the scripts**: 25% and 60% both take about twenty minutes longer than 40%.
- **No scripted building stood down.**
- Round 1's weak spots stand: her heart asks for an armoury, the comb does not shorten the attempt, honey piles up late.

## Round 5

Kept as it was written before it was played.

### Its question

**Wax is the workers' work now, and it costs honey. Is holding the front a trade the player can feel and steer, and can the hive scale as she does?**

Round 4's verdict, given 32 minutes in: "the switch isn't really worth much so far and keeping the new cell being partly timing doesn't feel good", and "make the responsibility for wax go to the Workers so it becomes a real tradeoff with honey". Ten questions were asked and answered before this round was built (**Verdict**, round 4). Her bees are called husks from here on.

### What round 5 plays

Round 4's push back stands: her heart sends a husk at a cadence, it flies to the hive's cell on the front with the least wax and strikes it once, a cell with enough wax loses what the husk takes and the husk dies, and a cell with less is hers again. The Heart is never struck. A building on a cell she takes stands down to a site. Changed:

- **Workers lay the wax.** Six to each of the hive's cells of the front that is short of full, the least wax first, each laying 0.4 a second × the cell's warmth. Soldiers only strike and harry again.
- **Wax costs honey**: a quarter of a honey for each wax laid.
- **The switch is the workers'**: wax first (the default) or honey first. Wax first, the layers leave before any worker makes honey. Honey first, only workers the ground has no room for lay wax.
- **Her husks scale two ways.** They come sooner (4:00 at the start, 3:02 nine cells nearer her heart, 2:32 beside it) and each takes more wax (100, 173, 250).
- **The chandlery**, a new building: one point, three levels, and every cell can hold 150 more wax for each level, wherever it stands. Chandleries add up. Taking one down removes no wax.
- **Wax processing** is the strength kind that was called wax: 5% more wax laid by each worker for each level.
- **A cell she takes back has half its hold.**

Three things differ from what was agreed, each because of what the scripted players or the click test showed:

- **A cell just taken starts full of wax**, where the answer agreed was wax for one husk. With wax for one husk the chandlery was worth almost nothing: a cell that is losing wax faster than it is laid never fills, so how much it could hold did not matter, and the last cell before her heart was lost again and again whatever was built. Starting full, a chandlery makes every cell just taken last longer.
- **Her husks quicken less than in round 4** (× 0.97 a cell, not × 0.94), since they now strike harder as well.
- **Wax is laid in whole stretches.** Workers go to lay wax only when the honey in hand covers 30 seconds of one cell's laying. Without this, a hive with no honey sent its workers to lay wax they could not pay for, and they made no honey either.

Left out on purpose:

- **The fort.** The author's thought for it, a building near which her husks take less wax, is not in this round. The round asks first whether the cap and the rate are levers enough.

How this differs from the glossary: its Push back, Guard and Wax are as round 4's section says. Chandlery and husk are new words, and neither is in the glossary yet. "Wax works" is on its list of words to avoid, so the building is not called that.

### What to watch for (round 5)

1. **The trade.** Did wax first cost honey you missed? Did you ever switch to honey first, and what did it lose you?
2. **Seeing it.** With wax first the scripted player loses nothing for two and a half hours. Did her husks still read as her pushing back, or did they stop mattering?
3. **Scaling.** Did you build a chandlery, and buy wax processing? Could you tell when you needed them?
4. **The honey in hand.** Wax waits when the hive has no honey. Did spending everything at a tending ever cost you ground?
5. **The end.** The cells beside her heart are where the scripted players lose ground. How did the last half hour feel?
6. **The length.** Round 1 fell at 158 minutes, round 2 at 165.

### What the scripted players showed (round 5)

Not a verdict. Sessions of 25 minutes and Fecund; the plain player is round 1's, keeps its buildings off the front, and buys the four older strength kinds unless said. Every scripted player spends all its honey at each tending.

- **Plain, wax first: Lilith falls at 192 minutes.** 61 husks came and 5 took a cell, all five the cell beside her heart (`11,2`), from 152 minutes on.
- **Plain, honey first: 212**, 20 cells lost, the first at 12:31.
- **Wax processing bought with the other kinds, wax first: 166, none lost.**
- **A chandlery in the building turn, wax first: 171, none lost.** Both: 175, none lost.
- **Honey first with a chandlery: 181, 10 lost.** With wax processing: 180, 15 lost.
- A player that buys three levels of wax processing after any session with a cell lost: 180, 3 lost.
- Wax first: few soldiers early 189; soldiers 12 past the front's room 197; 50-minute sessions 214; no nursery 219; no Queen power 217; buildings on the front 189.
- No armoury: she stands past 400 minutes, two cells from her heart.
- **Wax costs little honey**: 2,175 of 1,341,130 made by the plain player. What it costs is workers: 597 worker-minutes laying wax.
- A hive never tended stands with 35 cells after 400 minutes and loses none. One tended once stands with 44.
- In the click test: a cell just taken had 300 wax when a husk took 106; an armoury at level 2 on a cell of the front, its wax held at 0, stood down when a husk took the cell, the cell came back to her at half its hold (690 of 1,379), and the armoury rose again at level 2 two minutes later; a chandlery at level 3 raised the cap to 750.

Known weak spots, before anyone has played it:

- **With wax first, nothing is lost for most of the attempt.** The plain player's first loss is at 152 minutes. Until then push back is a tax on workers and a number that never runs out.
- **Honey first may never be the better choice**: it is slower with and without a chandlery.
- **The honey price barely counts**: a sixth of a percent of the honey made. The trade is in workers, and early, when there are few.
- **The last cell decides the round.** Every loss the wax-first players take is at `11,2`.
- **It is longer than rounds 1 and 2** unless wax processing or a chandlery is bought: 166 to 175 minutes with them, 192 without.
- **No scripted player had a building stood down.**
- Round 1's weak spots stand: her heart asks for an armoury, the comb does not shorten the attempt, honey piles up late.

## Round 4

Kept as it was written before it was played.

### Its question

**Her heart sends bees, and soldiers lay wax on the front to stop them. Is that a push back the player can see, understand and answer?**

Round 3's verdict, given while it was still being played: "it feels very abstract to me why or how a cell is getting taken back". The author's idea replaces it: her heart sends a bee at a set cadence, soldiers build up wax on the front, her bee strikes the cell with the least wax and takes its strike off the wax, and a bee that does not take the cell dies. This round plays that idea. The numbers and the choices the idea left open are below, each open.

### What round 4 plays

Rounds 2 and 3's push back is gone: no fresh ground, no press, no guards, no kept ground. Everything else is round 1's.

From the author's idea:

- **Her bees.** Her heart sends one bee every 4 minutes at the start. It flies to the hive's cell on the front with the least wax (ties go to the cell nearest her heart), two seconds for each cell of the way, and strikes it once.
- **The strike.** Her bee takes 100 off the cell's wax and dies. A cell with less than 100 wax is hers again, at full hold, and the bee is spent.
- **Wax.** Soldiers lay it on the hive's cells of the front: 0.7 a second each × the cell's warmth, six soldiers to a cell, until the cell has 300. A cell just taken has none.
- **Her bees come sooner the nearer the hive is to her heart**: the time between them × 0.94 for each cell nearer than the hive started. 4:00 at the start, 2:26 eight cells nearer, 1:35 beside her heart.
- **The ground the hive starts with starts full of wax** (300).
- **One switch, under Push: the soldiers lay wax first, or strike first.** Wax first (the default): six soldiers go to each cell of the front short of full, the least wax first, and the rest strike. Strike first: the edges are filled first, and only soldiers with nothing to strike lay wax. Either way, soldiers left over harry.

Choices the idea left open:

- **Her bees strike only the front**: the hive's cells beside hers. Wax stays on a cell when the front moves on, so a cell that comes back onto the front has what it had.
- **The Heart is never struck.**
- **Nothing is safe for being built on.** A building on a cell she takes stands down to a site: it keeps its level and its point, and rises when the hive takes the cell again. Bees its caste then has no room for join the caste that takes the rest. A building can be placed on any held cell again.
- **What the builders built stays**: a cell she takes back keeps its levels for when the hive takes it again. An elite once taken stays broken.
- **Laying wax uses the cell's warmth**, like striking: wax goes on faster near the Heart, which is the help early that the author asked for.
- **Wax, the strength kind, now adds 5% a level to the wax each soldier lays.**
- **"All the front has room for"**, the soldiers' tick box, now counts six places to lay wax on each of the hive's cells of the front as well as the edges.
- **Seen:** a cell's wax as a pale outline and a number, rose under 100; her bee as a rose dart flying from her heart, with a dashed ring on the cell it will strike; the time until her next bee under her heart; the return report says how many of her bees came, how many died on the wax and which cells she took.

Left out on purpose: her bees do not grow stronger; elites do nothing to her bees; no fort.

How this differs from the glossary: its Push back is hold a shell takes off the hive's cells each second, its Guard is soldiers not striking, and its Wax is a strength kind that multiplies recovery. Here push back is her bees, wax is a thing laid on a cell, and there are no guards. The words the author used for the idea ("enemy bees", "ram") are on the glossary's lists of words to avoid, so the page says "her bees" and "strike". Her bees want a name.

### What to watch for (round 4)

1. **Can you see it?** When a cell was lost, could you say why: which bee, how much wax the cell had, why it had so little?
2. **The switch.** Which way did you leave it, and did you change it? Did strike first ever feel worth the cells it loses?
3. **Wax against stingers.** Did you buy wax, the strength kind?
4. **Cells lost again and again.** In the spine one cell can be taken back several times. Did that read as her holding a narrow place, or as the hive failing at nothing?
5. **Buildings.** Did you keep them off the front? Did one stand down?
6. **The length.** Round 1 fell at 158 minutes, round 2 at 165.

### What the scripted players showed (round 4)

Not a verdict. Sessions of 25 minutes and Fecund; the plain player is round 1's, keeps its buildings off the front, and buys the four older strength kinds unless said.

- **Plain, wax first: Lilith falls at 193 minutes.** 78 of her bees came, 59 died on the wax, 19 took a cell. The first cell is lost at 60 minutes.
- **Plain, strike first: 202**, 29 cells lost, the first at 12 minutes.
- **Wax bought with the other kinds, wax first: 174, 4 lost.** Strike first with wax bought: 194, 20 lost.
- **Few soldiers** (new bees to soldiers only until 12 for the first 75 minutes): wax first 184 with 19 lost; strike first 193 with 32 lost.
- Soldiers 12 past the front's room, wax first: 180, 14 lost.
- Wax first: 50-minute sessions 197; toward her heart 226; stingers as the only strength kind 204; no nursery 224; no Queen power 202; buildings placed on the front 177, and none stood down.
- No armoury: she stands past 400 minutes, one cell from her heart.
- A hive never tended stands with 26 cells after 400 minutes, 3 lost. One tended once stands with 44, 5 lost.
- The cell lost most often by the plain player is `9,0`, in the spine, five times.
- In the click test, an armoury at level 2 on a cell of the front, its wax held at 0, stood down when her bee took the cell: the site kept level 2 and its point, and the armoury rose at level 2 two minutes later when the hive took the cell again.

Known weak spots, before anyone has played it:

- **It is longer than rounds 1 and 2**: 174 minutes for a scripted player that buys wax, 193 for one that does not.
- **The switch is worth little**: nine minutes and ten cells for the plain player. Strike first still lays wax with soldiers that have nothing to strike, so the two ways are close.
- **A narrow front is taken back again and again.** Where the front is one cell wide, every bee strikes that cell, and a cell just taken has no wax. In the click test's weaker player one cell beside her heart was lost nine times.
- **Whether a cell just taken is kept is a matter of timing**: it needs 100 wax before her next bee lands, and the player cannot time a bee from a focus session.
- **Wax first slows the first ground**: 10 minutes against 8:31.
- **No scripted player had a building stood down**, so what that costs is untested by them.
- Round 1's weak spots stand: her heart asks for an armoury, the comb does not shorten the attempt, honey piles up late.

## Round 3

Kept as it was written before it was played.

### Its question

**When no building can save a cell, do the guards the player posts, and wax, let them hold ground? And do they want to?**

Round 2's verdict asked for it: "a lever to increase defense or ability to hold cells better", and "being able to allocate soliders to defense or some other way to bolser". It also named what round 2 got wrong: a building dropped on a cell kept it for good, which "encourages ending a session early to move a building". This round is built on the choices below so that it can be played and judged. Each is open.

### What round 3 changes

Everything else is round 2's (**Round 2** below): fresh ground, her press, lost ground returning to her with the builders' work kept, builders going to pressed fresh ground first, one Queen power.

- **A building stands only on kept ground.** Kept ground is the ground the hive starts with and any cell built up to level 1. Placed on fresh ground or on her ground, a building is a site: it holds its point and rises once its cell is held and built up. A building cannot be moved onto fresh ground. So no building keeps a cell, and nothing done at a tending saves a cell at once.
- **Fresh ground under a site is pressed like any other**, and can be lost. The site then waits again. Builders with no pressed ground to work on build up a site's ground before other cells.
- **Guards are posted by the player.** A number under Push, 0 to start: up to that many soldiers leave the front for fresh ground while she presses it, before any strikes. Each goes to the cell with the least time left. Each takes 10% off her press on its cell, six to a cell at most, as in round 2. With no fresh ground pressed they strike like the rest.
- **Nobody guards unless posted.** In round 2 soldiers with nothing to strike guarded by themselves. Now they harry or wait, as in round 1.
- **Wax, a fifth strength kind.** Fresh ground lasts 5% longer against her press for each level. It is on the same price ladder as the other four.
- **Seen:** the soldiers' line warns when fresh ground is pressed with no guard; the return report has a row for the guards (soldier-minutes stood, or "none posted"); the play log carries the guards posted and the wax level.

Left out on purpose:

- **No fort.** A fort is a building put where the press is hardest, which is the move the author did not want.
- **Her press is not changed**: 0.2% a second from each of her cells, × 1.2 for each cell of its depth.

How this differs from the glossary: its Guard and Wax quicken the recovery of held ground, and its push back falls on all the hive's cells beside her. Here push back falls only on fresh ground, which does not recover, so a guard slows her press and wax makes fresh ground last longer.

### What to watch for (round 3)

1. **Posting guards.** How many did you post, and when? Did you ever lower the number? Would a switch have done as well as a number?
2. **The trade.** Did posting guards feel like giving something up at the front, or like a thing to turn on and leave?
3. **Wax.** Did you buy it, and against what: stingers, craft?
4. **Buildings.** Did needing kept ground get in your way? Was there still anything you wanted to end a session early for?
5. **The stakes.** Did losing a cell cost enough that holding it was worth a move?
6. **The length.** Round 1 fell at 158 minutes and round 2 at 165.

### What the scripted players showed (round 3)

Not a verdict. Sessions of 25 minutes and Fecund; the plain player is round 1's and buys the four older strength kinds unless said.

- **Plain, no guards posted: Lilith falls at 188 minutes, 27 cells lost**, the first at 41 minutes. On round 2's rules the same player fell at 177 with 7 lost, with 230 soldier-minutes of guards that posted themselves.
- **Six guards posted: 178, 5 lost**, the first at 110 minutes. All five are in the spine. Twelve and twenty-four posted give the same result.
- **Wax bought with the other kinds, no guards: 176, 16 lost.**
- **Wax and twelve guards: 157, none lost.**
- **Few soldiers** (new bees to soldiers only until 12 for the first 75 minutes, as the author played round 2): no guards 196 with 27 lost; six guards 165 with 3 lost.
- Soldiers 12 past the front's room and twelve guards: 162, 3 lost.
- With no guards: stingers as the only strength kind 227 with 48 lost; no nursery 229; 50-minute sessions 201 with 28 lost.
- The Queen powers, no guards: none 195, Viaticum 194, Quickening 198, Fecund 188.
- A hive never tended stands with 28 cells after 400 minutes, 9 lost. One tended once stands with 44, 19 lost.
- The author's round 2 moves, played on these rules with guards added: six guards 163 with 6 lost; twelve guards 163 with 5 lost, all in the spine; twelve guards and two wax levels a tending 159 with none lost.
- In the click test, an armoury placed on a pressed fresh cell became a site and took its point; the cell was still pressed and was lost once; the armoury rose after the hive took the cell again and built it up. Moving a building onto fresh ground was refused.

Known weak spots, before anyone has played it:

- **The number may be a switch.** Six, twelve and twenty-four guards give the same result, because rarely more than one or two cells are pressed at once and a cell takes six.
- **Guards may be free.** The plain player with six guards falls ten minutes sooner than with none, and never later. If posting them always pays, it is a thing to turn on, not a choice.
- **The start is harder than round 2's for a player who misses the control**: 27 cells lost against 7.
- **Guards alone do not hold the spine**, and wax alone holds little. Together they hold everything, and then her push back is gone: 157 minutes, against 166 for the plain player on round 2's rules with her press turned off, a player that scatters by about ten minutes.
- **A site on fresh ground holds a point that does nothing**, and can lose its cell.
- The scripted players that place sites never keep a point free, so they do not test sites.
- Round 1's weak spots stand: her heart asks for an armoury, the comb does not shorten the attempt, honey piles up late, workers run out of ground late.

## Round 2

Kept as it was written before it was played.

### Its question

**Lilith pushes back against fresh ground. Is that the obstacle she needed after Naamah, and does the player have a move to answer it?**

Round 1's verdict asked for it: "after naamah feels like another obstacle is needed here, what does that look like?" This round is one answer, built on the choices below so that it can be played and judged. Each is open.

### What round 2 adds

Everything round 1 played stands (**Round 1** below). New:

- **Fresh ground.** A cell the hive takes from her is fresh until builders have built it up to level 1, or a building stands on it. It starts at full hold. The ground the hive starts with is not fresh.
- **Push back.** Each cell of hers beside a fresh cell presses it: 0.2% of the fresh cell's hold a second, × 1.2 for each cell of her cell's depth. So one of her cells presses 0.3% a second beside the Heart, 1% at the pass and 3.7% at the hook.
- **Lost ground.** A fresh cell whose hold reaches 0 is hers again, at full hold. An elite once taken stays broken. The builders' work on the cell stands, so the hive needs less to keep it the next time.
- **Kept ground.** Ground built up, and ground under a building, is never pressed. Nothing built is ever lost, and no building is ever lost.
- **Builders go to fresh ground she presses before anything else**, the cell with the least time left first, two to a cell. The build-up order waits for them.
- **Guards.** Soldiers with nothing to strike (past the front's room, or with no cell they can beat) stand on the fresh ground she presses: each takes 10% off her press on its cell, six at most. Only those left over harry.
- **Placing needs a point free, and a site holds its point.** A building can no longer be placed with no point free. On her ground it is a site, which holds its point from the moment it is placed until the hive takes the cell and raises it (the author's note on round 1, below). This differs from the glossary's Site and spec 04, where a site costs nothing until raised.
- **A site keeps its ground.** A site on a cell of hers rises the second the hive takes the cell, and the cell is kept at once.
- **One Queen power, carried from Naamah**, chosen before the first session: Fecund (18 bees to start, not 12), Viaticum (500 more honey to start) or Quickening (hatching × 1.25). The specs' prices let Naamah's bounty buy only Fecund; the prototype offers all three to see which is wanted.
- **Seen:** fresh ground has a rose dashed outline, its hold and the time it has left; a cell she has taken back is marked ↩; the return report names the cells lost; the front's word is `Contested` for five minutes after a loss. A cell of hers at the front says, when clicked, how long it would last once taken and how long two builders need.

Left out on purpose:

- **No fort and no wax kind.** A fort covers the cells beside it, so it would have to follow the front, and the specs' guardrail is that no building has to be moved to stay useful. Round 2 asks first whether builders, guards, the push and a site are answer enough.
- **The soldiers strike every cell they can beat**, kept or not. The game as built strikes only ground it could hold, and the author found that rule unclear (the note of 2026-12-14). Here the loss is seen and named.

### What to watch for (round 2)

1. **The obstacle.** Did losing ground read as Lilith fighting back, or as the hive wasting its time? Was it too soft to notice, or too much?
2. **Your move.** When the report named a lost cell, what did you do: more soldiers, craft, a lodge, a site on the cell, the push? Did it work, and could you tell?
3. **Guards.** They post themselves. Did you want to say how many, or where?
4. **The Queen power.** Which did you take, and would you have wanted a different one by the end?
5. **The length.** Round 1 fell at 158 minutes and "time felt good". Where did this one fall?
6. Round 1's open points: was the comb worth its point; the site that never rose; honey in hand at the end.

### What the scripted players showed (round 2)

Not a verdict. Sessions of 25 minutes and Fecund unless said; the plain player is round 1's. It scatters by about ten minutes from one small change to the next, so only the larger differences mean anything.

- **Plain: Lilith falls at 177 minutes**, 7 cells lost. With no push back the same player falls at 166.
- **Where the losses fall**: two in the eye at 63 and 69 minutes (`4,2`, `6,-2`), then five in the spine in the half hour after the pass falls at 104 (`9,-1`, `9,0`, `10,-1`, `11,-1`, `11,0`). No cell is lost twice, and none before the third session.
- **Soldiers past the front's room**: 12 past, 162 with 5 lost (156 with no push back); 24 past, 161 with 3 lost.
- **The push**: toward her heart 165 with 3 lost; toward deposits 162 with 5.
- **Craft now counts**: stingers as the only strength kind falls at 183 with 11 lost, against 161 with no push back.
- **Few soldiers lose most**: with no nursery, 215 with 20 lost.
- **The Queen powers cannot be told apart by this player**: none 165, Viaticum 165, Quickening 168, Fecund 177, inside its scatter. Fecund takes its first ground at 9 minutes where the others take it at 16 to 18.
- A hive never tended stands with 28 cells after 400 minutes, 9 lost. One tended once stands with 44.
- In the click test, an armoury site placed on the pass rose when the pass fell, and the pass was never lost.

Known weak spots, before anyone has played it:

- **It may be too soft.** Three to eleven cells lost in an attempt, each once. The press was tuned down until the first cells the hive takes are safe; a harder press loses the very first cell at ten minutes.
- **The guards need no move.** Soldiers with nothing to strike guard by themselves: the plain player never sets a soldier past the front's room and still has 230 soldier-minutes of guarding. A player may answer push back without ever deciding to.
- **A loss costs only time**: the minutes the soldiers need to take the cell again. In the hook, where a cell is struck across one edge, that is the longest.
- **A site is a sure answer**, and an armoury works wherever it stands, so every armoury may end up placed as a site on the next hard cell. Its cost is that the point does nothing until the cell falls.
- Round 1's weak spots stand: her heart asks for an armoury, the comb does not shorten the attempt, honey piles up late, workers run out of ground late.

## Round 1

Kept as it was written before it was played.

### Its question

**Do the rules settled on Naamah carry an attempt twice as long: seven tendings or so, each with a move the player wants to make? And with no push back, does the player miss the shell fighting back?**

Round 1 has no push back, on purpose. The specs say Lilith's prototype plays push back against built-up ground, and it will, in the round after this one if the author wants it. Round 1 is the baseline that tells that round what it has to add: the comb, sites and a formation of 58 cells are all new, and adding push back at the same time would leave no way to tell which of them carried or spoiled the attempt.

### What it played

Lilith's formation as `src/engine/formations.ts` draws it: the slit eye and the barbed spine, 58 cells, her heart 17 deep at the hook's tip. One pass, `8,0`, joins the eye to the spine. The hook's last three cells are one cell wide, so each is struck across a single edge.

From the specs' **The tended hive**, as played on Naamah:

- Four castes and their room, the caste mix as numbers, moving bees by hand.
- Cells' levels and warmth; strike across edges, four to an edge; harrying.
- Nursery, lodge (Naamah's wax works), armoury and its champion. A building costs a point and no honey; its levels cost honey and builders' time, in the build-up order.
- Strength in four kinds, several levels at once.
- Elites: mending at `6,0` in the eye, stout at the pass `8,0`, close at `10,0` and mending at `11,-1` in the spine.
- The rally marker and the push.

Decided at the fold-in and not played until now:

- **Builders work on a building in whole stretches**: they go to it when the honey covers 30 seconds of the work, and stay while it covers the next.
- **The comb**: one point, one level. Its cell keeps its workers, holds two more, and each makes three times the honey there.
- **Sites**: a building placed on her ground, or with no point free, is a site. The hive raises it by itself once its ground is held and a point is free, the nearest the Heart first.
- **The allowance is a budget**: taking a building down frees its point, and its levels are lost.
- **The push toward deposits**, the third of the glossary's three.
- **Workers past the ground's room wait.** Workers building up ground was parked.

New for Lilith, and this round's own choices:

- **Her cells hold harder the deeper they lie**: 1,000 × 1.055 for each cell of depth, so about 1,100 beside the hive's first ground, 1,700 ten cells out and 2,350 beside her heart. The stout cell at the pass holds 2,560 and her heart 3,730. Naamah's were flat.
- **Seven deposits, fixed**: five at ×4 and two at ×8, the glossary's yields. The game rolls them; here every attempt meets the same ground.
- **Prices are Naamah's × 1.75**, the built game's step from her to Lilith: strength from 88 honey a kind, a point 1,225 honey and ×2.2 after.
- The hive starts as on Naamah: 12 bees, 160 honey, one point. No Queen power, planet or vow: the swarm's layer is not in this prototype.

### What to watch for

1. **Her fighting back.** Ground once taken is kept. Did the front ever feel like it should have been contested, or was building up behind it enough to think about?
2. **The comb.** Did you place one, on what, and was it worth a point against a nursery or an armoury?
3. **Sites.** Did you place a building ahead on her ground? Did the hive raising it while you worked feel like the session changing the hive's shape?
4. **Taking down.** Did you ever take a building down to put its point elsewhere?
5. **The length.** About two and a half hours. Which tendings had a move you wanted to make, and was any session only waiting?
6. **Bees with no ground**, late in the attempt: did they come back?
7. What did you want that wasn't there? The box under the panel takes a line at each tending.

### What the scripted players showed

Not a verdict: these only say the numbers are in range (`T` as it stands, sessions of 25 minutes unless said). The plain player sets soldiers to all the front has room for, buys a point whenever the honey covers one, places nursery, armoury, lodge, comb in turn, orders every level, and spends the rest on the cheapest strength level.

- **Plain: Lilith falls at 161 minutes**, in seven tendings. First ground at 18 minutes, the pass at 105. In 50-minute sessions, 177.
- A hive never tended stands with 18 cells after 400 minutes. One tended only once stands with 44, eight cells from her heart.
- **Without the build-up order: 232.** It is worth more than any kind of building.
- **The comb does not shorten the attempt**: without it 159, with combs placed first 185. Honey is short for the first 50 minutes (under 10 a second) and plentiful after.
- **Only stingers count among the strength kinds**: stingers alone 165; buildings and no strength 260.
- **The push and the rally marker change little**: toward deposits 158, toward her heart 164, a rally kept on the next elite 164.
- Soldiers 6 or 12 past the front's room: 162 and 164.
- No lodge 177; no nursery 222; no armoury, strength with no buildings, and the free point alone all leave her standing past 400 minutes, one cell from her heart.
- Comb sites placed ahead on her deposits: 165.

Known weak spots, before anyone has played it:

- **Her heart asks for an armoury.** It is struck across one edge, so four soldiers and the champions' are all that reach it. A hive with no armoury stalls there for hours.
- **The comb may be a building nobody needs**, since by the time the hive holds a deposit worth a comb, honey is no longer short.
- **Three of the four strength kinds barely move the fall**, as on Naamah.
- **The first session takes one or two cells.** The plain player's first ground comes at 18 minutes.
- **Workers run out of ground late.** With two nurseries the plain player has 345 workers at 150 minutes and room for about that many; a player who builds a third nursery will have hundreds waiting.
- **Honey piles up late**: 24,000 in hand at 150 minutes, when a strength level costs about 25,000 and the next point over 300,000.
- **Nothing takes anything from the hive.** That is the round's question.

## Verdict

### Round 1

Played by the author on 2026-12-16, one attempt over seven real sessions (one ended at 16:47): **Lilith falls at 158:25.**

The author's words:

> Just finished playing round 1 - the play from naamah holds. The pushback I think makes sense at this stage, after naamah feels like another obstacle is needed here, what does that look like? Time felt good though. Was thinking necessarily Lilith would come with at least one royal honey upgrade going into it which would give player a little bit more strength going into this which would help compensate for the pushback?

("Royal honey upgrade" is read here as a Queen power, bought with the royal jelly of Naamah's bounty.)

What the play log shows (it replays on `round-1/sim.js` to the same fall, 158:25, and the same bees, ground and honey at every tending, with 16 workers moved to soldiers by hand at 50:00):

- **The front never stalled**: 0 seconds with no cell being struck, in 158 minutes. Ground went 4, 6, 10, 23, 33, 45, 55, 58 at the tendings.
- **Seven points bought** (1,225 to 138,890 honey) and eight buildings: four armouries, two nurseries, a lodge and a comb. The last two armouries were placed at `3,3` and `2,3`, far from the front, in the last tending.
- **One comb**, placed at 116:47 on the ×8 deposit at `6,-1`.
- **One site**, an armoury at `5,0`, placed at 116:47 with no point free. It never rose: at 141:47 both points bought were spent by hand on other armouries, and the site still waited when she fell.
- **No building was taken down or moved.**
- **Strength bought evenly**: foragers 9, craft 12, stingers 12, brood 12, 45 levels.
- **The build-up order was used at every tending but the first and the sixth**: 14 levels, 21,051 honey, never waiting for honey.
- **Soldiers harried for 66 minutes**, all of it after 91:47: 51 on `9,-1` at 116:47 and 59 on `12,1` at 141:47. From 141:47 the front was one cell wide until the end.
- **Workers ran out of ground only in the last session**: 48 with none at the fall.
- **Honey piled up at the end**: 186,672 in hand at the fall, of 535,744 made.

Decided on this verdict (the author's notes, and choices made to build round 2, each open):

- Naamah's rules carry Lilith's length. Round 2 changes none of them.
- Push back is played in round 2, in the form under **What round 2 adds**.
- The hive arrives with one Queen power.

The author, the same day, on the site at `5,0` and on round 2's questions:

> Oh yeah with the armory site - doesn't feel like it made sense to be able to place the buildings before points are available - I thought I had a thing.

> agree all with your recs here

- **Placing needs a point free**, and a site holds its point. Round 2 plays it.
- Round 2 is played as built before anything else is decided: she takes back only ground not built on; guards post themselves; the Queen power is a pick of three, its prices left to the swarm's layer; the fort and the wax kind wait for round 2's verdict.

### Round 2

Played by the author on 2026-12-16, one attempt over seven real sessions (one ended at 24:51), with Fecund: **Lilith falls at 165:25.**

The author's words:

> I"m thinking it'd be interesting to have a lever to increase defense or ability to hold cells better. Buildings not being able to be re-taken I already feel like I was exploiting it. "Ha - I threw a building in the chokepoint, take that!" yes funny but probably not the type of interaction we want because it encourages ending a session early to move a building. Instead, being able to allocate soliders to defense or some other way to bolser feels like it would help.

What the play log shows (it replays on `round-2/sim.js` to the same fall, 165:25, the same 16 cells lost, and the same bees, ground and honey at every tending):

- **Push back cost about nine minutes.** The same moves with her press turned off fall at 156:04.
- **Sixteen cells lost, each once**: eleven on the eye's side of the pass and five in the spine (`9,-1`, `9,0`, `10,-1`, `11,-1`, `11,0`). Two in the first 50 minutes (the first at 30:03), none from 50 to 75, five from 75 to 100, six from 100 to 125, three after.
- **The front never stalled**: 0 seconds with no cell being struck. Ground went 4, 8, 14, 20, 29, 45, 55, 58 at the tendings.
- **Soldiers were held at 12 for the first 75 minutes**, while the front had room for 40 to 48, then set to all the front has room for: 58 at 99:51 and 83 from 124:51.
- **Guards stood for 117 soldier-minutes, all of it by themselves**: 3 in the first 75 minutes, 104 from 75 to 150, 10 after. The play log shows none on guard at any Begin, and nothing let the player ask for more.
- **One building was put on pressed fresh ground**: the comb at `4,3`, at 99:51, when the cell had 1,057 of 1,455 hold and 1:41 left. It kept the cell.
- **The armoury on the pass** (`8,0`, at 124:51) and the lodge at `12,0` (149:51) went onto ground the builders had already built up. They kept nothing that was not already kept. No site was placed.
- **Seven points, eight buildings**: four armouries, two lodges, a nursery and a comb. None was moved or taken down.
- **Strength bought late**: one brood level at the start, and the other 37 levels from 99:51 on (foragers 8, craft 10, stingers 11, brood 9).
- **Soldiers harried for 56 minutes**, all after 99:51. From 149:51 the front was one cell wide.
- **Honey piled up at the end**: 120,602 in hand at the fall, of 431,014 made.

Decided on this verdict (choices made to build round 3, each open):

- **No building keeps ground.** A building stands only on kept ground.
- **The player posts the guards**, and nobody guards unless posted.
- **Wax is a strength kind.**
- The fort stays out. Her press is not changed.

### Round 3

In play by the author on 2026-12-17, with Quickening: three sessions, 75:00 played, when the author stopped to say this.

The author's words:

> I'm having doubts about the way push back works - it feels very abstract to me why or how a cell is getting taken back. I've been contemplating on this and had the idea of the heart producing an enemy bee at a set cadence. Instead of 'defenders' we could have soldiers build up Wax on the front which defends against the enemy bees. Enemy bees ram the cell with the lowest wax, taking down the wax by the amount of their attack. If they don't take back the cell they die. Has a sort of tower defense feel in my mind and makes the defense part more concrete. Early parts of runs might be hard with this so having some extra wax in the cells around the heart or having the cadance of enemy bees increase the closer we come to the heart could be an interesting concept.  fortify vs. aggressive soldiers bias should just be switch whatever we do. The iteration is an improvement but I'm noticing this mechanic isn't intuitive to me as is and I'm not sure it's adding what we want it to in its current form. Lillith 3 still in progress

What the play log shows so far (it replays on `round-3/sim.js` to the same bees, ground and honey at all four tendings):

- **No cell lost in 75 minutes.** Four guards were posted at the first tending and never changed; wax was bought to level 3.
- **Guards stood for 92 soldier-minutes** (10, 26 and 56 in the three sessions). The nearest a pressed cell came to being lost was 31% of its hold left.
- **Ground went 4, 6, 12, 25** at the tendings. Round 2 had 20 at 75 minutes.
- Soldiers were held at 8, then 12, then set to all the front has room for at 50:00: 44 at 75:00.
- Four points bought and five buildings, all within three cells of the Heart. No site.

Decided on this verdict (choices made to build round 4, each open):

- **Her press on fresh ground, guards and kept ground are dropped.** Push back is her bees, as the author described.
- **One switch** says whether the soldiers lay wax or strike first.
- Round 3's hive can still be finished at `round-3/index.html`.

### Round 4

In play by the author on 2026-12-17, with Quickening: two sessions (the first ended at 7:17), 32:17 played, when the author stopped to say this.

The author's words:

> Yeah I'm seeing the weak spots come through already. There's a few things I'm thinking - the switch isn't really worth much so far and keeping the new cell being partly timing doesn't feel good. I'd imagine with the retaken cell coming back at full hold would get frustrating if the same cell is getting taken back repeatedly. I haven't gotten that far yet. I'm still early on and the way that Wax is working isn't feeling great. my idea here is make the responsibility for wax go to the Workers so it becomes a real tradeoff with honey. Might make sense raising wax requires a small amount of honey so its more of a tradeoff. I'd also like to possibly see a building that allows a higher max wax capacity per cell. enemies scale and we need to as well. Probably worth a short grilling session before the next prototype

What the play log shows so far (it replays on `sim.js` as round 4 stood to the same honey, ground, bees and wax at all three tendings, with 8 workers moved to soldiers by hand at 32:17):

- **Eight of her bees came and all eight died on the wax.** No cell was lost.
- **The first session was strike first and ended at 7:17** with no ground taken. One bee had come.
- **The second was wax first.** All four soldiers laid wax, and for the first seven minutes of it no cell was struck. The first ground was taken at 20:05, and the hive held 6 cells at 32:17.
- **Workers ran out of ground early**: 43 worker-minutes with none in the second session, and 14 workers with none at 32:17 before 8 were moved to soldiers.

Ten questions were put to the author, each with a recommendation: which workers lay wax (those on a cell of the front, and those with no ground); where the switch goes (to the workers: wax first or honey first); what wax costs (a quarter of a honey each); a cell just taken (wax for one bee); a cell she takes back (half its hold); how she scales (sooner and harder, 100 to about 250); the building (the fort, raising the cap near it); the strength kind (5% more wax laid a level); whether to finish round 4 (no); what her bees are called (husks). The author's answer:

> 7 I think the building the wax should be global - with what we've dealt with. Since buildings can't move during sessions, having these required things needing to be on the front seems like an anti-pattern. Instead the fort could increase resistance to attacks on the cells and adjacent ones, so attacks against them do less damage in Wax but the max applies globally. Also a max for a cell dependent on placement feels weird to me. Wax is something you have to invest in, if you move the building does it go away? So yeah leaning towards increasing wax capacity for all cells
> 8 Yeah let's call it "Enhanced Wax Processing" or something like that so we don't keep having this name conflict. agree with what it does
> agree all rest

Decided on this verdict:

- **Workers lay wax, for honey**, and the switch is theirs.
- **The building that raises the cap works on every cell, wherever it stands.** Round 5 calls it the chandlery.
- **The strength kind is wax processing.**
- **Her husks come sooner and strike harder; a cell she takes back has half its hold; her bees are husks.**
- Round 4 was not finished.
- Round 5 starts a cell just taken full of wax, not with wax for one husk: see **What round 5 plays**.

### Round 5

Played on 2026-12-17, to the end: **Lilith falls at 168:49**, on the first attempt, with Fecund. Eight sessions, two of them ended early (after 8:01 and 11:08). The author's words:

> yeah the worker order toggle I'm not sure if it's needed. maybe just stick with wax being the behavior for workers. For worker/soldier production split. Instead of a toggle I'm now thinking I'd like to see a slider to toggle the ratio between them. A strategic split of bees during a session that's not manual has some appeal to me with how we've set this up between those two castes.
>
> In addition to this, for special bees, definitely Champions but maybe also Nurses and Builders - instead of hatching normally we could spend honey to change a current bee to that one. Armory and other unit supporting buildings could have an allowance between the different kinds of units they can train and their level.
>
> We need a way to convey the escalation in the shell emitting husks and their power. "Heat" or "Curse"  or "Threat Level" ( just some ideas) - something the user can see to gauge how much stronger the Qliphah gets at what point. Just a term and a number could serve this now but in main game could break it down.
>
> I'm interested in digging into the initial wax of cells. What if it starts with.1 husk's worth or so plus some amount per chandlery level, which would then increase max but also initial wax. Then it has a vital role but we also have the element of a scramble to secure the front.
>
> I do think the layers we have now for this are enough and I don't want to introduce building adjacency bonuses for the front. Eventually building adjacency for other buildings could be interesting but that's not really on topic. Eventually maybe a unit that bolsters defense but that could also be a planetary thing and for later.
>
> So for the honey price barely mattering, we could abstract the Wax into parts (wax walls), each one gets more expensive in terms of honey. So you're more secure with an upgraded chandlery so you have 6 walls but there's a real honey cost to maintaining that. Then we can use the HP bar of a single wax wall as a lever - there could be a queen boon or something that makes each one worth more. Just an idea -- coming back later I'm not so sure about this one, now I'm wondering if it'd be better to have the major honey cost be for the "scaffold" of each level. Say each wall has 20HP and you have 5, an enemy does 25HP so the outmost wall and 5HP of the next one are destroyed, the scaffold for the outer one would be destroyed but the one that lost 5 wax would only have to recover that wax. Just an illustration
>
> Noticed later in the run (I'm at 133 now) as things go on there's less stuff to buy. A building point yes but then there's only so many buildings and level caps stop the others from growing currently - I think we'll want to reexamine that at least for the actual game since that's a major power growth lever.
>
> These notes aren't maybe aren't prototype applicable but I want to take these thoughts back to the game:
> - For the introductory level, instead of Naamah let's call her Propylaia - Hekate will serve as our psychopomp for the Mindhive. She rules over the threshold and is a imposing yet friendly presence, guiding rather than threatening. She also can serve as  a way to explain concepts to the player. I also like the idea of Hekate also having later special hive stages outside the main tree. This content can be optional or have some kind of distinct reward, challenge runs, etc.
> - Speaking of the tree - I like the idea of restoring/redeeming the powers of each sphere/shell as we go. The shell is just the obverse of the sphere and its opposite is contained within - awakening powers in turn - Planetary things seem like a key candidate for part of the rewards at least. Malkuth would be global powers active for all habits, planetary ones we have a good model for. I think with what we have now in the prototype there's room to have the planets associated with a habit have a bonus that only applies or is stronger when that habit is running. Not game-breaking but gives motivation and choice to do different kinds of things.
> - Also I wonder about housing and food for all these bees,!I had a ton by the end of last time.
>
> Lot of ideas here - probably worth another grilling session

What the log shows, replayed move for move in the sim (the honey left at each of the eight tendings matches to within one, and she falls at 168:49):

- **Her husks never took a cell.** 49 came and 49 died on the wax. The nearest she came was at 31:53, when the cell at `0,2` had 187 wax against a husk's 113. After the chandlery went up at 50:00, no cell of the front had less than twice what a husk takes; the least was 500 against 250 at `11,2`, at 161:29.
- **Wax cost 2,359 honey of 569,378 made**, four parts in a thousand. 9,435 wax was laid in 481 worker-minutes; the most workers laying at once was 36, while six cells filled from 300 to 450 after the chandlery was placed.
- **The switch was never touched**, nor the push or the rally marker.
- **Soldiers** stood at 9 until 83:01, went to 24 by hand, and took all their room from 108:01.
- **Honey made in each session**: 2,463; 11,158; 24,540; 10,251 (in 8 minutes); 53,804; 126,823; 86,538 (in 11 minutes); 253,801. At the fall 256,742 was unspent.
- **What was left to buy at the last tending**: a point for 138,890 and the five strength kinds, from 5,075 (wax processing) to 38,535 (stingers). All seven buildings stood at their highest level.
- **Bees at the fall**: 352, of them 267 workers.
- The scripted player nearest this play (wax first, a chandlery, wax processing) fell at 175 minutes with none lost.

Fourteen questions were put to the author, each with a recommendation, ten for round 6 and four for the game. The author's answer: "agree all".

Decided on this verdict, for round 6:

- **The switch goes**: workers always lay wax first.
- **A slider** sets the soldiers' share of the workers and soldiers together, in steps of 5%; the hive keeps to it, and moving it in tending moves bees at once. A tick box, on to start, stops soldiers at the front's room.
- **Champions are trained for honey**, from soldiers, one to an armoury level. Nurses and builders hatch as before this round.
- **Her escalation is called alarm**: one number, a step for each cell nearer her heart, shown with what the next step brings. "Heat" is on the glossary's list of words to avoid, under Vow.
- **Wax stands in walls of 100**, three to a cell and one more for each chandlery level. A wall's scaffold costs honey and its wax costs only worker time; a husk empties walls from the outside in, and an emptied wall loses its scaffold; a scaffold costs more for a higher wall and with her alarm.
- **A cell just taken starts with walls enough for one husk**, and one more for each chandlery level, scaffolds given.
- **Walls to keep** is one number for the whole hive.
- **A well-tended attempt should lose three to eight cells**, each at a stall, with wax costing about a tenth of the honey made.
- **The level caps stay** for round 6.
- No building's place matters to the front: the author does not want adjacency for it.

Decided for the game, and folded into the glossary, ADRs 0020 to 0022, specs 06 and 07 and `docs/design/` on 2026-12-17:

- **Propylaia** replaces Naamah as the threshold shell's name. **Hekate** is the guide who speaks there and when something first happens; her heart is never taken. Her stages off the tree wait until the ladder to Thaumiel is settled.
- **A shell's first defeat redeems its sphere** and opens that sphere's Queen power, which royal jelly then raises. No fifth layer of permanence. Lilith's is Malkuth's, for every habit.
- **A blessing is stronger during its own habit's session**, about half again, and always on otherwise.
- **No food.** Housing is decided after round 6 is played.

### Round 6

Played on 2026-12-17 and 18, to the end: **Lilith falls at 209:24**, on the first attempt, with Fecund. Nine sessions of 25 minutes, the last ended by her fall. The author's words:

> Wallkeep and champion training need automation during focus. I kept forgetting to do it. Overall though the wax walls seem to do their job. I didn't get taken but got close and I was playing trying not to be.
>
> A couople interactions I think have potential -
> - Buffs and enemies that debuff warmth could be an interesting interaction
> - I like the idea of lodge and builders to scale up, more on one tile and loosen the limit on builders? tied in with the one above but extend tail of upgrades for cells - probably not a prototpye thing but getting me thinking

What the log shows, replayed move for move in the sim (the honey left at each of the nine tendings matches to within one, and she falls at 209:24 with 143,787 honey):

- **Her husks never took a cell.** 64 came and 64 died on the wax; they broke 98 walls. The nearest was at 201:18: the cell her husk struck had 290 wax against the 235 it took, 1.23 husks' worth. One other landing was under one and a half (327 against 221 at 190:46). Until 150:00 no husk landed on a cell with less than two husks' worth.
- **Scaffolds cost 118,281 honey of 1,023,350 made, 11.6%**: the tenth round 6 aimed at. By session: 15%, 10%, 10%, 29%, 11%, 13%, 13%, 11%, 6%. The 29% is the session that began with the walls to keep raised from 4 to 5.
- **The walls to keep were below what a cell could hold for 42 of the 209 minutes.** The number was raised at three tendings (4 at 50:00, 5 at 75:00, 6 at 125:00). The chandlery's second and third levels stood during a session, and the number waited for the next tending.
- **An armoury had room for a champion nobody trained for 133 of the 209 minutes.** Two champions from 100:00 to 200:00, with room for 4 at 125:00, 6 at 150:00 and 7 at 175:00. Seven were trained together at the last tending, for 60,975 honey, and she fell 9:24 later.
- **The share stayed at 40% throughout.** Until 100:00 the share set the soldiers (43 of 108). From 125:00 the tick box did: 16 to 38 soldiers of 169 to 395, with ten harrying.
- **The push, the rally marker and the order of new bees were never touched.**
- **Honey made in each session**: 2,252; 8,218; 22,420; 28,439; 95,324; 156,086; 243,972; 326,370; 140,269 (in 9:24). At the fall 143,787 was unspent.
- **What was left to buy at the fall**: a point for 305,559, a tenth champion for 49,590 (no room for it), and the five strength kinds from 17,127 (foragers) to 86,703 (wax processing). Every building but the comb stood at level 3, eight in all.
- **Bees at the fall**: 432, of them 372 workers, 20 of those with no ground.
- **It ran 40 minutes longer than round 5** (168:49). Run again with the hive training champions as soon as there was room and honey, the same log falls at about 185, with one or two cells lost.

Decided on this verdict, and built as round 7 before any question was answered, since the author asked for both: the hive keeps every wall a cell can hold, and trains champions by itself in a session.

Nine questions were put to the author on 2026-12-18, each with a recommendation. The author's answer: "Stop Lilith here - I don't think the need the feel of the boxes - agree all".

Decided on this verdict:

1. **Walls to keep** is a tick box, on to begin with, for every wall a cell can hold; unticked, the number is the player's. As built in round 7, and not played.
2. **The hive trains its champions in a session**, one whenever there is room, honey and a soldier, after the scaffolds; never in tending, where `Train` stays. As built in round 7, and not played.
3. **Lilith's prototype stops here**, as Naamah's did at six rounds. Round 7 is not played.
4. **No housing**: no limit on the bees. The ground's room already limits what workers can do.
5. **The share slider stays**, with its tick box, to be judged again in the app.
6. **Things that raise and lower warmth** are parked (`docs/design/parked.md`), shaped as an elite kind that chills the hive's ground beside it, for a later shell.
7. **The lodge and builders scaling further, and a longer tail of cell levels**, are parked with the level caps.
8. **Lilith's target**: about 3:10, within 2:45 to 3:30, in 25-minute sessions.
9. **Lilith's rules are folded into the specs**, on 2026-12-18: ADR 0023, the glossary, the **The tended hive** sections of specs 02, 04 and 05, spec 06's **Lilith, as played**, the progression map and `docs/design/tending-ledger.md`, on the documents branch.

### Round 7

Not played. The author stopped Lilith's prototype on 2026-12-18 (round 6's verdict, above). The two things it adds are folded into the specs as decided and not played.
