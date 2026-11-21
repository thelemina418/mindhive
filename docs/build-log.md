# Build log

## 01: Foundation

**Built**: the Vite + TS + Vitest + Preact project; `num.ts` over break_eternity.js with `fmt` (ADR-0003); a pure engine (`initialState`, `apply`, `advance(state, seconds, mode)`) with placeholder production rates; trust accounting (visible flow and breathers are trusted, hidden flow is provisional until the honesty report); a clock-owning shell with Begin flow / End flow; a versioned save store with autosave, export and import; the pace runner (`src/pace/`, `npm run pace -- --hours N`) and a stale-tab guard (monotonic `revision`; a stale tab shows `Newer save in another tab · Reload`).

**Improvised**:
- The pace runner's breather is a placeholder 10 minutes, so each cycle credits exactly 1 hour (50 min flow + 10 min breather). Spec 03 sets the real breather.
- The baseline tending strategy (buy cheapest, place all allowance, target nearest qliphah) is registered as three no-op moves until the chunks that build what they act on.
- The only milestone is a placeholder, `First flow session`, with no target. Later chunks register theirs in `src/pace/registry.ts`.
- Gaps are measured from 0h and up to the end of the run as well as between milestones, so a flat tail is flagged too.

**Pace runner reported** (default span, 15 credited hours, under a second):

```
Pace · 15 cycles · 15.0h credited · honey 63 000

Milestones (milestone · credited hours · target)
  First flow session (placeholder) · 0.8h · target —

FLAG: 14.2h with no new milestone (First flow session (placeholder) 0.8h → end of run 15.0h)
```

The flag is expected: chunk 01 has no progression to reach.
