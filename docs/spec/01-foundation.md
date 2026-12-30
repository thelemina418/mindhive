# 01: Foundation

Clear the ground, carry the kernel over, and give the rewrite its own save, which imports what real time earned from the built game's save. At the end of this chunk Next opens to the rewrite: an empty map with the Heart, the ledger, the Almanac showing the imported habits and history, and the save controls. There's nothing to play yet, but nothing real has been lost.

## Before the first PR merges

- The author tags `master`'s head `built-final` (ADR 0017). Every later "recover from the tag" means `git show built-final:<path>`.
- The PR for this chunk says in its Merge Danger section that Next will show the rewrite from this merge on, and that Production is untouched.

## Docs move

| From | To |
|---|---|
| `GLOSSARY.md`, `PRODUCT.md` | `docs/built/` |
| `docs/spec/*` | `docs/built/spec/` |
| `docs/design/*` | `docs/built/design/` |
| `docs/vision/GLOSSARY.md` | `GLOSSARY.md` |
| `docs/vision/spec/*` | `docs/spec/` |
| `docs/vision/philosophy.md`, `docs/vision/progression-map.md` | `docs/design/` |
| `docs/vision/README.md` | `docs/design/vision.md` |

- Rewrite every link these moves break, in docs, `CLAUDE.md`, `docs/agents/*` and code comments.
- `GLOSSARY-MAP.md` names the two contexts at their new paths: the rewrite (root `GLOSSARY.md`, binding) and the game as built (`docs/built/GLOSSARY.md`, history).
- Rewrite `PRODUCT.md` for the rewrite, from `docs/design/vision.md`: same headings, same length, no system the rewrite has cut.
- `DESIGN.md` stays as it is until chunk 02 redraws the map.
- `docs/build-log.md` and ADRs 0001–0015 stay where they are.

## Clear the ground

Delete everything in `src/`, `scripts/` and `src/fixtures/` that belongs to a cut system: glyphs, sigils, qi, routes, tint, paths, the zodiac, decans, principles, elements, Dignity, Hours, arcs, sanctums, conquest, the Stone, Multiplicatio, the Queen row, vows and the bivouac as built, auto-buy, auto-swarm, the tithe and every test of them. When in doubt whether a file is kernel, it isn't: it can be recovered from the tag.

## The kernel

Carry these over and cut their ties to the systems above. Where a built module is too tangled to cut cleanly (`focus.ts`, `breather.ts`, `grimoire.ts`), keep its rules and its tests' cases, and write the module again around the new state.

| Kernel piece | From (at `built-final`) | In this chunk |
|---|---|---|
| Numbers | `src/engine/num.ts` and its tests | As is |
| Save envelope, codec, store, autosave | `src/save/{store,codec,autosave}.ts` | New key and version (below); the stale-tab guard and import/export as they are |
| Shape check | `src/save/shape.ts` | Its `fits` approach, checked against the new `initialState()` |
| Clock, trust and away time | `src/engine/focus.ts` (the accounting only) | `advance(state, seconds, mode)` and the trusted/provisional split; production is a stub until chunk 02 |
| One tab holds the hive | `src/ui/tab.ts`, `host.ts`, `notifier.ts` (ADR 0009) | As is, against the new engine |
| Habits and attunement | `src/engine/habits.ts`, `habit-lookups.ts` | Rules of ADRs 0011 and 0013 for one practice per planet; the Hour is gone (ADR 0012 is dropped) |
| Planet time and level tables | `src/engine/levels.ts` (the thresholds only) | Levels from planet time, nothing granted yet |
| History and the Almanac's sums | `src/engine/history.ts`, `almanac.ts` | Sessions and breathers only; no honey in history entries |
| Pace runner frame | `src/pace/{args,format,gaps,run}.ts`, `scripts/pace.ts` | The frame below |

The session bar, the Begin focus dialog, the Almanac and Grimoire screens, the summary and the breather note are kernel too, and chunk 03 recovers them from the tag.

## State

One serialisable `GameState`. Every change goes through `apply(state, action)`, and time goes through `advance(state, seconds, mode)` with `mode` one of `'focus' | 'breather' | 'tending'`. In `tending`, `advance` changes nothing but the clock.

The fields carried from the built game keep their names and meaning: `credited`, `planetTime`, `habits`, `habitCount`, `intentions`, `history`, `plan` (habit and length only), `banked`, `breather`, `honesty`, `session`, `clock`, `visible`, `mute`, `overrun`, `openingSeen` (reset to false: the rewrite has its own Opening).

New in this chunk: `deeds`, a plain record of what the built save had done, kept for chunk 08 to turn into achievements. Nothing reads it before then.

## Save

- Key `mindhive.hive`, envelope `{ format: 'hive', version, revision, savedAt, state }`, version 1. Migrations start from 1. The `format` field tells the rewrite's envelope from a built one, whose versions run 1–30 too: an envelope without it is read as the game as built's.
- The built game's key, `mindhive.save`, is never written.
- **On start with no save of its own**: if `mindhive.save` holds a built save, import it (below) and save the result under `mindhive.hive`. Leave `mindhive.save` as it was.
- **Import box**: accepts a rewrite save, or a built save's export text, which it imports the same way.

### What a built save gives

A built save from version 19, v0.1.0's and so the first the public could play, to version 30, the last, is imported (#686). An older one is refused with `Save from before v0.1.0 · can’t be read`. What a version didn't have yet reads as it was before: no habit archived, no vow, the last habit as the plan.

| Built field | Rewrite |
|---|---|
| `credited`, `planetTime` | Kept exactly |
| `habits`, `habitCount`, `intentions` | Kept exactly, archived habits included |
| `history` sessions | `{ kind, at, habit, credited, start? }`: the `hour` and `honey` fields are dropped |
| `history` breathers | `{ kind, at, seconds }` |
| `history` swarms | Dropped from history, counted in `deeds` |
| `plan` | Habit and length; the Hour is dropped |
| `mute`, `overrun` | Kept |
| `swarms`, `abyssCrossed`, `stonesMade`, `unsealed`, `vows.fulfilled`, the shells fallen in the current hive | `deeds` |
| Everything else | Dropped |

A ☉ habit stays on ☉ (ADR 0013). A session's credited time keeps counting toward the planet its `planetTime` already credited; from the rewrite on, a session levels its habit's planet, and ☉ levels from all credited time.

## Pace runner

`npm run pace` keeps its frame: arguments, a run over credited hours, a printed timeline of milestones beside their targets, and the flat-stretch check. Its players are replaced by one **plain player**: 50-minute sessions, each followed by its breather, and a tending step that does nothing yet. The milestone list and targets come from `docs/design/progression-map.md`, and are empty until chunk 02 gives the runner something to reach. Flat stretches are judged per attempt (the pacing law); until chunk 06 the whole run is one attempt.

## Acceptance

- `advance(s, 3600, 'tending')` leaves every field but the clock unchanged.
- A rewrite save round-trips `GameState` exactly, Decimals included.
- A version 30 built save becomes a fixture, `src/save/fixtures/built-v30.save.json`: the author's own save exported from Production if they provide one, otherwise `src/fixtures/citrinitas-heart.save.json` loaded and saved once by the game at `built-final` (it is version 29). Importing it keeps every habit, intention, session's credited minutes and planet's time, and the Almanac's totals for each habit equal the built game's.
- A version 19 save made by v0.1.0's own build is a fixture too, `src/save/fixtures/built-v19.save.json`, and keeps the same.
- After an import, `mindhive.save` is byte-for-byte what it was.
- Two tabs: the newer tab holds the hive, and the older freezes behind `Open in another tab · Use here` without writing (ADR 0009).
- `npm run check` passes with no file left over from a cut system: a test fails if any source file, string or identifier uses a word from the built glossary that the rewrite glossary doesn't define (glyph, sigil, qi, route, tint, zodiac, decan, Dignity, Hour as a planet, arc, sanctum, Stone).
