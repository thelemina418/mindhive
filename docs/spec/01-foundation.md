# 01: Foundation

## Build

- **Project**: Vite + TS strict + Vitest + Preact/signals + break_eternity.js. Scripts: `dev`, `build`, `test`, `pace`.
- **`num.ts`**: wraps `Decimal`. Exports `D(x)`, arithmetic helpers, comparison, and `fmt(d)`, a display formatter:
  - Below 1e6: plain digits with thin-space grouping (`12 480`)
  - Up to e308: `1.23e45`
  - Beyond that: `e1.2e308` or `ee1e12`

  Every formatter case has a unit test.
- **State**: one serialisable `GameState`. All mutation goes through `apply(state, action): state`, and time goes through `advance(state, seconds, mode)`, where `mode` is `'flow' | 'breather' | 'tending'`. With `tending`, `advance` is a no-op for production.
- **Clock and trust**: port the *idea* of flowsynth's trust accounting. Reference: `~/dev/flowsynth/docs/adr/0019-open-the-focus-apps-free-and-account-sessions-by-trust.md` and `src/engine/clock.ts`. Read them, then write your own simpler version:
  - The simulation advances by the wall-clock gap, never by the number of ticks.
  - While the tab is visible during flow, time is trusted.
  - Hidden time during flow is provisional. When the session ends, an honesty report asks once: `Away 14 min — Working · Not working`. Credited time = trusted + provisional confirmed as working.
  - A breather is pre-trusted.
  - Nothing already credited is ever taken back.
- **Save**: versioned JSON in localStorage, with autosave every 10s and on visibility change, and export/import as text. A stale tab must not overwrite a newer save: store a monotonic `revision` and refuse to write if storage holds a higher one. Reference: flowsynth ADR-0032. *Amended by spec 10 and ADR 0009: one tab holds the hive, other tabs freeze, and cadence actions save at once.*
- **Pace runner** (`npm run pace`): a headless script that plays a scripted "reasonable player":
  - Sessions are 50 minutes, followed by a breather, followed by greedy tending (buy the cheapest affordable item, place all allowance by a simple heuristic, target the nearest conquerable qliphah).
  - It prints a timeline of milestones in credited hours (first conquest, each sanctum, each zodiac level 5, first swarm…) next to the targets in `progression-map.md`.
  - It flags any stretch over 3 credited hours with no new milestone, judged per hive, from its founding to its swarm or the end of the run (the pacing law, 00-overview.md, as #63 settled it).
  - It grows with every chunk. It is a tool you consult, not a gate on commits.

## Acceptance

- `advance(s, 3600, 'tending')` leaves every resource unchanged.
- Saving then loading round-trips `GameState` exactly, Decimals included.
- Two tabs: the older tab's write is refused, and it shows `Newer save in another tab · Reload`.
