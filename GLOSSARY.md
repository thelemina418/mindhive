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
One hex of the map. Each cell is the hive's or a shell's.
_Avoid_: Tile, slot, hex

**Depth**:
A cell's distance in cells from the Heart, counted along the ground and never across a gap. Deeper ground holds harder and pushes back harder.
_Avoid_: Ring, distance, tier

**Bee**:
A member of the hive that acts on its own during focus sessions and breathers, following the hive's orders: taking ground, fighting, harvesting. Bees alone can carry the hive forward without any building. Bees are a population that hatches by itself; none is bought or placed.
_Avoid_: Unit, minion, troop

**Brood**:
The hive's bees as a count that grows by itself at the hatching rate, a fraction at a time, so slow hatching still adds up. Nothing caps it: a stalled hive's brood keeps growing. Brood is also a strength kind: each level multiplies the hatching rate, and the extra bees hatch to the caste mix.
_Avoid_: Population (in copy), spawn, supply

**Caste**:
A kind of bee: worker, soldier, and nurse once ♃ grants it. The player sets the hive's caste mix as the shares of the castes other than workers, with workers the rest; the hive hatches toward it without ever losing a bee.
_Avoid_: Class, type, role, unit type

**Nurse**:
The caste posted at the Heart that quickens the hatching: each nurse adds to it before the brood's strength and Quickening multiply it. Nurses neither harvest, strike nor guard. Granted by ♃'s level, never hatched before it.
_Avoid_: Breeder, drone (a male bee), healer, spawner, Queen

**Post**:
The cell a bee works at: a worker's where it harvests, a soldier's where it strikes or guards, a nurse's at the Heart. A bee keeps its post until the hive needs it elsewhere, and travels there along held ground.
_Avoid_: Assignment, job, slot, target

**Order**:
A standing instruction the player gives the bees in tending, which they carry out during sessions without further input: the caste mix, where to push, and one rally marker on the map.
_Avoid_: Command, script, behaviour, AI, gambit

**Push**:
The order that ranks which cells of the front soldiers strike: wide, toward deposits, or toward the shell's heart.
_Avoid_: Strategy, direction, focus, aim

**Rally marker**:
The one cell the player marks in tending. Soldiers favour the front near it. It steers soldiers only; where buildings go is the player's placement.
_Avoid_: Waypoint, flag, target, pin

**Building**:
Something the hive raises on one cell that strengthens what happens on that cell. It is not an actor: bees act, buildings strengthen.
_Avoid_: Tower, structure, module, glyph

**Comb**:
A building whose cell holds more workers, and whose workers make more honey there. It is worth most where honey is: the richest ground.
_Avoid_: Farm, mine, extractor, harvester

**Fort**:
A building whose cell, and the held cells beside it, recover hold faster against the shell's push back. It is worth most where the push back is hardest. Ground near a fort is easier to hold, so the soldiers judge it worth striking.
_Avoid_: Tower, wall, bunker, turret, defense

**Spur**:
A building on the front whose soldiers strike the shell cells beside it harder, so those fall sooner. It is worth most where the push points. It changes no hold. Granted by ♂'s level.
_Avoid_: Breach (its working name), barracks, siege, ram, tower

**Nectary**:
A building that stands between deposits, never on one, and makes each held deposit beside it give more honey, multiplied with a comb's there. It is worth most beside the most deposits. A deposit's yield is unchanged. Granted by ♀'s level.
_Avoid_: Gilding (its working name), refinery, mine, bonus

**Placement**:
The player putting a building on a cell, in tending and nowhere else. On held ground the hive can pay for, the building stands at once; anywhere else it is a site. Standing buildings move only by placement.
_Avoid_: Build, deploy (that is the hive's act), drag

**Site**:
A building placed where it can't stand yet: on the shell's ground, or where the honey or the allowance's points aren't free. The map shows it faint. The hive raises it during a session, without the player, once the ground is held and it can pay. The map itself is the hive's plan; there is no list.
_Avoid_: Build plan, queue, blueprint, ghost, order (that is the bees')

**Deployment**:
The hive raising a site during a session or breather, without the player.
_Avoid_: Placement (the player's act in tending), spawn, build

**Allowance**:
The budget of points that the hive's standing buildings may cost in all. A rarer building costs more of it. One budget, made of three parts: a fixed base; points bought with honey within an attempt, one at a time, each costing more than the last; and points granted by planets' levels. A swarm clears the points bought and keeps the planets'.
_Avoid_: Slots, cap, supply, inventory

**Strength**:
What honey buys the hive within an attempt, in tending: repeatable levels of a kind, each multiplying one effect the map shows by a fixed factor, each costing more than the last. Never sold back; cleared by a swarm.
_Avoid_: Upgrade, buff, tier, perk, power (that is a Queen power)

**Stingers**:
The strength kind that multiplies each soldier's strike, so struck cells fall sooner.
_Avoid_: Attack, damage, weapons, strike level

**Wax**:
The strength kind that multiplies the recovery of all the hive's held ground, multiplied with a fort's where one covers the cell. The soldiers judge what they could hold with it, so wax can open ground they left alone.
_Avoid_: Armor, defense, shield, walls, recovery level

**Deposit**:
A cell richer than others: bees harvesting it make more honey. Deposits differ in yield, never in kind.
_Avoid_: Node, resource tile, mine

**Yield**:
How much more honey a deposit makes than ordinary ground: ×1, ×4 or ×8, rolled once when the shell is laid out and never changed.
_Avoid_: Richness, multiplier (in copy), bonus, rate

**Honey**:
The one in-run currency, harvested by bees and spent on the hive's strength during an attempt. Cleared by a swarm.
_Avoid_: Gold, points, money

### Shells

**Shell**:
A rival hive the hive attacks, each named for a qliphah and averse to a sphere, and each drawn in its own hue with its own sigil. Taking its heart defeats it. Shells differ by layout only (their size, deposits and how hard they hold), never by a rule; only Choronzon has a rule of its own.
_Avoid_: Enemy hive, rival hive, boss, level, stage

**Front**:
The line where the hive's ground meets a shell's. A shell pushes back against it.
_Avoid_: Frontline, border, edge

**Hold**:
How much a cell resists being taken. Strike wears it down, and it recovers by itself. A cell whose hold reaches 0 changes side, at full hold.
_Avoid_: HP, health, resistance, durability

**Strike**:
The hold soldiers take off a cell of the front each second.
_Avoid_: Damage, DPS, attack

**Push back**:
The hold a shell takes off the hive's cells beside it each second.
_Avoid_: Counterattack, damage, aggression

**Guard**:
The soldiers posted on the hive's cells of the front and not striking, and how much they quicken those cells' recovery against push back.
_Avoid_: Defence, garrison, armour, shield

**Stall**:
The state of a hive whose front holds still against a shell's push back. A stall is never a loss: what the hive holds still harvests, and its strength keeps growing.
_Avoid_: Defeat, loss, stuck, wall

**Swarm**:
The hive leaving one shell, defeated or abandoned, to attempt another. Offered in tending once any shell has fallen, and confirmed once when the shell still stands, since abandoning it pays no bounty. Honey, strength, buildings, ground and the allowance points bought are cleared; everything permanent stays, the planets' allowance points among it, and the hive goes to the bivouac.
_Avoid_: Prestige, reset, rebirth, retreat

**Attempt**:
A hive's time against one shell, from leaving the bivouac to the next swarm. The pacing law is judged per attempt.
_Avoid_: Run (in copy), round, game, life

**Ladder**:
The order in which shells open: Naamah, the threshold; then ten named for the qliphoth, from Lilith to Thaumiel, with Choronzon between the seventh and the eighth of those ten; then numbered shells without end. A shell's place on the ladder decides how hard it holds: each holds harder, and costs more, than the last, but for Choronzon, the biggest wall, who holds harder than the three supernal shells after her. A shell's size and formation are its own, not its place's. Defeating a shell for the first time opens the next.
_Avoid_: Levels, tiers, progression track, map list

**Formation**:
The shape of a shell's ground: where it runs, where it breaks off into gaps, narrows into passes or stands nearly apart as an island, joined to the rest by a single pass. Every cell of a formation is reached from the Heart along the ground. Shells differ most by their formation.
_Avoid_: Layout (that is the formation with its deposits and holds), terrain, map shape, pattern

**Gap**:
A place inside a shell's formation that is not ground: no one holds it, nothing is struck, pressed or placed there, and bees never cross it. Two cells with a gap between them are not beside each other.
_Avoid_: Hole, void, wall (that is the contest's mark), water, terrain

**Pass**:
Ground one cell wide between wider ground, or the single cell joining ground that stands nearly apart.
_Avoid_: Corridor, choke, bridge, chokepoint

**Sigil**:
A shell's own mark, drawn on its heart and through its ground. It names the shell and adds no rule.
_Avoid_: Seal, glyph, icon, emblem, crest

**Naamah**:
The threshold shell, first on the ladder and open from the start, averse to no sphere: small enough to fall within the first session or two, so the whole loop is seen early. Her first defeat opens Lilith. She can be retaken like any shell.
_Avoid_: Tutorial, Shell 0, practice shell, intro level

**Choronzon**:
The shell of Da'ath, in the Abyss between the seven lower shells and the three supernal ones: the hardest stall in the game, and the only shell with a rule of its own. It scatters the hive's rally marker: during her attempt the marker can't be set and has no effect, so she falls to the build alone. The marker stays in the orders as written, and counts again on the next shell whose ground it is on. Her first defeat pays a larger bounty than her place would, and opens Satariel.
_Avoid_: Abyss boss, gatekeeper, final boss

**Satariel**:
The first supernal shell, averse to Binah, opened by Choronzon's first defeat. Its first defeat opens Ghagiel.
_Avoid_: Shell 8, first supernal boss

**Ghagiel**:
The second supernal shell, averse to Chokmah, opened by Satariel's first defeat. Its first defeat opens Thaumiel. Not Gha'agsheblah, the seventh shell.
_Avoid_: Shell 9, Gha'agsheblah (a different shell)

**Thaumiel**:
The last named shell, averse to Kether, opened by Ghagiel's first defeat. Its first defeat opens the first numbered shell.
_Avoid_: Shell 10, final shell, last boss

**Numbered shell**:
A shell past Thaumiel, named only by its place on the ladder (`Shell 11`, `Shell 12`, …), averse to no sphere, each opened by the first defeat of the one before, without end. Its formation is generated by rule; its size stays one the map can show at a glance, and it grows harder by its formation, in how hard it holds and in its prices.
_Avoid_: Endless shell, infinite level, New Game+

**Tribute**:
The royal jelly a defeated shell pays, at a small rate, while the hive still holds it, until the player swarms. It accrues during sessions and breathers only, on the time the hive plays (a breather at its faster rate), never in tending.
_Avoid_: Idle income, interest, passive jelly

**Bivouac**:
The pause between shells, entered by swarming: the player chooses the next shell from the ladder drawn as the Tree of Life (each named shell on the sphere she is averse to), takes or sets aside vows, spends royal jelly on Queen powers, and re-attunes habits, here and nowhere else. The chosen shell's layout is shown there, drawn faint, as the attempt will find it. No focus session or breather begins in it; `Take flight` leaves it for the attempt, in tending.
_Avoid_: Shop, lobby, interlude, menu

**Vow**:
A hardship the player binds an attempt to, in return for a larger bounty. Taken or set aside in the bivouac once two shells have fallen, bound to the attempt from leaving it until the swarm, and seen on the map. Each multiplies the bounty, and vows taken together multiply theirs. A vow fulfilled is a shell defeated under it. Three so far: Adamant, Unwalled and Ascesis.
_Avoid_: Challenge, modifier, difficulty, heat

**Adamant**:
The vow under which the shell's ground recovers faster: its struck cells read fewer notches, and fall later.
_Avoid_: Hard ground, hard mode, tough shell

**Unwalled**:
The vow under which no fort can be placed or raised.
_Avoid_: No forts, fortless, defenceless

**Ascesis**:
The vow under which the brood starts and hatches smaller: fewer bees all attempt.
_Avoid_: Thin brood, starvation, fewer bees

### Permanence

**Royal jelly**:
What lasts from one attempt to the next: paid by a shell's bounty when its heart is taken, and by its tribute until the swarm. Kept by the swarm, spent on Queen powers in the bivouac.
_Avoid_: Prestige points, reward, loot

**Bounty**:
The royal jelly a shell pays the moment its heart is taken: in full the first time, reduced on each later defeat of it, multiplied by the attempt's vows. A shell further up the ladder pays a larger first bounty.
_Avoid_: Reward, loot, prize

**Queen power**:
A permanent hive-wide upgrade bought with royal jelly, in the bivouac and nowhere else, level by level, each level dearer than the last. The swarm keeps it; every attempt after begins with it in place. Four so far: Fecund, Viaticum, Quickening and Temenos.
_Avoid_: Perk, prestige upgrade, talent

**Fecund**:
The Queen power that multiplies the brood an attempt starts with, level by level: more bees on its first frame.
_Avoid_: Fertility, starting bees, brood bonus

**Viaticum**:
The Queen power that gives an attempt honey to start with, a fixed amount for each level.
_Avoid_: Starting honey, head start, allowance (that is the buildings' points)

**Quickening**:
The Queen power that multiplies the hatching, level by level, for good: multiplied with the brood's strength in every attempt.
_Avoid_: Hatch speed, haste, brood (that is a strength kind)

**Temenos**:
The Queen power of one level that under which the first building placed in each attempt stands at once on any ground the hive holds, its honey paid, costing its allowance points as any building does.
_Avoid_: Free building, starter building, founding building

**Habit**:
A real-world practice the player works on during focus sessions, attuned to one planet, one habit to a planet. It moves to another planet only in the bivouac, and planet time never moves with it. A planet freed by archiving waits for the bivouac to take a new habit; one that has held none since the bivouac was last left takes one at once.
_Avoid_: Task, activity, skill

**Planet level**:
A planet's lifelong standing, earned by credited focus time on its habit (☉'s by all credited focus), on the game as built's thresholds. At set levels it grants an option in that planet's domain (a caste, a building kind or allowance points), never bought with honey or jelly and never lost. Levels, options and blessings are derived from planet time, never stored.
_Avoid_: Planet XP, rank, tier

**Blessing**:
A planet's hive-wide effect in its domain, always on and never chosen: one rate multiplied by `1 + step × level` (☿'s divides the shell's recovery), so it grows with the level from the first.
_Avoid_: Buff, aura, bonus

**Option**:
What a planet level grants at a set level, in that planet's domain: a caste (the nurse), a building kind (the spur, the nectary) or allowance points. Derived from planet time, never stored, chosen, bought or lost; the planets' allowance points survive the swarm, unlike bought ones. In the code, a row of `TUNING.options` and its `Grant`; `optionsHeld` gives the castes, kinds and points held now.
_Avoid_: Unlock, perk, reward, talent

**Achievement**:
A one-time deed the player did, each multiplying one rate the hive already has by a small factor, for good. Derived from the shells defeated and under which vows, and from the built save's deeds; never stored, so never lost, and gating nothing. Only those held are ever shown.
_Avoid_: Milestone (a design-doc pacing term), trophy, badge, quest, unlock

**Votum**:
The achievement for a shell defeated under at least one vow, or a vow fulfilled in the game as built. It multiplies the hive's recovery.
_Avoid_: Vow kept (its working name), vow badge

**Triplex**:
The achievement for a shell defeated under all three vows at once. It multiplies each soldier's strike.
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
A timed step away from the screen, banked at the end of a focus session. While it runs, the hive plays on harder than in a focus session. One left early pays only the time already elapsed.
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

**Flat stretch**:
Credited time within one attempt in which nothing new becomes reachable. Something new is a ground event: a deployment, a deposit taken, a new depth reached (the first cell the hive holds at a deeper depth) or a shell falling. A strength level or an allowance point bought is not. The pacing law allows no flat stretch longer than 3 hours. A stall may last longer, if a ground event comes within it.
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
