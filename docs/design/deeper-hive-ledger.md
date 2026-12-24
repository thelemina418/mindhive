# The deeper hive: decisions ledger

What the author decides in the design grilling begun on 2026-12-23, after playing `t3/progression` from Gamaliel into A'arab Zaraq. **Folded on 2026-12-24** into spec 09, ADRs 0033 to 0035 and the glossary, which bind. This file is the record of what was decided and why.

## The design in one page

**Seven planets, one rule.** Every bee hatches a worker. Each planet owns one lever of the hive, a building that trains workers into its bee, and free levels on that building from the player's practice.

| Planet | Lever | Bee | Building | Arrives |
|---|---|---|---|---|
| ☉ | Honey: ground, deposits, combs | Worker | The Heart | Propylaia |
| ♀ | Hatching | Nurse | Nursery | Propylaia |
| ♃ | Raising cells and buildings | Builder | Lodge | Propylaia |
| ♂ | Strike, against hold | Soldier | Armoury | Propylaia |
| ♄ | Holding: wax and walls | Chandler | Chandlery | Lilith |
| ☽ | Magic, against wards | Melissa | Shrine | Gamaliel |
| ☿ | Finding pollen | Scout | Dance floor | Samael |

**What grows it.** Honey raises buildings, without end. Builders raise cells, without end, where the player's priority sends them; a cell's level strengthens whatever happens on it. Bees are what everything costs twice: a specialist or a comb level is a worker not making honey. Pollen buys a building's abilities, one of two at each choice. Practice gives free levels (`12 + 3`). Royal jelly buys large multipliers that outlast the hive. All of these multiply, and extra bees at a crowded spot help less but never nothing.

**What stops it.** Only the shell. Her hold grows, some ground is warded and wants magic as well as force, and as ground is taken her husks raid several cells at once. A lost cell loses half its levels. The attempt is never lost.

**What lasts.** Practice hours, royal jelly's multipliers, and for each planet's shell first beaten, both abilities at that planet's first choice. Beaten shells may be retaken under vows for more jelly.

**Where it is played.** Down the panel: every row says its price and what it gains. The map is for the aim, the beeline and where a building stands.

## What the played save shows

The author's save, 3h 39m into A'arab Zaraq, read through the engine:

- The front can use 46 of 540 bees, and the ground 291 of 434 workers. Four times the bees changes neither strike nor honey.
- Foragers' next level costs 719,961 honey, adds 2.5% and pays back in 4.4 hours.
- Played on untended for two hours: 2,499 bees, 12.75M honey, and no cell of the front can be beaten. Ten more Stingers levels (122M honey) beat none; twenty (7.2 billion) beat one.
- One comb (level 8) makes 1,564 of 1,807 honey a second. The same bees spread over the seven deposits held would make about 4,600.
- 40 husks came, 40 died, no cell was lost.
- A planet with no hours gives nothing.

## Decided, round 1 (2026-12-23)

| # | Decision | It changes |
|---|---|---|
| R1 | The replay and both re-derivations wait for this redesign. | #450, #435, #451 (on hold) |
| R2 | **No lever tops out within an attempt, levers multiply each other, and every bee hatched adds something.** The wall is the shell's strength, never a cap. | Spec 02 (cells' levels, the edge's cap), spec 04 (building levels), spec 05 (5% of the base a level) |
| R3 | **Ground may be lost regularly, the attempt never.** The shell escalates by the ground taken, never by the clock. | Spec 02, Push back; keeps ADR 0023's alarm |
| R4 | **Each planet owns one fundamental lever of the hive**, open to every player from early on and grown with honey; practice hours make it stronger. ☽ and ☿ need larger ones than breathers and alarm. | ADR 0029, spec 07 (options opened by hours) |
| R5 | **Everything raised or bought is done from the panel**, each row with its price and what it gains. The map keeps what is about place. A plain click on the map never spends or places. | Specs 02 and 04, `philosophy.md` |
| R6 | No "go wide first" rule for combs. They keep their price in bees, and every held deposit is listed with what its next level gains or loses. | Spec 04, Combs |
| R7 | Everything built is open to being cut or reshaped but focus history, habits and planet hours. Nothing new past the seventh shell until the core hive is right. | Specs 06 to 08 |
| R8 | The plain bugs are fixed apart from this. | Their own issue |

## Decided, round 2 (2026-12-23)

| # | Decision | It changes |
|---|---|---|
| R9 | **One rule for all seven planets**: each has one lever, one kind of bee that works it, one building that trains those bees, and one blessing from practice. Every bee hatches a worker. | Glossary Caste, Building, Blessing, Option; specs 04 and 07 |
| R10 | **Who owns what**: ☉ honey (workers; the Heart is its building), ♀ hatching (nurses), ♃ raising cells and buildings (builders), ♂ strike (soldiers), ♄ holding (wax-layers, new), ☽ magic against her ground, husks and demons (a new bee), ☿ finding what is rare on her ground (scouts, new). | Spec 07's domains; workers no longer lay wax |
| R11 | **A building costs honey**, more for each level and without end. Its levels take in the five strength kinds. Propolis, the Strength section and further copies of a kind go. What limits buildings is space: a building's cell holds no workers. | Reverses "a building costs propolis and no honey" (ADR 0018 as amended, spec 04) and spec 05 |
| R12 | **Buildings train workers** into their bee at a steady rate in a session, up to a number that rises with the level. The player sets how many of each are wanted, and may turn them back in tending. It replaces the soldiers' share and the settings for nurses and builders. | Spec 04, Orders |
| R13 | **Cells rise without end**, each level taking builders longer. The player gives builders a priority, never single cells. | Spec 02, Levels; brings back an order N7 dropped |
| R14 | **One second resource**, found only on her ground and seen on the map, brought back by scouts. It pays for what honey can't. Working name: pollen. | Glossary Honey ("the one in-run currency") |
| R15 | **Royal jelly buys large multipliers on the seven levers**, at least one power a planet. Aim: retaking the shell just beaten takes about a third of the time. | Spec 06, Queen powers |

New words (the ☽ and ♄ bees, pollen, scout for a bee where Scout is now an act) go into the glossary when the prototype's verdict adopts them.

## Decided, round 3 (2026-12-23)

| # | Decision | It changes |
|---|---|---|
| R16 | **Warmth goes.** A cell's level strengthens whatever happens on it: workers' honey, soldiers' strike, a building's work. Distance from the Heart stops mattering. The builders' priority (R13) is deposits, the front, or under the buildings. | Glossary Warmth, Cell; spec 02, Levels and warmth; Claritas, Focalor and ☉'s blessing lose what they act on |
| R17 | **A planet's level is free levels on its building**, in every hive: `12 + 3` works as 15 and is priced as 12. Half again in a session of its habit. | Replaces blessings and options; keeps ADR 0022's rule |
| R18 | **At set levels a building offers two abilities and the player picks one** for this hive, paid with pollen. The best talisman rules move here; talismans go. | Supersedes ADR 0029 |
| R19 | **Each shell brings one new thing**: Propylaia ☉ ♀ ♃ ♂, Lilith ♄, Gamaliel ☽ and magic, Samael ☿ with scouts, pollen and abilities. Each comes with a short explanation when first met. Hours logged before a planet arrives count and wait. | Specs 06 and 07, `philosophy.md`, Disclosure |
| R20 | **Hold and ward.** Soldiers wear down hold, magic wears down a ward, and a cell falls when both are gone. From Gamaliel on, some ground and most demons are warded, in a mix of each shell's own. No chart of elements. | Glossary Hold, Strike, Demon; spec 02 |
| R21 | **Vows only on shells already beaten.** A retake without one pays little; a vow level not yet fulfilled on that shell pays the full jelly, once for each level on each shell. | Spec 06, Vows, Bounty |

## Decided, round 4 (2026-12-23)

| # | Decision | It changes |
|---|---|---|
| R22 | **Crowding, not caps.** The first few bees at a cell or an edge work in full, the rest at a fraction, never nothing. The same for all seven. | Glossary Room, Edge; `castes.perEdge`, `harvest.perCell` |
| R23 | **She raids.** Her husks come several at once at different cells as ground is taken. A lost cell loses half its levels; a building on it stops until the cell is retaken and keeps its levels. A well-run attempt loses about three to eight cells. | ADR 0023's one husk at the weakest cell; spec 02, Push back |
| R24 | **A planet's shell first beaten lets its building take both abilities at its first choice**, in every later hive: Gamaliel ☽, Samael ☿, A'arab Zaraq ♀, Thagirion ☉, Golachab ♂, Gha'agsheblah ♃, Satariel ♄. Lilith keeps Regnum. | Supersedes ADR 0031; spec 06, The spheres' virtues |
| R25 | **Parked**: the paths, Aeons, ambrosia, arcana and instincts. The paths are where the planets may later feed each other. | ADR 0032; spec 06 |
| R26 | **The session planner shows the habit's planet**: its building and levels, what the session strengthens, the way to the next free level, and one line of its mythology with the practices it suits. | An exception to `philosophy.md`, Words 6 |
| R27 | **Names**: chandler, melissa (melissae), scout, Shrine, Dance floor, pollen. The act of choosing the next shell, Scout, becomes Mark. | Glossary |
| R28 | **Cut**: champions, harrying, the nectary, the kit, Temenos. | Specs 02, 04, 06; ADR 0027's kit |
| R29 | **A throwaway prototype first** (ADR 0019's way): scripted players, then Gamaliel, then Samael, then Propylaia and Lilith again. Specs, glossary and game change only on the author's verdict. | — |

## Decided by playing the prototype (2026-12-23 and 24)

Three rounds, each played or stopped by the author: `prototypes/deeper-hive/` on the branch `prototype/deeper-hive`. Where these differ from the rows above, these hold.

| # | Decision | It changes |
|---|---|---|
| R30 | **One hold a cell, and a rating for each kind of damage.** A cell turns away a percentage of strike and a percentage of magic, in named classes. There is no separate ward to break. | R20 |
| R31 | **A training order**: a kind of bee may be marked First and fills up before the rest, which share evenly. Exact numbers stay, out of the way. | R12 |
| R32 | **Honey is shown as a whole**: what is kept, what goes to wax, and what the ground held would make with bees enough. Deposits are listed by kind, each kind with its best next comb. | R5, R6 |
| R33 | **Scouts bring pollen from her marked cells near the hive's ground, before they are taken.** Taking one wins a lump and ends its flow. | R14 |
| R34 | **Abilities come in generations.** At each of several key levels a building offers one of two, paid in pollen. A choice is not swapped later. | R18 |

Played but not settled: the ground does not yet steer what is raised or trained. The author kept the buildings close together on Samael, and the scripted players show that is nearly always right.

## Where the prototype played it differently

The spec follows what was played, on four points where the rows above or the assumptions below say otherwise:

- **Wax costs honey as it is laid, and there are no scaffolds.** A wall is the wax one husk takes.
- **Buildings are raised at once.** Builders raise cells only (R4, R13 had both).
- **A building stands by itself when first raised, and there are no sites.** It can only be on held ground, so no building rises during a session.
- **Vepar and Amdusias** do what they did in the prototype, not what spec 02 had.

## Agreed on 2026-12-24, after round 3

| # | Decision |
|---|---|
| R35 | No fourth round of the prototype. Propylaia and Lilith are tuned in the app, and Propylaia is the first thing to be played there. |
| R36 | A building offers one of two abilities at levels 5, 10 and 15, then every tenth level. The pair at a level is always the same. The choice is not swapped, and prices are gentler than doubling. Both of the first pair still come with the planet's shell (R24). |
| R37 | An existing save keeps focus history, habits, planet hours and shells beaten, has its royal jelly refunded, and begins a fresh hive. |
| R38 | A **training queue** in place of the First switch (R31): the player puts castes in an order, each filled before the next; those left out share evenly after. |
| R39 | No building rises during a session. The proposed abilities at levels 10 and 15 are liked as they read, and wait for play. |

## Assumed, not asked

- A planet, once met, stays open in every later hive, on any shell.
- Free levels count from when the building is raised to level 1.
- There is one building of each kind, moved freely in tending. The Heart is never moved.
- A wall's scaffold still costs honey.
- A breather still plays the hive twice as fast. ☽ no longer changes it.
- Demons whose rule reads something cut are reworked: Focalor (warmth), Bael (the edge's cap). So are achievements on a rate that goes.

## Left to the prototype

- Every number: what a level multiplies and costs, the crowding's fraction, training rates, a raid's size.
- The abilities themselves, and at which levels they are offered.
- How a ward and a cell's level are drawn.

## Left until it is built for the game

- What Choronzon and the shells past Satariel give.
