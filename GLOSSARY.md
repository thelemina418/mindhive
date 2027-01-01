# Mindhive, the rewrite

The language of the rewrite adopted by ADR 0016: a hive that expands from its Heart into stronger and stronger shells, playing itself out during focus sessions. It binds new design work and the rewrite's code and copy. `docs/built/GLOSSARY.md` records the game as built, history only.

## Language

### The hive

**Hive**:
The player's own colony, grown from its Heart into the ground of a shell. Only the player's colony is ever called the hive.
_Avoid_: Base, colony, player hive

**Heart**:
The hive's fixed starting cell, grown from the player's first drop of attention, where bees hatch.
_Avoid_: Queen, core, base

**Cell**:
One hex of the map. Each cell is the hive's or a shell's. A cell the hive holds has a level, from 0 without end, which builders raise: it strengthens whatever happens on the cell, workers' honey, soldiers' strike, wax. The Heart's own cell strengthens every caste's work too. A cell the shell takes back keeps half its levels.
_Avoid_: Tile, slot, hex

**Depth**:
A cell's distance in cells from the Heart, counted along the ground and never across a gap. Deeper ground holds harder.
_Avoid_: Ring, distance, tier

**Lever**:
One of the seven things that make a hive strong, each owned by a planet: honey (☉), hatching (♀), raising cells (♃), strike (♂), wax (♄), magic (☽) and finding pollen (☿). A lever has one caste that works it and one building; honey, royal jelly and practice each raise it. Levers multiply each other, and none tops out.
_Avoid_: Stat, attribute, domain, strength kind (what the levers replaced)

**Bee**:
A member of the hive that acts on its own during focus sessions and breathers: harvesting, raising cells, fighting, laying wax, finding pollen. Every bee hatches a worker. Bees are a population that hatches by itself; none is bought or placed.
_Avoid_: Unit, minion, troop

**Brood**:
The hive's bees as a count that grows by itself at the hatching rate, a fraction at a time, so slow hatching still adds up. Nothing caps it: a stalled hive's brood keeps growing.
_Avoid_: Population (in copy), spawn, supply

**Caste**:
A kind of bee, one to a planet: worker, nurse, builder, soldier, chandler, melissa and scout. A bee hatches a worker and is trained into another caste by that caste's building. In tending the player says how many of each are wanted, and may turn bees back into workers. The hive never loses a bee but by giving it up to a comb.
_Avoid_: Class (that is a cell of hers), type, role, unit type

**Training**:
A building turning workers into its caste, one at a time, during sessions and breathers, up to what the player wants of them and no further than its room. The training queue says which bees come next. Two bees in five always stay workers.
_Avoid_: Recruiting, hatching (every bee hatches a worker), assigning, caste mix (what it replaced)

**Training queue**:
The list of the next bees to train, added one at a time: free workers go to its entries in order, and each bee trained takes its entry out. Empty, every caste short of what is wanted shares evenly. Set in tending and kept by the swarm.
_Avoid_: First (the prototype's switch), build queue, priority (that is the builders')

**Worker**:
☉'s caste, and what every bee hatches as: it makes honey on the held ground, the richest cells first.
_Avoid_: Forager, gatherer, drone (a male bee)

**Builder**:
♃'s caste, trained by the Lodge: it raises the levels of the hive's cells, where the builders' priority sends it. It costs no honey.
_Avoid_: Engineer, constructor, architect, drone (a male bee)

**Priority**:
The order that says which cells the builders raise first: deposits, the front, or the Heart. One for the whole hive, the Heart in a new game. Only a Work under way comes before it.
_Avoid_: Build-up order (what it replaced), queue, focus

**Room**:
The most bees of its caste a building can train and keep, which rises with its level. Workers have no room: they are every other bee.
_Avoid_: Cap, capacity, slots, limit, supply

**Places**:
How many bees work in full at one spot: workers at a cell, soldiers at an edge, melissae at a cell of the shell's. A bee past them crowds.
_Avoid_: Cap, slots, room (that is a building's)

**Crowd**:
What a bee does where the places are taken: it still works, at a quarter, or at half on a Granary or a Gatehouse.
_Avoid_: Overflow, wasted, idle, harry (what it replaced)

**Nurse**:
♀'s caste, trained by the Nursery: each one quickens the hatching.
_Avoid_: Breeder, drone (a male bee), healer, spawner, Queen

**Soldier**:
♂'s caste, trained by the Armoury: it strikes the shell's cells across the edges of the front.
_Avoid_: Warrior, fighter, guard, champion (a cut word)

**Chandler**:
♄'s caste, trained by the Chandlery: it lays wax on the hive's cells of the front.
_Avoid_: Wax-layer (its working name), guard, defender

**Melissa**:
☽'s caste, trained by the Shrine: it works magic on the shell's cells within two of the hive's ground, over gaps too. Plural melissae. The priestesses of Artemis and Demeter were called so, "bees".
_Avoid_: Mage, priestess, witch, caster

**Scout**:
☿'s caste, trained by the Dance floor: it brings pollen from the pollen cells near the hive's ground, and studies what is queued. Scouts share the two between them by themselves.
_Avoid_: Explorer, ranger, spy; scouting a shell (say mark)

**Post**:
The cell a bee works at: a worker's where it harvests, a builder's where it raises, a soldier's where it strikes, a chandler's where it lays wax, a melissa's at the Shrine, a scout's on its way to the pollen, a nurse's at the Nursery. A bee keeps its post until the hive needs it elsewhere, and travels there along held ground.
_Avoid_: Assignment, job, slot, target

**Order**:
A standing instruction the player gives the bees in tending, which they carry out during sessions without further input: how many of each caste are wanted, the training queue, the aim, a limit on unrest, one beeline, and the builders' priority.
_Avoid_: Command, script, behaviour, AI, gambit

**Aim**:
The order that ranks which of the shell's cells soldiers and melissae work on first: wide, toward deposits, toward the shell's heart, or along the beeline (ADR 0025). It was called the push.
_Avoid_: Push, strategy, direction, focus, target

**Thorns**:
The line on the map past which taking a cell of the shell's raises its unrest. The player may order the hive to stop at it: soldiers and melissae then leave alone every cell whose taking would.
_Avoid_: Border, threshold (that is Propylaia), tripwire; "halt" in copy (say "stop at the thorns")

**Limit on unrest**:
The order that sets how far soldiers and melissae may raise the shell's unrest: any unrest, up to a number, or no higher than it is, which is to stop at the thorns. They leave alone every cell whose taking would raise it past the limit. A swarm clears it.
_Avoid_: Cap, ceiling, threshold, halt

**Beeline**:
A chain of the shell's cells the player draws in tending, each beside the one before, the first beside the hive's ground. While the aim is the beeline, soldiers and melissae take its cells in order, up to and including the last; those who can't reach its next cell strike wide. Tapping one cell of the shell's draws the shortest beeline to it, and dragging draws an exact one. It keeps its shape if the shell retakes ground behind it, and is cleared by the player, by its last cell falling (the aim then goes back to what it was) or by the swarm. One at a time. It replaced the rally marker, and a beeline of one cell is what the marker was.
_Avoid_: Rally marker (what it replaced), direction (an avoided word for aim), path (that is the Tree's), route (a cut word), waypoint, target, pin

**Building**:
What trains a planet's caste and strengthens its work: the Heart, the Nursery, the Lodge, the Armoury, the Chandlery, the Shrine and the Dance floor, one of each. They are the Heart's: none stands on a cell of the map or can be lost to the shell (ADR 0036). Raised for honey, level by level, without end. It is not an actor: bees act, buildings strengthen.
_Avoid_: Tower, structure, module, glyph

**Free level**:
A level a planet's practice adds to its building in every hive, never bought: `12 + 3` works as 15 and is priced as 12. Half again in a session under that planet.
_Avoid_: Bonus level, blessing (what it replaced), buff

**Ability**:
One of two things a building offers at a set level, of which the scouts study one for this hive, never swapped. Each uses more pollen than the last the hive has. A planet's own shell, once beaten, lets its building take both of the first pair, the second at a higher level. The abilities of one level are a **generation**.
_Avoid_: Perk, talent, talisman (what it replaced), skill, upgrade; a Hero's (say Hero ability)

**Research**:
What a hive's scouts study with its pollen, in the order the player queues it in tending: the buildings' abilities, and each building's boost. It belongs to the hive and ends with its swarm (ADR 0045).
_Avoid_: Tech, technology, tech tree, science, the Research Center

**Boost**:
A building's research without end: a little more of its caste's work each time, for more pollen. A word for the docs and the code; on screen each goes by its own name (Sharper stings).
_Avoid_: Upgrade, perk; the word itself in copy

**Work**:
One improvement on one held cell, ordered by the player in tending and built by the builders in the session: a Granary, a Gatehouse, an Onager, a Trench, a Spire or an Obelisk. The Lodge's level sets how many a hive may have, and an Architect allows two more. It is lost with its cell. Plural Works. What a bee does is work, never "a work".
_Avoid_: Building (that is the Heart's), site, tile improvement, structure, district

**Hero**:
Who leads a hive: a leader with a story, a passive, Hero abilities and a tree of its own, chosen as a hive begins and kept to its swarm. Met in the story: the Warrior at the Gate, the Architect at Galleria, the Matriarch at Braula (ADR 0043).
_Avoid_: Champion (a cut word), class (that is ground's), character, commander, general

**Relic**:
The thing each Hero is found with: the Broken Sting, the First Cell, the Cradle. Drawn by its emblem, which stands for its Hero. Nothing is picked: which comes when is set (ADR 0043).
_Avoid_: Item, artefact, token, talisman, trophy

**Hero ability**:
What a Hero can set off in tending, which acts in the session after and then waits out its cooldown.
_Avoid_: Spell, skill, power (that is the Queen's); ability alone (that is a building's)

**Hero upgrade**:
One of the two changes renown buys a Hero ability, of which it takes one at a time. "Upgrade" alone is fine where the Hero ability is named.
_Avoid_: Fork, form (in copy), talent

**Renown**:
What a Hero earns when a hive it leads banishes a shell, once a shell, more for one further up the ladder. Each Hero has its own, and it buys that Hero's tree and nothing else. Never lost. Drawn as a cut gem in the Hero's colour.
_Avoid_: Experience, XP, level, reputation, fame, Hero points, royal jelly (that buys Queen powers)

**Quarry**:
The Warrior's Hero ability that makes one cell of the shell's take double.
_Avoid_: Mark (that is the player's choice of the next shell), target

**Cooldown**:
The focus time before a Hero ability may be set off again. Breathers don't count towards it.
_Avoid_: Recharge, timer, charge, energy

**Comb**:
A held deposit's own build-up, not a building: a level from 0, without end, raised in tending, from the panel, by giving up workers to it, more for each level. Each level makes the deposit's workers make more honey. It keeps its level when the cell is lost, and works again when the cell is retaken.
_Avoid_: Farm, mine, extractor, harvester, comb building

**Nursery**:
♀'s building, which trains nurses.
_Avoid_: Hatchery, creche, incubator, brood chamber

**Lodge**:
♃'s building, which trains builders.
_Avoid_: Wax works, workshop, guild, forge

**Armoury**:
♂'s building, which trains soldiers.
_Avoid_: Barracks, arsenal, garrison, war camp

**Chandlery**:
♄'s building, which trains chandlers.
_Avoid_: Wax works, fort, candle maker, wax building

**Shrine**:
☽'s building, which trains melissae. They work from the Heart, whose cell's level strengthens them in full.
_Avoid_: Temple, altar, mage tower, sanctum (a cut word)

**Dance floor**:
☿'s building, which trains scouts. In design docs the dance floor is also the name of the game's look (ADR 0024); in copy it is only ever the building.
_Avoid_: Scout lodge, watchtower, lookout

**Wax**:
What chandlers lay on the hive's cells of the front, in walls, against the shell's husks. It costs honey as it is laid, dearer as the shell's unrest rises. Wax is the hive's only answer to push back.
_Avoid_: Armor, defense, shield, recovery level, guard

**Wall**:
Wax enough to stop one husk as the shell's unrest stands. A cell holds three, and one just taken starts with one. As unrest rises a husk takes more, so the same wax is fewer walls.
_Avoid_: Layer, ring, barrier, rampart, ward (a word of the prototype's)

**Deposit**:
A cell richer than others: bees harvesting it make more honey. Deposits differ in yield, never in kind.
_Avoid_: Node, resource tile, mine

**Yield**:
How much more honey a deposit makes than ordinary ground: ×1, ×4 or ×8, rolled once when the shell is laid out and never changed.
_Avoid_: Richness, multiplier (in copy), bonus, rate

**Honey**:
What workers make and tending spends within an attempt, on buildings' levels and on wax. Cleared by a swarm.
_Avoid_: Gold, points, money

**Pollen**:
The hive's second resource, which lies only on the shell's ground and is brought back by scouts, or won when its cell is taken. It buys abilities. Cleared by a swarm.
_Avoid_: Rare resource, gems, mana, nectar

**Pollen cell**:
A cell of the shell's that holds pollen, part of its layout and seen from the first tending. Scouts bring from it without end while the shell holds it; taking it wins a lump and ends that.
_Avoid_: Marked cell (a shell is marked, not a cell), node, flower

### Shells

**Shell**:
A hive come apart: attention scattered and captured, where the hive is attention gathered. Each is averse to a sphere, and drawn in its own hue with its own sigil. On screen a shell is a **hollow** of the Oak, which taking its heart frees ([ADR 0041](docs/adr/0041-on-screen-a-shell-is-a-hollow-of-the-oak.md)); the first is the Gate and each after it is held by an enemy of bees, whose name it has (#598); the code, the saves, the specs and this glossary go on using the names of the qliphoth. It has no will, and a shell is always "it". Taking its heart banishes it. Shells differ by layout only (their size, deposits, demons and how hard they hold), never by a rule that covers the whole shell; only Choronzon has one.

| Here and in the code | On screen | What it is |
|---|---|---|
| Propylaia | The Gate | the way in |
| Lilith | Galleria | the wax moth |
| Gamaliel | Braula | the bee louse |
| Samael | Acherontia | the death’s-head moth |
| A'arab Zaraq | Merops | the bee-eater |
| Thagirion | Aethina | the hive beetle |
| Golachab | Philanthus | the beewolf |
| Gha'agsheblah | Mellivora | the honey badger |
| Choronzon | Nosema | the spore |
| Satariel | Varroa | the mite |
| Ghagiel | Ursus | the bear |
| Thaumiel | Vespa | the hornet |

_Avoid_: She or her (of a shell), enemy hive, rival hive, boss, level, stage

**Shell's heart**:
The deepest cell of a shell: the drop of attention it swallowed, as the hive's Heart grew from the player's own. Taking it banishes the shell and pays royal jelly.
_Avoid_: Core, boss cell

**Banish**:
What taking a shell's heart does: the shell goes back to its own habitation, and the sphere it covered is redeemed the first time. A banished shell is not destroyed. It gathers again, and may be attempted and banished again; the sphere stays redeemed. Where this glossary says a shell is defeated or falls, it is banished. Propylaia is passed, never banished.
_Avoid_: Defeat, kill, destroy, conquer (in copy)

**Demon**:
A cell of a shell's with something of its own, standing on a site of its formation and seen from the first tending. It changes its own cell or the cells near it, never the whole shell. Each kind is named for a spirit of the Goetia whose office is what it does. Ten kinds: Malphas, Bael and Buer, which any shell may hold, and seven that each belong to a planet's shell and press on that planet's lever: Vepar, Amdusias, Valefor, Focalor, Halphas, Raum and Vinea. A demon is of one of three shapes: on the shell's ground (its own cell or the shell's cells near it), on the hive's ground near it, or reaching (it picks the nearest of something the hive has). From Gamaliel on each kind has a class of its own. A vow stands more of them on a shell, and at its last level brings back those that fall. It was called an elite.
_Avoid_: Elite (its old name), boss, miniboss, guardian, special cell, spirit, champion (that is the hive's)

**Demon site**:
A cell of a formation where a demon may stand, each with its kind, in an order drawn once for the formation. A shell fills the first few; a vow fills further down the same list.
_Avoid_: Spawn point, slot, elite cell

**Malphas**:
The demon that holds half as much again as the shell's other cells. It was called stout.
_Avoid_: Stout, tough, armoured, heavy

**Bael**:
The demon that few soldiers can reach: only the first at each edge into it strikes in full. It was called close.
_Avoid_: Close, narrow, tight, shielded

**Buer**:
The demon beside which the shell's cells recover twice as fast, for as long as it stands. It does not mend itself. It was called mending.
_Avoid_: Mending, healer, regenerating, medic

**Halphas**:
The demon that sends husks of its own, at the hive's cell of the front nearest to it. It sleeps until the hive's front comes within three cells, stops when taken, and sends again if the shell retakes its cell. First met on Golachab.
_Avoid_: Sending, spawner, turret, tower, nest

**Focalor**:
The demon that chills: the hive's cells within two of it count half their levels, for as long as it stands. First met on Thagirion.
_Avoid_: Chilling, dampening, dampener, frost, drain

**Vepar**:
The demon that joins every surge: it sends a husk of its own with each, at the hive's cell of the front nearest to it. First met on Gamaliel.
_Avoid_: Night spawner, tide, moon demon

**Amdusias**:
The demon near which the shell is stirred up: while it stands within three cells of the hive's ground, the shell's unrest is two steps higher. First met on Samael.
_Avoid_: Alarm bell, trumpet, siren

**Valefor**:
The demon that steals: the held deposit nearest to it gives half its honey, for as long as it stands awake. It sleeps until the hive's front comes within three cells. First met on A'arab Zaraq.
_Avoid_: Thief, leech, tax

**Raum**:
The demon that throws down: the building the hive has raised highest works three levels lower, for as long as it stands awake. It sleeps until the hive's front comes within three cells. First met on Gha'agsheblah.
_Avoid_: Wrecker, saboteur, siege

**Vinea**:
The demon near which walls fail: the hive's cells within two of it hold one wall fewer. First met on Satariel. The spirit is also spelled Vine.
_Avoid_: Vine (it reads as the plant), wall breaker, sapper

**Reliquary**:
A cell of a shell's, away from the road to its heart, that pays the hive when it is taken: royal jelly the first time any attempt takes it, a large cache of honey on every attempt after. Placed by its layout and seen from the first tending.
_Avoid_: Bounty (that is a defeat's jelly), cache, treasure, chest, loot cell

**Front**:
The line where the hive's ground meets a shell's. A shell pushes back against it.
_Avoid_: Frontline, border, edge (that is one meeting of two cells on it)

**Edge**:
Where one held cell meets one cell of a shell's beside it. Soldiers strike across edges, four in full at each and the rest crowding, so a cell of the front with more held cells beside it can be struck harder.
_Avoid_: Side, face, border, lane

**Hold**:
How much a cell of a shell's resists being taken. Strike and magic both wear it down, and it recovers by itself. A cell whose hold reaches 0 becomes the hive's. A cell a husk takes back is the shell's at half its full hold. The hive's own cells have no hold: wax keeps them.
_Avoid_: HP, health, resistance (say rating), durability, ward

**Strike**:
The hold soldiers take off a cell of the front each second, each from the held cell it stands on, at that cell's level.
_Avoid_: Damage, DPS, attack

**Magic**:
The hold melissae take off a cell of the shell's each second. With strike, one of the hive's two arms.
_Avoid_: Spell, mana, damage, ward

**Rating**:
The percentage of strike, or of magic, that a cell of the shell's turns away.
_Avoid_: Resistance, armour, defence, ward

**Class**:
The name of a cell's two ratings: Plain turns neither, Stone turns magic, Veiled turns strike, Bulwark turns nearly all magic and some strike, Shrouded nearly all strike and some magic, Guarded half of both. Part of a shell's layout.
_Avoid_: Element, type, caste (that is a bee's)

**Open**:
A cell of the shell's worn to no hold that the hive does not touch yet. It heals nothing, and the hive takes it as soon as it touches it.
_Avoid_: Broken, breached, cleared, empty

**Push back**:
What a shell does against the hive's front: its heart sends husks, in surges. A shell that sends none presses nothing, as Propylaia.
_Avoid_: Counterattack, damage, aggression, press (the rate it was before ADR 0023), guard

**Surge**:
Husks sent together, each at a different cell of the front, the least wax first. Surges come sooner and larger as unrest rises.
_Avoid_: Raid (its name before ADR 0038), wave, attack, assault

**Husk**:
A bee of the shell's. The shell's heart sends them in surges; each flies to one of the hive's cells of the front and strikes it once. A cell with a wall loses it, and the husk dies. A cell without is the shell's again, at half its levels. A waking Halphas sends its own, and so does a Vepar with every surge. The Heart and the cells beside it are never struck.
_Avoid_: Enemy, enemy bee, drone, raider, wasp

**Unrest**:
How far a shell is stirred up: one number, a step for each cell the hive has come nearer its heart than it began (starting higher under a vow from its second level). With each step surges come sooner, a husk takes more wax, and wax costs more. It rises with ground taken, never with time. It is shown with what the next step brings.
_Avoid_: Alarm (its name before ADR 0038), heat (avoided under Vow too), threat, threat level, curse, aggro

**Stall**:
The state of a hive whose front holds still: its soldiers can beat no cell's recovery, or the shell's husks take ground back as fast as it is taken. A stall is never a loss: what the hive holds still harvests, and its brood keeps growing.
_Avoid_: Defeat, loss, stuck, wall

**Swarm**:
The hive leaving one shell, defeated or abandoned, for the marked shell. It is taken by hand in tending once any shell has fallen, from the foot of the crossroads, and confirmed on a sheet that says what the hive earned and what it leaves unearned: abandoning a shell that stands pays no bounty. A hive never swarms by itself. Honey, pollen, bees, buildings, abilities, ground and combs are cleared; everything permanent stays.
_Avoid_: Prestige, reset, rebirth, retreat, fly on (say swarm)

**Second hive**:
The hive in the slot bought with royal jelly, beside the one that plays. On screen the slot is the **old comb** at the crossroads, which is restored. One of the two is always **at rest**: nothing of it changes. Each has its own shell, Hero, honey, buildings and plan; royal jelly, Queen powers, renown and sphere powers are both's.
_Avoid_: Alt, save slot, reserve, backup, other save

**Swap**:
The two hives changing places. By hand and free in tending. In a session the other hive **takes over**, once at most: as the heart falls, or once every cell is taken, as the player chose.
_Avoid_: Auto-swarm (a hive never leaves its shell by itself), switch, rotate

**Attempt**:
A hive's time against one shell, from the swarm that brings it there to the next. The pacing law is judged per attempt.
_Avoid_: Run (in copy), round, game, life

**Ladder**:
The order in which shells open: Propylaia, the threshold; then ten named for the qliphoth, from Lilith to Thaumiel, with Choronzon between the seventh and the eighth of those ten. Thaumiel is the last named one. A shell's place on the ladder decides how hard it holds: each holds harder, and costs more, than the last, but for Choronzon, the biggest wall, which holds harder than the three supernal shells after it. A shell's size and formation are its own, not its place's. Defeating a shell for the first time opens the next, and redeems the sphere it is averse to.
_Avoid_: Levels, tiers, progression track, map list, numbered shell (retired)

**Formation**:
The shape of a shell's ground: where it runs, where it breaks off into gaps, narrows into passes or stands nearly apart as an island, joined to the rest by a single pass. Every cell of a formation is reached from the Heart along the ground. Shells differ most by their formation.
_Avoid_: Layout (that is the formation with its deposits, demons and holds), terrain, map shape, pattern

**Gap**:
A place inside a shell's formation that is not ground: no one holds it, nothing is struck, pressed or placed there, and bees never cross it. Two cells with a gap between them are not beside each other.
_Avoid_: Hole, void, wall (that is the contest's mark), water, terrain

**Pass**:
Ground one cell wide between wider ground, or the single cell joining ground that stands nearly apart.
_Avoid_: Corridor, choke, bridge, chokepoint

**Sigil**:
A shell's own mark, drawn on its heart and through its ground. It names the shell and adds no rule.
_Avoid_: Seal, glyph, icon, emblem, crest

**Propylaia**:
The threshold shell, first on the ladder and open from the start, averse to no sphere: small enough to fall within the first few sessions, so the whole loop is seen early. It is the gate Hekate keeps, at the Tree's foot. Taking its heart passes the gate, and the first passing opens Lilith. It can be attempted again like any shell.
_Avoid_: Naamah (its name before ADR 0020), tutorial, Shell 0, practice shell, intro level

**Hekate**:
The keeper of the gates, who tells the story (ADR 0042): a bee, and the Serpent's crown. She names herself Hekate of the Secret Hive once, and is Hekate after. She is old, fond of the player and a little unsettling, and she teaches nothing: that is the cards' and the Grimoire's. She is not a shell: she holds no ground and her heart is never taken.
_Avoid_: Hecate, narrator, tutor, tutorial, mascot, advisor

**Plate** (of the story):
One woodcut with the words under it. A telling is what a hollow says before it and after it is freed, a plate each, or the **meeting** with a Hero, two.
_Avoid_: Panel (the tending panel's word), cutscene, card (that is the tutorial's)

**Card** (of the tutorial):
One of five plain notes on what to do next: beginning a focus session, tending, taking a breather, swarming, planning at the crossroads. No part of the story. They were called rites, and were Hekate's.
_Avoid_: Rite, quest, tip, tooltip

**Redeem**:
What a shell's first defeat does to the sphere it is averse to. A redeemed sphere grants its virtue, for good: derived from the shells defeated, never stored and never lost. Malkuth is redeemed by Lilith's first defeat. A shell averse to no sphere redeems none.
_Avoid_: Unlock, restore, cleanse, purify, awaken

**Choronzon**:
The shell of Da'ath, in the Abyss between the seven lower shells and the three supernal ones: the hardest stall in the game, and the only shell with a rule of its own. It scatters the hive's beeline: while it is attempted none can be drawn, so it falls to the build alone. Its first defeat pays a larger bounty than its place would, and opens Satariel.
_Avoid_: Abyss boss, gatekeeper, final boss

**Satariel**:
The first supernal shell, averse to Binah, opened by Choronzon's first defeat. Its first defeat opens Ghagiel.
_Avoid_: Shell 8, first supernal boss

**Ghagiel**:
The second supernal shell, averse to Chokmah, opened by Satariel's first defeat. Its first defeat opens Thaumiel. Not Gha'agsheblah, the seventh shell.
_Avoid_: Shell 9, Gha'agsheblah (a different shell)

**Thaumiel**:
The last named shell, averse to Kether, opened by Ghagiel's first defeat. What comes after it is parked.
_Avoid_: Shell 10, final shell, last boss

**Completion**:
The hive taking every cell of a shell whose heart has fallen, which it plays on to do only when no shell is marked. A shell's first completion pays royal jelly; a later one pays nothing.
_Avoid_: Tribute (the trickle it replaced), clear, full clear, 100%

**Crossroads**:
The view of the hive screen where every hive is planned: which shell it goes to next, who leads it and its vow, with the Queen beside them. It opens the Tree. It stands first on the line over the map, by a signpost, left of the hives, from the first shell banished.
_Avoid_: Plan (that is the next focus session's), home, hub, base, menu

**Tree**:
On screen **the Oak** (ADR 0041). The ladder drawn as the Tree of Life, each named shell on the sphere it is averse to, there from the start and dark. Each sphere redeemed is lit, and the Serpent rises to it. Opened from the crossroads, it is where the player marks the next shell, and reads what each sphere gives.
_Avoid_: Bivouac (the pause between shells it replaced), map, shell list, level select

**Serpent**:
The snake that is the player in the story (ADR 0042), and the line drawn on the Tree from Propylaia's gate up through each sphere redeemed, in the order they were. It sheds its skin after each. On the Tree it shows the way climbed and does nothing. Hekate calls it little one; its pictures' words may say snake.
_Avoid_: Progress bar, path (parked, and another thing)

**Mark**:
The player's choice, at any time, of the shell the next swarm goes to: the marked shell. Unless the player marks another, it is the highest open shell, so one always is. It was called scouting.
_Avoid_: Scout (that is a bee), queue, next hive, target, choose (in copy)

**Vow**:
A hardship the player binds an attempt to, on a shell already beaten, for more of its bounty. One, in six levels, I to VI, each shell's kept in order: the vow is always met at the level after the last that shell fell under. At each level the shell holds as the one that many places up the ladder, and has every rule of the levels below and one of its own. It takes nothing the player has. Each level pays once a shell. Taken or set aside under Plan at any time, it stands until it is set aside, and binds each attempt on a beaten shell from the swarm that begins it. A vow kept is a shell defeated under it. It was three vows, Adamant, Vigil and Ascesis, each with levels of its own.
_Avoid_: Challenge, modifier, difficulty, heat, ascension; Adamant, Vigil, Ascesis, Legion, Unwalled (the vows it replaced)

### Permanence

**Royal jelly**:
Attention won back from a shell, and what lasts from one attempt to the next: paid by a shell's bounty when its heart is taken, by its first completion, and by a reliquary's first taking. Kept by the swarm and spent on Queen powers in any tending.
_Avoid_: Prestige points, reward, loot

**Bounty**:
The royal jelly a shell pays the moment its heart is taken: in full the first time, and little on any other defeat, with half the first bounty of the shell it holds as for a vow level first kept on it. A shell further up the ladder pays a larger first bounty.
_Avoid_: Reward, loot, prize

**Queen power**:
A lever strengthened for good with royal jelly, in any tending: seven, one a lever, each level multiplying it by the same large step and dearer than the last. In copy it is named for its lever's building. It is on offer once that building is first met, and acts at once. An eighth, **Starting honey**, is no lever's: it multiplies the honey every later hive begins with.
_Avoid_: Perk, prestige upgrade, talent, virtue (that is a sphere's)

**Virtue**:
What a redeemed sphere grants the hive, for good and for nothing. Malkuth's is Regnum; for each planet's sphere it is that the planet's building may take both abilities of its first offer. Derived from the shells defeated, never bought, stored or lost. On screen it is an **acorn**, which the Oak gives for a hollow freed (ADR 0041), and the Oak shows each beside its hollow.
_Avoid_: Queen power (that is bought with jelly), perk, tech, unlock

**Regnum**:
Malkuth's virtue, granted by Lilith's first defeat: every attempt starts holding more of the shell's shallowest ground, one cell more for each milestone of all the player's credited focus time. Its name is not on screen.
_Avoid_: Starting kit (a Queen upgrade of the game as built), head start, free cells

**Habit**:
An optional label under a planet, for the player's own record: any number to a planet, moved to another at any time. A session may carry one, given before it or after it. Focus time belongs to the planet it was focused under, so moving a habit moves no past time, and a habit changes nothing in the hive.
_Avoid_: Task, activity, skill, practice (a planet's focus time is that)

**Focus Pillar**:
A lasting domain of a person's life that focus time is given to: the word the Focus Engine uses, shared by every game on it. There are seven, one a planet, and the set is open to others. Mindhive shows a Pillar as its planet and never writes the word on a screen, since on the Tree of Life a pillar is Severity, Mercy or the Middle.
_Avoid_: Pillar in Mindhive's copy, habit class, category

**Own line**:
The player's own words for what a planet means in their life, shown on the session planner in place of what the planet suits.
_Avoid_: Description, note, bio

**Planet level**:
A planet's lifelong standing, earned by credited focus time under it (☉'s by all credited focus), on the game as built's thresholds. Each is a free level on the planet's building, in every hive. Never bought with honey or jelly and never lost. Derived from planet time, never stored.
_Avoid_: Planet XP, rank, tier

**Achievement**:
A one-time deed the player did, each multiplying one rate the hive already has by a small factor, for good. Derived from the shells defeated and under which level of the vow, and from the built save's deeds; never stored, so never lost, and gating nothing. The Tree lists those held and those still to earn, with their deeds.
_Avoid_: Milestone (a design-doc pacing term), trophy, badge, quest, unlock

**Votum**:
The achievement for a shell defeated under a vow, or a vow fulfilled in the game as built. It multiplies the wax each chandler lays.
_Avoid_: Vow kept (its working name), vow badge

**Triplex**:
The achievement for a shell defeated under a vow at III or higher. It multiplies each soldier's strike.
_Avoid_: Three vows kept (its working name), triple vow, hard mode

**Iterum**:
The achievement for a shell defeated a second time. It multiplies the honey each worker makes.
_Avoid_: Retaken (its working name), farming, repeat

**Transitus**:
The achievement for Choronzon defeated, or the Abyss crossed in the game as built. It multiplies the hatching.
_Avoid_: Crossing (its working name, and the plain words for the deed), Abyss badge

**Corona**:
The achievement for Thaumiel defeated. It multiplies the breather's rate.
_Avoid_: Kether (the sphere Thaumiel is averse to), crown badge, victory

**Examen**:
The achievement held only by an imported player whose built hive swarmed at least once. It multiplies the breather's rate.
_Avoid_: Old swarm (its working name), prestige, legacy

**Opus**:
The achievement held only by an imported player who made at least one Stone in the game as built. It multiplies the honey from deposits. "Stone" names the built deed here alone: in copy it is only ever a class of a shell's ground.
_Avoid_: Stone, Philosopher's Stone, magnum opus

**Apertum**:
The achievement held only by an imported player who unsealed at least one planet in the game as built. It divides the shell's recovery.
_Avoid_: Unsealed (its working name), unlocked, open

### Play cadence

Carried from the game as built (`docs/built/GLOSSARY.md`), with the meanings below.

**Focus session**:
A period of real-world focused work under one planet, always one, planned or untimed, during which the hive plays itself out without player input.
_Avoid_: Flow session, run, work session

**Plan**:
The planet and length the next focus session will use, and its habit if it has one, kept between sessions. Never the orders.
_Avoid_: Preset, setup

**Session planner**:
The sheet that begins a focus session: the seven planets to choose from, the length, a habit if the player wants one, and the breather it banks. What a planet means comes first, and what it strengthens after. Titled `Begin focus` on screen.
_Avoid_: Setup screen, start menu, session dialog

**Untimed**:
Describes a focus session with no planned length: its clock counts up.
_Avoid_: Open-ended, endless, free session

**Overrun**:
Describes a planned focus session that has run past its length. All of it counts, up to the longest session allowed. A setting, on by default.
_Avoid_: Overtime, extra time, bonus time

**Away time**:
Focus time while the game's tab was hidden, or not running at all, that is held, not credited or played, until the honesty report is answered.
_Avoid_: Idle time, AFK

**Honesty report**:
The one question asked at the end of a focus session that held away time, before the return report: `Were you still focusing?`. `Yes, count it` credits and plays the held time; `No, leave it out` drops it. Nothing already credited is taken back.
_Avoid_: Check-in, confirmation, audit, prompt

**Breather**:
A timed step away from the screen, banked at the end of a focus session. While it runs, the hive and the shell's husks both play on twice as fast as in a focus session. One left early pays only the time already elapsed.
_Avoid_: Break, rest, pause

**Intention**:
A player-set daily target of focus time for a planet, tracked in the Almanac. It has no effect on the hive.
_Avoid_: Daily goal, quota, streak

**Tending**:
The time between focus sessions, when the hive is frozen and the player decides: what to raise, which bees are wanted, the orders, and abilities.
_Avoid_: Upgrade mode, shop, edit mode, build phase

**Return report**:
What the hive did while the player was away, shown after every focus session and breather: ground taken and lost, deposits, honey, bees, cell levels raised, wax and what it cost, the distance to the shell's heart. Readouts only, and only what changed.
_Avoid_: Summary, recap, offline report, results

**Goal**:
The single line that always names the next thing worth reaching, something the player can see. Exactly one is shown.
_Avoid_: Quest, objective, mission, task

**Pivot point**:
A tending where the right move changes what the hive does: bees moved to other work, or something new opened. A tending where the only move is the next level of what the hive already has is not one. Every tending of the first four hours is meant to be a pivot point (ADR 0019).
_Avoid_: Decision point, choice point, turning point, milestone

**Flat stretch**:
Credited time within one attempt in which nothing new becomes reachable. Something new is a ground event: a deposit taken, a new depth reached (the first cell the hive holds at a deeper depth) or a shell falling. A building's level, an ability or a comb level is not. The pacing law allows no flat stretch longer than 3 hours. A stall may last longer, if a ground event comes within it.
_Avoid_: Gap, dead zone, grind

### Interface

**Grimoire**:
The voluntary reference: a page for each idea, drawn as the map draws it, listed once what it explains has been met. Nothing forces the player into it.
_Avoid_: Encyclopedia, help, tutorial, codex, wiki

**Profile**:
The player's name and how their snake is drawn, on a card with their progress that can be saved as a picture. Its looks are earned by hollows freed, and touch nothing of the hive.
_Avoid_: Avatar, account, character sheet, skin shop

**Almanac**:
The planning view: focus time, intentions and history by planet, each planet's habits inside it. Nothing in it affects the hive.
_Avoid_: Planner, dashboard, stats page, journal

**Inspector**:
The fixed readout beneath the ledger that names whatever the player has clicked, or, on desktop, is pointing at, and gives its full readout. A click pins it; pointing only previews.
_Avoid_: Tooltip, popover, details drawer, panel

**Notch**:
One of one to three marks cut into a front cell's hold arc, saying how hard it is struck or pushed back against how fast it recovers: one, it holds; two, it falls slowly; three, it falls.
_Avoid_: Pip, tick, danger level, warning

**Session bar**:
The fixed bar at the top of every screen that reports the mode of play, shows the clock, and holds the one action that moves the cadence on.
_Avoid_: Header, toolbar, console

**Ledger**:
The strip beneath the session bar that shows the hive's stores and the front's word: honey, bees, royal jelly once there is any.
_Avoid_: Resource bar, HUD, stats

**Sigil** (Hekate's):
Her wheel folded into comb, one unbroken line in three equal parts with a bee in the middle, over which she says her name. The **mark** is the game's own: the same bee on a black cell. The **great seal** is the wheel in a ring of torches and keys, kept for beginning again and the ending (ADR 0043).
_Avoid_: Logo (say mark), a shell's sigil (that is on its heart)

**Opening**:
The story's first plates, shown once, before the first screen: the Oak and its rot, Hekate, the one cell of honey that is the player's attention, and the Gate. It says nothing of how the game works; the cards and the Grimoire's first page, How it plays, do. It may be read again from the Tree.
_Avoid_: Tutorial, onboarding, intro, tour

**Carried plate**:
The one quiet plate, shown once after the Opening, listing each planet's level and the free levels it gives, for a save that already held one when it arrived (an imported player, or an older save with enough planet time), and the achievements the built save's deeds award. A new game never owes it. Its state is two marks, each owed, seen, or never owed (`CarriedPlate`): the save's `carried` for the planets' lines, and `carriedDeeds` for the achievements' lines. One plate shows whichever lines are owed, once.
_Avoid_: Import plate (an older save sees it too), welcome back, summary screen

### Parked

Words for things designed and set aside until the seventh shell is right (`docs/design/parked.md`, spec 09). Not to be used in new code or copy. Their entries are as they were written, before the deeper hive.

**Aeon**:
One passage of the ladder, from Lilith to Thaumiel. When Thaumiel has fallen the player may begin the next: the ladder closes back to Lilith, every shell holds harder than in the Aeon before, and royal jelly and the Queen powers are cleared. Virtues, redeemed spheres, everything a planet gives, achievements, the vow levels opened, ambrosia, the arcana and the instincts are kept. Begun by the player on the Tree, never by itself. Thaumiel's fall pays ambrosia, once an Aeon.
_Avoid_: Circuit (its working name), prestige, reset, rebirth, ascension, New Game+, cycle, loop

**Ambrosia**:
What lasts from one Aeon to the next: paid by Thaumiel's fall, once an Aeon, more for each vow level fulfilled in that Aeon. It buys arcana, which nothing clears. Honey is cleared by a swarm, royal jelly by a new Aeon, ambrosia by nothing.
_Avoid_: Stone (that is a class of ground), omega honey, mead, prestige points, essence

**Arcanum**:
A power bought with ambrosia, in any tending, level by level, each level dearer than the last, and kept through every Aeon. An arcanum acts on the Aeon itself (what a new one clears, where it starts, how high a thing may go), never on a rate of the hive's. Four: Memoria, Fastigium, Unitas and Praecursio. Plural arcana.
_Avoid_: Queen power (that is bought with jelly and cleared by an Aeon), ambrosia power, perk, relic, upgrade tree

**Memoria**:
The arcanum under which a new Aeon keeps levels of every Queen power, one more for each of its levels.
_Avoid_: Keepsake, legacy, carry-over

**Fastigium**:
The arcanum under which every building may be built higher than its top level, one level more for each of its levels.
_Avoid_: Level cap, max level

**Unitas**:
The arcanum under which every virtue counts one rank higher, for each of its levels. Somnium still stops at seven.
_Avoid_: Kether's virtue (Kether grants none), crown

**Praecursio**:
The arcanum under which the player may begin an Aeon with its first shells already fallen and their bounties paid, one more shell for each of its levels. Taken or left each time an Aeon begins.
_Avoid_: Skip, head start, fast travel

**Instinct**:
An order the hive follows by itself once an Aeon's completion has granted it, set up in tending and switched on or off there. It acts in a session only on what the hive already does by itself. Granted, never bought. One so far: Industria.
_Avoid_: Convenience (its working name), automation, auto-buy, QoL

**Industria**:
The instinct granted by the first Aeon completed: the hive spends for itself. It buys strength levels of the kinds the player has switched on, and raises comb levels when its workers are a set multiple of what the level asks. Each half has its own switch.
_Avoid_: Auto-buy, autobuyer, auto-comb

**Path**:
One of the twenty-two lines between two spheres on the Tree, named by its Hebrew letter. Each carries a virtue of its own: one rule, with no ranks, that joins its two spheres' virtues, opened for good when both spheres are redeemed and always on. It may read its spheres' ranks, so it grows as they do. The three paths into Kether (Aleph, Beth, Gimel) open when Thaumiel first falls, and raise their one sphere's virtue a rank for each Aeon completed.
_Avoid_: Route (a cut word), link, synergy, combo, chord, numbering paths

**Numbered shell**:
A shell past Thaumiel, named only by its place on the ladder (`Shell 11`, `Shell 12`, …), averse to no sphere, each opened by the first defeat of the one before, without end. Its formation is generated by rule; its size stays one the map can show at a glance, and it grows harder by its formation, in how hard it holds and in its prices.
_Avoid_: Endless shell, infinite level, New Game+

### Cut by the deeper hive

Spec 09 replaced these, and none goes in new code or copy.

- **Out of the game**, but for the migrations that read old saves. #474: champion, nectary, harrying, kit, talisman, blessing, option, the Queen power Temenos, and the virtues Somnium, Silentium, Ubertas, Claritas, Fortitudo, Largitas, Constantia and Sapientia. #475: the strength kinds (Foragers, Craft, Stingers, Wax processing, Brood as a kind), propolis, site, deployment, build-up order, caste mix and soldiers' share. #476: warmth, a cell's top level, and room on the ground (now places). #479: scaffold (Scaffolding is an ability of the Lodge), walls to keep, and wax laid by workers. #480: the Queen powers Fecund, Viaticum and Quickening, and scouting a shell (now marking).
