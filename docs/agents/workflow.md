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

**Building test states.** New and touched tests build a `GameState` with `scenario(...steps)` from `src/engine/scenario.test-helper.ts`, not by spreading fields over `initialState()`. Use `edited(fn)` only for a state play can't reach (a raw save shape, an impossible layout); a state play reaches has a step, or gets one.

`npm run test:all` runs both test sets. `deploy.yml` runs only `npm run check` and `npm test` before building, because the master ruleset already requires check, fast and pace to pass on the PR. The searching player's guards sit in the pace set but skip unless `PACE_SEARCHING=1`; `searching-guards.yml` runs them nightly.

A change that moves pace re-derives the tables and re-records the pins; when a spec has several, only one ticket does (**Pace-moving tickets** below). ADR 0005's "How to re-derive" gives the loop, with `npm run pace`'s grid, `--override` and `--print-pins`.

`test:pace` takes about 45 minutes on an idle machine, most of it in `registry.albedo.test.ts`. On this machine, under load from other agents, it has taken up to 52 minutes or been killed, so run it in CI instead.

### Checks in CI

`ci.yml` runs the checks off the shared machine: check and fast on GitHub's runners, pace on Ubicloud (`PACE_RUNNER`; see [thelemina ADR 0003](https://github.com/thelemina418/thelemina/blob/main/docs/adr/0003-ci-runners-across-projects.md)). Push your branch and read the results there instead of relying on local runs:

| Job | What it runs | Runs on |
| --- | --- | --- |
| check | `npm run check` | every push to a `t3/` branch, a PR to master, by hand |
| fast | `npm test` | every push to a `t3/` branch, a PR to master, by hand |
| pace | `npm run test:pace` | a PR to master, by hand (any branch); **not** on a push |

Pace isn't on every push because each run is long and billed. Runs from a push and runs by hand on the same branch share one queue, and a newer one cancels the older: trigger pace after your last push, and don't push while it runs. A PR's runs have their own queue, and every push to a branch with an open PR runs all three again, so open the PR when the branch is ready.

```sh
git push origin HEAD                                  # starts check and fast
gh run list --workflow ci.yml --branch <branch>       # find the run
gh run watch <run-id> --exit-status                   # follow it; nonzero if it fails
gh run view <run-id> --log-failed                     # the failing steps' logs
gh workflow run ci.yml --ref <branch>                 # all three jobs, pace included
```

- **Every change**: push, and read check and fast from CI. A local `npm run check` or a single test file (`npx vitest run <file>`) is still the quick loop while you work.
- **A change that can move pace** (the list in the Checks table's `npm run test:pace` row): trigger pace by hand with `gh workflow run`, once per change, after fast is green. Don't run `test:pace` locally.
- **The PR to master** runs all three. Link the green runs in the PR.

### Pace-moving tickets

A ticket is **pace-moving** if it touches anything on the list in the Checks table's `npm run test:pace` row. Within a hive, strength grows so fast that the tables interact across arcs, so two re-derivations run at once can't be done independently: in spec 16, #135 and #136 each re-derived in parallel, and #136 had to start again on top of #135's tables. Within a spec:

- **Mark them when the spec is broken into tickets.** Each pace-moving ticket's body says it is pace-moving.
- **Sequence them.** Each pace-moving ticket is blocked by the one before it, with a native GitHub blocking edge (**Blocking** in [`issue-tracker.md`](issue-tracker.md)). They never run in parallel.
- **One ticket re-derives.** Exactly one ticket per spec owns re-deriving the tables ([ADR 0005](../adr/0005-resistance-is-derived-from-the-pace-of-a-plain-player.md)), normally the last pace-moving one. Its brief says so.
- **The others leave the tables alone.** They run the pace tests and record in their PR or their build-log entry (**Build log** below) which times moved. Pace pins may fail until the owning ticket lands.

## Build log

`docs/build-log.md` is append-only history, one section per spec or ticket. New entries take a `### #N <title>` heading under their spec's `## NN: <spec>` section. Docs cite it as evidence ("the scan and both players' reports are in `docs/build-log.md` (#48)"). Don't follow it as a procedure, and don't read a current rule from it: a later entry may have replaced an earlier one. Never rewrite or remove an entry, and keep it one file. A correction goes in a new entry.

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
- **Scan method**: the commands from ADR 0005's "How to re-derive" as run, with their arguments, and the grid's table pasted as printed. Not scripts outside the repo.

Review fixes go under the ticket's entry as **Review fixes**, one bullet each.

## Checking layout

Tests run in happy-dom, which lays nothing out. To check a viewport criterion ("no scroll at 848×1068", the 720×900 fit matrix) or regenerate a number a test marks "Measured in Chromium", load a fixture in a real browser:

```sh
npm run measure -- --state citrinitas --viewport 848x1068 --viewport 720x900 [--screenshot <dir>] [--select 0,0]
```

**Setup, once per machine:** `npx playwright install chromium`, or point it at a Chromium you have: `MEASURE_CHROMIUM=/usr/bin/chromium npm run measure -- …`. Text widths differ a little between Chromium builds (a character's width by a few hundredths of a pixel); the numbers the tests quote come from Playwright's.

It builds the app, serves the build on `127.0.0.1` at a free port, opens the fixture's save in a fresh browser context per viewport, and leaves no server or browser behind. The fixtures are named game states in `src/fixtures/fixtures.ts`: one per arc (`nigredo`, `albedo`, `citrinitas`, `rubedo`) and one per side-column mode (`focus`, `breather`, `bivouac`). A bad `--state` or `--viewport` lists them. `--select q,r` clicks that cell first; `--select 0,0` shows the Heart's breakdown in the Inspector.

**Output:** one JSON line per viewport on stdout (progress goes to stderr):

- `scrolls.x`, `scrolls.y`: whether the page scrolls that way.
- `regions`: each named region's box in CSS pixels (`x`, `y`, `width`, `height`), or `null` when it is not on the page. The names are in `scripts/measure-page.ts`: the session bar, the ledger, the planet bar, the Almanac, the map, the map toolbar and its zoom cluster, the side column, the active panel, the Inspector, the Heart (the Inspector while it reads the Heart), the element levels and the Zodiac table.
- `overlaps`: each map cell whose box, as far as the map shows it, crosses the map toolbar, with the square pixels shared. `[]` means none.
- `panel`: which panel the column shows (`Tending`, `Focus`, `Breather` or `Bivouac`).
- `inspectorText`: the Inspector's line width, and over its lines that wrapped, the most pixels a character takes and the fewest characters a line holds.
- `zodiacRow`: the Zodiac's widest row at its natural width.

`scripts/measure.ts`'s header documents the shape. A test that holds a measured number names the command and the field that gives it.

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
