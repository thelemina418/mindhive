## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for thelemina418/mindhive (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` plus `docs/adr/`. See `docs/agents/domain.md`.

### Workflow

Setup, which checks and tests to run, checking layout in a real browser (`npm run measure`), the shared machine, and merging into a checked-out branch: `docs/agents/workflow.md`.

### Design files

`DESIGN.md` is the source of truth for the design. `.impeccable/design-full.md` keeps a copy of its YAML frontmatter, so an edit to `DESIGN.md`'s tokens must also go into `.impeccable/design-full.md`; `src/ui/design-files.test.ts` fails when they differ.
