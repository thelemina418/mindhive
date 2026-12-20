# 0025. The dance floor's second pass

Date: 2026-12-18. Amends [0024](0024-the-look-is-the-dance-floor.md).

## Context

The author played the redraw of ADR 0024 and kept its direction: the grid, the sheet and the manner stay. What they found wrong was uneven. The map's bees stood so still, and so loosely placed, that an attack could not be read from them. The Inspector led with words that are true of every cell (`Ground`, a shell's name) and left what makes a cell particular to a row. The tending panel was still rows of sentences. The focus view replaced the panel with a tally nobody needed while a session ran, and showed the clock and the habit twice. The sketches the decisions were made against are in `docs/design/second-pass.html` until the pass is built.

## Decision

**Motion.** "Nothing idles" is replaced by: every motion is something happening. A soldier jabs at its edge in time with its strikes, a builder taps as work lands, a worker pulses as honey is made. Nothing moves for decoration, nothing loops without a cause in the simulation, and under reduced motion each is still.

**Soldiers stand at the edge.** Soldiers line the edge they strike across, facing in; a cell striking two cells splits them between the two edges. Workers, builders and nurses keep the cell's middle.

**Pointing shows the strike.** Pointing at a cell of hers draws an arrow across each edge striking it, heavier for more soldiers; pointing at a cell of the hive's draws its arrows out. The rings on attacking cells go. The map keeps to its four numbers; counts are the Inspector's.

**A level is seen building.** The pip of the level being built is an empty ring that fills as work lands. Pips are a size larger.

**Won and lost.** A taken cell turns honey from the striking edge across and one ring goes out; a lost cell drains to her hue the same way. Each drops a tick on the session's line, above it for won and below for lost. A deposit, an elite or a heart also names itself in the Inspector's band for a few seconds. No sound and no dialog.

**The Inspector is a card.** Its heading is what is particular about the cell (`Stout elite`, `Deposit ×8`, `Armoury`, `Heart`, or `Cell` and its level); whose it is and its depth are a small line under it. `Ground` and `shell` as kinds of cell are never written there. Each side has one symbol, on a plate at the card's left and large and faint behind it: her sigil in her hue, and the Heart's ring and dot on honey for the hive. One bar leads, for the cell's main number, and a few short facts follow.

**The panel is rows of marks and bars.** One bar shows the whole caste mix. A caste is one row: its mark, name, a bar of count against room, its count, its steps. What a kept caste is hatched to is a tick on its bar; which is offered a new bee first is a `1st` tag; what the front can use is a notch on the soldiers' bar, with a toggle to stop there. Build and Strength follow the same grammar.

**Push becomes Aim, and the rally marker is one of its choices.** The order is named Aim and has four choices: wide, deposits, heart, rally. Under rally, soldiers and champions take the front nearest the marker first, as before; under the other three the marker has no effect. Marking a cell sets Aim to rally. With no marker, or on Choronzon, rally cannot be chosen, and an Aim of rally left from before acts as wide. A save with a marker set migrates to Aim rally. This is a rule of play: the marker no longer layers over a push. The marker is drawn as a pennant, on the map and on every control that sets it.

**Focus keeps the panel.** During focus and breathers the panel is the tending panel with its controls gone and its bars and counts live. The clock, habit and plan appear once, on the strip, with a short `Gained · Lost` beside them; the full tally is the report's. The caste mix is a small bar under the bee count on the strip at all times.

**The breather.** A banked breather is a cup and its minutes beside `Begin focus`, and the report that banks it offers `Take breather` first.

*Amended on 2026-12-19 (#400): the report no longer offers `Take breather`, as it would skip the tending the report opens onto. It reads the breather banked; the breather is taken from the strip. A report whose session saw the shell fall offers `Swarm` first instead, with `Keep tending` beside it.*

**Beginning a session.** The box under `Begin focus` becomes a centred sheet: habits as chips with their planet, lengths as large choices, one line for what the session will bank.

## Consequences

`GLOSSARY.md` takes Aim for Push and lets the marker be drawn as a flag. `DESIGN.md`'s Motion Rule and Channel Rule are rewritten by the last ticket of the pass. Everything else in ADR 0024 stands: hue means side, colour is never the only signal, no tooltips, nothing shifts, disclosure, the four numbers.

*Extended by #452 (spec 04, **The beeline**): the rally marker is replaced by the beeline, a drawn chain of cells, still the aim's fourth choice.*
