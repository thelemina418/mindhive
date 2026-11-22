# The arc is derived from state, not stored

The arc the game is in is a pure query, `arcOf(state)`, and never a field of the save. It is Nigredo while `swarms` is 0 and Albedo from the first swarm; spec 07 extends it (Albedo until ♄ is unsealed, then Citrinitas), still reading only facts the state already holds: the swarm count and the unsealed planets. A stored arc would be a second copy of those facts, and a save, an import or a migration could leave it disagreeing with them. Derived, it cannot drift.

Everything that differs by arc is looked up by it, never read as a Nigredo constant: the hive's radius, the resistance table (ADR 0005), the lock elements, the Goal list and whether targeting is automated. `arcRules(arc)` gives the radius, table, lock elements and targeting; the tuned numbers live in `TUNING.resistance[arc]` and `TUNING.lockElements[arc]`, and the Goal lists in `GOALS[arc]`. Each is a full record over the arcs built so far (`BuiltArc`), so adding an arc fails to compile until every arc-keyed value covers it.

The generator takes the arc from the swarm count it is given (`generateHive(seed, swarms, unsealed)`), so a hive is laid out in the arc it will be played in. A hive already saved keeps its cells and `maxRadius`; only the next hive generated follows a new arc's rules.

We rejected storing the arc beside `swarms`. It would have made the arc readable without a query, but every place that changes the facts would also have to change the arc, and a save edited by hand or exported mid-change could hold an arc the facts deny. We also rejected an arc that "advances" through an action: the map's gates (first swarm, ♄ unsealed, ☉ at level 25) are already facts in the state, so there is nothing for such an action to add.
