# Narrowing the engine barrel

`src/engine/engine.ts` stays the one place the rest of the app imports the engine from. We don't plan to narrow it to a few entry points (`apply`, `advanceTo`, state types) and have callers import the query modules directly.

## Why this is out of scope

The barrel is wide: it re-exports about 200 symbols plus several `export *`, and about 250 files import from it. Many of its commits only change export lines. That churn is cheap, though. An export line is mechanical, it never changes behaviour, and it never conflicts in a way that is hard to resolve.

Narrowing it would cost more than it saves:

- Every one of those ~250 imports would be rewritten in one sweep, which conflicts with every branch in flight. Several agents work on this repo in parallel.
- Callers would have to know which engine module owns each query (`focus`, `conquest`, `queen`, …). Today that is the engine's business, and modules get split and renamed often to keep under the 400-line limit. The barrel absorbs those moves, so callers don't change.
- Separating entry points from queries is a boundary the engine does not enforce. Everything the UI reads is a pure function of `GameState`, so reaching a query directly gains no safety over reaching it through the barrel.

The engine's real boundary is that state changes only through `apply` and `advanceTo`. That holds regardless of how wide the barrel is.

## Prior requests

- #164: "Narrow the engine barrel to its entry points" (split from #156, architecture review of 3 Dec 2026)
