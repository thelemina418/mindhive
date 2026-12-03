# Working in this repo

## Setup

A new worktree has no `node_modules`. Run `npm ci` first.

## Checks

| Command | What it runs | When |
| --- | --- | --- |
| `npm run check` | typecheck, oxlint, the 400-line limit (`scripts/check-lines.ts`) | every change |
| `npm test` | the fast tests, about 20 seconds | every change |
| `npm run test:pace` | the pace pins and other slow tests | a change that can move pace: `TUNING`, the players in `src/pace/`, production, routing, targeting, swarming |
| `npm run build` | typecheck and Vite build | before pushing |

`npm run test:all` runs both test sets; `deploy.yml` gates on it. The searching player's guards sit in the pace set but skip unless `PACE_SEARCHING=1`; `searching-guards.yml` runs them nightly.

A change that moves pace re-derives the tables and re-records the pins; when a spec has several, only one ticket does (**Pace-moving tickets** below). ADR 0005's "How to re-derive" gives the loop, with `npm run pace`'s grid, `--override` and `--print-pins`.

`test:pace` takes about 45 minutes on an idle machine, most of it in `registry.albedo.test.ts`. Run it in the background with a timeout of an hour or more, and run it once per change, after the fast set is green.

### Pace-moving tickets

A ticket is **pace-moving** if it touches anything on the `npm run test:pace` row's list in the table above. Within a hive, strength grows so fast that the tables interact across arcs, so two re-derivations run at once can't be done independently: in spec 16, #135 and #136 each re-derived in parallel, and #136 had to start again on top of #135's tables. Within a spec:

- **Mark them when the spec is broken into tickets.** Each pace-moving ticket's body says it is pace-moving.
- **Sequence them.** Each pace-moving ticket is blocked by the one before it, with a native GitHub blocking edge (**Blocking** in [`issue-tracker.md`](issue-tracker.md)). They never run in parallel.
- **One ticket re-derives.** Exactly one ticket per spec owns re-deriving the tables ([ADR 0005](../adr/0005-resistance-is-derived-from-the-pace-of-a-plain-player.md)), normally the last pace-moving one. Its brief says so.
- **The others leave the tables alone.** They run the pace tests and record in their PR or their build-log entry (**Build log** below) which times moved. Pace pins may fail until the owning ticket lands.

## Build log

`docs/build-log.md` is append-only history: one `## NN: <spec>` section per spec, one `### #N <title>` entry per ticket under it (`#N` stands alone for a one-ticket spec). Docs cite it as evidence ("the scan is in the build log, #48"). Don't follow it as a procedure, and don't read a current rule from it: a later entry may have replaced an earlier one. Never rewrite or remove an entry, and keep it one file. A correction goes in a new entry.

Where procedure and current rules live instead:

- Re-deriving the tables: ADR 0005's "How to re-derive".
- Checks, tests and sequencing pace-moving tickets: this doc.
- Current numbers and rules: the mechanics docs (`docs/design/mechanics-*.md`), whose marked resistance tables are checked against `TUNING`; the ADRs; `GLOSSARY.md`.

When a ticket changes a rule one of those holds, it changes that doc too. Its entry may say what it replaced ("This replaces #38's …"), but the doc is where the rule is read.

### An entry

Every entry has:

- **Built**: what now exists, naming the modules, actions and `TUNING` keys.
- **Improvised**: each decision the spec or ticket left open, one bullet each, bold lead first.
- The pace runner's report: what it showed for the arc the ticket touches, or that nothing moved. A ticket that moves pace but doesn't own the re-derivation says which times moved and that the pins wait for the owner (**Pace-moving tickets** above).

An entry for a re-derivation (the one ticket per spec that owns it) adds:

- **Final numbers** (`TUNING`): a `| What | Value | Was |` table of every `TUNING` value that changed.
- **What was decided, and why**: the values tried, and why the chosen ones won.
- **Pace**: the plain player's credited hours and hives per seed, old → new, then **Met** (or which window is missed), and the searching player's guard runs.
- **Pins re-recorded**: which test files and describe blocks.
- **Scan method**: the committed commands from ADR 0005's "How to re-derive", as run (`npm run pace -- --hours … --seeds … --override …`, `npm run pace -- --print-pins`), with the grid's table pasted as printed. Not scripts outside the repo.

Review fixes go under the ticket's entry as **Review fixes**, one bullet each.

## A shared machine

Other agents run tests here at the same time. Test timeouts and "stays fast" budgets scale with the load average when vitest starts (`src/test-budget.ts`); set `TEST_TIMEOUT_SCALE=4` to widen them further. A timeout in a test your change can't reach: rerun that file alone (`npx vitest run <file>`) before judging it.

## Merging into a branch another worktree has checked out

`git checkout -B <branch>` fails when another worktree holds the branch. Merge on a detached HEAD and push by name:

```sh
git fetch origin
git checkout --detach origin/<branch>
git merge --no-ff origin/<ticket-branch> -m "Merge ticket #<n> (<name>)"
git push origin HEAD:<branch>
```

When the push is rejected because the branch moved, fetch, `git checkout --detach origin/<branch>`, merge again and push.

## Project Claude Code settings

`.claude/settings.json` is committed; everything else under `.claude/` stays ignored. It trims context a spec agent never uses:

- `enabledPlugins` turns off the Vercel plugin. Vercel deploys only through `deploy.yml` ([ADR 0008](../adr/0008-release-channels-promote-tested-build.md)), so its hook, MCP tools and skills are dead weight.
- `disableClaudeAiConnectors` stops the claude.ai account connectors (Claude Docs, Gmail, Calendar, Drive) loading.
- `skillOverrides` hides the machine-administration user skills `omarchy`, `omarchy-app` and `diagnose-crash`.

Together they cut a fresh session's first-turn context from about 57k tokens to about 39k (#149). To get one back for a single session, override it in your own `.claude/settings.local.json`. That works for `enabledPlugins` and `skillOverrides`. `disableClaudeAiConnectors` is true-from-any-scope, so connectors need a change to this file.
