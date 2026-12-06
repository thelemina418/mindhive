# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The first player is the author, playing Mindhive alongside their own working days. The intended public audience is the overlap of two groups: players of idle/incremental games, and people who want help sustaining real-world focus (deep work, study). The player they are designing for wants both at once: a game whose progress is earned by focused time away from it.

The player's job changes with the phase of play. During a focus session they are working in real life and only glance at the hive. During tending they spend, arrange and plan. During a breather they step away from the screen.

## Product Purpose

Mindhive is a browser incremental game driven by real-world focus sessions. A hive, standing for the mind, grows on a single hex grid. Planetary glyphs channel elemental qi to the Heart, which refines it into honey. Paths from the Tree of Life connect the planets, and conquering the qliphoth on sealed cells is the only way the hive gains cells.

Success means the game makes focused work feel rewarding. The player starts a focus session because they want to see what the hive does with it, and comes back to tend it. The game's cadence (focus, tending, breather) is the product.

## Positioning

Progress is earned by real-world focus and never wiped (ADR-0002): planet levels, attunements and lifetime focus time survive every reset, unlike the prestige wipes of most incremental games. The hive never produces while the player is tending, so the game rewards working rather than staring at it. Honey is made only at the Heart (ADR-0001), so the shape of the hive matters from the first minute. The world is alchemical and Kabbalistic throughout: the seven planets, the 22 paths of the Tree of Life and the four alchemical stages as arcs.

## Operating Context

- A day of play cycles between Tending, a Focus session (the hive produces and needs no input), an optional honesty report, and a Breather (the player steps away; the hive progresses more strongly).
- A finished focus session banks one breather, and at most one is held. The focus screen never asks for anything. Its job is anticipation.
- Desktop browser first, usually open beside the player's real work. On a phone nothing may break (a readable focus screen, no overflow) until a dedicated mobile pass.
- Concept teaching lives in the voluntary Grimoire, and inspection happens in the fixed Inspector, opened by clicking.

## Capabilities and Constraints

- Stack is fixed (`docs/built/spec/00-overview.md`): Vite, strict TypeScript, Vitest, Preact with `@preact/signals`, and SVG for the hive. Every economy value is a `break_eternity.js` Decimal (ADR-0003). The engine in `src/engine/` is pure; the UI in `src/ui/` reads its state and dispatches actions. No file is over 400 lines.
- Saves are one versioned JSON blob in localStorage, with export/import and migrations. A stale tab must never overwrite a newer save.
- Built in sequenced chunks (`docs/built/spec/01`–`08`); each one leaves the game playable end to end. A pace runner (`npm run pace`) checks builds against `docs/built/design/progression-map.md`.
- Terminology is binding: `docs/built/GLOSSARY.md` defines every noun, and its _Avoid_ words never appear in code or copy.
- Disclosure is binding: the first screen shows exactly eight things (spec 10 adds the Zodiac to the seven of spec 03), and nothing appears before it matters.
- Undecided: the hosting or domain for the public release, and any monetisation (none is planned).

## Brand Commitments

- Name: Mindhive. Icon: `assets/icon.svg`.
- `docs/built/design/philosophy.md` is binding on look, words and disclosure. It sets an alchemical-engraving look (near-black ground, thin honey-gold line art in the manner of 17th-century emblem plates), states that hue means element and nothing else, and has planets identified by glyph shape in gold.
- Voice: the mystical voice belongs to names (Hebrew, Latin, alchemical); instructions are dry and plain. A readout is `name · number · effect`. No tooltips, no explanatory paragraphs on screen.
- Banned in UI copy: unlock, boost, enhance, powerful, synergy, seamless, journey, unleash, harness, empower, optimize, "level up" as a verb, amazing, and exclamation marks. A unit test enforces this.

## Evidence on Hand

- Design docs: `docs/built/design/philosophy.md`, `progression-map.md` and `mechanics-nigredo.md`; specs in `docs/built/spec/`; ADRs in `docs/adr/`; the build log in `docs/build-log.md`.
- Pace runner output is the only gameplay evidence. There are no players, testimonials, press or playtest data yet, and none may be invented.

## Product Principles

1. **Cadence is the product.** Work produces, tending spends, breathers reward stepping away. No surface may pull the player back to the screen during focus.
2. **Real effort is never erased.** Anything earned through real-world time survives every reset.
3. **Geometry matters.** Placement and routes to the Heart are the core decision, so the hive must always be legible.
4. **Show, don't explain.** Players should want what they can see on the map and the single Goal line. Teaching stays in the Grimoire.
5. **Restraint over furniture.** Nothing appears before it matters, and every word must pass the removal test.

## Accessibility & Inclusion

- **Colour is never the only signal.** State uses outline grammar (muted, clear, inset, engraved).
- **Colour-blind safe.** The element hues (🜂 🜄 🜁 🜃 🜀) must stay distinguishable under common colour-vision deficiencies, and each element keeps its glyph alongside its colour.
- **Reduced motion.** Qi flow and other animation respect `prefers-reduced-motion`, and the focus screen still conveys progress without movement.
- **Keyboard play.** Placing, moving and swapping glyphs, opening the Inspector, and every tending action work without a mouse; drag is never the only way.
