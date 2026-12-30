# The rewrite replaces the game in place on master, and the channels keep both alive

The rewrite (ADR 0016) is built on `master`, in place: its first chunk deletes the built game's code, keeping only the kernel, which it adapts. Next shows the rewrite from that first chunk onward. Production keeps serving the built game's last release, and the author keeps playing it there, until the rewrite is good enough to release. Before the first chunk merges, the built game's last commit is tagged `built-final`, so its code, specs and docs stay recoverable.

The two channels (ADR 0008) already give "the old game live, the new one in development" without extra setup. A parallel source tree would have to share `package.json`, CI and the pace runner with code it is replacing. A second repo would split the history, the ADRs and the issue tracker. Both cost more than they protect, because nothing more is to be built on the game as built.

## The save crosses over by import, never by overwrite

The rewrite saves under its own key, `mindhive.hive`, starting at version 1. It never writes the built game's key, `mindhive.save`. When it starts and finds no save of its own, it reads a built save from `mindhive.save` if there is one, imports what real time earned (ADR 0002, bible principle 3), and leaves the old blob as it was. The import box accepts a built save's text too, which is how a save reaches Next, a different origin from Production.

Built saves from version 19 (v0.1.0, the first the public could play) to version 30 (the last) are imported. Amended 2026-12-30 (#686): at first only version 30 was, on the thought that Production would bring any older save to 30 before the rewrite reached it. No release after v0.1.0 was published, so nothing was sure to. What real time earned has barely changed shape since version 19, so it is read directly, with none of the built game's migrations.

## Consequences

- No fix reaches the game as built once the first chunk merges: Next builds only `master`, and a release promotes only what Next built. A bug that blocks play on Production would need a deliberate exception, a branch from `built-final` with its own release path, decided when it happens.
- The built game's docs (root `GLOSSARY.md`, `PRODUCT.md`, `docs/spec/`, `docs/design/`) move to `docs/built/` in the first chunk, and the rewrite's take their places. ADRs 0001–0015 stay where they are, as history; ADR 0016 says which of them still bind.
- Production's save is never modified by the rewrite until the rewrite is released there. A rollback to the built game finds its save untouched.

## Considered options

- **A fresh source tree beside `src/`, its own entry, the old code deleted at cutover** (rejected): two games in one build, CI and pace runner sharing a tree for months, for no gain while the built game is frozen.
- **A new repo** (rejected): it splits ADRs, issues and history that the rewrite builds on.
- **Migrate the built save in place under the same key** (rejected): a rollback would find a save the built game can't read.
