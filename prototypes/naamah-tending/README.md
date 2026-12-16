# Naamah's tending (PROTOTYPE, throwaway)

Answers one question, from the design grilling of 2026-12-14 (ADR 0019): played over real focus sessions, **does each of Naamah's tendings give a choice the player wants to make, and does the hive visibly build itself between them?** Its only output is the verdicts at the foot of this file. Nothing here is the rewrite's code or its language.

Run: `python3 -m http.server --bind 127.0.0.1 4470 -d prototypes/naamah-tending`, or open `index.html` directly.

- `sim.js`, `index.html`: round 6, the rules below. Saved in localStorage under `PROTOTYPE-naamah-tending-6 (wipe me)`.
- `round-5/`: the rules round 5's verdict was played on. Saved under `PROTOTYPE-naamah-tending-5 (wipe me)`.
- `round-4/`: the rules round 4's verdict was played on. Saved under `PROTOTYPE-naamah-tending-4 (wipe me)`.
- `round-3/`: the rules round 3's verdict was played on. Saved under `PROTOTYPE-naamah-tending-3 (wipe me)`.
- `round-2/`: the rules round 2's verdict was played on (after builders stopped eating honey). Saved under `PROTOTYPE-naamah-tending-2 (wipe me)`.
- `round-1/`: the rules the first verdict was played on. Saved under `PROTOTYPE-naamah-tending (wipe me)`.

In each, `sim.js` is the simulation, pure (no DOM, no clock), with every number in `T` at its top, and `index.html` is the page over it.

## Round 6's question

In round 5 the front narrowed to the stout door and the hive filled with bees that had nothing to do (see its verdict): workers with no free ground for 1,210 worker-minutes, and ten of fifteen soldiers with no room at the one edge. Round 6 keeps round 5's elites and numbers and gives those bees a poorer thing to do: **when a bee has no room, does a poorer use for it take the dead time out of a narrow front, and does the door still ask the player for something?**

## What it changes (round 6)

One shell, Naamah, on her own formation. No planets, Queen powers, vows, breather or push back: ground once taken is kept, so no building is ever lost.

Kept from round 5, every number as it was:

- **Bees are a pool the player divides** among workers, builders, soldiers and nurses, by hand or by the hatching's numbers: a "new bees until" for each caste, a tick box to take all its room, one of workers and soldiers taking the rest, and the castes' order the player's to set.
- **Builders build up the hive's cells**, level 0 to 3, and warmth is lost across every cell on the way out from the Heart, less across a built-up one.
- **Soldiers strike across an edge**, four to an edge, each with the warmth of the held cell it stands on, and only cells they can beat. Her cells hold 1,000 and recover 0.25% of it a second; her heart holds 2,000.
- **Strength**: four kinds, 5% a level, each on its own price from 50 honey, ×1.5 a level.
- **A building takes a point of the allowance and no honey**, one point to start and each after bought with honey (700, ×2.2). It stands on a held cell, which then holds no workers. Raising it is queued and costs honey and builders' time.
- **An armoury keeps a champion**, which goes to the front by itself and lets more soldiers strike across the edges where it stands.
- **Three elites**: stout at the door (it holds half as much again), close beside her heart (two soldiers to an edge, and a champion adds none), mending beside her heart (her cells beside it recover twice as fast while it stands).
- **A rally marker**: one cell of hers the player marks. Soldiers and champions take the front nearest it first.

New in round 6:

- **A level gives a cell room for one more worker.** A held cell with no building holds four workers and one more for each of its levels, so seven at level 3. A level still makes each worker's honey there half as much again.
- **Workers with no free ground build it up.** Each does a fifth of a builder's work, at most four to a cell, on the lowest cell first (its room comes soonest). This is the author's idea from round 5: "the worker bees can build extra slots for them to farm on cells".
- **Soldiers the front has no room for harry the cell the push points at.** It recovers 5% slower for each of them, and at most half as fast. The cell is the push's first, or the front nearest the rally marker. Soldiers who have room and no cell they can beat still do nothing.
- The play log says, at each Begin, how many workers are building up ground and how many soldiers are harrying.

## What to watch for

1. At the door: did it still stop you? If it fell while you worked, did you miss having to answer it?
2. Did you ever set soldiers past the front's room on purpose, to harry? Did you choose the cell with the rally marker?
3. Did you see workers building up ground, and did it read as something to fix or as the hive coping?
4. Honey comes faster from the middle of the attempt. Did a tending have too much to spend, or about right?
5. The elites again, now that the door is softer: did any of the three change what you did?
6. What did you want that wasn't there? The box under the panel takes a line at each tending.

## What the scripted players showed (round 6)

Not a verdict: these only say the numbers are in range (`T` as it stands, sessions of 25 minutes). With the two new rules switched off the scripts give round 5's results to the second, so every difference below is theirs.

- A hive never tended still stalls at the door. One that buys nothing, and one tended only at the first tending, now pass the door (at 86 and 55 minutes) and stop one cell from her heart.
- A hive that keeps its first split, spends every point as it can afford one (armoury, nursery, wax works, in turn) and puts the rest into the cheapest strength takes her at 86 minutes; queueing every raise as well, 93. Round 5: 93 and 94. With 50-minute sessions, 105 and 101.
- The author's lines: a nursery and an armoury, both raised, 79; nursery first, then the rest in turn, 80; round 5's five buildings with no bee moved by hand, 78. Round 5: 83, 85, 82.
- **Without an armoury: 91**, where round 5 took 141. Nurseries only: 95, from 152. Armouries only: 94. A nursery and then only armouries: 73.
- Buildings and no strength: 111. Strength and no buildings: 115.
- The push toward her heart: 89. A rally marker kept on the next elite: 97; on her heart: 89.
- Soldiers hatched to the front's room and 6 or 12 past it, to harry on purpose: 77 and 78, against 79 with soldiers at the front's room exactly.
- The stout cell falls between minute 40 and 72 in the lines that take her within 100 minutes; in round 5, between 43 and 62.
- **The author's round-5 choices, replayed on these rules** (without the last tending): no worker is without ground before 62:27, when 8 are building it up; the door falls at 60:34 where it fell at 68:58; honey at 62:27 comes at 10.8 a second where it came at 6.8; she falls at 85:38 where she fell at 89:38.

Known weak spots, before anyone has played it:

- **The door may now pass without a decision.** With soldiers at "all the front has room for", the ones a narrowing front leaves over harry by themselves. Round 5's largest tending was the one at the door.
- **Hatching past the front's room on purpose gains the scripts a minute or two.** If play agrees, harrying is something that happens to the player and not something they choose.
- **Workers building up ground is rarely seen.** A level's room takes most of them: in the replay above, 8 workers at one tending. The rule doing the work is the level's room, which is the builders'.
- **Honey comes about half as fast again from the middle of the attempt**, since a built-up cell now holds more workers and each still makes more.
- **Under a wide push the hive picks the cell it harries**, and it changes as the front does. Only the rally marker chooses it.
- Kept from round 5: the close cell can be ignored; the elites are numbers on rules the hive already has; the first building still has a best answer (the nursery).

## Draft language

Working names, bound by nothing until a verdict (the bible's process lessons: a pivot's language lives in a draft until it is adopted).

- **Builder**: the caste that builds up held cells and raises buildings.
- **Level**: how far a held cell is built up, 0 to 3. A building has a level too, 1 to 3.
- **Warmth**: what the Heart gives the hive's ground, less with every cell crossed. Decided on 2026-12-15; rounds 1 and 2 called it strength.
- **Strength**: as the glossary has it, levels of a kind bought with honey. Decided on 2026-12-15; round 2 called them grades. Stingers and brood are the glossary's kinds, foragers is spec 05's cut kind come back, and craft is a new working name.
- **Edge**: a held cell beside one of hers, which soldiers strike across.
- **Nursery, wax works, armoury**: buildings, in the glossary's sense, though each makes room for a caste where the glossary's comb, fort and spur strengthen a cell. The armoury is close to the glossary's spur.
- **Allowance, point**: the glossary's words, kept by the author's decision for what they proposed as a currency for placing ("wax?"). The glossary's Wax is a strength kind, and its Allowance is already points bought with honey on a rising price, with a planet's points kept across the swarm. A building costs a point and no honey (decided). Not settled: the glossary's allowance is a budget a building gives back when taken down, where the prototype's point is spent; nothing here is ever taken down, so the prototype cannot tell them apart.
- **Champion**: the bee an armoury keeps, which goes to the front by itself. No word yet (the author offered "commander, champion"). The glossary's Building "is not an actor: bees act, buildings strengthen", which this keeps: the champion is the bee that acts.
- **Takes the rest**, **all its room**, and the castes' order: the hatching's settings. No words yet.
- **Elite**: the author's word for a cell of hers with something of its own. **Stout**, **close**, **mending**: working names for the three tried. The glossary says shells "differ by layout only (their size, deposits and how hard they hold), never by a rule; only Choronzon has a rule of its own", and `docs/design/parked.md` holds "a rule per shell" for the same reason. A stout cell is arguably layout (how hard a cell holds); a close or a mending cell is a rule. Adopting elites means changing that entry.
- **Rally marker**: the glossary's, as written there, with one addition: champions follow it too.
- **Room**: how many bees of a caste the hive has a use for now: workers by the held ground and its levels, soldiers by the front's edges, nurses and builders by their buildings. No word in the glossary. Its Comb ("a building whose cell holds more workers, and whose workers make more honey there") is the chosen way to more workers on a cell, where round 6's is the cell's level; the prototype has no comb.
- **Harry**: what soldiers with no room at the front do to the cell the push points at. A working name. The glossary's Spur ("a building on the front whose soldiers strike the shell cells beside it harder") is its chosen answer where the front is narrow; the prototype has no spur, and its armoury stands in that place.
- **Raise**: to take a building up a level. **Queue**: the buildings to raise, in order.
- **New bees until**: the number a caste is hatched up to. No word yet. The glossary's Post avoids "target", so that is not it.
- **No caste**: a bee the player has taken from one caste and not yet given another. The glossary's Post is the cell a bee works at, so these are not "unposted".

## Verdict

### Round 1, played 2026-12-15 by the author

One attempt over six sessions (three ended early). Naamah fell at 110:45 played, against an aim of about 90.

The author's notes, in their words:

- "I do feel like I have a meaningful choice but my monkey brain also wants smaller choices and more things to click. Maybe smaller power upgrades for each caste. These would function after picking a major upgrade you could take a couple cheaper ones to spend the rest of your honey before continuing."
- "The new setup is much more engaging with the combination of bee reproduction and tile improvement. I like the introduction of the nursery here too. Overall this feels like a much stronger basis with a better loop though I do still feel myself craving something else during tending."
- "I do find myself wondering about the single scaling cost for the upgrades - I found myself always wanting to buy nursery or wax works at the beginning and then armory when trying to defeat the heart."
- "I'm able to understand the strength and hold concepts when reading Cell description - but I wish there was more to be able to understand at a glance visually what's going on with the numbers, especially at the front."
- "Should the solider limit not be on a cell they are attacking but an edge? - this distinction is especially important regarding the heart since surrounding it virtually does not matter."
- "Overall it does feel like we're getting closer though I imagine some tweaks are still necessary."

What the play log shows (it replays on `round-1/sim.js` to the same fall, 110:45, and the same honey at every tending):

- The split and what was opened changed at every tending. The two orders were set at the first tending (push wide, build evenly) and never changed.
- Opened in order: nursery, nursery, nursery, wax works, armoury, armoury. At 59:35 nothing was affordable (3,648 honey against 4,259).
- Honey left unspent at each Begin: 0, 564, 1,003, 3,648, 10,010, 15,900, and 17,258 at the fall.
- The hive reached her heart at minute 67, first struck it at 72 and took it at 110:45. For 13 minutes six soldiers struck 3.55 a second against the 3.5 she recovers, and her hold fell by about 100 of 1,750. The first armoury made it seven soldiers, which took the next 25 minutes; the second made it eight for the last minute. The other soldiers took the rest of her ground meanwhile. Only an armoury could quicken her heart, and the honey in hand reached 23,639 and then 36,515 before each was bought.

Read against the question:

- **Does each tending give a choice the player wants to make?** Yes for dividing the bees and for what to open, with two reservations: what to open followed the phase of the attempt and was not weighed afresh each time, and after the choice there was honey left and nothing small to spend it on.
- **Does the hive visibly build itself?** Yes: hatching and built-up cells together are what the author called the stronger loop. The numbers at the front could not be read without clicking a cell.
- **Not settled:** the last 39 minutes were spent striking her heart, and only the armoury could shorten them. Round 2's edges are the answer being tried.

### Round 2

Changed during play, 2026-12-15. The author began an attempt with four workers, four builders and four soldiers and came back twice to almost no honey (10, then 3): "Where is honey I'm making going? ... keeps going to 1 and then back to 0 despite having more than 1 per second - this is hurting my momentum a lot and makes it hard to conquer the hive and grow towards upgrades at the same time." Replayed, the workers made 1,734 honey in the first session and the builders ate 1,741; the builders stood waiting for 30 of their 100 bee-minutes. Nothing on the page said so. Builders now eat no honey, and her cells hold 800 where they held 650 to keep the plain line near 90 minutes. The sessions played before the change were on the old rule.

Played to the end on the changed rules, 2026-12-15 by the author, at ×30. Naamah fell at 101:13 played. By the author's account the ×30 was only for this attempt after the change, and two attempts were played over real sessions: round 1, and round 2 before the change.

The author's words:

- "agree, builders shouldn't cost honey. I'm not sure honey being plentiful is actually a weakness, it's the lifeblood for progression and it feels good to get to upgrade lots of stuff between focus sessions"
- "played mostly on speedup this time but I think it's feeling really nice now. I believe my complaints for this round are all addressed"

What the play log shows:

- Purchases at the five tendings: 3, 8, 1, 20 and none. The 20 were two things opened and 18 grades, bought round the castes until each stood at grade 6 or 7.
- Honey left at each Begin: 10, 21, 4,512, 248, 28,822, and 30,512 at the fall. At 50:00 the 4,512 left would have opened one more thing (4,259).
- The split was set at 25:00 (six nurses, one worker) and at 50:00 (29 workers, 12 soldiers). After that soldiers stayed at 12 while the hive grew from 51 bees to 125, and new bees joined the workers.
- Neither order was changed in the attempt. Over both rounds the orders were touched once, at round 1's first tending.
- The last tending, at 100:00 with one cell to go, moved nothing and bought nothing; she fell 73 seconds later.

Read against the question:

- **Does each tending give a choice the player wants to make?** Yes for four of the five. The author's complaints from round 1 (nothing small to buy, the front unreadable, the cell limit on soldiers) and from this round (the unseen drain on honey) are, in their words, addressed.
- **Does the hive visibly build itself?** Not judged again on the changed rules; that attempt was played sped up.
- **Not yet played over real sessions:** the rules as changed (builders eating no honey, her cells at 800). The author counts the two real attempts as enough for the rules' direction. Naamah's target in the progression map waits on the numbers (ADR 0019).

### Decided so far

Decisions the author made on these verdicts, 2026-12-15. They bind the next round and the fold-in, not yet the specs, except where one is named.

- **Builders cost no honey.** Honey is spent only in tending.
- **Plentiful honey is not a fault.** A tending with many things to buy is better than one with none or one, though a run of twenty should not be the norm. `docs/spec/05-strength.md`'s purchases guardrail is revised to say so, and the workers' kind comes back.
- **Words.** The grades are the glossary's Strength. The Heart's fading field is **warmth**.
- **The builders' order is dropped.** Builders build the way to the front first. The push stays.
- **Round 3's question:** should the things honey opens be buildings on the map, with copies and room for them as a lever?
- **New bees join by target**, a number for each caste, and not one caste chosen for a session. In round 3.
- **A building takes its cell from the workers.**
- **A building's level costs honey and builders' time**, and only when the player queues it; a level may be queued without the honey to finish it. Ordinary building up of cells still costs no honey.
- **Strength may be bought several levels at once, or as many as the honey covers, a kind at a time.** Never one button across kinds. `docs/spec/05-strength.md`'s guardrail says so.

- **A building costs a point of the allowance and no honey**, and the points keep the glossary's name, allowance. Decided on round 3's verdict, before round 4 was played; spec 04's honey prices for buildings wait on the fold-in.
- **A building's level stays on honey and builders' time**, not points.
- **A building that has to follow the front is a chore**, recorded against spec 04's guardrail ("as the front moves, the best cell for a fort moves with it"). Whether the fort and the spur keep that rule is decided at the fold-in.
- **Whether dividing the bees by hand is still wanted** is judged after round 4: if the count steppers go untouched, the hatching's numbers have taken its place.

- **The hatching's numbers and moving bees by hand both stay**, with the tick boxes. Decided on round 4's verdict: taking the numbers away "restricts agency in a way that hurts gameplay".
- **The order new bees are offered in is the player's to set.** In round 5.
- **A long session worth its length is parked**, at the author's word, in `docs/design/parked.md`.
- **Elites are adopted, as kinds of cell a formation places.** Decided 2026-12-16, after round 5, where the author found they "do add variety and interest". At fold-in the glossary's Shell entry changes to allow them: shells then differ by layout and by the elite cells placed in it, and Choronzon keeps the only rule that covers a whole shell. Elites as a lever for vows seem "promising" to the author and are not designed.
- **A bee with no room gets a poorer thing to do**, tried in round 6 from the author's idea that workers build room for themselves. Decided on round 6's verdict, below.
- **More workers on a cell: the level's room is played now, and the glossary's Comb comes in at fold-in as the chosen way.** Decided 2026-12-16. Builders are left as they are, since none has yet waited for work.
- **If round 6's door passes too easily, the glossary's Spur makes it a decision again, as a second kind of champion.** Decided 2026-12-16, to be done only after one play of round 6 shows the door passing without a choice.

Decided on round 6's verdict, 2026-12-16:

- **The prototype stops at round 6.** Its played rules are written into the specs and the glossary; the author sees the list of changes to each document first.
- **Builders raise in whole stretches**: they go to a building when the honey in hand covers a stretch of its work, and stay until it runs out.
- **Harrying is folded in as played, and the spur stays as the glossary has it**, ♂'s grant. The door did pass without a choice, which was the condition for the spur as a second kind of champion; the author was satisfied with the run, and that version has not been played. An easy door suits the first shell.
- **Workers with no free ground building it up is left out of the specs**: no play has shown it. Parked in `docs/design/parked.md`.

Decided for the fold-in, 2026-12-16. The rules are now the **The tended hive** sections of `docs/spec/02`, `04`, `05` and `07`, with `03`, `06`, the glossary, the progression map and ADRs 0018 and 0019 revised to match; the draft language above is superseded by the glossary.

- **Push back**: Naamah presses nothing, as a value in her table. Everything about push back, guard, forts and the wax kind stays as written, marked as not played with these rules. Lilith's prototype plays it, and no build ticket is cut before then.
- **Builders and nurses are castes from the first tending.** ♃'s level 3 grants an allowance point where it granted the nurse.
- **Buildings**: nursery, lodge, armoury and comb from the start; the fort waits on push back; the spur and the nectary stay ♂'s and ♀'s grants. The wax works is the **lodge**.
- **Sites and the allowance as a budget stay**, a building costs points only, and the allowance's base is 1.
- **Words**: builders **build up** a building as they build up a cell ("raise" stays the hive raising a site), and the list of buildings to build up is one of the **orders** ("queue" is on Site's avoid list).
- **Numbers**: Naamah takes the prototype's as played, with a target of about 1:20 within 1:10 to 1:45. Lilith's wait for her prototype; past her, ADR 0005.

### Round 3, played 2026-12-15 by the author

One attempt at real speed: six sessions, two of them ended early (at 5:28 and after 13:43), and one begun and stopped after six seconds to set the hatching. Naamah fell at 96:20 played. The scripted plain lines fell at 89 to 91.

The author's notes, in their words:

- "More of a UX thing or just an idea but having an intermediate currency (wax?) just for placing (and upgrading?) buildings might be nice, you just load up on that as you can afford it and place at your leisure. That scales instead of the cost of placing buildings directly - start with 1 to give a nice choice out of the gate? This also gives us the option of using this as a lever across swarms in terms of how many you start with and how fast they unlock."
- "target for breeding bees feels nice"
- "Overall things feel really nice here. One thing that's a bit clunky is having to manually move the armory around - what if instead of the building itself offering the empowerment it produced a special unit (commander, champion, etc.) that boosts some capability (how many can attack per edge, etc.) of your solider bees and will go assist them at the front. that's Where my mind is going."
- "would be nice to have the option to switch between whether workers or soldiers get produced after all other targeted bees. Other one gets a target like soliders do now. Bee castes with cap should get a checkbox to always to produce to cap"
- "Just got done, that was a lot of fun, it feels like things starting to work. This is definitely an improvement"

What the play log shows (it replays on `round-3/sim.js` to the same fall, 96:20, and the same bees, ground and honey at every tending):

- **Two buildings in the whole attempt**, both placed at 30:28: a nursery beside the Heart and an armoury. No wax works. A third was within reach at 44:17 (2,016 honey against 1,936), at 69:17 (8,677) and at 94:17 (25,222), and was not bought.
- **Three levels queued, one a tending**: the nursery to 2, the armoury to 2, the nursery to 3, for 600, 600 and 2,400 honey. Raising waited for honey for 56 seconds in all. No queue emptied the purse.
- **The nursery's third level went unused.** It made room for nine nurses and six worked it, since "new bees until" stayed at 6.
- **The armoury was moved twice**, at 69:17 to the door of her chamber and at 94:17 to beside her heart. In the session before the first move the soldiers stood with no cell they could beat for 132 soldier-minutes; in the session after it the hive took 11 cells.
- **Bees were moved by hand once** (three workers to the nurses at 44:17). Everything else was "new bees until": soldiers 4, 8, 12, 16; nurses 3, 6. Builders stayed at four.
- **Strength**: 31 levels over the first five tendings (3, 4, 5, 8, 11), bought round the kinds, and none at the last.
- Honey left at each Begin: 10, 1, 521, 509, 201, 2,015, 25,222, and 28,091 at the fall. Honey a second: 0.6 at the start, 2.5 at 30 minutes, 10 at 69, 23 at 94.
- **The first half hour**: 12 bees to 18, ground 4 to 6, seven strength levels, no building. With six nurses the hatching went from a bee every 4:33 to one every 36 seconds, and the hive ended at 115 bees.
- At the last tending 85 workers stood on ground with room for 88.
- The push was never changed. Over three rounds it has been set once.

Read against round 3's question:

- **Does where a building stands give something to decide?** For the armoury its place mattered, and the answer was always the front: the author called moving it "a bit clunky". This bears on spec 04's guardrail that each tending has a building decision worth revisiting because "as the front moves, the best cell for a fort moves with it": played, a building that follows the front was a chore. The nursery was placed once and never moved, and the notes do not say its place was weighed.
- **Another copy or a level?** The author raised at every chance and never bought a second copy, where the scripts found copies the better buy. Asked why, the author said: "I just felt more like pushing strength since it felt like I was already headed towards a win, copy not being worth the cell is closer but at that point since Naamah is on the shorter sight I wasn't optimizing super hard, having to move the fort probably contributed I'd say" (the fort being the armoury). So the choice was not weighed closely in this attempt: a win was already in sight, and another building that had to be moved was a cost in itself.
- **Did a queue empty the purse?** No.
- **Did "new bees until" remove the friction?** Yes: "target for breeding bees feels nice", with two asks (a switch for which caste takes the rest, and a tick box to hatch to a caste's room).
- **Wanted:** a currency for placing buildings, and a champion in the armoury's place. Round 4 tries both.

### Round 4, played 2026-12-15 by the author

One attempt at real speed: four sessions, the third ended at 23:40. Naamah fell at 81:29 played, against 96:20 in round 3. The scripted lines nearest the author's fell at 77 to 80.

The author's notes, in their words:

- "Yes I still like the manual distribution of bees as we have it here. I'm early still, I wanted 12 soliders, not 31. At the chokepoint now and 31 soliders would be useless. So removing these controls restricts agency in a way that hurts gameplay. The auto controls help a lot. If I want to change them I can but it's not needed. Feels good as is currently."
  - "Actually it'd be nice to set priority, what if I want nurses before builders, or soliders when on auto or vice-versa."
- "This idea probably should get parked since it's a more long-term thing but some mechanic is needed to make long vs short sessions more of a tradeoff. Short ones win always now because of the ability to make changes I feel like, balance it with something getting stronger as focus continues (with a limit). Not sure where this lives but feeling the gap"
- "Changing to the allowance has the positive side-effect I immediately dump the max into allowance so maxing on building quantity feels good and natural here"
- "Idea for a new concept: elites -special enemy cells with either enhanced strength, a special ability or both. Concentrated near the heart but also can be other places. - lever for vows"

What the play log shows (it replays on `round-4/sim.js` to the same fall, 81:29, and the same bees, ground and honey at every tending):

- **No bee was moved by hand.** The replay moves none and matches the log. The split was steered by the hatching alone: soldiers until 6, then until 12, then all the front has room for; builders and nurses at all their room throughout.
- **Five buildings**, where round 3 had two: a nursery beside the Heart with the free point at the first tending, an armoury at 25:00, a wax works at 50:00 (the first in four rounds), a second nursery and a second armoury at 73:40. Builders went from 4 to 12.
- **Four points bought**, for 700, 1,540, 3,388 and 7,454 honey: 13,082 in all. One was kept in hand from 50:00 to 73:40.
- **Strength fell to 12 levels** (3, 5, 4 and none), from 31 in round 3. The honey went to points.
- **Nine levels queued**, five finished, four still queued at the fall. Raising never waited for honey.
- **The armoury never moved** from where it was first placed. Its champion moved by itself about fifteen times, to the door at 40:34 and to her heart at 68:49.
- Soldiers stood with no cell they could beat for 74 soldier-minutes in the second session (the door fell at 47:46) and 37 in the third.
- The last tending, at 73:40 with one cell to go, bought a point, placed two buildings and queued six levels; she fell 7:49 later with 11,117 honey in hand.
- Honey left at each Begin: 10, 999, 1,726, 7,481. The push was never changed.

Read against round 4's question:

- **Is there still enough to decide, or has the hive started tending itself?** Enough, by the author: "Feels good as is currently." Every tending placed a building or queued a level.
- **The hatching's numbers against moving bees by hand.** The author wants the controls kept, and the case they give is a number against the tick box: 12 soldiers wanted where the front had room for 31. They made no hand move in the attempt. Both stay.
- **The allowance** did what the author hoped: "maxing on building quantity feels good and natural". It also took the honey that round 3 put into strength, so the small purchases of spec 05's guardrail were fewer.
- **The champion** drew no remark, and the armoury was never moved.
- **Asked for:** the order of the castes (in round 5), elites (tried in round 5), and something to make a long session worth its length (parked, `docs/design/parked.md`).

### Round 5, played 2026-12-15 by the author

One attempt at real speed: five sessions, two of them ended early (at 18:44 and after 18:43), the last 2:11 long. Naamah fell at 89:38 played, against 81:29 in round 4. The scripted lines nearest the author's fell at 82 to 85.

The author's notes, in their words:

- "Got into a situation where was bottlenecked on the narrow part of the hive with the elite there and the brood population expanded with nothing to do. Maybe something where the worker bees can build extra slots for them to farm on cells?"
- "Elites do add variety and interest and made it a bit more dynamic. Stout on the bridge did contribute to the above point as it made the tightest bottleneck much tougher. there's not a ton of resources to deal with this either. Armories are the only one and since there's only one edge it only goes so far. Elites being lever for vows seems promising"
- "Related to first point also, it feels like eventually we'll want a way to increase the number of workers or builders that can be employed in a cell, not sure what that will look like"

What the play log shows (it replays on `round-5/sim.js` to the same fall, 89:38, and the same bees, ground and honey at every tending):

- **Workers ran out of ground at 33:55**, with 25 workers and room for 24. From 47:01 to the fall some always stood with nothing to do: 27 of 59 at 62:27, 42 of 78 at 70:48, 29 of 97 at 87:27. In all, 1,210 worker-minutes.
- **Fourteen bees were moved by hand at 43:44**, the first hand move since round 3: the 14 workers the ground had no room for once two more buildings stood on it, sent to the builders (4), the soldiers (7) and the nurses (3).
- **The front was the door alone for 17 minutes**, from 52:03 until it fell at 68:58. Until the tending at 62:27 five soldiers struck it for 4.4 a second against the 3.75 it recovers, which would have taken about 40 minutes; the other ten soldiers had no room at its one edge. Soldiers stood so for 183 soldier-minutes in that session and 116 in the next.
- **The tending at 62:27 was the largest of the attempt**: 17 strength levels, seven of them stingers, and the armoury queued to level 3. The strike went to 5.9, the armoury reached level 2 at 64:32, and the door fell 6:31 into the session. Her heart fell 20:40 after the door.
- **The elites fell in the order** stout (68:58), mending (83:05), close (89:32, six seconds before her heart).
- **The rally marker was never set, the castes' order never changed, and the push never changed.**
- **Five buildings**: a nursery with the free point, an armoury at 18:44, a wax works and a second nursery at 43:44, a second armoury at 87:27. Four points bought, for 13,082 honey. None was moved.
- **Strength**: 23 levels (3, none, none, 17, 3), against 12 in round 4 and 31 in round 3.
- Five levels queued, four finished. Raising never waited for honey.
- Honey left at each Begin: 10, 490, 363, 3,350, 3,710, and 5,288 at the fall.

Read against round 5's question:

- **Do the elites give the attempt turning points?** The stout door gave one. The tending that answered it was the largest of the attempt, and the author found that elites "do add variety and interest and made it a bit more dynamic". The mending and the close cell were taken as the hive came to them and drew no remark.
- **A turn or a wait?** Both: ten minutes of a session went by at the door before the tending that answered it, and what the author had to answer with was thin, "Armories are the only one and since there's only one edge it only goes so far".
- **The rally marker and the castes' order** went unused. The order was asked for in round 4.
- **New from this round:** a hive whose front narrows keeps hatching, and its bees run out of room. The author asks for workers that build room for themselves, and in time for a way to put more workers or builders on a cell. Round 6 tries the first for workers and for soldiers.
- **Elites as a lever for vows** "seems promising" to the author. Not designed.

### Round 6, played 2026-12-16 by the author

One attempt at real speed: three full sessions of 25:00 and a fourth of 1:36. Naamah fell at 76:36 played, the soonest of the six rounds (89:38 in round 5, 81:29 in round 4). No session was ended early.

The author's notes, in their words:

- "No notes this time except that I noticed when raising buildings and there's not enough honey workers will jump back and forth between upgrading cells and raising the buildings when honey is trickling in which slows things down. More of a behavior than a gameplay change."
- "Besides that everything seemed to work and I'm pretty satisfied with how this run went, not sure we need another one for this stage?"

What the play log shows (it replays on `sim.js` to the same fall, 76:36, and the same bees, ground and honey at every tending, with nine workers moved to the soldiers by hand at 50:00):

- **The jumping was in the first session only.** The nursery was queued for level 2 with 60 honey in hand, against the 600 the level costs. Its two builders need 4 honey a second and the hive made 0.6 at first, so for 10:42 they raised it in the seconds the honey covered (150 of them) and built up cells in the rest (492), changing over 266 times. The level could not have come sooner: every drop of honey went into it as it was made, and the builders lost no work, since the cells got the other seconds. With the honey in hand the same level takes 2:30. The four later levels never waited.
- **No worker was ever without ground.** The held ground had room for 92 workers when the hive had 67. In round 5 workers stood with nothing to do for 1,210 worker-minutes. The level's room did this alone: no worker ever built up ground, so that rule was not seen in play.
- **The door fell in 10:46** (16:54 in round 5), at 49:25, before the third tending. Soldiers harried from 34:26, when the front narrowed to one cell, the last of the court: six of the twelve had no room. From 38:39 that cell was the door, and it recovered 30% slower, 2.63 a second against a strike of 4.00. Unharried it recovers 3.75. Nobody chose this at the door: the twelve soldiers were set at 25:00, when the front had room for 45.
- **Soldiers were sent past the front's room by hand once**: at 50:00 nine workers were moved to the soldiers, 21 where the front had room for 14, and the target set to 24. Soldiers harried for 22 minutes of the attempt in all, and stood with room and no cell they could beat for 37 soldier-minutes in the third session (183 in round 5's worst).
- **Three tendings carried the attempt**: 25:00 (the first point bought, an armoury, soldiers to 12), 50:00 (two points, an armoury and a wax works placed, three levels queued, 11 strength levels, nine bees moved) and 75:00 (16 strength levels, eight of them stingers, which took the strike on her heart from 15.3 to 20.4 against the 10 it recovers).
- **The elites fell in the order** stout (49:25), close (69:26). The mending cell was never taken: her heart fell beside it, recovering twice over.
- **Four buildings**: a nursery with the free point, an armoury at 25:00, a second armoury and a wax works at 50:00. Three points bought, for 5,628 honey. None was moved.
- **Strength**: 30 levels (2, 1, 11, 16), against 23 in round 5.
- Five levels queued, five finished.
- **The rally marker was never set, the castes' order never changed, and the push never changed**, as in round 5.
- Honey left at each Begin: 60, 820, 3,117, 16, and 1,793 at the fall.

Read against round 6's question:

- **Does the door still feel like a wall?** No remark from the author, and the log says no: it fell in under eleven minutes without a tending spent on it. The harrying that did it came by itself when the front narrowed, which was the weak spot the scripts had shown.
- **Do you ever hatch past the room on purpose?** Once, by hand, at 50:00. The author did not say why.
- **Bees with nothing to do**, round 5's complaint, did not come back.
- **The author is satisfied with the run** and doubts another round is needed for this stage.

For the fold-in, from this round:

- **Builders raise in whole stretches.** A scratch copy of the sim where builders go to a building only when the honey in hand covers thirty seconds of its work, and stay until it runs out, changed over 7 times where round 6 changed over 266, and raised the nursery at 10:38 (10:42) with the fall at 76:35 (76:36). Not in the prototype.
- **Workers with no free ground building it up** was never seen in play, and in the scripts only rarely.
