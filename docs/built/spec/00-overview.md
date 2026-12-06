# Mindhive: build prompt

You are building **Mindhive**, a browser incremental game driven by real-world focus sessions. A hive (the mind) grows on a single hex grid. Planetary glyphs channel elemental qi toward the Heart, which refines it into honey. Paths from the Tree of Life connect the planets. Qliphoth occupy the sealed cells, and conquering them is the only way the hive grows.

## Read these first. They are binding.

| Doc | What it decides |
|---|---|
| `docs/built/GLOSSARY.md` | Every term. Do not use a noun in code names or copy unless it is here, and never use an *Avoid* word. |
| `docs/built/design/philosophy.md` | Cadence, look, words, disclosure. Where this prompt is silent, philosophy decides. Your defaults do not. |
| `docs/built/design/progression-map.md` | Arcs, gates, horizons, pacing law. These are the pace runner's targets. |
| `docs/built/design/mechanics-nigredo.md` | Exact rules for the opening arc. |
| `docs/adr/` | Decisions you must not reverse. |

## The shape of a day of play

```
[Tending] ──Begin flow──▶ [Flow session] ──end──▶ honesty report (if owed) ──▶ [Tending]
    ▲                     hive produces,          banks 1 breather              hive frozen
    │                     no input                                              spend / arrange
    │                                                                               │
    └──── return; breather result shown ◀── [Breather] ◀──Take breather─────────────┘
                                          step away; hive ×2,
                                          Tide releases
```

## Stack (fixed)

- Vite, TypeScript (strict) and Vitest. Preact with `@preact/signals` for the UI. SVG for the hive.
- `break_eternity.js` `Decimal` for every economy value, behind `src/engine/num.ts` (ADR-0003).
- The engine in `src/engine/` is **pure**: no DOM, no clock, no randomness except seeded PRNG passed in. The UI in `src/ui/` reads engine state and dispatches actions.
- Keep UI files small. No file over 400 lines; split by screen and component.
- Saves go in localStorage as one versioned JSON blob, with export/import and migrations from version 1. A stale tab must never overwrite a newer save.

## Build order

Build **sequentially**, one chunk at a time. Each chunk must leave the game playable end-to-end up to the point it reaches, with tests passing. Never run chunks in parallel.

1. `01-foundation.md`: engine skeleton, numbers, save, clock and trust, pace runner
2. `02-hive.md`: hex grid, Heart, glyphs, routes, tint, paths, rendering, Inspector
3. `03-cadence.md`: habits, flow sessions, breathers, tending, Goal line, Almanac, Grimoire
4. `04-conquest.md`: targeting, diversion, resistance, sanctums, layouts, Conduit
5. `05-zodiac.md`: the first upgrade row
6. `06-albedo.md`: swarm, royal jelly, Queen row, ♂ ♃, Fire, automation of targeting
7. `07-citrinitas.md`: ♄, Spirit, decans, zodiac auto-buy, the Abyss
8. `08-rubedo.md`: the Stone, auto-swarm, Multiplicatio

Chunks 1–5 are specified exactly. Chunks 6–8 give a **framework**: fixed structure and guardrails, with room for you to improvise concrete varieties, path effects and numbers. When you improvise, record what you chose in `docs/built/design/` and add any new term to `docs/built/GLOSSARY.md` first.

## Rules you will be tempted to break

- **No tooltips.** Clicking opens the Inspector.
- **No explanatory paragraphs on screen.** A readout is `name · number · effect`. Concepts go in the Grimoire.
- **Nothing appears before it matters.** The first screen has eight things: the seven of `03-cadence.md` and the Zodiac (`10-first-feedback.md`). Adding a ninth is a bug.
- **Hue is element only.** Do not colour planets, habits, buttons or categories.
- **The hive never produces during tending.**
- **Real-life progress never resets** (ADR-0002).
- **Honey is made only at the Heart** (ADR-0001).
- **The pacing law**: cost grows faster than production. If the pace runner shows a flat stretch longer than 3 credited hours with nothing new reachable, judged per hive from its founding to its swarm (#63; #55 judged 0–10h of the first hive), add an unlock rather than flattening costs.

## Definition of done for each chunk

- `npm test` passes and the pace runner's targets for that chunk are met.
- Every new visible string passes the removal test and contains no banned word. A unit test greps the built UI strings for the banned list from `philosophy.md`.
- A short entry in `docs/build-log.md` records what was built, what was improvised and what the pace runner reported, shaped as **Build log** in `docs/agents/workflow.md` says.
