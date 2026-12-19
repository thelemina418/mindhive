# 0026. The bees move in slow waves

Date: 2026-12-19. Amends [0025](0025-the-dance-floors-second-pass.md), Motion.

## Context

ADR 0025 tied each bee's motion to its work landing: a soldier jabbed each step its strike landed, a builder tapped, a worker swelled for each coin of honey. The simulation plays in whole one-second steps, so every motion came on the tick, fast and short, a lunge and a pull back. The author playtested it in a focus session: it did not look bad, but it pulled the eye, and a focus session is the time the map must sit at the edge of attention. They asked for motion that is continuous and slower, a sine-like wave running between the soldiers.

## Decision

While the hive plays (a focus session or a breather), every bee at its post that is doing something moves in one continuous, slow, eased wave:

- A soldier or a champion in a line, and a harrier, leans across its edge and back (a full wave in 3.6 s).
- A builder rocks on the cell where work lands (3 s).
- A worker on a cell making honey, and a nurse while bees hatch, swells and settles (6 s).

Each mark starts at its own place in the wave, set by where it stands: a line's marks by their place along the line, so the line ripples; everyone else by their place along one diagonal of the map, so the workers roll across the hive in one long wave. Nothing restarts on a step.

What stays from ADR 0025: a motion still means something is happening. A soldier with nothing to strike, a builder with no work, a mark travelling between posts, the whole map in tending and in the bivouac, all stand still. A pause holds every wave where it is. Under reduced motion nothing moves. Changes (a cell won or lost, a building rising) keep their one short mark.

## Consequences

`src/ui/beats.ts`, which counted each step's work, is replaced by `src/ui/work.ts`, which reads who is at work once a step. Continuous motion costs more frames than a beat: in headless Chromium with software rendering, 320 moving marks hold 60 frames a second and 600 begin to drop frames, against about 320 marks on late Lilith, not all of them moving.
