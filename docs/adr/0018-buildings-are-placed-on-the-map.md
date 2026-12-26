---
status: amended by ADR-0033 (one building of each kind, bought at once for honey; no sites) and ADR-0036 (no building stands on the map)
---
# Buildings are placed on the map, and the hive raises sites

In tending the player places each building on a cell of the map. On held ground the hive can pay for, it stands at once. Anywhere else, the shell's ground or where the honey or allowance points aren't free, it is a **site**: drawn faint, and raised by the hive during a session once the ground is held and it can pay. The map is the hive's plan. This replaces the **build plan**, the ordered list of kinds the hive deployed by a fixed rule per kind (ADR 0016, spec 04).

Settled in a design grilling on 2026-12-08, after playing the rewrite. The build plan was hard to read and gave no sense of authorship: the player wrote a list and the hive chose the cells. Placement on the map is legible, and it is the decision the player wanted to make.

`docs/design/vision.md` warns that hand placement was the old game's core-loop symptom: "a conquered cell always arrives empty, so a session cannot change the hive's shape." That warning was about a game where conquest *needed* placement. In the rewrite the bees fight toward the shell's heart whatever stands, so placement can't stall the hive, and sites keep the session able to change the hive's shape: buildings rise mid-session on ground taken that session.

## Consequences

- When several sites can be raised in one step, the one nearest the Heart goes first (lowest depth, then cell key). There is no hidden order and no numbers on the map.
- Sites are free and uncapped; allowance points are spent only when a site is raised. Placing on held, affordable ground pays the honey in tending.
- A building whose ground is lost becomes a site again, raised when the ground is retaken and it can pay.
- Moving a building or site is placement: free, in tending only.
- The rally marker steers soldiers only; it no longer draws deployment. Choronzon's rule (she scatters it) is unchanged.
- Unwalled: no fort can be placed or raised. Temenos: the first building placed in each attempt stands at once on any held ground, its honey paid.
- Sites don't carry over a swarm: each shell has its own formation.
- *Amended on 2026-12-16 (spec 04, The tended hive): a building costs allowance points and no honey. A site waits for its ground and its points only, "can pay" above means its points are free, and Temenos is left with nothing to pay.*
- The per-kind deploy rules (comb on the richest free cell, fort on the hardest-pressed front, …) are gone; each kind's glossary entry says where it is worth most instead. Spec 04's guardrail "each tending has a building decision worth revisiting" still binds, and the pace runner's plain player places and moves its own buildings.

## Considered options

- **Keep the build plan, improve its UI.** Keeps the hive choosing the cells, which was the illegible part.
- **Placement in tending only, no sites.** Simplest, but ground taken in a session always arrives empty: the exact symptom ADR 0016 left behind.
- **Sites raised in the order placed.** Gives control over order, at the cost of a hidden queue and numbers on the map; nearest-the-Heart is readable from the map alone.
