# 09: The deeper hive

> **Spec 10** ([Pillars, the shells' words and the climb](10-pillars-and-the-climb.md), 2026-12-26) wins where the two differ: the planner opens on the planets (built by #531), and a shell is "it", its alarm its unrest and its raids surges (built by #532).

What the hive is made of, how it grows, and what stops it. Decided by the author on 2026-12-23 and 24, in a design grilling after playing `t3/progression` into A'arab Zaraq and in three played rounds of a prototype (`prototypes/deeper-hive/` on the branch `prototype/deeper-hive`; Gamaliel fell at 3:04, Samael at 2:16). ADRs [0033](../adr/0033-each-planet-owns-one-lever.md), [0034](../adr/0034-only-her-shell-is-a-wall.md) and [0035](../adr/0035-some-ground-turns-strike-some-magic.md) say why.

**Where this file and specs 02 to 08 differ, this file wins.** Each of those opens with what still stands in it. Until a ticket builds a part, the code plays the old rule; the ticket that builds it also takes the old section out of its spec.

Marks used below:

- *played*: in the prototype the author played.
- *proposed*: not played. A ticket may build it as written; the author judges it in the app.
- *open*: to be settled by the ticket that reaches it.

## The shape

**Seven planets, one rule.** Each planet owns one **lever** of the hive: a caste that works it, a building that trains workers into that caste, and free levels on that building from the player's practice.

| Planet | Lever | Caste | Building | First met |
|---|---|---|---|---|
| ☉ | Honey | Worker | The Heart | Propylaia |
| ♀ | Hatching | Nurse | Nursery | Propylaia |
| ♃ | Raising cells | Builder | Lodge | Propylaia |
| ♂ | Strike | Soldier | Armoury | Propylaia |
| ♄ | Wax | Chandler | Chandlery | Lilith |
| ☽ | Magic | Melissa | Shrine | Gamaliel |
| ☿ | Finding pollen | Scout | Dance floor | Samael |

- **Nothing in the hive tops out** (ADR 0034). Building levels, cell levels and combs are endless, and levers multiply each other. Extra bees crowd: they do less, never nothing. What stops the hive is her shell.
- **Bees are what everything costs twice.** A specialist, or a comb's level, is a worker no longer making honey.
- **Ground is lost regularly, the attempt never.** A well-run attempt loses about three to eight cells.

## Bees

*Played, unless marked.*

- **Every bee hatches a worker.** Bees hatch at the hive's own rate plus what its nurses add. Nothing limits hatching.
- **Training.** Each building but the Heart trains workers into its caste, one at a time, during sessions and breathers. A building's **room** is the most of its caste it can train and keep.
- **What is wanted.** For each caste the player sets a number, or `All` (the room, as it grows; this is the start). Of chandlers and melissae `All` is what the front has work for; a number set, or a bee in the training queue, may go past it to the room *(#514, #521)*. Leaving `All` for a number sends no bee back. Lowering the number in tending turns bees back into workers at once.
- **The training queue.** A list of the next bees to train, added one at a time, any of them many times, up to 30. It plays once: a bee trained takes its entry out, and with the list empty the hive trains as it did. *Agreed by the author on 2026-12-26, from playing Gamaliel, in place of a rank of the castes (#521).*
  - The next workers free are its entries', in order. A worker no entry claims goes to the castes short of what is wanted, evenly: the one furthest behind first. So the queue never makes a building stand idle that has workers to take.
  - An entry whose building has no room, or is not yet raised, is passed over and keeps its place. It claims no worker.
  - An entry is trained past the number wanted of its caste, up to the room.
  - The queue is set in tending, and the swarm keeps it, as it keeps every order.
- **Two in five bees stay workers.** Training waits rather than take the hive below that share.
- **Places.** So many bees at one place work in full; each one past that **crowds** and does a quarter.

| Caste | Works | Places |
|---|---|---|
| Worker | a held cell | 4 a cell |
| Builder | a held cell | 2 a cell |
| Soldier | an edge of the front | 4 an edge |
| Melissa | a cell of the shell's within two of the hive's ground, over gaps too | 8 a cell |
| Chandler | a hive's cell of the front | 3 a cell |
| Scout | a pollen cell in reach | 3 a cell |
| Nurse | the Nursery | its room |

The caste mix, the soldiers' share, bees moved by hand between castes, harrying and champions go.

## Buildings

*Played.*

- **One of each kind, and they are the Heart's** *(#520, ADR 0036; each stood on a held cell before)*. None stands on the map, takes a cell from the workers, or can be lost. The Heart is ☉'s building, raised as the rest are.
- **Raised for honey, at once, in tending**, from its row in the panel, without end.
- **A level** gives its caste more room, trains it faster, and strengthens each bee's work a little. Room is the most of it: bees stay the scarce thing.
- **Free levels.** A planet's level is free levels on its building, in every hive, once it has been raised to level 1. `12 + 3` works as 15 and is priced as 12. During a focus session given to that planet they count half again (ADR 0022); room does not, so no bee is trained for room that goes when the session ends.
- **The Heart's cell.** Its level strengthens every caste, by 7% a level, wherever the bees work. **The melissae's work it strengthens in full** (16%), since they never stand on the front's cells.

**No building rises during a session** *(agreed)*. What changes while the player works is ground, cell levels, bees, honey and pollen.

Propolis, building copies, sites, deployment, the build-up order, the Nectary and the five strength kinds go. Builders raise cells only.

## Cells

*Played.*

- **A held cell's level rises without end**, raised by builders. Each level strengthens whatever happens on the cell by 16%: workers' honey there, soldiers' strike from it, wax laid on it. The Heart's own cell strengthens every caste as well, as above. Warmth goes: distance from the Heart changes nothing.
- **The builders' priority** is one order for the hive: `Deposits`, `The front` or `The Heart`. Builders work on the six lowest held cells, the least first, a cell of the priority counted four levels lower than it is. A new game starts on `The Heart` *(#520; `Under the buildings` before it, the author's setting in every hive)*. The player sends them to a single cell only by giving it a Work, below.
- **Combs** stay as spec 04 has them, with these numbers: a level asks 5 bees, × 2.6 for each it has, and multiplies the deposit's honey by 1.3. They add no room.

### Works

*Agreed by the author on 2026-12-26 (ADR 0039). Built (#536); not played.*

A **Work** is one improvement on a held cell the player chooses. It is what the Lodge's level is for beside its builders.

- **Ordered in tending**: picked up from the rail beside the map and set down on a cell (#579, #583), or from a cell's card, and **built in the session** by the builders. A cell with a Work under way comes first among the six they raise, and all their work there goes to the Work.
- **It asks twice what the cell's next level does**, and no honey.
- **One for every three levels raised of the Lodge**, those under way counted. Free levels don't count, so none is lost when a session ends.
- **One a cell**, on any held cell but the Heart. It may be taken down in tending, at once and for nothing, and another put in its place.
- **It goes with its cell**, and at the swarm.

| Work | Does | Offered |
|---|---|---|
| **Granary** | Eight more workers have a place here, and those crowding do half, not a quarter | everywhere |
| **Gatehouse** | Twice as many soldiers have a place at each of its edges, and those crowding do half, not a quarter | everywhere |
| **Onager** *(#601)* | Soldiers here strike the shell's cells two away too | everywhere |
| **Trench** | Chandlers lay wax here twice as fast | where the shell sends raids |
| **Spire** | Melissae reach a cell deeper from it | where magic is met |
| **Obelisk** *(#601)* | Magic is half again as strong on the shell's cells within two of it; two don't stack | where magic is met |

The half for those crowding is there so that a Granary and a Gatehouse count late in a shell, when eight places are nothing to two thousand workers (ADR 0034: nothing tops out).

## Honey

*Played.*

- Workers fill the places of the richest cells first. The rest crowd the seven richest, in proportion to what each gives.
- Honey buys building levels, and wax as it is laid. Nothing else.
- **Shown as a whole**: one bar with what is kept, what goes to wax, and what the ground held would make with every place taken. Deposits are listed one row a yield, each row with the comb that gains most next; `Each` opens every deposit.

## The two arms

*Played* (ADR 0035).

- **A cell of hers has one hold.** Strike and magic both wear it down; it heals 0.25% of the full hold a second.
- **Ratings.** Each cell turns away a percentage of strike and a percentage of magic. The pairs come in named classes:

| Class | Turns strike | Turns magic |
|---|---|---|
| Plain | 0% | 0% |
| Stone | 0% | 90% |
| Veiled | 90% | 0% |
| Bulwark | 25% | 97% |
| Shrouded | 97% | 25% |
| Guarded | 50% | 50% |

- **Her heart is Guarded** from Gamaliel on. Propylaia and Lilith are all Plain, since the Shrine comes with Gamaliel. From then on each formation has regions that lean hard one way, drawn with it, so that the road to her heart asks for both arms.
- **The name and the grain say who to send** *(#516)*. Stone is a wall, for soldiers to break; Veiled a mist, for melissae to lift; Bulwark mostly soldiers', Shrouded mostly melissae's. Until #516 each pair's names stood the other way round, on the same ratings.
- **Soldiers** strike across the front's edges, at the level of the held cell each stands on.
- **Melissae** work on any cell of the shell's within two of the hive's ground, over gaps too *(#621)*. A cell worn to nothing that the hive does not yet touch stays open, and is taken as soon as it does.
- **Where they go.** Both follow the aim. Each arm fills the places of the first cells in the aim's order that it beats, melissae counting the strike already there; what is left goes to the first cell the two can beat together.
- **The aim** is `Wide`, `Toward deposits`, `Toward her heart` or the beeline (spec 04, **The beeline**), as now.
- **A map click never spends or places anything.** It selects.

## Pollen and research

- **Pollen** is the hive's second resource, and lies only on her ground. **Pollen cells** are part of her layout, seen from the first tending: about one cell in seven, richer with depth, richest in ground off the road to her heart. *Played.*
- **Scouts** bring pollen from her pollen cells within two of the hive's ground, without end while the cell is hers. Taking one wins a lump, and the cell goes on giving a third *(the author, 2027-01-01; nothing until then)*.
- **Research** *(the author, 2027-01-01; [ADR 0045](../adr/0045-abilities-are-researched.md))*: scouts study what the player queues, and use pollen as they do. What is studied is an ability, or a building's own boost, which has no end. What the build settled is under **Made exact: research** (#716).
- Pollen is cleared by the swarm, and research with it. What the build settled is under **Made exact: pollen** (#485).
- **Abilities.** At levels 5, 10 and 15, then every tenth level after (25, 35 and so on), a building offers two abilities and the scouts study one, for this hive. The level counts as raised, without free levels. It is never swapped. An offer waits until it is studied; nothing is lost by raising the building further. *Agreed by the author, not played in this form: he played level 5 alone, with a swap.*
- **The pair at a level is always the same**, so a player can plan for it. *Agreed.*
- **Prices** *(the author, 2027-01-01; 10 a choice at level 5 until then)*: a hive's first ability uses 10 pollen, and each it studies after, whichever building's, × 6 the last: 10, 60, 360, 2 160 (× 3 for its first day, before research). What the later generations ask is #487's to settle.
- **Both of the first pair.** A planet's own shell, once beaten, lets that planet's building take both abilities of its level 5 offer, the second once the building is raised to level 25 *(the author, 2027-01-01)*, in every later hive: Gamaliel ☽, Samael ☿, A'arab Zaraq ♀, Thagirion ☉, Golachab ♂, Gha'agsheblah ♃, Satariel ♄.

### Level 5

*Played, but for the Dance floor's, which nobody chose and which moved no scripted player; both of its are made stronger here (proposed).*

| Building | One | Or |
|---|---|---|
| Heart | **Rich ground**: deposits give half as much again | **Open meadow**: every cell that is no deposit gives three times the honey |
| Nursery | **Brood song**: bees hatch a third again as fast | **Quick studies**: every building has room for a third more bees, and only a quarter of the hive must stay workers |
| Lodge | **Foundations**: each level of the Heart's cell strengthens every caste by 1.5% more | **Scaffolding**: a cell the hive takes starts as high as the best of the hive's beside it |
| Armoury | **Spearhead**: soldiers strike twice as hard at the first cell of their aim | **Rams**: strike ratings count half |
| Chandlery | **Thick wax**: cells hold twice the wax, and a husk takes a quarter less | **Burning wax**: a husk that dies on wax burns an eighth off the hold of every cell of hers beside it |
| Shrine | **Choir**: melissae past the first eight at a cell do half the work, not a quarter | **Unveiling**: where melissae work, strike ratings count for nothing |
| Dance floor | **Full baskets**: a scout brings three times the pollen, and a pollen cell taken pays three times its lump | **Waggle dance**: soldiers and melissae work twice as hard on a cell where scouts are |

### Level 10

*Proposed; the author has read these and level 15's and likes them. Not played. The first pair makes a lever stronger; this one changes how it works.*

| Building | One | Or |
|---|---|---|
| Heart | **Clover**: cells beside a held deposit give twice the honey | **Light combs**: a comb's level asks a third fewer bees |
| Nursery | **Settlers**: a cell the hive takes hatches a minute's bees at once | **Fosterlings**: half the bees a comb asks hatch again, over the ten minutes after a session begins |
| Lodge | **Deep footings**: a lost cell keeps all its levels | **Buttress**: each cell counts half the levels it lacks against the best of the hive's beside it |
| Armoury | **Long reach**: soldiers strike cells two away, as melissae do | **Breach**: when a cell falls, her cells beside it lose a fifth of their hold |
| Chandlery | **Shared wax**: a husk takes its wax from the cells beside the one it strikes as well, evenly | **Lure**: her husks strike the cell of the front with the most wax |
| Shrine | **Dirge**: cells melissae work on heal half as fast | **Echo**: magic left over when a cell opens passes to her cells beside it |
| Dance floor | **Far flowers**: scouts reach four deep, not two | *(**Sown ground** was: a pollen cell held goes on giving a third. Every hive has that now, so #487 needs another here.)* |

### Level 15

*Proposed, as level 10's.*

| Building | One | Or |
|---|---|---|
| Heart | **Midsummer**: workers do not crowd on the richest deposit held | **Common store**: no held deposit's comb counts lower than one level below the best |
| Nursery | **Second brood**: one bee trained in four is replaced by a new worker | **Long nights**: bees hatch three times as fast in a breather |
| Lodge | **Capstone**: every building works two levels higher | **Living wax**: every held cell rises as if one more builder stood on it |
| Armoury | **No quarter**: cells soldiers strike do not heal | **One host**: soldiers do not crowd on the beeline's next cell |
| Chandlery | **Hush**: her alarm stands three lower | **Tithe**: a husk that dies on wax brings pollen |
| Shrine | **Eclipse**: magic ratings count half | **Counterpoint**: both arms work half as hard again on a cell where both are |
| Dance floor | **Contraband**: scouts bring honey too, from her deposits in reach | **Guides**: the beeline's cells heal half as fast |

**Open**: the pairs from level 25 on, designed once the first three generations have been played.

**Levels 10 and 15 wait** (#487) until Heroes have been played *(the author, 2026-12-26)*.

## Heroes

*Agreed by the author on 2026-12-26 (ADR 0039). Built (#537, #538; the fourth and fifth abilities #567). Every number is a first guess.*

A **Hero** leads a hive. It is chosen as the hive begins, and stays to its swarm.

- **A Hero has** a passive, five Hero abilities, and two slots for them. It starts with two abilities, both slots filled for nothing *(the author, 2026-12-26)*. Its **tree** sells the other three, to swap in, a third slot, and two **upgrades** for each ability, each bought by itself. An ability takes one of its upgrades at a time.
- **Renown** buys the tree, and nothing else does *(the author, 2026-12-27; it was royal jelly)*. Each Hero has its own. A shell banished gives it to the Hero that led the hive, once a shell for each Hero, and more further up the ladder: 1 on Propylaia, 2 on Lilith and Gamaliel, 3 on Samael and A'arab Zaraq, and so on by 1 every second shell. So a tree opens over several shells, and royal jelly is left for the Queen powers.
- **It costs** 3 for the third ability, 4 for the fourth and 5 for the fifth, whichever they are, 2 for each upgrade and 4 for the third slot: 36 for a Hero in full, which one that leads every hive has at the tenth shell past the gate. Using an ability costs none.
- **An ability is set off in tending only**, and acts from the next session's first second. Its time is the hive's own, so what is left of it runs on in a breather.
- **Every use costs a cooldown**, which runs down in focus time alone: a breather doesn't count, nor does away time not credited. First guess: 50 minutes of focus for one aimed at a cell, 100 for any other, and for an aimed one that acts for 50 minutes: Keystone, and Sanctuary with its longer upgrade *(the author, 2026-12-27)*.
- **Each Hero has a relic**, and joins as it is met in the story *([ADR 0043](../adr/0043-each-hero-is-met-in-the-story.md); until 2026-12-29 the player took one relic of three as the Gate fell)*: the Warrior once Propylaia's gate opens, then the Architect and the Matriarch, each with the first reliquary taken on a shell after or as that shell is banished, whichever is first. With no other to lead, the one met leads this hive and the next. A card then says what it always gives and the two abilities it begins with (`Joined.tsx`). What its tree sells is on its own page.
- **Drawn by its relic's emblem**, which leads everywhere. A minimal portrait may stand beside it, on the Hero's own page and, since #579, on the Tree, never on the map. A hive's own cell shows it too (#609).

### The Warrior · the Broken Sting

> I was the last guard standing when the old hive fell. I pulled the sting from the gate and walked out with it. I have defended nothing since.

Passive: each cell taken cuts five minutes off its cooldowns.

| Ability | Does | Upgrade | Or |
|---|---|---|---|
| **War cry** | All strike doubled for 10 minutes | 20 minutes | Tripled, for 5 |
| **Quarry** | One cell of the shell's takes double for 25 minutes | It doesn't heal | It moves on when it falls |
| **Charge** | Soldiers crowding strike in full for 10 minutes | 20 minutes | Melissae too |
| **Breach** | One cell of the shell's turns nothing away for 25 minutes | The cells beside it turn a fifth less | It moves on when it falls: each cell after turns a fifth less |
| **Riposte** | For 15 minutes, each husk that dies on wax costs the front a minute of strike | 25 minutes | Each also cuts a minute off every cooldown |

### The Architect · the First Cell

> The old queen asked me for a hive, and I drew her a city. She laughed. So I left at night with the plans, and everyone who had read them came too.

Passive: the hive may have two Works more than the Lodge allows *(#596; it was: Works are built twice as fast)*.

| Ability | Does | Upgrade | Or |
|---|---|---|---|
| **Sanctuary** | Nothing can harm one held cell for 25 minutes | The cells beside it too | 50 minutes |
| **Moving day** *(#601)* | For 25 minutes, the Works at the front move up as cells beside them are taken | 50 minutes | Each leaves one like it behind, which the Lodge doesn't count |
| **Keystone** | One Work does double for 50 minutes | Two Works | It does triple |
| **Footings** | For 25 minutes, a cell taken starts at the level of the best beside it | With two walls | With a free Work |
| **Buttress** | Wax goes on twice as fast for 25 minutes | It costs no honey | Every cell holds one more wall |

### The Matriarch · the Cradle

> I never raised a sting. I raised nine hundred daughters through a winter that should have killed them. Any one of them would fly into the dark if I asked.

Passive: each hive begins with half as many bees again.

| Ability | Does | Upgrade | Or |
|---|---|---|---|
| **High summer** | Bees hatch four times as fast for 10 minutes | 20 minutes | Training is as much faster |
| **Call to arms** | A quarter of the workers crowding the honey strike at the front for 10 minutes | 20 minutes | They lay wax |
| **Stillness** | The shell sends no surge for 15 minutes | 25 minutes | Its cells don't heal either |
| **Honeyflow** | Workers crowding the honey work in full for 10 minutes | 20 minutes | Deposits give double |
| **Lullaby** | One demon sleeps for 25 minutes | Every demon of its kind | Its cell doesn't heal either |

**Later**: an **Oracle** from Gamaliel (ratings weakened, all magic stronger) and a **Smuggler** from Samael (scouts and pollen).

**Words.** The Warrior's ability was drafted as Mark, which is what the player does to the next shell, so it is Quarry. "Ability" alone is a building's; a Hero's is a Hero ability.

## Push back

*Played. It replaces ADR 0023's one husk at the weakest cell; its alarm, its husks and the wax stand.*

- **Alarm** rises a step for each cell the hive has come nearer her heart than it began, and falls when she takes that ground back. It moves with ground, never with the clock.
- **Raids.** Her heart sends husks in raids, larger as her alarm rises, and on most shells sooner: one husk, and more by the step, as each shell's table says. Each strikes a different cell of the front, the least wax first, then the nearest her heart, so no more come than there are cells to strike.
- **Wax.** Chandlers lay wax on the front's cells, those with the fewest walls first, and finish a wall begun before the next is *(#503: going by the least wax they flew between cells every second)*. Every cell holds three **walls**: a wall is the wax one husk takes at her alarm now, so walls thin as she is roused. Wax costs honey as it is laid, dearer with her alarm; with no honey, none is laid.
- **A husk that finds a wall** takes it and dies. **One that does not** takes the cell: hers again at half its full hold, its wax gone, and half its levels lost, rounded down.
- **A cell just taken** starts with one wall.
- **The Heart and the cells beside it are never struck**, so an attempt can always begin again from them.
- **Propylaia sends no raids**, so ♄ waits for Lilith.

Scaffolds, walls to keep, wax processing, and walls a chandlery adds go.

### Demons

As spec 02 has them (sites, waking, stacking, all ended by taking their cell), with the effects that changed. Each has a class of its own, hard one way, from Gamaliel on *(the classes set by #483)*.

| Demon | Class | Now |
|---|---|---|
| Malphas | Veiled | unchanged |
| Bael | Shrouded | only the first soldier at each edge into it strikes in full. *Played* |
| Buer | Bulwark | unchanged |
| Vepar | Shrouded | sends a husk of its own with every raid, at the front cell nearest to it. *Played* |
| Amdusias | Shrouded | while it stands within three of the hive's ground, her alarm is two higher. *Played* |
| Valefor | Bulwark | unchanged |
| Focalor | Shrouded | the hive's cells within two of it count half their levels. *Proposed* (warmth is gone) |
| Halphas | Bulwark | unchanged |
| Raum | Bulwark | the building the hive has raised highest works three levels lower, never below one *(#520; the one nearest to it until then)* |
| Vinea | Bulwark | the hive's cells within two of it hold one wall fewer. *Proposed*, the same rule on the new wall |

## What lasts

- **Practice.** A planet's level is free levels on its building. Hours logged before a planet's building is first met count, and wait. Once met, a planet stays open in every later hive.
- **Royal jelly** buys **Queen powers**: seven, one a lever, each level multiplying that lever by 3. A level costs 5 jelly, × 1.6 for each it has, rounded: 5, 8, 13, 20, 33. Each is offered from the shell its building is first met on. A power is named for its building in copy: `Nursery · hatching ×9`. Facing a shell just beaten again should take about a third of the time (played: 0.42 on Samael, about a third on Gamaliel). *Played.*
- **One more Queen power is no lever's**: **Starting honey** *(the author, 2027-01-01)*. Each level multiplies the honey every later hive begins with by 10, at the prices of the rest. It is on offer from the first.
- **Fecund, Viaticum, Quickening and Temenos are gone** (#474, #480). What a hive starts with is its shell's, but for the honey, and **a swarm raises each building with work there to level 1 as it lands** *(the author, 2026-12-26)*: the hive may arrive mid-session, and did nothing until the next tending. A new game starts with none.
- **Virtues.** Lilith keeps **Regnum** (spec 06). Every other sphere's virtue is both of the first pair, above. The ranks and the other eight go. What Choronzon, Ghagiel and Thaumiel give is *open*.
- **A vow** is taken only on a shell already beaten: one, in six rising levels a shell, each met in order and each paying once, half the first bounty of the shell it then holds as (#623, **One vow** below; until then there were three, each with levels). A retake with none pays little.
- **Kept as they are**: the bounty, reliquaries, completion, the Tree, achievements. Votum now multiplies the wax each chandler lays.
- **Parked** (`parked.md`): the paths, Aeons, ambrosia, arcana, instincts. The numbered shells wait with the Aeons.
- **Cut**: talismans and their points, blessings, options, the kit, champions, harrying.

**Mark.** The act of choosing the next shell was called Scout; that is a bee now. The player **marks** a shell, and the hive swarms to the marked shell. Nothing else about it changes.

## The panel

- **Everything raised or bought is a row in the panel**, with its price and what it gains. The map is for the aim and the beeline.
- **Each building has one row**, and raising it is what the row is for *(#500, from the author's play of Propylaia)*: its level (`12 + 3`), what its caste makes in all, its caste (how many, of what room), and, on the largest button in the panel, the next level's price, which leads *(#503)*, and what it gains; and how its research stands.
- **What is seldom set is one step off**: the exact number wanted, behind `All`, and the builders' priority. They open under the row by the caste's count, and one that has been set shows on the row (`25 wanted`, `to the front`).
- **The training queue is one line under the bar of all the castes** *(#521)*: the next bees, first at the left, each a block in its caste's fill, those of one caste in a row together with their number. A button for each caste whose building is raised adds one at the end, and pressing a block takes one out. It plays itself out in a session, in sight.
- **Research has a screen of its own** *(#716)*, opened at the Buildings' head, from a building's symbol, or by key: each building's two abilities and its boost, each a name and one line, side by side. A level that brings something to study says so.
- **The session planner shows the planet** *(built by #477; its seven lines approved by the author on 2026-12-25)*: its building and free levels, what the session strengthens, the way to the next free level, and one line of its mythology with the practices it suits. This is an exception to `philosophy.md`, Words 6.
- **Each shell brings one new thing**, explained in a line or two when first met: Propylaia ☉ ♀ ♃ ♂, Lilith ♄ and raids, Gamaliel ☽, magic and classes, Samael ☿, pollen and abilities.
- **On the map**: a cell's class must be readable without selecting it, and so must pollen. The author could not tell the prototype's first marks for these apart. The marks are `DESIGN.md`'s, drawn by the ticket that brings each.

## Each second

In this order, all from the state the second began with:

1. Workers make honey; bees hatch; buildings train.
2. Builders raise cells. Scouts bring pollen, and study with it.
3. Chandlers lay wax, as far as the honey covers it.
4. Her cells heal and lose what strike and magic take off; a cell at nothing beside the hive's ground is taken.
5. Her raid comes due, husks fly, and those that arrive strike.

## Starting numbers

From round 3 of the prototype. All of the hive's are one set for every shell. *Played* on Samael.

| What | Value |
|---|---|
| Honey a worker makes | 0.1/s × yield × comb × cell |
| Hatching | 0.003/s, and 0.00012/s a nurse |
| Work a builder does | 1/s; a cell's first level asks 300, × 1.55 a level |
| Strike of a soldier, magic of a melissa | 1/s and 0.9/s |
| Wax a chandler lays | 0.25/s; 1.5 honey a wax, × 1.12 a step of alarm *(set by #479; the prototype's were 0.12 and 2)* |
| A building's level: price | 120 honey, × 3.5 a level |
| A building's level: room | 5, × 1.36 a level |
| A building's level: training | one bee in 20 s, ÷ 1.2 a level |
| A building's level: each bee's work | × 1.08 (the Heart's × 1.155, the Dance floor's × 1.05) |
| Crowding | a quarter |
| Cell's level | × 1.16 there; the Heart's, × 1.07 to every caste's work (× 1.16 to the melissae's, × 1.01 to the scouts') |
| Pollen a scout brings | 0.0003/s × what the cell holds (3, × 1.08 a depth) |
| Yields | ×8 on 5% of cells, ×4 on 13% |

| Samael's | Value |
|---|---|
| Start | 20 bees, 900 honey, every cell within two of the Heart and three more |
| Hold | 5,000, × 1.38 a depth; her heart × 2.5 |
| Raids | every 240 s, × 0.98 a step; one husk more each two steps |
| A husk takes | 70 wax, × 1.55 a step |
| First bounty | 130 jelly |

| Lilith's *(set by #480, for the author to judge by play, #481)* | Value |
|---|---|
| Start | 36 bees, 540 honey |
| Hold | 4,000, × 1.27 a depth; its heart × 1.25 *(#622)* |
| Raids | every 90 s at every alarm; two husks more each step |
| A husk takes | 50 wax, × 1.25 a step *(#490)* |
| First bounty | 30 jelly |

| Samael's in the app *(for the author to judge by play)* | Value |
|---|---|
| Start | 36 bees, 900 honey |
| Hold | 20,000, × 2.9 a depth; its heart × 2.5 *(#622)* |
| Surges | every 180 s, × 0.98 a step; one husk more each step |
| A husk takes | 6,000 wax, × 1.35 a step *(#622)* |
| First bounty | 120 jelly |

| Every shell's *(set by #480)* | Value |
|---|---|
| First bounty | 30 jelly on Lilith, × 2 a place: Propylaia 15, Gamaliel 60, Samael 120 |
| A later defeat, no vow | the first × 0.25 for each defeat before |
| A Queen power's level | 5 jelly, × 1.6 a level; the lever × 3, or a new hive's honey × 10 |
| An ability | 10 pollen, × 6 for each the hive has; the second of a pair from level 25 |
| A building's boost | its caste's work × 1.05, without end; 10 000 pollen, × 10 each time |
| Studying | a scout uses 12 times what it would bring from a cell that holds 1 |
| A pollen cell held | gives a third |
| The vow at level k | holds as the shell k places up; 2 more demons at I and again at IV, unrest 4 steps higher at II, recovery × 1.5 at III, all demons awake at IV, no wax on ground taken at V, demons back after 300 s at VI. Pays 0.5 × the first bounty k places up, once (#623) |

| Gamaliel's *(set by #483, for the author to judge by play)* | Value |
|---|---|
| Start | 36 bees, 780 honey |
| Hold | 4,500, × 1.52 a depth; its heart × 1.5 *(#622)* |
| Raids | every 120 s at every alarm; one husk more each step |
| A husk takes | 200 wax, × 1.3 a step *(#490)* |
| First bounty | 60 jelly |

Past Gamaliel a shell's raids are derived until they are set by play (`derivedRaids` in `shells.ts`), from the raids #479 gave Lilith (`TUNING.raids`: every 360 s, × 0.92 a step; one husk more each two steps; 40 wax, × 1.15 a step): at her own heart as large, and each husk taking as much, as those would at Lilith's, × 1.2 further apart for each place on the ladder. The prototype's Samael, first of the tables above, is not in the code: its hold fell in about an hour there.

- **Gamaliel was played on an earlier set of the hive's numbers** (round 2: hold 700, × 1.3 a depth; a husk × 1.29 a step; one husk more each three steps; first bounty 60). Hers are set again on the numbers above by #483, to fall at about 3:00 on a first attempt, losing three to eight cells.
- **Propylaia is played, and Lilith not yet.** Propylaia's numbers are #477's (spec 02, **Propylaia as played**): the author took her in 62:49 of play on 2026-12-25 and kept them. Lilith's are #480's, a start for the author to play from (ADR 0019, as amended). Her target stands: about 3:10, within 2:45 to 3:30, in sessions of 25 minutes, losing three to eight cells.

## The plain player

*Proposed.* The pace runner's player, each a rule a person follows without searching:

- `All` of every caste, and nothing in the training queue. Aim wide, and the beeline to a waking demon as spec 04 has it. Builders to the Heart, as a new game has them.
- Buys the cheapest building level until none is affordable; of those at one price, the Armoury first, then the Shrine, then the Chandlery. Raises a comb when it gains honey now.
- Queues the first ability of each pair as soon as it is offered, the second too where both may be had, and then every building's boost. The Armoury's, the Shrine's and the Chandlery's go first.
- Spends jelly on the cheapest Queen power, in the order ♀, ☉, ☽, ♂, ♃, ♄, ☿. It never buys Starting honey, so a shell's numbers are right for a hive without it.

**Where the wall is.** `docs/design/progression-map.md`'s hours stand for every shell past Samael until the author has played it in the app. #490 derived the numbers through Gha'agsheblah and pinned them, by ADR 0005's method: the shells move, not the hive. Choronzon and the shells past it hold stand-ins, and fall early, until each has a design.

**Known, and not solved**: the ground does not yet steer what is raised. Works are the first answer to it (2026-12-26); judge them when played. A level costs 3.5 times the last, so keeping buildings close together is nearly always right, and Queen powers count for more than her classes. The later generations of abilities are where a build should come to differ. Judge it again when they have been played.

## Saves

*Agreed by the author.* The migration that lands with the first ticket to replace the hive:

- **Kept**: credited time, planet time, habits, intentions, focus history, settings, shells beaten and under which vows, completions, reliquaries taken, and the achievements they give.
- **Royal jelly**: all that was spent on Queen powers is refunded beside what is in hand. If the shells beaten would have paid more at the bounties now, it is made up to that *(proposed)*.
- **The hive starts afresh** on the shell it was attacking, with no vow bound: honey, ground, bees, buildings, strength, combs, propolis and talismans go.
- **Dropped without return**: the kit, picked blessings.

## What is built

### #474: what this file cuts, taken out

Talismans and their points, blessings, options, the paths, every virtue but Regnum, Somnium's picks, the kit, Temenos, the Nectary, champions and harrying. The paths are plain lines on the Tree. Save version 36 drops their fields and pays back the 20 jelly Temenos cost.

### #475: the levers, their castes and buildings

**The shape**, **Bees** and **Buildings** for the Heart, Nursery, Lodge and Armoury, with their panel rows and **Saves**' fresh hive. `levers.ts` (what a building's levels give, for any lever), `training.ts` (training, wants, the queue), `buildings.ts` (raising and moving), `lever-readout.ts` (what a row says), `src/ui/Buildings.tsx`, `src/save/lever-migration.ts`.

- **One table**: `TUNING.levers`, with a row a planet in `planets` (its building, its caste, what one bee does, and what a level of the building and of the cell under it multiply that by). ☿ is null until #485 (♄ was until #479, ☽ until #482), and the panel shows no row for a lever that isn't built. Building, caste and prices are data; a new lever needs its row there and what its caste does in `play`.
- **State**: `buildings`, a level and a cell a kind; `hive.trained` and `hive.training`; `orders.wants` and `orders.queue`. Workers are never stored: they are the bees not trained.
- **Actions**, all in tending: `raise {building}`, `moveBuilding {building, to}`, `setWant {caste, want}`, `setQueue {queue}`.

What the build settled:

- **The queue is strict.** Only the first caste in it still short is trained. A building further down stands idle meanwhile and keeps the bee it was training.
- **Sharing evenly** goes by proportion: of the castes that may be trained, the one with the least of what is wanted of it, ties nurses, builders, soldiers. All their buildings train side by side.
- **Where the share of two in five** would be broken, a bee that is ready waits for a free worker.
- **Moving and stopping.** A building on ground she took may be raised, and stays stopped until its cell is retaken or it is moved. Its caste is kept and is not counted by the queue as short.
- **A free level acts from the second practice earns it**, in the middle of a session too. The half again acts only through a focus session given to the planet, not in the breather after it, and not on time the honesty report credits later. In that session the row reads `12 + 4.5`.
- **The Heart** has no `room`: its workers have the ground's places. It starts at level 0, and its workers work at the plain rate until it is raised.
- **The gain a row promises** is read by raising a copy of the hive and measuring what its next second makes (`levers.test.ts` tests each lever against `play`). Since #477 it is read with the bees the next level would come to have, named in the row (`with 6`), so a first level no longer reads `0 → 0`.
- **On the map** a level is a long bar for each five and a short one for each over; a stopped building is drawn faint. A plain click still only selects: a building moves by drag or by `Move` on its card.
- **Save version 37** begins the hive afresh as **Saves** has it, from the same seed, with Regnum's cells and what the Queen powers held give. Vows bound to the attempt go; those chosen for the next stay. The aim and the walls kept are kept. The plate of an attempt begun again is shown once. Queen powers and jelly are untouched until their own ticket.

### #476: cells without end, places and crowding, and a map for any hive

**Cells**, and **Bees**' places and crowding, for workers, builders and soldiers; combs at this file's numbers; Focalor's new effect; warmth gone from the engine, the map and the words. `cell-levels.ts` (what a level gives, and the work toward the next), `builders.ts` (the priority and where builders work), `places.ts` (places and crowding), `strike.ts` (who fills an edge and who crowds it), `src/ui/stacks.ts` and `mapArt.tsx` (bees and levels drawn), `src/save/cells-migration.ts`.

- **`TUNING`**: `cells` (`gives` 1.16, `work` 300, `dearer` 1.55, `kept` 0.5), `builders` (`cells` 6, `ahead` 4), `places` (workers 4, builders 2, soldiers 4), `crowd` (`does` 0.25, `richest` 7), `comb` (`asks` 5, `dearer` 2.6, `honey` 1.3), `demons.focalor` 0.5.
- **Action**: `setPriority {priority}`, in tending.

What the build settled:

- **The Heart's cell has a level too**, and `Under the buildings` counts it. Work past a level's end carries into the next.
- **A cell under a building** gives both: 7% a level to the building's bees wherever they work, and 16% to what happens on the cell itself, as soldiers striking from it do.
- **A lost cell keeps half its levels, rounded down**, from the moment she takes it. The work toward its next level goes.
- **Builders.** Of cells as low as each other, the one with the most work done comes first, so a cell begun is finished; then the nearest the Heart. Two are in full on each of the six in that order, and the rest crowd all six evenly.
- **Workers** crowd the seven richest cells in the share of what each is worth, so more of them stand on a ×8.
- **Soldiers.** The places are filled first, cell by cell in the aim's order. All who are left over crowd one cell: the first in that order they can beat together with those already there. They wait at the Heart only where there is none.
- **Focalor** halves the levels exactly: a level of 5 counts 2.5.
- **A comb's level** asks 5, 13, 34, 88 workers, rounded.
- **The priority's row** stands in the builders' settings (#500; under the Builders' own row before), three words, the one set filled. Pointing at one rings the cells it would have them raise.
- **The workers' row** reads `6 / 8`, and past the places `37` beside a full bar, with `8 places` after it.
- **A cell's level on the map** is counted like change at its foot: a dot, a pill for five, a hexagon for ten, a ringed one for fifty, then the level being built as a ring that fills. The honey is one honey on every cell, and three numbers are written where four were.
- **A count of bees** goes on up in fives and tens without end, a bead on the ring for each nought past a hundred, and draws five sizes at most: never more than 14 marks for a caste at a post, whatever the count.
- **A second's work** is bounded by the cells: training hands out its bees at once, and a level's work is solved, not stepped. 25 minutes of a billion bees play within a small factor of 25 minutes of a thousand (`large-hive.test.ts`).
- **Save version 38**: the hive plays on where it stood. Cells keep their levels and the share of the next that was built, combs keep theirs, and the priority starts at `Deposits`.

### #477: the panel's honey, the planner's planet, and Propylaia's numbers

**Honey**'s bar and rows, **The panel** but for the offers, **The plain player**'s comb rule, and her shell's numbers. `src/engine/honey-readout.ts` (the honey whole, and each deposit's comb), `src/ui/HoneyGroup.tsx`, `PlannedPlanet.tsx`, `planetLines.ts`, `Rising.tsx`, `figures.ts`; `src/pace/cycle.ts`.

- **`TUNING.played.propylaia`**: `holds` (`base` 990, `growth` 1.055, `heart` 1.5, `malphas` 3) and `start` (36 bees, 540 honey). `start` and `holds.malphas` are optional: a shell without them begins with the shared 12 and 160, and holds the shared ×1.5 at a Malphas.

What the build settled:

- **The panel's order** is Bees, Honey, Buildings, Front *(the Hero, Bees, Honey, Buildings since #583)*.
- **The honey bar** ends at what the ground held would make with every place taken. Beside its name it says how many workers the ground still has room for, `room for 46 workers`, or how many crowd it; pointed at, it rings the cells with room *(#512: it read `46 places free`, which the author took for ground to win)*. That whole is written as `ground full`. Where workers crowd past it the bar is full, with a tick at the places' part. To wax is the honey the next second's laying takes (#479). It shows only on a shell that sends raids.
- **A deposit's row** stands for each yield the shell's ground has, held or not, so none comes or goes in an attempt. Its button raises the comb that gains the most honey at once, for the workers it shows; with too few workers for any it shows the one that asks fewest. Both gains are written: at once (on the button, #500), which may be less than nothing while the hive cannot fill its places, and with every place taken.
- **Combs are raised only from the panel.** The Inspector says a comb's level and has no button for it.
- **A building's gain** counts the bees the next level would come to have: those wanted, that it has room for, that the workers to spare can become. The button says what is gained, `+1.65/s`, and the caste's settings the whole of it, `strike 7.05/s with 6 soldiers, room +3` (#500). An armoury whose front would still hold says so.
- **A number that rises** by the player's doing is written up into its place once. In a session none is marked.
- **The planner's planet** is the one chosen (spec 10, part 1), ☉ like any other: a session given to it counts the Heart's free levels half again. ☽ and ☿ say that their building comes on a later shell, and how many free levels wait; so does ♄ on Propylaia.
- **The plain player** buys first, then raises combs one after another while one gains honey now.

### #479: her raids, and chandlers' wax

**Push back** but for its new demons, ♄'s row, and Lilith's numbers to play from. `husks.ts` (raids, walls, laying), `walls.ts` (what the panel and the map read), `Front.tsx`'s Alarm row, `src/save/wax-migration.ts`. Scaffolds, walls to keep and workers' laying are gone.

- **`TUNING`**: `levers.planets.Saturn` (0.25 wax a second, × 1.08 a level, × 1.07 a level of the cell under it), `raids`, `wax` (`walls` 3, `taken` 1, `honey` 1.5, `dearer` 1.12, `all` 2), `places.chandlers` 3, `ladder.raids`, `played.lilith.start`.
- **State**: `wax`, an amount a cell; `husks`, those flying and the clock to the next raid; `chandlers` among the trained castes and the orders.

What the build settled:

- **The Chandlery is offered only on a shell that sends raids.** Propylaia's panel has no row for it, and it can't be raised there.
- **A husk strikes only the cell it flew at.** If that cell has changed hands or left the front by then, it strikes nothing and is not counted. A raid that finds no cell to strike is not sent, and her clock starts again.
- **The cells beside the Heart hold no wax**, since nothing strikes them.
- **Chandlers work in the order her raids strike**, three to a cell; the rest crowd the cells still short, evenly. With less honey than the wax costs, each cell gets the same share of its own.
- **`All` of the chandlers is two for each cell her raids may strike**, not all their room. The castes share by what is wanted of each, so a Chandlery with many free levels took nearly every bee trained, for walls that already stood, and the front stopped. A number set by hand still goes up to the room. The row says `all is 6 now` where that is fewer.
- **Walls thin with alarm, and wax stays**: wax past three walls is kept when alarm falls.
- **What the wax takes** is written in the honey bar and in the Chandlery's row, as `takes 2.4 honey/s`, from the same second `play` steps. The bar may read less than nothing kept, where the wax takes honey saved.
- **On the map**: a cell's walls are bars on it, the part laid shown; a bite marks every cell the next raid strikes, outlined where the cell stands and filled where it falls; the husks of a raid fly at once.
- **The return report** says `Lost to her husks` with the number and the cells, in ink.
- **Vinea** takes one wall from the cells within two of her. **Vigil** raises alarm three steps a level. **Votum** multiplies the wax each chandler lays. **Regnum**'s cells begin as cells just taken.
- **Save version 39**: the hive plays on where it stood. Each wall a cell had is a wall now, a part-filled one as much of its own; husks in flight fly on; there is no Chandlery yet, and all the chandlers are wanted. Scaffolds and the walls to keep go.

### #497: the planets on the buildings and castes

Drawing only: no rule, number or save changed. `Sign` in `src/ui/mapArt.tsx`, `KindMark`, `MixBar.tsx`, `InspectorCard.tsx`, the caste table in `mark-rows.css`.

- **A building's mark is its planet's symbol**: ♀ ♃ ♂ ♄ ☽, and the Heart's ring and dot is ☉. One drawing for the map, the panel, the Inspector's plate and the Grimoire, in ink. Level bars stay under it, and a stopped building is the symbol whole and faint, in the panel and the Inspector too.
- **A caste wears its planet's hue** in the panel and on the strip; workers keep honey. The bar of all the castes carries the planet's symbol with each count. On the map a hue still means a side, and shape tells caste.
- **Jupiter's blue is lighter and Saturn's indigo a little redder** than the Almanac first drew them, and Mars's crimson a shade lighter: side by side in one bar the first two were not told apart. The Almanac draws the same three.
- **To add ☽ or ☿**: a row in `SIGNS` (`mapArt.tsx`), in `MIX` (`MixBar.tsx`) and in the caste table (`mark-rows.css`). ☽ must be told from Vepar's crescent.

### #482: magic, the Shrine, and her classes of ground

**The two arms**, ☽'s row, places for melissae, Gamaliel's regions and numbers to play from. `classes.ts` (ratings, what gets through), `formation.ts` and `formations.ts` (the regions drawn with each formation), `strike.ts` (where both arms go), `play.ts`, `src/ui/classArt.tsx`, `src/save/magic-migration.ts`.

- **`TUNING`**: `levers.planets.Moon` (0.9 magic a second, × 1.08 a level, × 1.16 a level of the cell under it), `classes`, `magic` (`deep` 2, `all` 2), `places.melissae` 8, `played.gamaliel`.
- **State**: `melissae` among the trained castes and the orders. A cell worn open is a cell of hers at a hold of 0. Classes and ratings are the layout's, never stored.

What the build settled:

- **The Shrine is offered on Gamaliel and every shell after her.** Propylaia and Lilith have no row for it, also when they are taken again later, since nothing there turns strike. Practice of ☽ logged before counts, and stands on the Shrine as free levels once it is raised.
- **One order for both arms.** The aim ranks her cells by what the soldiers' and the melissae's places would wear together, past her ratings. Soldiers take the front's cells in it, each they beat alone. Melissae take the front's in it, then the deeper ones, each they beat with the strike already there. Under the beeline melissae work ahead along it.
- **What is left goes to one cell**: the first of the front that the soldiers and melissae left over beat together, crowding it. Where there is none, melissae go to the first deeper cell they beat, and the rest wait. So where a region bars the road, soldiers can crowd a Veiled cell at a tenth of their strike.
- **A cell worn open** heals nothing, takes no bee, and is the hive's the second it touches it. It draws no class, since nothing is left to wear.
- **`All` of the melissae is two for each cell of the front**, or a sixteenth of the hive's bees where that is more *(#514)*, not all their room, for the reason the chandlers' is: a Shrine with thirty free levels trained nearly every bee, and Gamaliel took 5:24 where a hive with no practice took 3:20. A number set by hand goes to the room.
- **Her regions on Gamaliel**: Plain by the Heart, under the inner arch and at the head of the long drip; the upper arch Veiled and the lower Stone, so either arm opens a way; then the long drip Stone across both its lanes and Shrouded before her heart (Veiled until #483), so neither arm walks it alone. **Her heart is Guarded from here on**, on every shell. The shells after her are Plain but for it until #489.
- **The marks** are `DESIGN.md`'s: a class is the grain of her ground (#516). The Grimoire's `Class` page draws all six.
- **The Inspector** writes the class and what it turns on a line of its own (`Veiled · blocks 90% of strike, none of magic`), strike and magic as what gets through, and the melissae at a cell against its places.
- **Save version 40** adds the Shrine unraised and all the melissae wanted. A hive mid-attempt on Gamaliel or past her plays on where it stood, on ground that now has classes, and may raise a Shrine in its next tending. On Gamaliel each cell keeps the share of its hold it had left, against her new holds.

Waits for a later ticket: regions for the shells after her (#489).

### #480: a Queen power a lever, vows on beaten shells, and Lilith's numbers

**What lasts** but for the virtues of the first pair, **Mark**, and Lilith's table above. `queen.ts` (the seven powers), `queen-readout.ts` (what a row says), `ladder.ts` (the bounty), `vows.ts` and `vow-taking.ts`, `src/ui/Tree.tsx`, `src/save/queen-migration.ts`, `reheld.ts`.

- **`TUNING`**: `queen` (`price` 5, `growth` 1.6, `gives` 3), `bounty` (`base` 30, `growth` 2, `repeat` 0.25), `vows` (`recovery` 1.4, `brood` 0.65, `alarm` 2), `played.lilith`.
- **State**: `queen`, a level a planet; `mark`, the shell marked (it was `scout`).
- **Actions**, in tending: `buyPower {power}`, a planet; `mark {shell}`; `takeVow {vow, level}`, now only with a beaten shell marked.

What the build settled:

- **A power is on offer once its building is met**: five from Propylaia's fall (Lilith's Chandlery among them), the Shrine's from Gamaliel, the Dance floor's when #485 builds it. All act at once, and in every hive after.
- **The Nursery's multiplies all the hatching**, the hive's own as well as the nurses'. **The Chandlery's multiplies the wax laid**, and a wax still costs what it did.
- **A row** reads what the lever makes now and with the next level, from the state: `Nursery · hatching ×1 → ×3 · now 10.8/h → 32.4`. With no building yet it says so, `waits for the Armoury`.
- **What a level pays** is in each vow's row: `pays 30 jelly`, or that it is fulfilled on her and pays nothing more. A defeat under levels all fulfilled already pays what a retake with none does.
- **A retake says what binds it.** While she stands, the vow's row reads `bound now at I`, and the shell's bounty is what her fall pays under the vows bound now, not under those taken for the next attempt.
- **Vigil is not offered on a shell that sends no raids**, since it would cost nothing there: on Propylaia its row says so.
- **Vows are taken for one attempt.** The swarm binds them and leaves none taken. If the hive swarms to a shell never beaten, they wait.
- **With no beaten shell marked**, one line says how to come to a vow, from the first fall on.
- **Lilith asks for the Armoury's power.** An armoury at its first level with none makes no headway on her: its row says her front holds.
- **Save version 41**: what was spent on Fecund, Viaticum and Quickening is refunded, and jelly made up to what the shells beaten pay now where that is more. An attempt on Lilith goes on, each cell keeping its share of her new holds. A vow already bound stays bound. The builders' priority stays as it was.

Waits for a later ticket: Samael's numbers. Seven powers make her far easier than her target until they are set.

### #503: from the author's play of Lilith

The author took Lilith on 2026-12-26 in **3:09** of focus, against a target of about 3:10, with ♀, ☉ and ♂ for the first Queen powers. The verdict: strong overall, the early part has real tension, and the end is where more agency is wanted (#506). That the Armoury's power is all but asked for stands: she is slower without it, and never a dead end. The cells lost were not in the save. **Her numbers stand.**

- **Chandlers finish a wall** (**Push back**, Wax; `husks.ts`, `byWallsIn`). Over ten session lengths the scripted player's chandlers changed place 1.4 times a minute, not 20; she fell at 3:39 on average, not 3:37, with 9 cells lost, not 8. Raids still strike the least wax first.
- **The game's first swarm is by hand** (every swarm is: #602; `pastTheGate` in `ladder.ts`). When Propylaia falls for the first time the hive stays, the Goal reads `Swarm`, and the player presses it. Her last cells taken while it waits are no completion, unless no shell is marked. Every later fall swarmed by itself, until #577.
- **A building's card counts down to its next bee**, or says why none is coming (`next-trained.ts`; spec 02, The Inspector).

### #504 and #505: the header, the Tree and the map's marks

From the author's play of Lilith, each picked from drawn options. `src/ui/Watch.tsx`, `mapArt.tsx` (`Corners`), `frontArt.tsx` (`Traces`), `mapReading.ts` (`ringsOf`).

- **The royal jelly is in the header**, after the honey and the bees, on every screen. The Swarm row no longer says it, nor does the Tree *(over the Queen powers again, which it buys: #557)*.
- **The Tree is a view of the hive screen**, not a screen of its own: `Map` and `Tree` stand at the left over the map, and the panel stays beside either.
- **The front and her alarm are read at a glance**, at the right of the same line: `Advancing · 2 falling · next 21 s` and `Alarm 9 · 4 husks in 3:29`. The panel's Alarm row keeps what each husk takes *(on this line too since #556)*.
- **A deposit fills its cell's corners**, three for ×4 and all six for ×8, on either side's ground and under a comb. The two or three small hexagons at a cell's head are gone.
- **A struck cell says how fast it falls against its whole hold**: the line round it is the hold left, and one to three rings lit (darts until #516) are the net wear, from full in 3 minutes or less, in 10 or less, or slower. The second line, its tick for her recovery and magic's dashes are gone; the Inspector still gives every number.

### #483: the demons on the new rules, and Gamaliel's numbers

**Demons** above, and Gamaliel's table. `demon-rules.ts` (which demons are awake, what each does), `husks.ts` (`flown`), `classes.ts` (`DEMON_CLASS`), `formations.ts` (her sites and regions), `inspect.ts`, `grimoireEntries.ts`, `src/save/gamaliel-migration.ts`.

- **`TUNING`**: `demons.bael` 1 (the soldiers an edge into it takes in full), `amdusias` 2 (steps) within `rouses` 3, `raum` 3; `demons.vepar` is gone, with its clock. `played.gamaliel`.
- **State**: `husks.demons` keeps a clock for a Halphas alone.

What the build settled:

- **A cell's class is her heart's, then its demon's, then its region's**, and only where magic is met: on Propylaia and Lilith a demon's cell stays Plain. Five demons turn strike and five magic. Malphas is Veiled and not Shrouded, since it holds half as much again already.
- **A Vepar's husk leaves with the raid**, from the Vepar's own cell, in focus and in a breather alike. Vepar never sleeps. If the raid already strikes the cell nearest it, or another Vepar has picked that cell, it sends none. The Alarm's row and the bite on the map count it.
- **Two Amdusias don't stack**, as no two of a kind do: her alarm is two higher while any stands within three of the hive's ground.
- **Bael at one soldier an edge is his rule on every shell**, Propylaia's and Lilith's too. It moves the plain player there by a minute or two, and neither shell's numbers were touched.
- **Focalor and Vinea** were checked against the table and already played as it has them (#476, #479).
- **Gamaliel's sites moved to suit her regions.** Her first fill is Malphas in the upper arch, a Buer deep in the lower arch and no longer beside its first Stone cells, a Vepar at the tip of the upper drip, a Buer on the long drip's last Stone cell, and a Vepar and a Bael before her heart. The list is still eighteen long.
- **The ground before her heart is Shrouded**, where it was Veiled. With Veiled a hive with no Shrine lost a quarter of an hour; with Shrouded, three quarters.
- **The Inspector says why a cell is left alone.** On a cell of her front no bee strikes, while others are at work: `passed over · every place taken wears 109.9/s` where that is no more than it recovers, or `waits · every place taken wears 433.4/s` where too few bees are left over.
- **Each demon's Grimoire page names its class**, and `Class` names those of the three any shell may hold.
- **Save version 42**: on Gamaliel each cell keeps the share of its hold it had left, each of the hive's cells keeps the walls it had (a husk takes more wax now), and a raid further off than one comes now is brought to that. A Vepar's clock is dropped, and the husks in flight fly on. An attempt off Gamaliel is not changed.

Waits for the author's play: whether her sites, the Shrouded door and her numbers stand. Samael and the shells after her keep derived numbers, far too easy now (#487, #490).

### #512: the session's line, and the ground's room

From the author's play of Gamaliel. `session-view.ts` (`sessionTicks`, `reportRun`), `src/ui/ReportRun.tsx`, `HoneyGroup.tsx`.

- **A mark on the session's line is placed by its own step**, so it stands still from the moment it drops. After a swarm in the middle of a session the line keeps the fallen shell's marks and her fall, then the new shell's; the return report's first half keeps its changes for it (`FirstHalf.changes`, absent from an older save).
- **The return report draws the line whole** under its header, and plays the session back along it in a second.
- **The Honey group says how many workers the ground has room for**, and rings the cells with room.

### #514: all the melissae, at her last ground

From the author's play of Gamaliel, who stood before her heart with 2,487 bees, melissae first in the queue, and 4 of them wanted. `training.ts` (`wantedOf`), `husks.ts` (`frontWork`), `TUNING.magic.share`. The rule is above, in **Bees** and #482. On that hive her heart falls 26 minutes on, where it stood; the plain player takes her 16 to 47 minutes sooner, by the length of its sessions.

### #516: the marks of her ground

From the author's play of Gamaliel. The marks are `DESIGN.md`'s. `demonArt.tsx`, `classArt.tsx`, `frontArt.tsx` (`Traces`, `Reliquary`), `map-classes.css`, `TUNING.classes`, `DEMON_CLASS`, `formations.ts`.

- **How fast a cell falls is three hexagons closing on its middle**, lit from the outside in, and its time left stands inside them. The darts are gone. If the rings prove too strong in play, the fallback is a sight: six hairs from the cell's sides, closing on its middle. *(Tried in #552, and the rings brought back in #558.)*
- **Stone and Veiled changed names, and so did Bulwark and Shrouded.** Brick was the ground that turned strike, and the author threw soldiers at it. Every cell keeps its ratings, so nothing plays differently. No save holds a class.
- **Ground that turns both arms is scaled**: bare for Guarded, ridged for Bulwark, eyed for Shrouded.
- **A reliquary is drawn as a deposit is**, by its corners, with a casket in the middle.
- **Each demon has a sigil**, an original drawing, about twice the size of the mark it had.

### #518: her heart

From the author's play of Gamaliel. `sigils.ts`, `ShellHeart` in `mapArt.tsx`.

- **Her sigil fills her heart**, larger and heavier than any demon's. Every shell's sigil was drawn again on the motif it had, with the demons' sharp points.
- **The ring of alarm ticks and the countdown are gone from it.** The line over the map says both, and the panel and the Inspector still do. The heart's accessible name keeps them. The map writes two numbers where it wrote three.

### #520: the buildings are the Heart's

From the author's play of Gamaliel; [ADR 0036](../adr/0036-the-buildings-are-the-hearts.md). It replaces what the entries above say of a building's cell, moving and stopping.

- **State**: a building is a level alone. `moveBuilding`, `freeCell`, `stopped` and the count of buildings lost are gone, and so are the `Move` on a card, the drag that carried a building, and the report's line.
- **A bee's next** (`next in 0:12`) was on a building's card on the map. It is the first line of the caste's settings.
- **On the map** a building shows once, as it is raised: its sign swells in the Heart, in place of the sun, and is gone.
- **Pointing at a building's row** rings the Heart.
- **`TUNING.played.propylaia`**: her cells hold 1,190 where they held 990, × 1.055 a depth as before. A player that tends took her in 1:06 at 990, under her target of 1:10 to 1:45, and takes her in 1:16 now, as before this ticket.
- **Save version 43**: every building keeps its level and leaves its cell. Builders sent under the buildings go to the Heart. On Propylaia each cell keeps its share of her new hold.
- **The plain player's times**, from a new attempt with 45 royal jelly, a new practice, and 25-minute sessions but where said:

  | Shell | before | now |
  |---|---|---|
  | Lilith | 1:55 | 1:31 |
  | Lilith, 50 minutes | 1:55 | 1:54 |
  | Gamaliel | 4:14, 7 cells lost | 3:47, none |
  | Gamaliel, 50 minutes | 5:09, 21 lost | 4:14, 3 lost |
  | Gamaliel, 15 minutes | 3:41, 4 lost | 3:27, none |
  | Gamaliel, 60 hours of ☽ | 3:43, 45 lost | 3:11, 17 lost |

- **Lilith and Gamaliel keep their holds.** Lilith at 4,500 was tried, for her old time back: an hour with one armoury then never came as far as her raids.

### #521: the training queue is a list of the next bees

From the author's play of Gamaliel: "just be able to queue the list one-by-one of what I want the next trained bees to be". The rule is above, in **Bees**; `training.ts` (`trainedOn`, `mayTrain`), `src/ui/TrainingQueue.tsx`, `TUNING.levers.queue`.

- **It sits in the Bees group, not on each building's row** as the ticket had it: a list of several castes is put together in one place, with a press a bee and nothing to open.
- **It holds workers, and stops no building.** The rank it replaces trained one caste at a time and left the rest standing. An entry claims one worker, so where bees are few the next bees are the listed ones, and where they are many nothing is slowed.
- **It decides little in a grown hive.** There bees are many and room is short: the author's hive on Gamaliel has 2,487 bees and room for 613 trained. The plain player had nurses first; without them it takes Lilith and Gamaliel in the same time to the minute, but for Lilith in 15-minute sessions (1:20 for 1:19). So it queues nothing now.
- **Save version 44**: a rank of castes says nothing of how many bees are to come, so it is emptied. What is wanted of each caste is kept.
- **The plain player's times**, in 25-minute sessions and in 50: Lilith 1:31 and 1:53, Gamaliel 3:43 and 4:13.

### #525: a stalled front says what would move it

From the author's play of Gamaliel, who stood before her heart with too few melissae and nothing saying so. On that hive the line reads `Stalled · 23 more melissae`. The rule is in spec 02, **The front's word**. It moves no pace.

- **Raids are left out.** Where her husks retake ground as fast as it falls, ground changes hands and the front never reads `Stalled`.
- **The fewer bees win**, soldiers on a tie, and a building is named only where neither arm has the room.

### #524: the hive by keyboard

From the author's play of Gamaliel, on a trackpad. The keys are in spec 02, **Keys**. It moves no pace.

- **From a fresh load**, `d` then `b` draws the beeline to her nearest demon, `1` raises the Heart, and `0` goes back to the whole map.
- **A resting mouse pointed over the keyboard**: the map gliding under a still pointer took the Inspector back from the cell walked to. What was used last points now.
- **The save is version 45**: `keys`, on for an older save.

### #528: breathers and the clock

From the author's play of Gamaliel. The rules are in spec 03, **Breather**, and spec 02, **Between steps**.

- **A breather is a flat fifth**, from 10 credited minutes: the floor of five minutes gave short sessions too much. Sessions of 25 minutes and more bank what they did, so no pace moves.
- **Times ahead are in real seconds** in a breather. They ran at the hive's ×2, two seconds a second.
- **Totals run on between the steps**, at the cost of one more step played a second.

### #536: Works

The rules are above, under **Works**. The plain player orders none, so no pin moves.

- **A Work asks twice the cell's next level**, so a near cell the builders have raised far asks much more than one at the front. On the author's Gamaliel, with 79 builders, one takes 7 to 10 minutes on most ground and up to an hour beside the Heart.
- **What one is worth there**, 5:24 into the shell, set by hand on the best cell for it: a Granary on a ×8 deposit makes 37% more honey, nearly all from the 1,800 workers crowding. A Gatehouse at the front lets 79 soldiers beat ground that needs 131 without it, and the shell falls after 24 minutes more, not 28; ordered as that session begins, after 27. A Spire takes the cells in reach of melissae from 2 to 5.
- **What the builders do past a finished Work** in its last second goes on to the cell's level.
- **On the map** a Work is a shape in the ground of its cell, under every other mark (`src/ui/workArt.tsx`). The card says what it does, or how long it still takes.
- **They are ordered on a sheet** *(on the panel since #556)*, from the card's `Build a Work` (`Works` once the cell has one) or by `w`. The card shows the button once the Lodge allows one.
- **The Lodge's row counts them**: `449/s · Works 0/3`. `raising cells` gives way there, for the room.
- **The return report** counts those built.
- **The save is version 46**: an older hive plays on with no Work.

### #537: Heroes, their abilities and cooldowns

The rules are above, under **Heroes**. The plain player has no Hero, so no pin moves. How they are won and grown is #538, below.

- **A Hero is chosen from the panel**, for the hive under way until it has played a second. A hive that has none may take one at any time in tending, so one begun before this may too. The same Hero leads the next hive, every ability ready, unless another is chosen before it plays.
- **The panel's last group is `Hero`** *(its head since #556)*: the Hero's name, which opens its sheet, and a button for each slot, the same size in every state. Ready, it is outlined; acting, filled with ink and counting down; cooling down, dashed, with the focus time left and a line along its foot. In a session the same boxes are read, not pressed.
- **One that is aimed goes to the selected cell, by its button only**, so a click on the map never spends it. The map marks the cells it acts on at their six corners, in ink, and the cell's card says for how long.
- **The cooldown starts as an ability is set off** and runs in credited focus alone. The Warrior's five minutes count for each cell taken, in a breather too.
- **Sanctuary**: no husk takes the cell or its wax. What demons do to it stands. It isn't offered on the Heart or beside it, where no husk strikes.
- **Stillness** holds the time to the next surge where it is, and the demons' own husks. Those in flight fly on.
- **Quarry** counts for strike and magic, **War cry** for the soldiers' strike alone.
- **Keystone** doubles what a Work adds, not what the cell has.
- **Raising day's second fork** *(gone with it: #601)*: a Work ordered on that cell isn't counted by the Lodge, and stands when the time ends. There is one such Work at a time.
- **Call to arms takes a quarter of the crowding workers.** With all of them a late Gamaliel fell in 4 minutes instead of 27.
- **The save is version 49.**

**What each is worth** on the author's Gamaliel, 5:24 in, set off once as the session begins (`scripts/hero-worth.ts`). Without a Hero its heart falls after 27 minutes; with an Architect and three Works, after 23.5.

| Ability | Plain | Fork: one | Or |
|---|---|---|---|
| War cry | 20 min | 15 | 21 |
| Quarry | 20 | 20 | 9 |
| Charge | 10 | 10 | 7 |
| Raising day | 23 | 18 | 23 |
| Sanctuary | 23.5 | 23.5 | 23.5 |
| Keystone | 21.5 | 21.5 | 20 |
| High summer | 27, +20% bees | 27, +40% bees | 25 |
| Call to arms | 11 | 10 | 27 |
| Stillness | 27 | 27 | 14 |

That hive loses no ground while its walls stand, so Sanctuary, Stillness and the wax show nothing there. Without wax or chandlers it loses 13 cells in 25 minutes: 9 with Sanctuary, none with its first fork, 6 with Stillness, none with either of its forks, 4 with Call to arms laying wax.

**To judge by playing**: Keystone, and Sanctuary's second fork, act for 50 minutes on a 50-minute cooldown, so they never stop *(100 minutes since #555)*. Stillness's second fork does what the plain form does and wins the ground as well.

### #538: Heroes won, grown and planned

- **An item met is counted from the ladder**: one for the gate, one for each shell after with a reliquary ever taken, three at most. So a save already past them is owed what it would have won, and one that missed Lilith's reliquary finds the item on a later shell. The last item has nothing to pick between, so its Hero is won as it is found. The reliquary's card says when it would bring one.
- **The tree's prices**, in royal jelly *(changed below, After the first play with Heroes)*: the second ability 5, the third 10, each fork 10, the third slot 25 once there are three abilities to fill it. One Hero in full is 70, all three 210. The first shells pay 15, 30 and 60, so a Hero's second ability comes with the gate and most of its tree by Gamaliel. **The bounties stay as they are**: raising them would speed the plain player, who has no Hero.
- **A Hero is led by on its page**, opened from the panel. It leads this hive while the hive may take one, else the next. The Hero planned leads on at the swarm, and with none planned the same one does.
- **A slot left empty may be filled at any time in tending**, with what is set off going on, so an ability bought during a long shell can be used on it. What fills a slot stays to the swarm.
- **Emblems** (`src/ui/heroArt.tsx`): the sting snapped in the gate it was pulled from, one cell with the lines it was drawn from, a grub curled in its open cell. The author's choice of six.
- **The portraits don't turn over with the sheet.** Each is a honey cell with the head in the dark that marks honey and its eyes in the pale that marks the shell's ground, as on the map. An emblem's lines are the ink of the words beside it.
- **The save is version 50.** A Hero leading a hive from before keeps it as it is to its swarm, and counts as won. The next hive has only what its tree has grown.

### After the first play with Heroes

From the author's short sessions on Samael, 2026-12-26.

- **The Heroes' page is the one place for them.** The Tree's list is gone; the panel's group, beside the Tree too, opens the page.
- **An upgrade says what it does and has its own button**: its price, then `Pick` or `Picked`. The row of three forms read as a multiple choice.
- **The tree's prices** now *(renown since #555)*: the third ability 10, each upgrade 5, the third slot 25. One Hero in full is 65. A fork was 10 for both its forms, so two upgrades cost what it did.
- **An upgrade may be given to the hive under way**, as an empty slot may be filled, but not to an ability while it acts. It stays to the swarm.
- **A swarm lands with buildings standing**, as **What lasts** has it.
- **Samael fell in 15 minutes** to the plain player, on numbers derived before this hive. It has numbers of its own now: 3:51 in 25-minute sessions, 3:25 in 15, 5:14 in 50, losing 4 to 21 cells. Its target is 5.5 hours, with ☿ still to come (#485).
- **The shells past Samael hold a stand-in** *(those to Gha'agsheblah have numbers of their own since #489)*: each 1,000 times the last. With buildings standing on arrival the old holds fell in seconds, and one session ran up a hundred shells. The plain player takes A'arab Zaraq in about 4:40, Thagirion in 7 hours and Golachab in 9. The rule that Choronzon holds hardest of the named waits for #490.
- **The game may be started over with the focus kept** (`keepingFocus`): time, planet levels, habits, history, plan, own lines and settings stay, and the hive and all it won goes.
- **The save is version 51.** A second ability bought before is had for nothing now, so its 5 jelly come back; a fork bought is both upgrades.

### #555, #556 and #557: renown, the panel led by the Hero, and the Tree as one figure

From the author's play on 2026-12-27: with Gamaliel's jelly nearly the whole of one Hero could be bought; the panel's Front said what the line over the map says; the Works were hard to find; and the Tree was one of the weaker surfaces. It moves no pace: the plain player has no Hero.

- **Renown is counted from the defeats**, each keeping the Hero that led (`Defeat.hero`, `src/engine/hero-trees.ts`), less what the tree has cost, so it is never stored. The return report says what was given: `Renown · +2 · Warrior`.
- **The Hero's page** (`HeroSheet.tsx`, `hero-page.css`) is a figure of cells sharing their edges: the portrait, and the three slots down its right. The abilities in no slot are a row of smaller cells under it, one not had yet with a lock. Choosing any cell reads it beside the figure: what it does, its cooldown, its two upgrades, and where it may be put.
- **The panel opens with the Hero** (`HeroGroup.tsx`), under no caption: its emblem and its slots in one course of cells, and beside them the words of the one pointed at or focused. A slot fills from its foot as its cooldown runs down. A first touch reads an ability, a second sets it off.
- **The Front group is gone.** The aim is a choice on the line over the map, the one control it held that nothing else has, and the wax each husk takes stands beside the unrest there.
- **Works are the panel's last group**, from the Lodge's first level *(on a rail beside the map since #583, below)*. Each Work is a button with its shape, read whether or not it can be placed. The row stands four ways *(#577)*: ghosted while the Lodge allows none; the shapes in ink, their boxes dashed, while one is free and no cell to take it is selected; honey where the selected cell can have one; and with all placed no box, those the hive has in ink. The caption counts them and says which level of the Lodge brings the next. The sheet is gone; `w` and the card's button go to the row.
- **By keyboard**: `p` goes to the panel and back, `t` to the Tree or the map, `m` or Esc to the map. The arrows walk the panel and the Tree by where things stand, as they do the map.
- **The Tree** (`ShellTree.tsx`) is eleven cells sharing their edges, flat side up: the middle pillar half a cell off the two beside it. No paths are drawn. Propylaia and the numbered shells are off it. Past Thaumiel a button under it reads the highest numbered shell open, which nothing else could mark again.
- **The Queen powers are a table** at its right, each a building's sign and name, what it multiplies now and with one level more, what the hive makes with each, and the price.
- **The save is version 52.** What a tree cost in royal jelly comes back, and the trees begin again. Who led a hive was not kept before, so each shell banished past the gate counts for every Hero. A Hero leading now goes on with the two abilities it starts with.

**To judge by playing**: whether 2 renown a shell is slow or fast, whether each Hero needs more than three abilities for the row to be worth swapping from, and the aim's place on the line.

### #563: stop at the thorns, the Hero over its abilities, undiscovered shells

From the author's play on 2026-12-27.

- **The two arms may be told to stop at the thorns** (`orders.halt`, now `orders.limit`, #580; `Stop at thorns` beside the aim), to gather for a push. While it is set, soldiers and melissae leave alone every cell whose taking raises unrest: those past the thorns, and one that brings a rousing Amdusias in reach. The aim still ranks the rest.
- **It follows the ground held.** A cell the shell takes back is not retaken if that would raise unrest again. A cell past the thorns already worn open is not walked into.
- **With nothing left to take**, the line over the map reads `At the thorns` in place of the front's word, and soldiers wait at the Heart.
- **It never keeps the hive from the shell's heart**: with a cell beside it held, only the heart lies past.
- **A swarm clears it**, for a hive begins at the thorns. Propylaia has none, so it isn't offered there.
- **The Hero's emblem** heads the panel, larger than its slots and in no cell, with its name; the slots stand at the right, over the upgrades' column. One that pressing sets off is filled with honey, one ready that waits for a cell to be picked has a band of it, and none is honey in a session. The third slot, until had, is on the Hero's page only.
- **On the Tree** one ink line, cased in the ground, marks the shell chosen, and a lighter one the shell pointed at, the same on every cell. A shell two or more past the last banished is **undiscovered**: a bare cell with a question mark, its name kept back, its readout saying what opens it.
- **The save is version 53.** No pace moves: the plain player never sets it.

### #531: a session is given to a planet

Spec 10, part 1, which holds the rule and what the build settled. It moves no pin: the plain player had a habit on each planet, and its times to Thagirion's fall are the same to the minute. Only a player who focused on no habit gains, whose sessions are given to ☉ now and count the Heart's free levels half again.

- **The save is version 47.**

### #545: the shell's heart wakes its ground, and Buer reaches

From the author's play of Samael: the shell's heart should stand out as a threat, unrest be seen on the map, and Buer be read by what it does. Drawn four ways each and chosen by the author. `DESIGN.md`, the map, has the drawing. It moves no pace.

- **Unrest is read from the ground**: each step wakes one more ring of the shell's cells round its heart, along the ground. So Vigil starts with ground woken, and an Amdusias in reach of the hive wakes two rings more until it is taken.
- **Past about half the unrest a shell reaches**, the dark has met the front, and all the ground between it and the heart is woken.
- **Propylaia has no unrest**: its heart is wound, its ground never wakes.
- **The winding** lay over the woken ground until #561, and lies on the cells beside the heart alone since #564.
- **Buer's legs stop short** in a cell whose middle holds something: a demon, a reliquary, a struck cell's rings, the heart.

### #547: a deposit is quiet until the hive is beside it

From the author's play: in the shell's ground the deposits were the only honey, so they drew the eye before the front, the demons and the heart. It moves no pace.

- **In reach**, on a cell of the shell's beside a held one, a deposit's corners are honey and a reliquary's are pale, and the cell's label says `in reach`.
- **Deeper in** both are a lighter tone of the shell's hue. A reliquary's casket stays pale.

### #550: thorns where taking ground stirs the shell

From the author's play: the dark round the heart says how stirred the shell is; the line that stirs it further should be a mark of its own. Drawn three ways and chosen by the author, then drawn slimmer. It moves no pace.

- **The line** *(redrawn in #553)* runs along the edges between the nearest ground the hive has reached, along the ground, and the shell's cells a step nearer its heart. Taking a cell past it raises unrest a step. Every cell short of it can be taken without.
- **It moves with unrest**: on as it is crossed, back as the shell takes the nearest ground again.
- **A cell whose taking lowers unrest has no thorns**: an Amdusias the hive has come near.
- **The cell's card and label** say what taking it does, on ground in reach or just past the line: `raises unrest to 5 · 2 husks every 71 s`. So ground near an Amdusias, which stirs the shell without crossing the line, says so too.
- **None** on Propylaia, once only the heart lies past the hive, or once the heart has fallen.

### #567: two more abilities for each Hero, and where the hive is on the Tree

From the author's play on 2026-12-27. The six abilities are the author's, as written; what they left open is settled here. The plain player has no Hero, so it moves no pace, and the save keeps its version.

- **Breach** may be aimed only where something is turned away, so nowhere before Gamaliel. Its cell shows no grain and its card reads `Stone, breached · blocks nothing`. With the cells beside it, it acts on for them once its own cell falls. Moving on, it goes to the next cell that turns something away.
- **Riposte** costs each cell under strike 60 seconds of the strike it is under, with whatever multiplies that strike. Magic doesn't count. A cell it wears open is taken the second after.
- **Footings** reads the levels of the cells held before, the Heart's among them, and a cell with a higher level of its own keeps it. Its free Work is a Granary on a deposit, else a Gatehouse; it stands at once, the Lodge never counts it, and another ordered in its place is as free.
- **Buttress**'s wall is one more on every cell a husk may strike. What is laid of it stays once the ability ends.
- **Honeyflow** changes no worker's place: those crowding do what one in a place does.
- **Lullaby** stops all its demon does, a Malphas's hold too: its cell takes as much more as it held harder. An unwoken demon may be put to sleep, and wakes in the end as it would have.
- **On the Tree** a band of honey inside its edge marks the shell the hive is on, in place of the dot, and stays inside the line round the cell once chosen.

What each is worth on the author's Gamaliel, 27 minutes from its end with no Hero, in minutes to its banishing (`scripts/hero-worth.ts`). With nothing set off a Warrior or a Matriarch takes 27, an Architect with Works 23.5.

| Ability | Plain | First | Second |
|---|---|---|---|
| Breach (as built; weaker since #569) | 20 | 4.5 | 3 |
| Riposte | 16 | 16 | 16 |
| Footings | 18 | 18 | 12 |
| Buttress | 23.5 | 23.5 | 23.5 |
| Honeyflow | 27, twice the honey | 27, three times | 27, three times |
| Lullaby | 27 | 27 | 24 |

**To judge by playing**: Buttress shows nothing on a hive whose walls stand.

### #569: the card as wide as the foot, and a weaker Breach

From the author's play on 2026-12-27. Nothing the plain player does changes, so it moves no pace, and the save keeps its version.

- **The card** is as wide as the map's foot, in four groups: who the cell is, what decides it, the bees there, and what is happening to it (`DESIGN.md` has how it is laid out). Nothing on it is cut short.
- **The sum** (`sumOn`, `src/ui/inspectWork.ts`) is on every cell of the shell's the two arms reach: `Strike 16 198 + Magic 173 − Recovers 973 = 15 398/s · falls in 26 s`, or `won’t fall`. Each number is rounded alike before they are added, so what is read adds up. On a cell of the front no bee is at, it is what every place taken would do, at work elsewhere or not: `waits · would fall in 4:10`, or `passed over`. Past the thorns under the halt, and out of the arms' reach, the card gives only what the cell recovers.
- **The bees** are a table: each caste at the cell, its places taken, and those crowding. The soldiers' places are those of all its edges together; how they stand edge by edge is the map's.
- **What mends or is built says when**: a worn cell of the shell's falling to no one, `whole in 3:20`; a wall being laid, `next in 24 s`; a held cell's next level, `in 209 s`.
- **With no cell inspected** the card listed the cells being worn. *Changed by #573: it reads the Heart.*
- **The planet row is gone**, and a planet's card with it. A planet's level is on its segment in the session planner, whose band fills with the way to the next, and on its row in the Almanac.
- **Breach**: the cell it is aimed at still turns nothing away. The cells beside it in its first form, and those it moves on to in its second, turn away a fifth less (`TUNING.heroes.breach`): a Veiled cell 72% of strike, not 90%. On the author's Gamaliel its upgrades take 6.3 and 11.2 minutes to the banishing where they took 4.5 and 3, beside 7 for Charge's best and 9 for Quarry's; plain it is as it was, 20. Shorter minutes were tried first and changed nothing: both upgrades won in under five.

### #571: the card's emblem, and the planets' levels on the hive screen

From the author's play on 2026-12-27. Nothing in the simulation moves.

- **The emblem** stands in a cell of its own in the side's colour. On the hive's cells it is the Hero's that leads the hive; with none, and on the Heart, the ring and dot.
- **The planets' levels** are at the left of the line over the card, from the first level any planet reaches: each its symbol, its level and the way to the next. They only read: nothing is pressed.
- **While a session runs** the header has the way to its planet's next level, a hairline under the plan (beside it, with the level, until #573), what the session has added set apart from what stood before. Visible time is credited as it runs, so it moves as the clock does; time away moves it once it is trusted.

### #577: auto-swarm as a switch, and the Tree says what is chosen

From the author's play on 2026-12-27. No pace moves: the plain player turns auto-swarm on at its first swarm.

- ***(Gone since #602.)*** **Auto-swarm is a setting of its own**, off until the player turns it on. Off, the hive stays when a heart falls, plays on toward the shell's completion, and swarms by hand. Marking no shell is gone, for it said the same thing another way.
- **The top of the Tree** reads two hives across: this one, its shell, Hero and vows locked until it swarms (its Hero alone still open while it has played nothing, or none leads it), and the next, chosen below. Under them, auto-swarm, one line that says what will happen, and `Swarm`.
- **The header says so too** while auto-swarm is on, after the Goal, on every view.
- **Who leads is chosen on the Tree**: the three Heroes as cells that share their edges, the one chosen filled with ink, and beside them its name, its passive and its abilities. Pressing one won plans it for the next hive, with the slots it last had. One not won opens its page.
- **The tending panel holds nothing of the swarm**, and a full one needs no scrolling from 1280×720. Once a shell is banished, the line over the card has a button to the Tree.
- **What ticks is smooth and stands still**: the card's bars follow the clock between the hive's steps, honey past a million keeps both decimals, and its place in the header holds its longest run.
- **The save is version 54.** Auto-swarm is off in every older save, and none marked becomes the highest open shell.

### #579: this hive on the panel, the swarm at the Tree's foot, and Works in hand

From the author's play on 2026-12-27. No pace moves.

- **The panel's head sets the hive against the shell**: who leads it, in honey, at the left, and the shell in its hue at the right, the cells each holds under its name and the ground shared between them on one bar. The Hero abilities are a row under them.
- **The Tree shows one Hero in full**, by its portrait (it stood on the Hero's page alone). Pressing any of the three shows it, and chooses one won *(in every mode since #589)*.
- **The Tree's foot is always in view**: the next hive, auto-swarm, what will happen, and `Swarm`, the page's largest control, in honey once the shell is banished. This hive has no row on the Tree.
- **`Swarm` opens a sheet**, from a fallen shell too: what the hive earned (its bounty, its Hero's renown, its every cell taken, its reliquaries), what leaving leaves unearned, and what stays behind. Then the map shows where it landed.
- **A Work is picked up and set down**. In hand, it follows the mouse, is filled with ink in the panel over a band that says what the cell pointed at would do, and veils the cells that don't take it. Escape, a right click, or a press on it again puts it back. A cell's card still sends one straight to its cell.
- **Honey on a Work means one is free**, whatever cell is selected. All placed, one is picked up to take another's place.

### #580: a limit on unrest, and its marks over the map

From the author's play on 2026-12-27. No pace moves: the plain player sets no limit.

- **Unrest may be given a number to go up to** (`orders.limit`), beside `Stop at thorns`: from the unrest now to the most the ground can bring it to (`unrestTop`). Soldiers and melissae take what raises unrest up to it, and leave alone every cell whose taking would raise it past.
- **The two differ when ground is lost.** Stopped at the thorns, a cell the shell takes back isn't retaken where that would raise unrest. Under a number it is, up to the number.
- **Unrest already past the number** is raised no further, as at the thorns. The hive never gives ground up to lower it.
- **Setting one takes the other's place.** The number's control always reads the limit in effect: `any unrest`, `unrest at 14`, `unrest to 16`. A session reads it after the aim.
- **With nothing left to take under a number**, the line reads `At the limit`. The shell's heart is never barred, and a swarm clears the limit.
- **The unrest over the map is three marks with their numbers**: a whirl and its steps, a ring that fills as the next surge comes and the time to it, and a husk's dart with the wax each takes and how many come. A screen reader is given the words, and the Grimoire's Husk entry has the key.
- **The save is version 55.**

### #583, #584: the Works beside the map, and the Queen's sheet

From the author's play on 2026-12-27: taking a Work down meant its cell, then the panel, then the button there. No pace moves, and the save is as it was.

- **The Works leave the panel for a rail at the map's left edge** (`WorksRail.tsx`), icons and numbers alone: how many of how many, and each Work with how many are placed. They are picked up as before.
- **The card under the map reads a Work** (`WorkCard.tsx`): the one the rail points at, and the one in hand, for which the whole card is filled with ink and says what the cell pointed at would do. `Put back` is there.
- **A Work is taken down from its cell's card** in one press, `Take down`, beside `Change`.
- **A right click on its cell, or `x` or `Delete` with the card on it, asks first** (`TakeDown.tsx`), since either may be a slip. Enter takes it down and Escape keeps it. With a Work in hand a right click still puts that back.
- **On the Tree each ability of the Hero shown has a row**: its icon, its name, what it does in the form it has, and its cooldown.
- **The Queen has a small place on the Tree** (`Queen.tsx`): a portrait, what each power multiplies now, and the royal jelly given in all (`jellyGiven`). `Queen powers` opens the sheet where all of them are bought; it stays open as they are.

### Made exact: planning the next hive, and what the hive earns drawn (#586, #587)

From the author's play: the shell and the vows were wanted in reach during focus, the vows' section was long lines and selects, `Queen powers` looked like a purchase, and what the ladder gives for good was one line on Lilith.

- **A shell is marked and a vow taken at any time.** Neither touches the hive that is playing. The swarm by hand and the Queen powers still wait for tending *(so did the next hive's Hero and auto-swarm, until #589)*.
- **The Tree is headed `Plan your next hive`**, and reads in that order: the shell, who leads, the vows; then what outlasts any hive, the Queen and the sphere powers.
- **A vow is a row** (`Vows.tsx`): its icon, filled with ink while taken; its hardship and its pay as two figures; `−`, its level and `+`; and a line for its next level: `II opens after I`, `Every level is open`, `The highest level`. On a shell not banished yet they are read, and can't be pressed.
- **`Sphere powers`** has a place and a sheet as the Queen has (`Spheres.tsx`): Regnum's steps, and every achievement with its deed, each active or not yet. The other spheres' come with their abilities (#486), and nothing there promises them.
- **A way in to a sheet is never honey and never has a price on it**: it says how many powers can be raised, or are active.
- **Honey is a pot and royal jelly a dollop in a crown** (`goodsArt.tsx`), after every amount of either *(before it, until #589)* that is a total, a price or a pay. The words stay for a screen reader.
- **The Works' rail says at which level of the Lodge the next is allowed**, always.

### Made exact: the Tree in one view (#589)

From the author's notes on #586.

- **The Hero for the next hive and auto-swarm are changed at any time**, so no session is ended to change either. A Hero for this hive is still chosen in tending. Auto-swarm turned on in a session takes the hive on when the heart falls in it.
- **The Tree's foot gives the bounty** the next hive's shell would pay under the vows taken (`nextBounty`). Where the hive is to swarm by itself to the shell it is on, that is once this one has fallen.
- **Nothing on the Tree scrolls from 1280 × 720 up** (`tree-fit.css`): the abilities stand side by side, the way in to the sphere powers is under the figure, and the page gives way in steps as the window gets shorter. A narrower window still scrolls it.
- **A bee is drawn too** (`BeeMark`): the count in the top strip, and what a comb is paid in. The return report has the three.

### Made exact: the Tree on small windows (#591)

From the author's play of #589.

- **On the Tree nothing over the page is about the map.** The front, the unrest, the aim and its limits go, and `Plan your next hive` stands beside the two views.
- **In one column the Hero comes first**, then the shells and the sphere powers, the vows and the Queen. The Hero shown has a line under what it gives only where it is not won yet, or none is chosen.
- **The foot is one row** (`Swarm.tsx`): the next hive's shell and its Hero lead; then the bounty; then the vows, smaller, and one icon with how many where there is less room; then auto-swarm, a switch; then `Swarm`, with no other word. The line that said what the next swarm waits for is gone.
- **A narrower window needs less scrolling**: from 1100 × 720 all of the Tree is in view, or all but a few pixels of it.
- **The marks on the panel's prices stand in one column.**

### Made exact: the symbols, and a hive played back (#593, #594)

From the author's play of #591.

- **Honey is a cell full of it, royal jelly a crown, a bee a striped body under two wings.** The auto-swarm switch has a seat for a cell at each side, and a cell in one of them.
- **The sheet of sphere powers says what Regnum does now**: `Each new hive starts with 1 extra cell.`, then the cells at each number of hours. Malkuth is no longer named there.
- **The return report plays the session back** (`replay.ts`, `Replay.tsx`): a small map of plain cells over the session's line, honey for the hive's and the shell's hue for its own, kept in time with the line for two to six seconds. A tick pointed at sets it to that moment; pressing it plays it again. Where the hive swarmed by itself it goes on to the next shell.
- **A hive is played back whole**, in eight seconds, from its first cell to the heart taken: on the sheet that confirms a swarm, and on the return report of the session its shell fell in (`This session | Whole hive`).
- **What is kept for it**: the hive's last 1500 changes, where it kept 240, and for a hive that swarmed by itself its changes before the session and the ground it held at the fall. A hive that kept too few is played from the first there is.

### Made exact: Plan, the Architect's Works, and the marks on a cell (#596, #597)

From the author's play of #593 and #594.

- **The view beside the map is `Plan`**, in every word on screen. This spec and the code go on calling it the Tree *(the `Crossroads`, which open the Tree: #648)*.
- **The Architect has two Works more** than the Lodge allows, from the first one. A Work takes the builders 7 to 10 minutes on most ground, so building one twice as fast was worth little.
- **A comb is on its deposit's corners**: a corner more is filled at each level, round and round, to three rounds.
- **A Granary is a band round the inside of its cell**, joining the corners. Every other Work stands in ink at the head of its cell with the bees under it.
- **The auto-swarm switch** is a slot shaped like a long cell, which the cell in it fits at either end *(gone since #602)*.

### Made exact: the shells' names (#598)

From the author's play of #594: the names were hard to tell apart and to say, and are another tradition's.

- **The first shell is the Gate; each after it is named for an enemy of bees**, by its Latin name, with what it is in plain words beside it under Plan: `Galleria`, `the wax moth`. GLOSSARY.md, Shell, has the old names and the new side by side.
- **No sphere is named on screen** as what a shell is averse to. A shell not met yet reads `not met yet`. Sphere powers and Regnum keep their names.
- **Each shell's emblem is its animal's**, redrawn, but for the Gate's; the hues are chosen again so that neighbours on the ladder and under Plan are told apart.
- **Nothing else moves**: ids, saves, layouts and holds are as they were.

### Made exact: Onager, Obelisk and Moving day (#601)

From the author's play: building was never the limit, so a Yard and Raising day were worth nothing, and a Rampart little. Every number is a first guess.

- **An Onager's soldiers** have their places at every cell of the shell's two away, over whatever ground lies between, besides those at its edges. So one behind the front adds soldiers to it, and one on the front wears down what lies past it. They fill the front first. A cell worn open past the front is the hive's once it touches it, as with magic (*The two arms*).
- **An Obelisk** multiplies magic by 1.5 on the shell's cells within two of it, from wherever the melissae work.
- **Moving day** goes to no cell, so its cooldown is 100 minutes. As a cell is taken, one Work standing beside it moves up onto it, where the cell is at the front and nearer the shell's heart than the Work was. The one facing the fewest of the shell's cells goes first. A Granary stays, and so does a Work being built. A Keystone goes with its Work.
- **In a save**, a Yard or a Rampart is taken down and its place is free. Raising day becomes Moving day wherever it was, with its upgrades.

### Made exact: the second hive (#602)

From the author's play, 2026-12-28 ([ADR 0040](../adr/0040-a-second-hive-waits-in-a-slot.md)). It takes the place of auto-swarm.

- **A slot**, bought once for 45 royal jelly at the foot of Plan *(on the Queen's sheet: #605; at the crossroads: #693)*, in tending, once any shell is banished. A first guess (`TUNING.second`).
- **Two hives, one playing.** The other is at rest: nothing of it changes, cooldowns included. A second hive earns nothing extra; it plays the part of a session the first has no use for.
- **Each has its own** shell, Hero, vows, honey, pollen, bees, buildings, orders, Works, unrest, cooldowns, and plan for the hive after it. **Both share** royal jelly, Queen powers, renown, sphere powers, planet time and achievements. Two hives are never on one shell, nor led by one Hero: Plan marks where the other is, and it can't be marked or planned.
- **A second hive is begun as Plan has it**: the shell marked, the vows taken and the Hero planned. The first rests as it stood, with its plan begun afresh. With no other Hero planned it begins with none, and one may be chosen before its first session.
- **Swapping is by hand and free in tending**: the button on the line over the map, on every view, or `S`.
- **In a session the other hive takes over**, once at most: as the heart falls, or once every cell is taken, chosen on the second hive's sheet at any time. The first is the default. It takes over at the fall only while its own shell stands, and at the last cell only with something left to do. What the first left on its shell waits for it.
- **With one hive** the hive plays on after the fall, and swarms by hand.
- **The Goal says it beforehand** (`Banish Braula · then swap to Acherontia`), the session's line as it comes (`Braula is banished · now at Acherontia`), and the return report tells both halves, played back one after the other.
- **The plain player** keeps one hive, and swarms in the first tending after a fall. Its times are recorded again with the rest (#490).
- **The save is version 57.** An older one has one hive, and no slot.

### Made exact: both hives in sight (#605, #606)

From the author's play of #602, 2026-12-28: the foot of Plan locks in the hive being planned, so it was an odd place to buy and begin another; and coming back to find the hive on another shell was disorienting. No rule of play changes, and no save.

- **A hive among others is one cell, split down its middle**: the Hero's emblem on honey at the left, the shell's sigil on its hue at the right.
- **Both stand on the line over the map**, on every view, the one playing marked. Each keeps its slot, there and on the sheet, whichever plays and wherever it swarms, so the mark moves and they don't *(#611; the one playing stood first)*. Pressing the other swaps, as `S` does. Not laid over the map: no corner of it is free on every shell.
- **A sheet beside them sets the two side by side**, larger, each pressed to play it, with the choice of when they swap in a session *(at the head of the crossroads: #648)*.
- **The slot is bought on the Queen's sheet**, under the powers *(as an old comb: #693)*. Bought, it is an open cell on the line until it is filled.
- **Pressing the open cell turns Plan to the second hive**: the page's heading says so, the first's shell and Hero can't be chosen, and the foot ends in `Begin`. There is no sheet to confirm it, as nothing is left. The cell of the hive that plays turns Plan back, and so does leaving the page.
- **Once the other hive has taken over in a session, the block under the map says so** until it is closed or a cell is pressed: both hives, where it is now, why, and how long ago. A swap or a swarm by hand says nothing, and the return report tells it once the session is over.

### Made exact: vows that resist (#608)

*Replaced by one vow (#623, below).*

From the author's play, 2026-12-28: a shell outgrown and retaken under all three vows at I fell in 13 minutes of focus and paid three first bounties. A fixed hardship is nothing once the Queen powers have outgrown the shell: with the author's own, Braula took the plain player 28 minutes plain and 29 under all three.

- **A vow also binds Queen powers**: for each of its levels, a quarter of theirs give nothing while the hive is bound (`TUNING.vows.queen`). Adamant binds the strike and the magic, Vigil the wax, Ascesis the hatching. The levels stay the player's, and the hive after has them whole. What each vow did already stays.
- **So a vow is harder the more it is needed**: with no powers it takes none, and the higher they are the more it takes.
- **What a level pays rises with it**: × 0.25, × 0.75 and × 2 of the shell's first bounty at I, II and III (`TUNING.vows.pays`), each once a shell, over what the retake pays. A vow taken all the way pays what it did.
- **Each vow's row says what it takes** from the powers held now, a lever at a time: `÷5.2 ÷3`, `strike, magic`. The Heart's card gives the powers as they act in this hive.
- **Measured** with the plain player and the author's powers, all three vows at once, in minutes of focus to the fall of Braula: 28 with none, 49 at I, 109 at II, 322 at III. Acherontia: 134 with none, 213 at I. All first guesses.

### Made exact: a colour for each Hero (#609)

From the author's play of #605: the hives on the line over the map were small, and the emblems hard to tell apart.

- **Each Hero has a colour**: the Warrior red (`hero-warrior`), the Architect honey, the Matriarch cream (`hero-matriarch`). All are warm, for hue means side.
- **It is the ground of the Hero's portrait** wherever that stands, and of the Hero's cell at the panel's head. A cell of the hive's ground stays honey, on the map and on the card.
- **A hive's own cell shows the portrait**, cut to its half, in place of the emblem. The two on the line over the map are larger.

### Made exact: numbers in letters, and a still strip (#613, #614)

From the author's play into Merops, 2026-12-28: past a million every amount was scientific, and the bee count moved the top strip as it ticked.

- **A setting, Numbers**, beside the sheet: letters from a million to a decillion (`12.12M`, `340.13T`, then Qa, Qi, Sx, Sp, Oc, No and Dc) and scientific past it, which every game starts with, or scientific from a million (`1.21e7`) *(#616; #613 stopped at a trillion)*. Every amount follows it; no rule reads it. Starting over with the focus kept keeps it. The save is version 59.
- **The bee count keeps both its decimals**, as honey's does, and its rate drops its tenths from a thousand a minute. From a million both rates are three figures (`+29.2Qi/s`).
- **Its slot has two widths**: four digits, and from 10 000 bees the longest run of either way of writing. So it moves what follows once in a hive.

### Made exact: pollen (#485)

- **Where**: from Acherontia on. A shell's drawing may name its pollen cells, as Acherontia's does; on any other about one cell in seven holds it, by the map's seed. Never beside the Heart, nor where a demon, a deposit, a reliquary or the shell's heart is, so a cell says one thing. It is worked out from the map and never saved, so an attempt under way has it too.
- **How much**: 3, × 1.08 a depth, × 2 on ground two cells or more off the road to the shell's heart. A cell taken wins what it holds.
- **Scouts** fill the richest cells in reach first, three to a cell, and past that crowd them all. `All` is as many as those cells have places for. None is posted on the shell's ground: they stand at the Heart, and the cell shows them at work.
- **Acherontia's regions**, as in the prototype: a Veiled shaft with a few Plain cells, a Stone neck and upper tine, a lower tine Veiled and then Shrouded and rich in pollen. The plain player takes it in 511 minutes of focus where it took 516.
- **A level gives scouts less than other bees**, × 1.05, and the Heart's cell × 1.01. An ability's price is fixed and honey is not: at × 1.08 and × 1.07 the plain player ended Acherontia with 45 000 pollen, where every ability of three generations asks 1 470. It ends with about 4 000 now, has its first 10 within an hour, and 100 in about two.
- **☿'s Queen power** is on offer once the Dance floor is met, as every lever's is.
- **On the map**: a flower of five petals, quiet out of the scouts' reach, pale within it, honey while scouts bring from it. A scout is two wings. The hive's pollen stands over the buildings, at the right of their name, from Acherontia on.
- **The return report** says what was brought and won: `Pollen · +13.5`.

### Made exact: the first abilities (#486)

A trial *(the author, 2026-12-28: "maybe we try it and take it out if it's too much")*: ☿ has no job without pollen, and pollen buys nothing without these.

- **Where**: wherever pollen is, so from Acherontia on. A building offers its pair from its fifth level raised. The pairs of levels 10 and 15 and past them are not named anywhere until they are built (#487).
- **One is taken in tending**, for its price in pollen *(10 each, until the next section)*, and acts from the next second played. It is kept to the swarm; a hive at rest keeps its own.
- **Both**, where the planet's own shell has ever been banished, so an old save has those already. A shell that falls with the hive still on it counts at once.
- **What each does, settled by the build**:
  - Rich ground and a Honeyflow multiply, as Brood song and a High summer do. Under an Architect's Footings, Scaffolding adds nothing.
  - Quick studies' room is a third more of the whole room, free levels' among it, rounded down.
  - Foundations adds 0.015 to what a level of the Heart's cell multiplies each caste by: × 1.07 is × 1.085, the scouts' × 1.01 is × 1.025.
  - Spearhead's cell is the first of the front in the aim's order that the orders let the hive strike, whether or not the soldiers can beat it.
  - Rams halve what is left of a rating after a Breach.
  - Thick wax doubles the walls a cell holds, before a Buttress's one more. What is laid already counts for more walls at once.
  - Burning wax burns an eighth of a cell's full hold, the shell's heart among them, for each husk. A husk that dies under a Sanctuary burns too. A cell burnt to nothing is taken in the next second.
  - Unveiling sends one melissa to each cell that turns strike and that the soldiers would beat with one there, before the arms are placed as ever.
  - Waggle dance counts any cell with a scout on it, whatever else is there.
- **On the row**: the building's symbol stands in a cell, dotted before level 5, in outline while the offer waits, honey once the pollen is there, ink once taken. Pressed, it opens the pair under the row, in a session too, where it is only read. The level that brings an offer has pollen's flower beside its gain, and beside `Buildings` stands how many could be taken now.
- **A cell's class line** reads what it turns with Rams, and with melissae on it under Unveiling.
- **Sphere powers** lists the seven buildings, each with the shell that lets it have both, once pollen is met.

**What it does to the pace.** The plain player on Acherontia in 25-minute sessions, arriving with the powers its own climb has bought (most at level 3): 211 → 155 minutes of focus. The figures first given here, and the table, are of a hive with a level or two fewer of each *(found by #489)*: 511 → 331. They compare the abilities with one another, and say nothing of how long the shell lasts. With one ability alone that hive takes:

| | One | Or |
|---|---|---|
| Heart | Rich ground 467 | Open meadow 516 |
| Nursery | Brood song 475 | Quick studies 431 |
| Lodge | Foundations 390 | Scaffolding 489 |
| Armoury | Spearhead 467 | Rams 485 |
| Chandlery | Thick wax 517 | Burning wax 493 |
| Shrine | Choir 510 | Unveiling 500 |
| Dance floor | Full baskets 511 | Waggle dance 517 |

The second of every pair together: 399. A spread of ten minutes either way is noise.

**Known, and not solved**: seven abilities cost 70 pollen and the plain player has that within two hours, then ends with thousands. Until the later pairs are built, pollen past that buys nothing, and Full baskets is worth little. *(Answered by the prices of the next section.)*

### Made exact: an ability is a choice, and honey to begin with (2027-01-01)

From the author's play: with enough pollen both abilities of a building could be had at level 5, and nothing scaled, which "feels way too strong"; and the first session in a hive starts slowly.

- **Each ability costs × 3 the last the hive took** (`TUNING.abilities.dearer`; × 6 since research), so which comes first matters, and pollen is worth bringing all the way.
- **The second of a pair waits for level 25** (`TUNING.abilities.second`), where the acorn lets a building have both: pollen alone doesn't buy it. A scripted player raising its buildings evenly is there in session 6 of 11 on Acherontia and session 4 of 19 on Merops. One building raised ahead of the others is there sooner, which is the choice. The row says which level it waits for, and the button that brings that level has pollen's flower.
- **What a hive holds stays**, both of a pair among it. Only its next ability is priced by these.
- **Starting honey** (`TUNING.queen.stores`; save version 67) multiplies what the swarm gives the next hive, either slot's, and changes nothing in the one under way. Its row names the next hollow and the honey there, now and with a level more.

**What they do to the pace**: the plain player's falls move by 1% at most, Mellivora's from 62:44:46 to 62:50:34. In 25-minute sessions, by a scripted player with the Queen powers that climb has bought, abilities held after each of the first sessions:

| | At 10 each | × 3 the last |
|---|---|---|
| Acherontia | 8, all it may have | 3, 4, 5, 6, 7, 8 |
| Merops | 9, all it may have | 5, 6, 7, 9 |
| Aethina | 0, 10, all it may have | 0, 7, 9, 10 |
| Mellivora | not measured | 7, 12 |

And the cells held after the first session, by what Starting honey gives:

| | × 1 | × 10 | × 100 | × 1000 |
|---|---|---|---|---|
| Galleria | 5 | 19 | 23 | 26 |
| Braula | 20 | 21 | 22 | 25 |
| Acherontia | 14 | 14 | 15 | 18 |
| Merops | 9 | 9 | 9 | 11 |
| Mellivora | 7 | 8 | 9 | 10 |

It was built at × 4 a level and made × 10 the same day, before its release *(the author)*: past Galleria × 4 was all but not felt.

**Known, and not solved**: past Galleria Starting honey is a modest help, felt from its third level, for a building's level costs 3.5 times the last; and the pollen a hive brings grows with the Queen's powers, so from Merops up the prices hold the abilities back for a few sessions and no more.

### Made exact: research (#716)

From the author's play of Acherontia: few scouts had anything to do, more pollen came than could be used, and nothing was left to buy once the abilities ran out.

- **The scouts split themselves** (`splitScouts`): as many study as use what the rest bring and, within ten minutes, what the hive holds. So neither waits for the other, and every scout more makes it quicker. One fetches at the least, where there is pollen in reach. With nothing to study they all fetch. Filling the flowers first and sending the rest to study was tried and left the pollen at nothing and most scouts idle.
- **`All` of them** is the Dance floor's whole room while there is something to study, and the places at the pollen cells otherwise. Each is a worker not making honey, which is the price of more.
- **The queue** is set in tending, holds each thing once, and may hold what its building isn't at the level for yet: the scouts pass over it until it is. The other of a pair takes its place where the building may have one alone. Abilities go in before boosts. What is put into a study stays there when another is put first.
- **A boost** (`isEndless`) is open once its building has an ability, and goes back to the queue's end each time it is done. It multiplies what the building's caste does, as its lever reads.
- **A finished study acts from the next second**, in a session too.
- **Waggle dance** counts every cell scouts fly to were all of them fetching, so that studying takes nothing from it. Full baskets adds to what a scout brings and not to what it uses.
- **A pollen cell held** keeps a small flower, and scouts go to it after the richer ones of the shell's.
- **The swarm clears it all**, and keeps the order things were studied in, for `Same as your last hive`.
- **The screen** (`ResearchSheet.tsx`, key `r`): what is studied, its share and the time left, reckoned as the scouts will split themselves while the pollen held runs down, with the pollen cells in reach staying as they are (`secondsToStudy`); how many scouts study, how many fetch and what they bring; the queue; a row a building. Read in a session, set in tending.
- **The tutorial's card** on Acherontia, `Give your scouts something to study`, comes while nothing is queued and something may be.
- **The save is version 68.** Abilities had and pollen held stay, and nothing is queued.

**What it does to the pace**, in 25-minute sessions, by a scripted player with the Queen powers that climb has bought:

| | Freed after | Abilities held after each session | Boosts |
|---|---|---|---|
| Acherontia | 11 sessions, as before | 0, 4, 5, 5, 6, 7, 8 | 15 to 30 by the end |
| Merops | 16, from 19 | 0, 5, 6, 7, 8, 9 | 49 |

The plain player, climbing from a new game in 50-minute sessions, falls sooner the further it is, and through Mellivora inside every shell's band (#490's were set without research): Acherontia at 15:02:40 (15:12:30 before), Merops 22:31:12 (23:22:04), Aethina 31:10:12 (33:20:00), Philanthus 41:27:27 (45:07:22), Mellivora 55:18:29 (62:50:34). The hollows before Acherontia don't change.

At × 3 an ability every one was had by the fourth session, for research brings far more pollen than scouts did; hence × 6. With nothing ever studied Acherontia isn't freed in 16 sessions.

**To judge by playing**: whether the order is a real choice, whether the boosts are worth the scouts once the abilities are done, and whether studying should go on at Acherontia's very start, when three scouts are most of what a hive can spare.

### Made exact: what flies crosses gaps (#621)

From the author's reading of the later shells' maps: a range that follows the ground makes a winding shell's far side unreachable, and Onagers were built that did nothing.

- **Over gaps, in a straight line** (`flight` in `map.ts`): melissae's magic and a Spire's reach, an Onager's throw, an Obelisk's two cells, scouts, husks (whom a surge strikes first, and how long one flies), and every reach of a demon: what wakes it, what it picks, and the cells near it.
- **Along the ground still**: the front and what stands beside a cell, depth, the shell's unrest, the aim's order and the beeline, and where reliquaries lie. The hive walks.
- **No ground of a shell's holds more than its heart's depth gives it** (`fullShellHold`). A dead end that ran past the heart held more than the heart did: on Philanthus as first drawn, 15 cells deeper.
- **Magic is measured from the hive's ground**, where it was from the front's cells: the same but for gaps.

### Made exact: the early shells' numbers (#622)

Works, Heroes and abilities came after these shells were tuned, and made them quick: Braula fell sooner than Galleria. The plain player, from a new game, in 25-minute sessions; each shell's own time of focus:

| Shell | Before | Now | Cells lost |
|---|---|---|---|
| The Gate | 0:59 | 1:11 | 0 |
| Galleria | 2:28 | 3:09 | 5 |
| Braula | 1:41 | 3:04 | 9 |
| Acherontia | 2:27 | 4:47 | 9 |

- With 50-minute sessions: 1:25, 3:20, 3:41 and 6:12. On another seed: 1:11, 3:09, 3:20 and 4:42.
- **The longest flat** in any of them is 26 to 42 minutes.
- **The Gate's cells hold 1,400**, where they held 1,190.
- **These are measured on a climb from a new game**, each shell met with the powers the last one paid for. A Queen power is × 3 on its lever, so one level fewer of each about triples a shell's time, and numbers set against powers chosen by hand mislead.
- **A hive under way** on one of them keeps the hold its cells had, and they recover to the new one.

### Made exact: one vow, in rising levels (#623)

From the author's play: three vows were three boxes always ticked together, and a vow that took Queen levels away felt bad. A vow makes the shell stronger and its rules harsher, and takes nothing the player has.

- **One vow, with six levels, kept a shell at a time.** Under Plan the player takes it or sets it aside; there is no level to choose. A hive that swarms to a shell already banished is bound at the level after the last that shell has fallen under. It stands taken until it is set aside, and binds nothing on a shell never banished.
- **At level k the shell holds as the shell k places up the ladder**, from its first ground to its heart, on its own cells; its surges take as much wax as that shell's, never less than its own (`underVow` in `shells.ts`).
- **Each level adds a rule and keeps those below** (`VOW_RULES`, `TUNING.vows`):

| Level | Rule |
|---|---|
| I | Two more demons, from further down the formation's list. The Gate's and Galleria's lists have four more for it |
| II | Unrest starts four steps higher. The Gate, which sends no surges, sends them |
| III | The shell's ground recovers × 1.5 |
| IV | Two more demons again, and none is asleep |
| V | Ground the hive takes starts with no wax. A Footings' walls still count |
| VI | A demon that falls comes back at full hold after five minutes, unless the hive holds every cell beside it. Its cell counts down on the map |

- **It pays once a level**: half the first bounty of the shell it holds as, over what the retake pays (`vowBounty`). Galleria pays 30, 60, 120, 240, 480 and 960. Nothing is paid for levels skipped, as none can be.
- **Votum** is a shell banished under any level, **Triplex** under III or higher.
- **Measured** with the plain player on a climb from a new game, 45-minute sessions, hours of its own time. A level is about as hard as the first shell not yet beaten at that place, and quick a shell later:

| Shells banished | The next shell | Vows that hold as it does | Vows that hold a place lower |
|---|---|---|---|
| 2 | Braula 3.4 | Galleria I 2.8, The Gate II 2.8 | The Gate I 0.9 |
| 3 | Acherontia 6.1 | Braula I 9.6, Galleria II 8.7, The Gate III 8.5 | Galleria I 1.3, The Gate II 1.5 |
| 4 | Merops 8 to 9 (#489) | Acherontia I 8.3, Braula II 12.9, Galleria III 11.9, The Gate IV 11.2 | Braula I 4.5, Galleria II 3.9, The Gate III 3.9 |
| 5 | Aethina 10 | Merops I 10.8, Acherontia II 10.9, The Gate V 16.5 | |

- **A place further up than that is a wall**: The Gate V took 13 hours with four shells banished, and VI did not fall in 25. With six banished V takes 8.3, and VI did not fall in 16 (#489's numbers).
- **Vows pay for themselves, and no more**: a climb that keeps every level it can match reaches Acherontia's fall at 13.9 hours, and one that takes none at 14.2.
- **Save version 62**: the levels of the vows a shell fell under are added up, to VI at most, so three at I read III. A hive under way plays on with none, and a vow chosen for the next stands taken.

### Made exact: the shells from Merops to Mellivora (#489)

- **Two formations are drawn again** (the author, 2026-12-28): Aethina's ring and Philanthus's zigzag were corridors two cells wide, as most shells are, and a range that crosses gaps reads oddly on them. Both are open ground now, eleven and fifteen rows across, where the front is wide and the player picks the way. Merops and Mellivora keep the formations of #304 and the demons of #454.
- **New on all four** are the classes of their ground, their pollen cells and their numbers.
- **Each shell's road asks for both arms, in an order of its own.** Acherontia's is melissae, then soldiers.

| Shell | The road to its heart | Off the road |
|---|---|---|
| **Merops** | the bar Stone, Veiled, then Bulwark | each chevron asks for the arm the bar beside it leaves idle: Veiled, Stone, Shrouded |
| **Aethina**, the beetle's back: an oval eleven rows wide, its two wings parted by a seam | either wing, the upper Veiled and the lower Stone, so either arm may lead; then a belt of Bulwark across the whole back, one of Shrouded, and the ground beside the heart Guarded | the other wing |
| **Philanthus**, a fan opening from the Heart to fifteen rows, with eight burrows in it | bands across, as the beewolf's: Stone, Veiled, Bulwark, Shrouded, then Stone, and the ground beside the heart, in the upper corner, Guarded | the last band's lower half, Veiled |
| **Mellivora** | the bar in three lanes, Stone above, Veiled below, Plain and then Guarded between, so either arm leads; the rim Bulwark, the cup's floor Shrouded and then Stone; the far tooth Guarded, one cell wide | the near tooth Bulwark, the cup's far wall Shrouded |

- **Guarded ground is new** to a region here: until now it was the hearts' alone. It asks for both arms at once.
- **A hive already on the old ground of either** plays on there to its swarm, Plain and with no demon (`redrawn` in `shells.ts`). The next one lands on the new.
- **Pollen** is drawn on about one cell in seven, the most of it off the road, and little where the hive comes only as the shell falls.
- **Numbers**, first settings: base hold and growth a depth 100,000 × 4.4, 1,000,000 × 7.4, 10,000,000 × 7.4 *(#490)* and 100,000,000 × 5.8, each heart × 2.5. Open ground is shallower, so it climbs more steeply. Each begins with 36 bees and 900 honey, as Acherontia does; it was 12 and 160.
- **Their raids are their own.** Derived from Galleria's, a husk took 40 wax where Acherontia's took 3,000, and no cell was ever lost past it. A husk takes 60,000 wax × 1.9 a step on Merops, 500,000 × 2.1 on Aethina, 20 million × 2.2 on Philanthus and 100 million × 1.9 on Mellivora *(#490)*: little at first and steeply more as unrest climbs. With one flat price for all of a shell, whatever could threaten a grown hive took a new one's first cells back every six minutes for an hour.
- **Nosema and the shells past it are Plain**, with pollen by the seed and the stand-in's numbers, and can be played. Nosema falls in about 8 hours, sooner than Mellivora, until it has a design.

**Pace** (the plain player climbing from a new game, 25-minute sessions, abilities taken, its focus on each shell alone):

| Shell | Before | Now | `progression-map.md` |
|---|---|---|---|
| Merops | 2.9 h | 7.9 h | 7.5 h |
| Aethina | 3.3 h | 10.4 h | 10 h |
| Philanthus | 5.4 h | 10 h | 13.5 h |
| Mellivora | 6.7 h | 18.3 h | 18 h |

The longest it goes without taking ground is one to two and a half hours, late in each shell. In 50-minute sessions the four take 8, 9.7, 12 and 17.7 hours (#490). Another roll of deposits moves the first three by up to a tenth, and Mellivora by up to a sixth.

**To judge by playing**: whether shells this long are wanted; whether open ground is more fun than a road; and whether Mellivora's one-cell tooth is a finish or a wall.

### Made exact: the crossroads (#648)

From the author's play, 2026-12-29: the map, `Plan` and the hives' cells were hard to tell apart, and with two hives it was hard to say which hive, on which shell, a page was about. No rule of play changes, and no save.

- **The view beside the map is the `Crossroads`**, on screen and here *(`Plan`, #596)*. The Tree is what it opens.
- **The line over the hive screen begins with the places to be**: the crossroads, by an icon of its own, a signpost, then each hive as its split cell. One of them is marked, where the player is. A hive's cell opens its map, swapping to it if it is at rest. The `Map | Plan` switch is gone, and so is the sheet that set the two hives side by side.
- **One hive has its cell there too**, from the first shell banished, as the crossroads have.
- **A slot with no hive in it** is a bare cell with a broken edge, and opens the crossroads on the hive to begin.
- **The icon is honey once the hive may leave a shell banished.**
- **With a slot for a second hive, both stand at the head of the page**, each pressed to plan it, which swaps to it as everywhere; beside them, when they swap in a session. With one hive there is nothing to choose and nothing is drawn.
- **One shell is shown: the one the hive is on**, with what its sphere gives, then the next, smaller. For a hive not begun, the shell it begins on.
- **The Tree is a sheet**, opened under them. The shell chosen on it is read beside the figure with `Mark` and its sphere's power, active or once banished. The sheet of sphere powers is gone; the achievements stand under the Tree.
- **Each hive stands on its shell on the Tree** as a small cell of its Hero's, where a band of honey said it.
- **Keys**: `c` opens the crossroads (`t` still does), `m` the map.

### Made exact: the crossroads by themselves (#650)

From the author's play, 2026-12-29. No rule of play changes, and no save.

- **The tending panel is not shown at the crossroads.** With a hive to begin, the page was about one hive and the panel about another. So nothing is raised from there.
- **The Tree is drawn small on the button that opens it**: the shell the hive is on in its hue, the next ringed, the rest one quiet shade.
- **Keys that go round**: `q` the places on the line over the map, `e` the screens, `Shift` the other way; `,` the Settings. Spec 02, **Keys**.

### Made exact: the hollows of the Oak, and renown's mark (#652, #653)

The author's, 2026-12-29. No rule of play changes, and no save.

- **On screen a shell is a hollow and the Tree is the Oak** (ADR 0041). Who holds it is banished, the hollow is freed. This spec, the code and the saves keep their words.
- **Renown is drawn as one mark**, a cut gem in the colour of the Hero whose it is, after every amount of it: on the Heroes' page and its prices, in the return report, on the swarm's sheet.
- **The bar at the foot of the crossroads says what renown the next hive would earn its Hero**, beside the bounty: `0` where that Hero has it from that shell already, `none` with no Hero.

### Made exact: acorns (#655)

The author's, 2026-12-29. No rule of play changes, and no save.

- **A sphere's power is an acorn on screen** (ADR 0041), `active`, or `once freed`, with a drawing of its own: full of honey once held, in outline until then.
- **Regnum has no name on screen**: Galleria's acorn says that each new hive starts with extra cells.

### Made exact: the old comb (#693)

The author's, 2026-12-30: the slot should be explained in the world. No rule of play changes, nor its price.

- **The slot is an old comb** hung in Hekate's hall, torn. It is the last row of the Queen's sheet, with a picture of it, what Hekate says of it, what it does in one plain line, and its price *(the author, 2027-01-01: all that royal jelly buys for good is in one place; it stood at the crossroads' head before)*. Restored, the row stays and says so.
- **It is there from the second hollow freed**, or once the jelly covers it: at the first there is the Queen to see to.
- **Restored, a plate tells it, once**, and the page turns to the hive to begin. It is read again with the story. A save that had its slot already is told it at its next visit.

## Order of building

In the order a player meets it, each step playable in the app by the author before the next is tuned:

1. **Propylaia**: ☉ ♀ ♃ ♂, endless levels, crowding, training, the panel, the save. It takes out what it replaces.
2. **Lilith**: ♄, raids, wax. Queen powers and vows as above.
3. **Gamaliel**: ☽, magic, classes.
4. **Samael**: ☿, pollen, the three generations of abilities.
5. **The shells after**: classes and demons to Gha'agsheblah, then the re-derivation.

Steps 1 and 2 are the prototype's fourth round, played in the app instead.

## Done when

- Every rule above marked *played* or *agreed* is in the game, and no code or copy names what was cut (`src/words.test.ts`).
- Readouts equal play: the gain a row promises is what the next second makes.
- The author has played Propylaia to Samael in the app and given a verdict on each.
- The pace runner's hard checks pass on every shell: no flat stretch over 3 hours, no flicker.

### #552: the strike is a crosshair

From the author's play: things in a cell shifted to make room for each other, the demons and the rings above all, and the time left was small. Drawn two ways and chosen by the author. It moves no pace.

- **A crosshair in place of the rings** *(gone again: #558)*: six hairs from the cell's sides, closing on its middle in the same three steps.
- **One number**: the seconds left, in the middle of every falling cell, half as large again and more. `760`, never `12:40` *(minutes and hours on a slow one: #558)*. The line over the map says `next 21 s` and the card `falls in 760 s`, the same count.
- **Nothing in a cell makes room**: a demon, a casket or the shell's heart keeps its place and size and goes faint while the cell counts down; the grain is cleared for no strike; Buer's legs reach as far on a struck cell.
- **An edge's count** (`2/4`) stands in a corner of its own.

### #553: the thorns are the shell's own edge

From the author's play of #550: they were not sharp, their bases showed behind their line, its ends stuck out over the gaps, and they did not belong to the map.

- **No line but the cell's edge.** The barbs grow out of the shell's cell across the seam, in its hue, with the sheet's seam round them.
- **The surge's notch** is squared the same way, and a class's grain stops at the seam.

### #558: rings round the large countdown

From the author's play of #552: the crosshair did not read well, and a count of thousands was not legible. It moves no pace.

- **The three rings are back**, spread from the hold's line to round the number, at the same places in every cell. What #552 has of nothing moving for a strike stands.
- **The time left is three characters at most**: seconds under 1000, then minutes (`40m`), then hours (`1h`). The card gives it to the second.

### #561: the winding spreads behind the ground

From the author's play: over every woken cell, the winding was noise on ground that already carries a grain, demons and deposits, the more so far from the heart. The darkening stays. It moves no pace.

- **No cell has the winding on it** *(#564 has it differently)*. It lies behind them, in the space round the ground, and reaches out as far as the ground is woken.
- **Its arms open as they go**, so it is a whirl at the heart and a few long lines far from it.

### #564: the whirl keeps to the heart

From the author's play of #561: spread behind the whole ground, the winding pulled the eye and its movement filled the screen; it was missed on the cells beside the heart; and it stopped at the gaps between cells. It moves no pace.

- **It stays round the heart**, a few cells out at the most, a little farther with unrest, and turns half as fast. Its arms thin to nothing.
- **It lies over the cells beside the heart**, and no others.
- **The gaps between cells are gaps**: a cell's ground stops short of its edge, and the sheet shows between.
