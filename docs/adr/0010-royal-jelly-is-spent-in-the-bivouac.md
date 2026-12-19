---
status: superseded by ADR-0027
---
# Royal jelly is spent in the bivouac

A swarm no longer refounds the hive in one step. It leads into the **bivouac**: the old hive is gone, the new hive's arrangement is drawn faintly from its seed, and royal jelly is spent on the Queen row there and nowhere else. **Found the hive** ends the bivouac and deploys the new hive with every purchase already applied. The Queen row leaves the tending panel.

Before this, Queen upgrades could be bought at any time in tending, and a swarm deployed the new hive at once. A player who swarmed with jelly to spend had to buy their upgrades on a hive that was already founded. Starting honey, the starting kit and the Conduit then missed the first moments they were meant for, and buying in the middle of a hive felt like housekeeping, not a choice made between hives. The bivouac follows Cookie Clicker's ascension. Spending prestige currency is a step of its own, and the next run begins with its results in place.

**Consequences**
- Jelly earned during a hive can't be spent until the next swarm. The Inspector still shows the Queen levels bought, read-only, from the Ledger's royal jelly.
- The bivouac is a saved state. A reload in the bivouac returns to it, and no focus session or breather can start until the hive is founded. A breather banked before the swarm stays banked.
- **Auto-swarm** passes through the bivouac. It buys Queen levels cheapest first, then founds the hive, because an automation that stopped for a purchase would not be automation. A swarm the player takes always stops in the bivouac.

**Considered options**
- **Keep the Queen row in tending.** Rejected: it is the friction that prompted this decision.
- **Offer both, the Queen row in tending as well as in the bivouac.** Rejected: the bivouac would then be skippable ceremony, and the Queen row would sit in a column already too full.
- **Auto-swarm waits in the bivouac for the player.** Rejected: it would make auto-swarm pointless.
