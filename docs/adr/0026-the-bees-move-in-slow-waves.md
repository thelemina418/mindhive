# 0026. The bees move in slow waves

Date: 2026-12-19. Amends [0025](0025-the-dance-floors-second-pass.md), Motion.

## Context

ADR 0025 tied each bee's motion to its work landing: a soldier jabbed each step its strike landed, a builder tapped, a worker swelled for each coin of honey. The simulation plays in whole one-second steps, so every motion came on the tick, fast and short, a lunge and a pull back. The author playtested it in a focus session: it did not look bad, but it pulled the eye, and a focus session is the time the map must sit at the edge of attention. They asked for motion that is continuous and slower, a sine-like wave running between the soldiers.

## Decision

While the hive plays (a focus session or a breather), every bee at its post that is doing something moves in one continuous, slow, eased wave:

- A soldier in a line, and a harrier, leans across its edge and back (a full wave in 6 s), each 0.45 s after the one beside it, so the line ripples one soldier after another. Champions stand over the line and keep still: they are not soldiers.
- A builder bobs up and down on the cell where work lands (3.2 s).
- A worker on a cell making honey, and a nurse while bees hatch, swells and settles (6 s).

The workers and nurses start by their place along one diagonal of the map, so they roll across the hive in one long wave.

Tuned the same day after the author's second look: the soldiers' wave slowed from 3.6 s and staggered by rank along the line instead of by spacing, champions made still, and the builders' rock (which did not read) made a bob. Nothing restarts on a step.

What stays from ADR 0025: a motion still means something is happening. A soldier with nothing to strike, a builder with no work, a mark travelling between posts, the whole map in tending and in the bivouac, all stand still. A pause holds every wave where it is. Under reduced motion nothing moves. Changes (a cell won or lost, a building rising) keep their one short mark.

## Consequences

`src/ui/beats.ts`, which counted each step's work, is replaced by `src/ui/work.ts`, which reads who is at work once a step. Continuous motion costs more frames than a beat: in headless Chromium with software rendering, 320 moving marks hold 60 frames a second and 600 begin to drop frames, against about 320 marks on late Lilith, not all of them moving.

## Amended 2027-01-01

On a plain screen with the whole map in view a bee is five pixels wide, and these waves are a part of a pixel: nothing was seen to move, and every edge went soft and sharp again. There all but the soldiers in a line, whose lean is wide enough to see, stand still. Moving in whole pixels instead was played the same day and did not read well. Zoomed in, or on a screen fine enough, the waves are as decided above.
