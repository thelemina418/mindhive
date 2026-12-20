# Mindhive, the rewrite

The language of the rewrite adopted by ADR 0016: a hive that expands from its Heart into stronger and stronger shells, playing itself out during focus sessions. It binds new design work and the rewrite's code and copy. `docs/built/GLOSSARY.md` records the game as built, history only.

## Language

### The hive

**Hive**:
The player's own colony, grown from its Heart into the ground of a shell. Only the player's colony is ever called the hive.
_Avoid_: Base, colony, player hive

**Heart**:
The hive's fixed starting cell, where bees hatch.
_Avoid_: Queen, core, base

**Cell**:
One hex of the map. Each cell is the hive's or a shell's. A cell the hive holds has a level, 0 to 3, which builders build up: a built-up cell passes on more warmth, has room for more workers and gives each of them more honey. Ground just taken is at level 0.
_Avoid_: Tile, slot, hex

**Depth**:
A cell's distance in cells from the Heart, counted along the ground and never across a gap. Deeper ground holds harder and pushes back harder.
_Avoid_: Ring, distance, tier

**Warmth**:
What the Heart gives the hive's ground: full at the Heart, and less across every held cell on the way out, less lost across a built-up one. A soldier strikes at the warmth of the cell it stands on, and a nurse or a lodge's builder works at the warmth of its building's cell. It is why the hive builds up the ground behind its front.
_Avoid_: Strength (that is what honey buys), aura, range, supply, power

**Bee**:
A member of the hive that acts on its own during focus sessions and breathers, following the hive's orders: taking ground, fighting, harvesting, building up. Bees alone can carry the hive forward without any building. Bees are a population that hatches by itself; none is bought or placed.
_Avoid_: Unit, minion, troop

**Brood**:
The hive's bees as a count that grows by itself at the hatching rate, a fraction at a time, so slow hatching still adds up. Nothing caps it: a stalled hive's brood keeps growing. Brood is also a strength kind: each level multiplies the hatching rate, and the extra bees hatch to the caste mix.
_Avoid_: Population (in copy), spawn, supply

**Caste**:
A kind of bee: worker, builder, soldier and nurse, all four from the first tending. The player sets the hive's caste mix. For nurses and builders: a number that new bees are hatched up to, or all the room the hive has for them, and the order the two are offered a new bee in. Every other bee is a worker or a soldier, by the soldiers' share of the two, which the hive keeps to; it may be told never to keep more soldiers than the front can use. In tending the player may also move bees from one caste to another. The hive never loses a bee.
_Avoid_: Class, type, role, unit type

**Builder**:
The caste that builds up the hive: its held cells, level by level, and the buildings the player has ordered built up. The hive has room for four, and a lodge makes room for more. Building up a cell costs no honey; a building's level does.
_Avoid_: Engineer, constructor, architect, drone (a male bee)

**Room**:
How many bees of a caste the hive has work for now: workers by the held ground and its levels, soldiers by the edges of the front, builders and nurses by their buildings. Room never limits the hatching. No bee joins the builders or the nurses past their room; a worker past the workers' room waits, and a soldier past the soldiers' harries.
_Avoid_: Cap, capacity, slots, limit, supply

**Nurse**:
The caste that quickens the hatching: each nurse adds to it, at the warmth of its nursery's cell, before the brood's strength and Quickening multiply it. Nurses neither harvest, strike nor guard. The hive has room for nurses only in its nurseries.
_Avoid_: Breeder, drone (a male bee), healer, spawner, Queen

**Post**:
The cell a bee works at: a worker's where it harvests, a builder's where it builds up, a soldier's where it strikes, harries or guards, a nurse's at its nursery. A bee keeps its post until the hive needs it elsewhere, and travels there along held ground.
_Avoid_: Assignment, job, slot, target

**Order**:
A standing instruction the player gives the bees in tending, which they carry out during sessions without further input: the caste mix, where to aim, one beeline on the map, which buildings the builders build up and in what order, how many walls to keep, and whether the hive trains its champions.
_Avoid_: Command, script, behaviour, AI, gambit

**Aim**:
The order that ranks which cells of the front soldiers strike: wide, toward deposits, toward the shell's heart, or along the beeline (ADR 0025). It was called the push.
_Avoid_: Push, strategy, direction, focus, target

**Beeline**:
A chain of the shell's cells the player draws in tending, each beside the one before, the first beside the hive's ground. While the aim is the beeline, soldiers, and the champions with them, take its cells in order, up to and including the last; those who can't reach its next cell strike wide. Tapping one cell of hers draws the shortest beeline to it, and dragging draws an exact one. It keeps its shape if she retakes ground behind it, and is cleared by the player, by its last cell falling (the aim then goes back to what it was) or by the swarm. One at a time. It replaced the rally marker, and a beeline of one cell is what the marker was.
_Avoid_: Rally marker (what it replaced), direction (an avoided word for aim), path (that is the Tree's), route (a cut word), waypoint, target, pin

**Building**:
Something the hive raises on one held cell, which then holds no workers. It strengthens what happens on its cell or makes room for a caste. It is not an actor: bees act, buildings strengthen. A building costs propolis and no honey. It has a level, 1 to 5, which builders build up for honey; a level past 3 also asks something of the map around it.
_Avoid_: Tower, structure, module, glyph

**Comb**:
A held deposit's own build-up, not a building: a level from 0, without end, raised in tending by giving up workers to it, more for each level. Each level makes the deposit's workers make more honey and gives its cell room for more of them. It keeps its level when the cell is lost, and works again when the cell is retaken.
_Avoid_: Farm, mine, extractor, harvester, comb building

**Nursery**:
A building that makes room for nurses, three for each of its levels. Its nurses work at its cell's warmth, so it is worth most near the Heart.
_Avoid_: Hatchery, creche, incubator, brood chamber

**Lodge**:
A building that makes room for builders beyond the hive's own four, four for each of its levels. Its builders work at its cell's warmth.
_Avoid_: Wax works (its working name; wax is what workers lay), workshop, guild, forge

**Armoury**:
A building with room for one champion for each of its levels. Where it stands changes nothing but the workers its cell no longer holds, so it is worth placing on the poorest ground.
_Avoid_: Barracks, arsenal, garrison, war camp

**Champion**:
A bee trained from a soldier for honey, each dearer than the last, as far as the hive has room for them: one for each armoury level, and one more by ♂'s grant. The hive trains one by itself during a session when there is room and honey, unless the player has told it not to; in tending the player trains by hand. Champions go together, by themselves, to where the aim points, and follow the beeline as soldiers do. One more soldier for each champion may strike across every edge of the cell they stand on and of the held cells beside it.
_Avoid_: Commander, hero, general, captain, demon (that is a cell of a shell's), spur (a building the rewrite retired)

**Chandlery**:
A building that lets every cell of the hive's hold one more wall for each of its levels, wherever it stands. A cell just taken starts with one more wall for each level too.
_Avoid_: Wax works (the lodge's old working name), fort (a building the rewrite retired, ADR 0023), candle maker, wax building

**Nectary**:
A building that stands between deposits, never on one, and makes each held deposit beside it give more honey, multiplied with a comb's there. It is worth most beside the most deposits. A deposit's yield is unchanged. Granted by ♀'s level.
_Avoid_: Gilding (its working name), refinery, mine, bonus

**Placement**:
The player putting a building on a cell, in tending and nowhere else. It needs its propolis free. On held ground the building stands at once; on the shell's ground it is a site. Standing buildings move only by placement.
_Avoid_: Build, deploy (that is the hive's act), drag

**Site**:
A building placed where it can't stand yet, on the shell's ground. It holds its propolis from the moment it is placed. The map shows it faint. The hive raises it during a session, without the player, once the ground is held. A building on a cell the shell takes back stands down to a site, keeping its level and its points, and rises again at that level when the hive retakes the cell. The map itself is the hive's plan; there is no list.
_Avoid_: Build plan, queue, blueprint, ghost, order (that is the bees')

**Deployment**:
The hive raising a site during a session or breather, without the player.
_Avoid_: Placement (the player's act in tending), spawn, build

**Propolis**:
The budget that the hive's standing buildings may cost in all, counted in whole measures. Propolis is all a building costs; a rarer building costs more of it, and each further copy of a kind costs more than the one before. A budget, not a store: a building taken down frees its propolis. Made of three parts: a fixed base; propolis bought with honey within an attempt, a measure at a time, each dearer than the last; and propolis granted by planets' levels. A swarm clears what was bought and keeps the planets'.
_Avoid_: Allowance (its name before #406), slots, cap, supply, inventory, points (in copy)

**Strength**:
What honey buys the hive within an attempt, in tending: repeatable levels of a kind, each strengthening one effect the map shows by the same step, each costing more than the last. Several levels of one kind may be bought at once, never several kinds. Never sold back; cleared by a swarm.
_Avoid_: Upgrade, buff, tier, perk, power (that is a Queen power)

**Foragers**:
The strength kind that multiplies the honey each worker makes.
_Avoid_: Harvest level, income, gatherers, yield (that is a deposit's)

**Craft**:
The strength kind that multiplies each builder's work, on cells and on buildings.
_Avoid_: Build speed, construction, masonry, labour

**Stingers**:
The strength kind that multiplies each soldier's strike, so struck cells fall sooner.
_Avoid_: Attack, damage, weapons, strike level

**Wax**:
What workers lay on the hive's cells of the front, in walls, against the shell's husks. Workers lay wax before they make honey, a few to a cell, each at its cell's warmth. Laying costs no honey. Wax is the hive's only answer to push back.
_Avoid_: Armor, defense, shield, recovery level, guard

**Wall**:
A measure of wax on a cell of the hive's: a cell holds a few walls, and one more for each chandlery level. A husk empties walls from the outermost inward. A cell just taken starts with walls enough for one husk. The player says how many walls the hive keeps on each cell of the front, or leaves it to keep every wall a cell can hold. On the map, the hive's side of the front shows its cells' walls, as the shell's side shows hold.
_Avoid_: Layer, ring, barrier, rampart

**Scaffold**:
What a wall stands on. The hive raises a wall's scaffold for honey, by itself, when the cell's other walls are full and the honey in hand covers it; then workers fill the wall with wax. A higher wall's scaffold costs more, and every scaffold costs more as the shell's alarm rises. A wall a husk empties loses its scaffold.
_Avoid_: Frame, foundation, slot

**Wax processing**:
The strength kind that multiplies the wax each worker lays.
_Avoid_: Wax (that is what is laid), wax level, wax works

**Deposit**:
A cell richer than others: bees harvesting it make more honey. Deposits differ in yield, never in kind.
_Avoid_: Node, resource tile, mine

**Yield**:
How much more honey a deposit makes than ordinary ground: ×1, ×4 or ×8, rolled once when the shell is laid out and never changed.
_Avoid_: Richness, multiplier (in copy), bonus, rate

**Honey**:
The one in-run currency, harvested by bees and spent during an attempt on the hive's strength, its propolis and its buildings' levels. Cleared by a swarm.
_Avoid_: Gold, points, money

### Shells

**Shell**:
A rival hive the hive attacks, each named for a qliphah and averse to a sphere, and each drawn in its own hue with its own sigil. Taking its heart defeats it. Shells differ by layout only (their size, deposits, demons and how hard they hold), never by a rule that covers the whole shell; only Choronzon has one.
_Avoid_: Enemy hive, rival hive, boss, level, stage

**Demon**:
A cell of a shell's with something of its own, standing on a site of her formation and seen from the first tending. It changes its own cell or the cells near it, never the whole shell. Each kind is named for a spirit of the Goetia whose office is what it does. Ten kinds: Malphas, Bael and Buer, which any shell may hold, and seven that each belong to a planet's shell and press on that planet's domain: Vepar, Amdusias, Valefor, Focalor, Halphas, Raum and Vinea. A demon is of one of three shapes: on her own ground (its cell or her cells near it), on the hive's ground near it, or reaching (it picks the nearest of something the hive has). A later Aeon, and the vow Legion, stand more of them on a shell. It was called an elite.
_Avoid_: Elite (its old name), boss, miniboss, guardian, special cell, spirit, champion (that is the hive's)

**Demon site**:
A cell of a formation where a demon may stand, each with its kind, in an order drawn once for the formation. The first Aeon fills the first few; a later Aeon and the vow Legion fill further down the same list.
_Avoid_: Spawn point, slot, elite cell

**Malphas**:
The demon that holds half as much again as her other cells. It was called stout.
_Avoid_: Stout, tough, armoured, heavy

**Bael**:
The demon that few soldiers can reach: two may strike across each edge into it, and a champion adds none. It was called close.
_Avoid_: Close, narrow, tight, shielded

**Buer**:
The demon beside which her cells recover twice as fast, for as long as it stands. It does not mend itself. It was called mending.
_Avoid_: Mending, healer, regenerating, medic

**Halphas**:
The demon that sends husks of its own, at the hive's cell of the front nearest to it. It sleeps until the hive's front comes within three cells, stops when taken, and sends again if she retakes its cell. First met on Golachab.
_Avoid_: Sending, spawner, turret, tower, nest

**Focalor**:
The demon that chills: the hive's cells within two of it lose warmth twice as fast, for as long as it stands. First met on Thagirion.
_Avoid_: Chilling, dampening, dampener, frost, drain

**Vepar**:
The demon that sends husks of its own only during a breather, at the hive's cell of the front nearest to it, however far away it stands. First met on Gamaliel.
_Avoid_: Night spawner, tide, moon demon

**Amdusias**:
The demon near which she is roused faster: taking a cell of hers within two of it raises her alarm one step more. First met on Samael.
_Avoid_: Alarm bell, trumpet, siren

**Valefor**:
The demon that steals: the held deposit nearest to it gives half its honey, for as long as it stands awake. It sleeps until the hive's front comes within three cells. First met on A'arab Zaraq.
_Avoid_: Thief, leech, tax

**Raum**:
The demon that throws down: the hive's building nearest to it counts one level lower, for as long as it stands awake. It sleeps until the hive's front comes within three cells. First met on Gha'agsheblah.
_Avoid_: Wrecker, saboteur, siege

**Vinea**:
The demon near which walls fail: the hive's cells within two of it hold one wall fewer. First met on Satariel. The spirit is also spelled Vine.
_Avoid_: Vine (it reads as the plant), wall breaker, sapper

**Reliquary**:
A cell of a shell's, away from the road to her heart, that pays the hive when it is taken: royal jelly the first time any attempt takes it, a large cache of honey on every attempt after. Placed by her layout and seen from the first tending.
_Avoid_: Bounty (that is a defeat's jelly), cache, treasure, chest, loot cell

**Front**:
The line where the hive's ground meets a shell's. A shell pushes back against it.
_Avoid_: Frontline, border, edge (that is one meeting of two cells on it)

**Edge**:
Where one held cell meets one cell of a shell's beside it. Soldiers strike across edges, at most four across each, so a cell of the front with more held cells beside it can be struck harder.
_Avoid_: Side, face, border, lane

**Hold**:
How much a cell of a shell's resists being taken. Strike wears it down, and it recovers by itself. A cell whose hold reaches 0 becomes the hive's. A cell a husk takes back is hers at half its full hold. The hive's own cells have no hold: wax keeps them.
_Avoid_: HP, health, resistance, durability

**Strike**:
The hold soldiers take off a cell of the front each second. Each soldier strikes across an edge, at the warmth of the held cell it stands on.
_Avoid_: Damage, DPS, attack

**Harry**:
What soldiers do when the front has no room for them: together they slow the recovery of the cell the aim points at, each by a little and never by more than half.
_Avoid_: Siege, harass, sap, weaken

**Push back**:
What a shell does against the hive's front: her heart sends husks. A shell that sends none presses nothing, as Propylaia.
_Avoid_: Counterattack, damage, aggression, press (the rate it was before ADR 0023), guard (no soldier stands back)

**Husk**:
A bee of the shell's. Her heart sends one at a cadence; it flies to the hive's cell of the front with the least wax and strikes it once. A waking Halphas sends its own, at the front cell nearest to it, and so does a Vepar during a breather. A cell with at least the wax a husk takes loses that wax, and the husk dies. A cell with less is hers again. The Heart is never struck.
_Avoid_: Enemy, enemy bee, drone, raider, wasp

**Alarm**:
How far a shell is roused: one number, a step for each cell the hive has come nearer her heart than it began (more cells a step by ☿'s blessing; starting higher under Vigil). With each step her husks come sooner and take more wax, and scaffolds cost more. It is shown with what the next step brings.
_Avoid_: Heat (avoided under Vow too), threat, threat level, curse, aggro

**Stall**:
The state of a hive whose front holds still: its soldiers can beat no cell's recovery, or her husks take ground back as fast as it is taken. A stall is never a loss: what the hive holds still harvests, and its strength keeps growing.
_Avoid_: Defeat, loss, stuck, wall

**Swarm**:
The hive leaving one shell, defeated or abandoned, for the scouted shell. It happens by itself the moment a heart falls with a shell scouted, even mid-session; by hand it is offered in tending once any shell has fallen, and confirmed once when the shell still stands, since abandoning it pays no bounty. Honey, strength, buildings, ground, combs and the propolis bought are cleared; everything permanent stays, the planets' propolis among it, and the hive arrives with its kit.
_Avoid_: Prestige, reset, rebirth, retreat, fly on (say swarm)

**Attempt**:
A hive's time against one shell, from the swarm that brings it there to the next. The pacing law is judged per attempt.
_Avoid_: Run (in copy), round, game, life

**Ladder**:
The order in which shells open: Propylaia, the threshold; then ten named for the qliphoth, from Lilith to Thaumiel, with Choronzon between the seventh and the eighth of those ten. Thaumiel is the last: past her the ladder begins again in a new Aeon. A shell's place on the ladder decides how hard it holds: each holds harder, and costs more, than the last, but for Choronzon, the biggest wall, who holds harder than the three supernal shells after her. A shell's size and formation are its own, not its place's. Defeating a shell for the first time opens the next, and redeems the sphere she is averse to.
_Avoid_: Levels, tiers, progression track, map list, numbered shell (retired)

**Aeon**:
One passage of the ladder, from Lilith to Thaumiel. When Thaumiel has fallen the player may begin the next: the ladder closes back to Lilith, every shell holds harder than in the Aeon before, and royal jelly and the Queen powers are cleared. Virtues, redeemed spheres, everything a planet gives, achievements, the vow levels opened, ambrosia, the arcana and the instincts are kept. Begun by the player on the Tree, never by itself. Thaumiel's fall pays ambrosia, once an Aeon.
_Avoid_: Circuit (its working name), prestige, reset, rebirth, ascension, New Game+, cycle, loop

**Ambrosia**:
What lasts from one Aeon to the next: paid by Thaumiel's fall, once an Aeon, more for each vow level fulfilled in that Aeon. It buys arcana, which nothing clears. Honey is cleared by a swarm, royal jelly by a new Aeon, ambrosia by nothing.
_Avoid_: Stone (a cut word), omega honey, mead, prestige points, essence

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
The threshold shell, first on the ladder and open from the start, averse to no sphere: small enough to fall within the first few sessions, so the whole loop is seen early. She is the gate Hekate keeps. Her first defeat opens Lilith. She can be retaken like any shell.
_Avoid_: Naamah (her name before ADR 0020), tutorial, Shell 0, practice shell, intro level

**Hekate**:
The keeper of the threshold and the hive's guide. She speaks to the player at Propylaia, and afterwards when something is first met, in a line or two: imposing and friendly, guiding and never threatening. She is not a shell: she holds no ground and her heart is never taken. The Grimoire stays the reference; nothing she says is needed twice.
_Avoid_: Hecate, narrator, tutor, tutorial, mascot, advisor

**Redeem**:
What a shell's first defeat does to the sphere she is averse to. A redeemed sphere grants its virtue, for good: derived from the shells defeated, never stored and never lost. Malkuth is redeemed by Lilith's first defeat. A shell averse to no sphere redeems none.
_Avoid_: Unlock, restore, cleanse, purify, awaken

**Choronzon**:
The shell of Da'ath, in the Abyss between the seven lower shells and the three supernal ones: the hardest stall in the game, and the only shell with a rule of its own. It scatters the hive's beeline: during her attempt none can be drawn, so she falls to the build alone. Her first defeat pays a larger bounty than her place would, and opens Satariel.
_Avoid_: Abyss boss, gatekeeper, final boss

**Satariel**:
The first supernal shell, averse to Binah, opened by Choronzon's first defeat. Its first defeat opens Ghagiel.
_Avoid_: Shell 8, first supernal boss

**Ghagiel**:
The second supernal shell, averse to Chokmah, opened by Satariel's first defeat. Its first defeat opens Thaumiel. Not Gha'agsheblah, the seventh shell.
_Avoid_: Shell 9, Gha'agsheblah (a different shell)

**Thaumiel**:
The last named shell, averse to Kether, opened by Ghagiel's first defeat. Its fall ends the Aeon and pays ambrosia; the next Aeon may then be begun.
_Avoid_: Shell 10, final shell, last boss

**Numbered shell**:
A shell past Thaumiel, named only by its place on the ladder (`Shell 11`, `Shell 12`, …), averse to no sphere, each opened by the first defeat of the one before, without end. Its formation is generated by rule; its size stays one the map can show at a glance, and it grows harder by its formation, in how hard it holds and in its prices.
_Avoid_: Endless shell, infinite level, New Game+

**Completion**:
The hive taking every cell of a shell whose heart has fallen, which it plays on to do only when no shell is scouted. A shell's first completion pays royal jelly; a later one pays nothing.
_Avoid_: Tribute (the trickle it replaced), clear, full clear, 100%

**Tree**:
The ladder drawn as the Tree of Life, each named shell on the sphere she is averse to: a panel of tending where the player scouts the next shell, takes or sets aside its vows, sets the kit and re-attunes habits, all for the next attempt.
_Avoid_: Bivouac (the pause between shells it replaced), map, shell list, level select

**Scout**:
The player's choice, in tending, of the shell the next swarm goes to: the scouted shell. Unless the player scouts another or none, it is the highest open shell. With none scouted the hive stays when a heart falls, and plays on to its completion.
_Avoid_: Queue, next hive, target, choose (in copy)

**Kit**:
The buildings the hive brings to a new attempt, chosen in tending for the next one and paid from that attempt's starting propolis. On arrival each stands at once on a free held cell beside the Heart, nearest first in the kit's order.
_Avoid_: Loadout, starting kit (a ring of cells in the game as built), starter buildings

**Vow**:
A hardship the player binds an attempt to, in return for a larger bounty. Taken or set aside on the Tree with the scouted shell once two shells have fallen, bound to the attempt from the swarm that begins it until the next, and seen on the map. Each is taken at a level, I to III and one level more for each Aeon begun after the first, each level one more step of its hardship and one more multiple of the bounty; vows taken together multiply theirs. A vow's next level opens once its level below has been fulfilled. A vow fulfilled is a shell defeated under it. Four: Adamant, Vigil, Ascesis and Legion.
_Avoid_: Challenge, modifier, difficulty, heat

**Adamant**:
The vow under which the shell's ground recovers faster: its struck cells read fewer notches, and fall later.
_Avoid_: Hard ground, hard mode, tough shell

**Vigil**:
The vow under which the shell's alarm starts steps higher, more for each level: her husks come sooner and take more wax, and scaffolds cost more, from the first cell.
_Avoid_: Unwalled (the vow it replaced), alert, heat, hard mode

**Legion**:
The vow under which more demons stand on the shell, two more for each level, on her formation's demon sites after those the Aeon has filled. A level is offered on a shell only while her sites last.
_Avoid_: Horde, swarm (that is the hive's), elite vow, hard mode

**Ascesis**:
The vow under which the brood starts and hatches smaller: fewer bees all attempt.
_Avoid_: Thin brood, starvation, fewer bees

### Permanence

**Royal jelly**:
What lasts from one attempt to the next: paid by a shell's bounty when its heart is taken, by its first completion, and by a reliquary's first taking. Kept by the swarm, spent on Queen powers in any tending, and cleared when a new Aeon begins.
_Avoid_: Prestige points, reward, loot

**Bounty**:
The royal jelly a shell pays the moment its heart is taken: in full the first time, reduced on each later defeat of it, multiplied by the attempt's vows. A shell further up the ladder pays a larger first bounty.
_Avoid_: Reward, loot, prize

**Queen power**:
A hive-wide upgrade bought with royal jelly, in any tending, level by level, each level a step the hive feels and dearer than the last: the swarm's scaling. It lasts through its Aeon, and is cleared when the next begins. A power that acts on the hive's rates acts at once; one read at an attempt's start acts from the next attempt. Queen powers belong to no sphere: Hekate gives Fecund, Viaticum and Quickening when Propylaia first falls. Four so far: those three and Temenos.
_Avoid_: Perk, prestige upgrade, talent, virtue (that is a sphere's)

**Virtue**:
What a redeemed sphere grants the hive, for good and for nothing: a mastery in its sphere's domain, held in ranks. The shell's first defeat grants the first rank; further ranks come with time on the sphere's planet (Regnum's with all focus time, Sapientia's with every planet's). Each rank is one more of something counted (a cell, a soldier, a comb level), never a percentage. Derived from the shells defeated and planet time, never bought, stored or lost: no swarm takes it away, nor a new Aeon. Shown on its sphere on the Tree. Kether grants none. A path of the Tree has a virtue too (Path).
_Avoid_: Queen power (that is bought with jelly), sphere power, qabalistic power, perk, tech, unlock

**Path**:
One of the twenty-two lines between two spheres on the Tree, named by its Hebrew letter. Each carries a virtue of its own: one rule, with no ranks, that joins its two spheres' virtues, opened for good when both spheres are redeemed and always on. It may read its spheres' ranks, so it grows as they do. The three paths into Kether (Aleph, Beth, Gimel) open when Thaumiel first falls, and raise their one sphere's virtue a rank for each Aeon completed.
_Avoid_: Route (a cut word), link, synergy, combo, chord, numbering paths

**Regnum**:
Malkuth's virtue, granted by Lilith's first defeat: every attempt starts holding more of the shell's shallowest ground, one cell more for each milestone of all the player's credited focus time.
_Avoid_: Starting kit (a Queen upgrade of the game as built), head start, free cells

**Somnium**:
Yesod's virtue, granted by Gamaliel's first defeat: during a breather, one blessing for each rank acts at a strength above even its own session's, and its planet's talismans with it. The player picks which blessings in tending. It has seven ranks, one a planet.
_Avoid_: Dream bonus, rested bonus, breather buff

**Silentium**:
Hod's virtue, granted by Samael's first defeat: the shell's alarm stands lower for the whole attempt, a fixed number of steps for each rank, never below none.
_Avoid_: Stealth, quiet, alarm reduction

**Ubertas**:
Netzach's virtue, granted by A'arab Zaraq's first defeat: every deposit's comb starts each attempt at the virtue's rank, where it started at 0.
_Avoid_: Starting comb, comb floor, Primitiae (a rejected working name)

**Claritas**:
Tiphareth's virtue, granted by Thagirion's first defeat: warmth loses nothing across the first cells out from the Heart, one cell more for each rank. It deepens with time on ☉'s own habit, not with ☉'s level.
_Avoid_: Warm radius, hearth, Focus (a rejected working name)

**Fortitudo**:
Geburah's virtue, granted by Golachab's first defeat: one more soldier for each rank may strike across every edge.
_Avoid_: Edge cap, Impetus (a rejected working name), veterans

**Largitas**:
Chesed's virtue, granted by Gha'agsheblah's first defeat: every cell the hive takes hatches bees on the spot, one more for each rank.
_Avoid_: Spoils, conquest brood, Largitio (a rejected working name)

**Constantia**:
Binah's virtue, granted by Satariel's first defeat: every cell the hive takes starts with walls for more husks, one more for each rank.
_Avoid_: Starting walls, fortify, garrison

**Sapientia**:
Chokmah's virtue, granted by Ghagiel's first defeat: talisman points that may be spent on any planet's talismans, one for each rank. It deepens as the lowest of the seven planet levels rises.
_Avoid_: Wild points, free points, universal talisman

**Fecund**:
The Queen power that multiplies the brood an attempt starts with, level by level: more bees on its first frame.
_Avoid_: Fertility, starting bees, brood bonus

**Viaticum**:
The Queen power that gives an attempt honey to start with, a fixed amount for each level.
_Avoid_: Starting honey, head start, allowance (the old name of propolis)

**Quickening**:
The Queen power that multiplies the hatching, level by level, for good: multiplied with the brood's strength in every attempt.
_Avoid_: Hatch speed, haste, brood (that is a strength kind)

**Temenos**:
The Queen power of one level under which the kit's buildings arrive at level 2.
_Avoid_: Free building, starter building, founding building

**Habit**:
A real-world practice the player works on during focus sessions, attuned to one planet, one habit to a planet. It is re-attuned on the Tree, moving to another planet when the hive next swarms, and planet time never moves with it. A planet freed by archiving takes a new habit at the next swarm; one that has held none since the last swarm takes one at once.
_Avoid_: Task, activity, skill

**Planet level**:
A planet's lifelong standing, earned by credited focus time on its habit (☉'s by all credited focus), on the game as built's thresholds. At set levels it grants an option in that planet's domain (a building kind, room for a champion, propolis or talisman points), never bought with honey or jelly and never lost. Levels, options and blessings are derived from planet time, never stored.
_Avoid_: Planet XP, rank, tier

**Blessing**:
A planet's hive-wide effect in its domain, always on and never chosen: one rate multiplied by `1 + step × level` (☿'s divides the shell's recovery), so it grows with the level from the first. During a focus session of the habit attuned to its planet it is stronger: its step counts for about half as much again.
_Avoid_: Buff, aura, bonus, talisman (that is placed)

**Talisman**:
A planet's mark the player places on a held cell in tending, acting in its planet's domain on that cell and the cells beside it, on top of its blessing. Paid for with the planet's own points, which its level grants. Each planet has a few, each different: one that costs more points does something its cheaper ones together can't (a 2-point talisman is one rule on its area; a 3-point one, one a planet, makes its cell a place the rest of the hive or the shell answers to), and cheaper ones stack where they overlap.
_Avoid_: Glyph (a system the rewrite cut), sigil (a shell's mark), charm, rune, totem

**Option**:
What a planet level grants at a set level, in that planet's domain: a building kind (the nectary), room for a champion (♂'s), propolis or its talisman points. Derived from planet time, never stored, chosen, bought or lost; the planets' propolis survives the swarm, unlike what is bought. In the code, a row of `TUNING.options` and its `Grant`; `optionsHeld` gives the castes, kinds and points held now.
_Avoid_: Unlock, perk, reward, talent

**Achievement**:
A one-time deed the player did, each multiplying one rate the hive already has by a small factor, for good. Derived from the shells defeated and under which vows, and from the built save's deeds; never stored, so never lost, and gating nothing. Only those held are ever shown.
_Avoid_: Milestone (a design-doc pacing term), trophy, badge, quest, unlock

**Votum**:
The achievement for a shell defeated under at least one vow, or a vow fulfilled in the game as built. It multiplies the wax each worker lays.
_Avoid_: Vow kept (its working name), vow badge

**Triplex**:
The achievement for a shell defeated under any three vows at once. It multiplies each soldier's strike.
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
The achievement held only by an imported player who made at least one Stone in the game as built. It multiplies the honey from deposits. "Stone" is a cut word: it names the built deed here and never appears in copy.
_Avoid_: Stone, Philosopher's Stone, magnum opus

**Apertum**:
The achievement held only by an imported player who unsealed at least one planet in the game as built. It divides the shell's recovery.
_Avoid_: Unsealed (its working name), unlocked, open

### Play cadence

Carried from the game as built (`docs/built/GLOSSARY.md`), with the meanings below.

**Focus session**:
A period of real-world focused work on one habit, or on none, planned or untimed, during which the hive plays itself out without player input.
_Avoid_: Flow session, run, work session

**Plan**:
The habit and length the next focus session will use, kept between sessions. Never the sites on the map.
_Avoid_: Preset, setup

**Untimed**:
Describes a focus session with no planned length: its clock counts up.
_Avoid_: Open-ended, endless, free session

**Overrun**:
Describes a planned focus session that has run past its length. All of it counts, up to the longest session allowed. A setting, on by default.
_Avoid_: Overtime, extra time, bonus time

**Away time**:
Focus time while the game's tab was hidden that is held, not credited or played, until the honesty report is answered.
_Avoid_: Idle time, AFK

**Honesty report**:
The one question asked at the end of a focus session that held away time, before the return report: `Away 14 min · Working · Not working`. Working credits and plays the held time; Not working drops it. Nothing already credited is taken back.
_Avoid_: Check-in, confirmation, audit, prompt

**Breather**:
A timed step away from the screen, banked at the end of a focus session. While it runs, the hive plays on harder than in a focus session, and her husks only as hard as ☽'s blessing lets them. One left early pays only the time already elapsed.
_Avoid_: Break, rest, pause

**Intention**:
A player-set daily target of focus time for a habit, tracked in the Almanac. It has no effect on the hive.
_Avoid_: Daily goal, quota, streak

**Tending**:
The time between focus sessions, when the hive is frozen and the player decides: orders, strength, and placing buildings and sites.
_Avoid_: Upgrade mode, shop, edit mode, build phase

**Return report**:
What the hive did while the player was away, shown after every focus session and breather: ground taken and lost, deposits, honey, bees, the distance to the shell's heart. Readouts only, and only what changed.
_Avoid_: Summary, recap, offline report, results

**Goal**:
The single line that always names the next thing worth reaching, something the player can see. Exactly one is shown.
_Avoid_: Quest, objective, mission, task

**Pivot point**:
A tending where the right move changes what the hive does: bees moved to other work, or something new opened. A tending where the only move is the next level of what the hive already has is not one. Every tending of the first four hours is meant to be a pivot point (ADR 0019).
_Avoid_: Decision point, choice point, turning point, milestone

**Flat stretch**:
Credited time within one attempt in which nothing new becomes reachable. Something new is a ground event: a deployment, a deposit taken, a new depth reached (the first cell the hive holds at a deeper depth) or a shell falling. A strength level, a measure of propolis or a comb level bought is not. The pacing law allows no flat stretch longer than 3 hours. A stall may last longer, if a ground event comes within it.
_Avoid_: Gap, dead zone, grind

### Interface

**Grimoire**:
The voluntary reference where concepts are explained. Nothing forces the player into it.
_Avoid_: Encyclopedia, help, tutorial, codex, wiki

**Almanac**:
The planning view: habits, intentions and focus history. Nothing in it affects the hive.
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

**Opening**:
The quiet plate shown once, before the first screen, saying in a few dry lines what the game is. It stays as the Grimoire's first entry.
_Avoid_: Tutorial, onboarding, intro, tour

**Carried plate**:
The one quiet plate, shown once after the Opening, listing each planet's level and the options it grants, for a save that already held an option when it arrived (an imported player, or an older save with enough planet time), and the achievements the built save's deeds award. A new game never owes it. Its state is two marks, each owed, seen, or never owed (`CarriedPlate`): the save's `carried` for the planets' lines, and `carriedDeeds` for the achievements' lines. One plate shows whichever lines are owed, once.
_Avoid_: Import plate (an older save sees it too), welcome back, summary screen
