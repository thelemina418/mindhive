## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for thelemina418/mindhive (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Two contexts, listed in `GLOSSARY-MAP.md`: the rewrite adopted by ADR 0016 (root `GLOSSARY.md`, binding) and the game as built (`docs/built/GLOSSARY.md`, history only), plus `docs/adr/`. The rewrite's specs are in `docs/spec/`, its design in `docs/design/`. See `docs/agents/domain.md`.

### Workflow

Setup, which checks and tests to run, the shared machine, and merging into a checked-out branch: `docs/agents/workflow.md`.

### Design files

`DESIGN.md` is the source of truth for the design. `.impeccable/design-full.md` keeps a copy of its YAML frontmatter, so an edit to `DESIGN.md`'s tokens must also go into `.impeccable/design-full.md`; `src/ui/design-files.test.ts` fails when they differ.
