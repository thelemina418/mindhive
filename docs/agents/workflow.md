# Working in this repo

## Setup

A new worktree has no `node_modules`. Run `npm ci` first.

## Checks

| Command | What it runs | When |
| --- | --- | --- |
| `npm run check` | typecheck, oxlint, the 400-line limit (`scripts/check-lines.ts`) | every change |
| `npm test` | the fast tests, a few seconds | every change |
| `npm run test:pace` | the pace pins and other slow tests (`*.pace.test.ts`) | a change that can move pace: `TUNING`, the player in `src/pace/`, the simulation behind `play` (`src/engine/play.ts`) |
| `npm run build` | typecheck and Vite build | before pushing |

**Building test states.** Tests build a `GameState` through real actions with `acted(state, ...actions)` from `src/engine/cadence.test-helper.ts`, which throws when the engine refuses one, and pass time with `advanceTo`. Spread fields over a state only for one play can't reach (a raw save shape, an imported save).

`npm run test:all` runs both test sets. `deploy.yml` runs only `npm run check` and `npm test` before building, because the master ruleset already requires check, fast and pace to pass on the PR.

A change that moves pace re-derives the tables and re-records the pins; when a spec has several, only one ticket does (**Pace-moving tickets** below). ADR 0005's "How to re-derive" gives the method; `npm run pace -- --hours <n>` prints the plain player's timeline against `docs/design/progression-map.md`'s targets.

The pace set takes seconds until chunk 02 gives the plain player a shell to play. As it grows, run it in CI rather than on this shared machine.

### Checks in CI

`ci.yml` runs the checks off the shared machine: all three on GitHub's runners, free while the repo is public. The repo variable `PACE_RUNNER` can move pace and the grid to a paid runner (Ubicloud; see [thelemina ADR 0003](https://github.com/thelemina418/thelemina/blob/main/docs/adr/0003-ci-runners-across-projects.md)), only with the owner's sign-off (`CLAUDE.md`, Billed CI). Push your branch and read the results there instead of relying on local runs:

| Job | What it runs | Runs on |
| --- | --- | --- |
| check | `npm run check` | every push to a `t3/` branch, a PR to master, by hand |
| fast | `npm test` | every push to a `t3/` branch, a PR to master, by hand |
| pace | `npm run test:pace` | a PR to master, by hand (any branch); **not** on a push |

Pace isn't on every push because each run is long (about two to three hours). Runs from a push and runs by hand on the same branch share one queue, and a newer one cancels the older: trigger pace after your last push, and don't push while it runs. A PR's runs have their own queue, and every push to a branch with an open PR runs all three again, so open the PR when the branch is ready.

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

**The re-derivation's grid** runs in CI too (`pace-grid.yml`, #291). Write the scan into `.github/pace-grid.json` (`hours`, `seeds`, and `variants`, each `{ "name", "overrides": ["<TUNING path>=<JSON>", ...] }`) commit and push it, then start it by hand with `gh workflow run pace-grid.yml --ref <branch>`: one job per variant and seed, each running `npm run pace -- --seeds <seed> --hours <hours> --override <each>`. Each job's grid row is in its `run` step's log and in its artifact (`grid-<n>/grid.md`); `gh run view <run-id>` lists the jobs. A run through Shell 11 takes one to four hours a job: scan with `--hours` short of the ladder's end when the shells past it don't matter, and a few variants at a time. The push that commits the scan also starts check and fast, and cancels a pace run by hand on the same branch, so trigger pace after the last scan.

### Pace-moving tickets

A ticket is **pace-moving** if it touches anything on the list in the Checks table's `npm run test:pace` row. The tables interact across the ladder, so two re-derivations run at once can't be done independently: in the game as built's spec 16, #135 and #136 each re-derived in parallel, and #136 had to start again on top of #135's tables. Within a spec:

- **Mark them when the spec is broken into tickets.** Each pace-moving ticket's body says it is pace-moving.
- **Sequence them.** Each pace-moving ticket is blocked by the one before it, with a native GitHub blocking edge (**Blocking** in [`issue-tracker.md`](issue-tracker.md)). They never run in parallel.
- **One ticket re-derives.** Exactly one ticket per spec owns re-deriving the tables ([ADR 0005](../adr/0005-resistance-is-derived-from-the-pace-of-a-plain-player.md)), normally the last pace-moving one. Its brief says so.
- **The others leave the tables alone.** They run the pace tests and record in their PR or their build-log entry (**Build log** below) which times moved. Pace pins may fail until the owning ticket lands.

## Build log

`docs/build-log.md` is append-only history, one section per spec or ticket. New entries take a `### #N <title>` heading under their spec's `## NN: <spec>` section. Docs cite it as evidence ("the scan and both players' reports are in `docs/build-log.md` (#48)"). Don't follow it as a procedure, and don't read a current rule from it: a later entry may have replaced an earlier one. Never rewrite or remove an entry, and keep it one file. A correction goes in a new entry.

Where procedure and current rules live instead:

- Re-deriving the tables: ADR 0005's "How to re-derive".
- Checks, tests and sequencing pace-moving tickets: this doc.
- Current numbers and rules: `TUNING` (`src/engine/tuning.ts`), `docs/design/progression-map.md`'s targets, the specs (`docs/spec/`), the ADRs and `GLOSSARY.md`. `docs/built/` is the game as built's, history only.

When a ticket changes a rule one of those holds, it changes that doc too. Its entry may say what it replaced ("This replaces #38's …"), but the doc is where the rule is read.

### An entry

Every entry has:

- **Built**: what now exists, naming the modules, actions and `TUNING` keys.
- **Improvised**: each decision the spec or ticket left open, one bullet each, bold lead first.
- The pace runner's report: what it showed for the arc the ticket touches, or that nothing moved. A ticket that moves pace but doesn't own the re-derivation says which times moved and that the pins wait for the owner (**Pace-moving tickets** above).

An entry for a re-derivation (the one ticket per spec that owns it) adds:

- **Final numbers** (`TUNING`): a `| What | Value | Was |` table of every `TUNING` value that changed.
- **What was decided, and why**: the values tried, and why the chosen ones won.
- **Pace**: the plain player's credited hours to each milestone, old → new, then **Met** (or which window is missed).
- **Pins re-recorded**: which test files and describe blocks.
- **Scan method**: the commands from ADR 0005's "How to re-derive" as run, with their arguments, and the grid's table pasted as printed. Not scripts outside the repo.

Review fixes go under the ticket's entry as **Review fixes**, one bullet each.

## Checking in a real browser

Tests run in happy-dom, which neither lays out nor animates. `npm run measure -- --record` plays a hive in Chromium that begins with an armoury standing (with none, nothing strikes; `--nurse` gives it a nursery and two nurses too) and checks the glance (spec 02, Acceptance): it builds a development build into a temporary directory, serves it on 127.0.0.1, records 10 minutes of play at `?speed=30` (20 seconds), sampling the map's data attributes every frame, and fails if a bee mark moves more than one cell between frames or a struck cell is drawn without the strike's arc along its hexagon (#367; it replaced the hive's teeth, which had replaced the rim's notches). It exits 0 on a pass; on a failure it prints the frame, the mark or cell, and what was seen. `--minutes`, `--speed` and `--seed` (default 5) change the run. It needs Playwright's Chromium (`npx playwright install chromium`) or `MEASURE_CHROMIUM=/usr/bin/chromium`, and cleans up its server, browser and build on exit.

**Run it** after a change to how the map draws its bees or front (`src/ui/ShellMap.tsx`, `src/ui/CellMarks.tsx`, `src/ui/FrontMarks.tsx`, `src/ui/BeeMarks.tsx`, `src/ui/Arrows.tsx`, `src/ui/mapReading.ts`, `src/ui/marks.ts`, `src/ui/stacks.ts`, `src/ui/beats.ts`, `src/ui/mapArt.tsx`, `src/ui/frontArt.tsx`, `src/ui/map.css`, `src/ui/map-bees.css`, `src/ui/map-motion.css`), to what they draw from (`posts`, `strikePlanOf`, the front), or to the host's clock (`src/main.tsx`, `src/ui/speed.ts`), and before opening a spec's PR to master. It is not in CI. If you rename a data attribute it reads (`.bee[data-mark][data-at]` with `data-x` and `data-y`, `[data-cell][data-struck]` and its `.trace.strike`), change `scripts/measure-page.ts` with it.

`npm run measure -- --layout` checks the No-Shift Rule (`DESIGN.md`; #299) the same way, at 1280×800: it plays tending → focus (paused once) → breather → tending, inspecting the Heart and clearing it in each, the mouse pointing at three cells (the hive's front, a struck cell, her ground) and leaving the map while the Heart is pinned (#302), through enough play for the honey to gain a digit, and samples the boxes of the session bar, the ledger and its slots, the map and its line, the session's line along the map's foot (#370), the Inspector, the castes' bar under the bee count and the panel with its Bees, Buildings and Front groups and the front's word (in focus and a breather the panel is the tending panel with its controls gone, #386) every frame through the session and the breather and a few frames in each settled step, in each return report while it is open, and on each tab switched to after the session (#301). It fails if any moves or resizes by more than half a pixel, or if the honey never crossed a digit boundary, printing each region, the step and the box it had and has. **Run it** after a change to the hive screen's frame or chrome (`src/ui/App.tsx`, `Column.tsx`, `SessionBar.tsx`, `SessionLine.tsx`, `MarkRow.tsx`, `MixBar.tsx`, `Buildings.tsx`, `Inspector.tsx`, `InspectorCard.tsx`, `ReturnReport.tsx`, `layout.css`, `strip.css`, `frame.css`, `inspector.css`, `panels.css`, `buildings.css`, `session.css`, `session-strip.css`, `session-view.css`). The regions are listed in `scripts/measure-layout.ts` (`REGIONS`); a new frame keeps their names and points their selectors at its markup. The rest of the game as built's layout check (viewports, overlaps) went with it (spec 01): check a viewport criterion by eye, with `npm run dev` opened over the tailnet.

## A build sequence's branch

A spec built over several tickets that move pace together builds on one long-lived branch (the progression's was `t3/progression`, spec #459; spec 09's is `t3/deeper-hive`, which grew from it and carries it). Each ticket branches from it (`t3/<name>-<ticket>`) and its PR targets it (`gh pr create --base t3/deeper-hive`), not master. Pins may fail on it: a ticket reports which plain-player times moved in its build-log entry and leaves the shells' tables alone. The branch reaches master with the ticket that re-derives, which re-records the pins.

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
