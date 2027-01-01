# Mindhive, the rewrite: build prompt

You are rebuilding **Mindhive**, a browser incremental game driven by real-world focus sessions, as an ambient auto-battler. The hive expands from its Heart into a **shell**, a hive come apart, named for a qliphah, and plays itself out while the player works. Bees hatch, harvest honey, raise the hive's cells and take ground. The shell pushes back. A weak build **stalls**; it never loses. Taking the shell's heart defeats it and pays royal jelly, and the next, larger shell opens. The player's decisions are made in **tending**, between sessions, while the hive is frozen: what to raise, which bees to train, what to take and where to aim.

## Read these first. They are binding.

| Doc | What it decides |
|---|---|
| `GLOSSARY.md` | Every term. No noun in code names or copy unless it is here, and never an _Avoid_ word. |
| `docs/design/philosophy.md` | Cadence, look, words, disclosure. Where a spec is silent, philosophy decides, never your defaults. |
| `docs/design/progression-map.md` | The ladder, the pacing law, what pays for what. These are the pace runner's targets. |
| `docs/design/vision.md` | Why the game changed, and what the prototype taught. Its "What the rewrite must do differently" list is binding. |
| The bible (`thelemina418/focus-kit`, `BIBLE.md`) | The genre's nine principles. Run its tests on every chunk. |
| `docs/adr/` | ADR 0016 says which of ADRs 0001–0015 still bind. From 0016 on, each one's status line says whether it does. |

Chunk 01 moved these docs here from `docs/vision/`. The game as built's docs are in `docs/built/`, history only.

## The shape of a day of play

```
[Tending] ──Begin focus──▶ [Focus session] ──end──▶ honesty report (if owed) ──▶ return report ──▶ [Tending]
    ▲                      the hive plays itself out:                                          hive frozen:
    │                      bees hatch, harvest, take ground,                                   orders, training,
    │                      train; the shell pushes back                                        buildings
    │                                                                                               │
    └──── return; breather's report shown ◀── [Breather] ◀──Take breather───────────────────────────┘
                                            step away; the hive plays on, harder
```

## Stack (fixed)

- Vite, TypeScript (strict) and Vitest. Preact with `@preact/signals` for the UI. SVG for the map.
- `break_eternity.js` `Decimal` for every economy value, behind `src/engine/num.ts` (ADR 0003).
- The engine in `src/engine/` is **pure**: no DOM, no clock, no randomness except a seeded PRNG passed in. The UI in `src/ui/` reads engine state and dispatches actions.
- No file over 400 lines. Split by concept and by screen.
- One versioned JSON save in localStorage, with export/import. One tab holds the hive (ADR 0009). The rewrite's save and the built save's import are ADR 0017's.

## Where it is built

In place on `master` (ADR 0017). Next shows the rewrite from chunk 01; Production keeps the game as built until the rewrite is released. Nothing more is built on the game as built.

## Build order

Build **sequentially**, one chunk at a time. Each chunk leaves the game playable end to end up to the point it reaches, with tests passing. Never run chunks in parallel.

1. `01-foundation.md`: clear the ground, the kernel, the new save and the built save's import, the pace runner's frame
2. `02-shell.md`: the map, the Heart, Lilith, deposits, bees, harvest, strike, push back and the stall, drawn so motion and contests can be read at a glance
3. `03-cadence.md`: focus sessions, breathers, the honesty report, frozen tending, the return report, the Goal, habits, Almanac, Grimoire
4. `04-orders-and-buildings.md`: the aim, combs and the beeline (its buildings are out, #475)
5. `05-strength.md`: retired; honey buys building levels (spec 09)
6. `06-ladder.md`: defeat, bounty, tribute, swarm, the bivouac, Queen powers, vows, abandoning an attempt
7. `07-planets.md`: planet levels from real hours (the options and blessings they granted are out, #474)
8. `08-achievements-and-the-abyss.md`: achievements, the built save's deeds, Choronzon's rule, numbered shells
9. `09-the-deeper-hive.md`: seven levers, their castes and buildings, endless levels, raids, magic, pollen and abilities. **It replaces much of 02 and 04 to 07**; each of those opens with what still stands.
10. `10-pillars-and-the-climb.md`: a session given to a planet, the shells' words, Hekate's Opening and rites, the Tree and the Serpent. **It wins over 00 to 09.**

Chunks 01–03 are specified exactly. Chunk 09 is exact but for what it marks *proposed* or *open*. Chunks 04–08 are **frameworks**: fixed structure and guardrails, with numbers and concrete kinds left open. Each is made exact (as its own short spec revision, reviewed by the author) just before it is built, using what the chunks before it taught. When you improvise, record the choice in `docs/design/` and add any new term to the glossary first.

## Rules you will be tempted to break

- **No tooltips.** Pointing previews in the Inspector, clicking pins it; nothing floats and no explanation appears on hover.
- **No explanatory paragraphs on screen.** A readout is `name · number · effect`. Concepts go in the Grimoire.
- **Nothing appears before it matters.** The hive's own screen is whole from the start, and what else comes, and when, is in `philosophy.md`, Disclosure. One thing more on the first screen is a bug.
- **Hue means side.** Warm honey for the hive's life, each shell its own hue. Never colour buttons, categories, buildings or deposits.
- **The hive never changes during tending.** No hatching, no harvest, no ground taken or lost.
- **Nothing during focus asks for input.** Every decision waits for tending.
- **The hive never loses.** The worst outcome is a stall, and a stalled hive still harvests and still grows.
- **Real-life progress never resets** (ADR 0002): focus history, habits, intentions and planet levels survive everything.
- **Nothing opens on a lifetime total.** A new thing opens because it was bought, or because a shell fell, or a deed was done.
- **Motion follows the simulation.** A bee dot is a real bee at its real post. No random re-placement, no jumps.
- **The pacing law**: within an attempt, no flat stretch over 3 credited hours. Add something to reach rather than flatten a curve.

## Definition of done for each chunk

- `npm run check` and `npm test` pass, and the pace runner's targets for that chunk are met, or the miss is recorded with the reason.
- Every new visible string passes the removal test and contains no banned word; a unit test checks the built UI strings against the banned list in `philosophy.md`.
- Every bible test that applies to the chunk has been run and its answer recorded.
- A short entry in `docs/build-log.md` records what was built, what was improvised and what the pace runner reported, shaped as **Build log** in `docs/agents/workflow.md` says.
