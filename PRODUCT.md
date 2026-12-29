# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The first player is the author, playing Mindhive alongside their own working days. The intended public audience is the overlap of two groups: players of idle/incremental games, and people who want help sustaining real-world focus (deep work, study). The player they are designing for wants both at once: a game whose progress is earned by focused time away from it.

The player's job changes with the phase of play. During a focus session they are working in real life and only glance at the hive. During tending they rewrite orders and raise buildings. During a breather they step away from the screen. On return they read what happened.

## Product Purpose

Mindhive is a browser incremental game driven by real-world focus sessions: an inverse tower defence that runs as an auto-battler while the player works. A hive, standing for the mind, expands from its Heart into a shell, a rival hive named for an enemy of bees. Bees hatch at the Heart and act by themselves on standing orders, taking ground, fighting and harvesting, while the shell pushes back at the front. Taking the shell's heart defeats it; swarming leads to the bivouac and the next shell on the ladder.

Success means the game makes focused work feel rewarding. The player starts a focus session because they want to see what the hive does with it, and comes back to read the return report and tend. The game's cadence (focus, tending, breather) is the product.

## Positioning

Progress is earned by real-world focus and never wiped (ADR-0002): planet levels, habits and lifetime focus time survive everything. The hive plays only while the player works or takes a breather, and is frozen in tending, so the game rewards working rather than staring at it. A weak build stalls, it never loses, so a session is never wasted. Real hours raise the planets, honey buys strength, royal jelly buys permanence. The Tree of Life and the qliphoth give the game its names; knowing them is never needed to play.

## Operating Context

- A day of play cycles between Tending, a Focus session (the hive plays itself out and needs no input), an optional honesty report, a Breather (the player steps away; the hive plays on harder), and the return report.
- A finished focus session banks one breather, and at most one is held. The focus screen never asks for anything. Its job is to be meaningful background noise, readable in two seconds.
- Desktop browser first, usually open beside the player's real work, in a browser from 2024 or later (Chrome or Edge 123, Firefox 120, Safari 17.5): the sheet's colours need `light-dark()`. On a phone nothing may break (a readable focus screen, no overflow) until a dedicated mobile pass.
- Concept teaching lives in the voluntary Grimoire, and inspection happens in the fixed Inspector, opened by clicking.

## Capabilities and Constraints

- Stack is fixed (`docs/spec/00-overview.md`): Vite, strict TypeScript, Vitest, Preact with `@preact/signals`, and SVG for the map. Every economy value is a `break_eternity.js` Decimal (ADR-0003). The engine in `src/engine/` is pure; the UI in `src/ui/` reads its state and dispatches actions. No file is over 400 lines.
- Saves are one versioned JSON blob in localStorage under `mindhive.hive`, with export/import and migrations. A stale tab must never overwrite a newer save. The game as built's save is imported once and never written (ADR-0017).
- Built in place on `master` in sequenced chunks (`docs/spec/01`–`08`); each leaves the game playable end to end. A pace runner (`npm run pace`) checks builds against `docs/design/progression-map.md`.
- Terminology is binding: `GLOSSARY.md` defines every noun, and its _Avoid_ words never appear in code or copy.
- Disclosure is binding: the first screen shows exactly seven things, and nothing appears before it matters.
- The public release is free on the web, at `mindhive.thelemina.dev`, with nothing paid before 1.0. What early access and 1.0 each hold is in `docs/design/milestones.md`.

## Brand Commitments

- Name: Mindhive. Icon: `assets/icon.svg`.
- `docs/design/philosophy.md` is binding on words, disclosure and look; `DESIGN.md` holds the look's tokens and marks ([ADR 0024](docs/adr/0024-the-look-is-the-dance-floor.md)). The look is the dance floor: a plain sheet, light or dark, paint dots and ruled lines, in the manner of bee-research diagrams. Hue means side and nothing else (the hive warm, each shell her own cold hue), and planets are identified by their symbol.
- Voice: the mystical voice belongs to names (Hebrew, Latin, alchemical); instructions are dry and plain. A readout is `name · number · effect`. No tooltips, no explanatory paragraphs on screen.
- Banned in UI copy: unlock, boost, enhance, powerful, synergy, seamless, journey, unleash, harness, empower, optimize, "level up" as a verb, amazing, and exclamation marks. A unit test enforces this (`src/words.test.ts`).

## Evidence on Hand

- Design docs: `docs/design/vision.md`, `philosophy.md` and `progression-map.md`; specs in `docs/spec/`; ADRs in `docs/adr/`; the build log in `docs/build-log.md`. The game as built's docs are in `docs/built/`, history only.
- The ambient-hive prototype's verdict (`docs/design/vision.md`) and pace runner output are the only gameplay evidence. There are no players, testimonials, press or playtest data yet, and none may be invented.

## Product Principles

1. **Cadence is the product.** Work plays the hive, tending is frozen, breathers reward stepping away. No surface may pull the player back to the screen during focus.
2. **Real effort is never erased.** Anything earned through real-world time survives everything.
3. **The return is the payoff.** The return report is the most important screen: what changed, and why, at a glance.
4. **Show, don't explain.** Players should want what they can see on the map and the single Goal line. Teaching stays in the Grimoire.
5. **Restraint over furniture.** Nothing appears before it matters, and every word must pass the removal test.

## Accessibility & Inclusion

- **Colour is never the only signal.** A control's state differs by outline, fill or ring (dashed, solid, filled, ringed), and every hued thing also differs in shape or mark.
- **Colour-blind safe.** The hive's warm honey and the shell's cold hue stay distinguishable under common colour-vision deficiencies.
- **Reduced motion.** Bee movement and other animation respect `prefers-reduced-motion`, and the focus screen still conveys progress without movement.
- **Keyboard play.** Setting orders, raising buildings, opening the Inspector, and every tending action work without a mouse, and the hive screen has keys of its own (`?` lists them); drag is never the only way.
