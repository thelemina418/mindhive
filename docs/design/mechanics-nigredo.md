# Nigredo mechanics

Fully specified for the opening arc. All numbers can be tuned through the pace runner. Later arcs follow the framework in `progression-map.md` and are improvised within it.

## Resistance

The current values of `TUNING.resistance.Nigredo`, each × `swarmFactor`^swarms. `src/engine/tuning-docs.test.ts` checks this table against `TUNING`, so a change to either must change both. Any other resistance table in this doc records how the values were derived, and is history.

<!-- tuning:resistance -->
| Cell | Multiple | Resistance |
|---|---|---|
| Ring 1 | | 1 000 |
| Ring 2 | | 8 000 |
| ☿ sanctum | ×3 of ring 2 | 24 000 |
| ♀ sanctum | ×5.25 of ring 2 | 42 000 |
| Swarm factor | ×1.05 per swarm | |

## Hive physics

- The engine computes output **analytically**: rates per second, recalculated whenever the layout changes. On-screen pulses illustrate the computed routes; they are not the simulation.
- Each source's qi takes its **route**, the shortest occupied chain to the Heart. Among equal-length routes it takes, in order: the one **past the target** (through a glyph that diverts into it); the one **least drained** (the most qi kept through its glyphs' drains as the layout sets them, before paths and Selene); then the earlier direction in a fixed hex-direction order, E, NE, NW, W, SW, SE, at the earliest step, so the choice stays deterministic (#186). The router finds routes with `route` in `src/engine/route-finding.ts`. The pace players measure chain length with `shortestChain` in `src/engine/hive.ts`, which the tie-break never changes.
- Every glyph on a route applies its principle once to the qi passing through.
- Qi from a stranded source produces no honey.
- **Tint**: glyphs tint passing qi with their element, and the last tint wins. Qi arriving at the Heart becomes honey at what its **element level** makes it worth: raw qi (untinted) at its own level, Spirit at ×1.
- **Element levels** (spec 19, #206, ADR 0015): five, `ELEMENT_LEVELS` in `src/engine/elements.ts` (🜂 🜄 🜁 🜃 and raw qi), bought with honey from the start (`buyElement { element, max, at }`, tending only, no report owed) and cleared by a swarm. Qi of that element is worth `1 + bonus × level` at the Heart (`elementWorth`): `TUNING.elements.bonus` is +25% a level for the four and +10% for raw qi, the slower curve. A level's next cost is `baseCost × 1.6^level` (`TUNING.elements`: raw 50, 🜂 and 🜄 80, 🜁 2 000, 🜃 3 500). Linear in level, so polynomial (ADR 0004).
- **Signs** (spec 19, #207, ADR 0015) open from Albedo, each once its ruler is unsealed (`signOpen`): in Nigredo every sign is closed and the element levels stand alone. A sign no longer strengthens its ruler; each level acts on qi of its element by its **modality** (`modality.ts`, applied in the walk), from its level as it counts in this hive (a rectified sign's × `TUNING.rectified.sign`): a **cardinal** sign (♈ ♋ ♎ ♑) adds, at each glyph tinting its element, `generates` (0.1) × level of the walk's emitted qi; a **fixed** sign (♉ ♌ ♏ ♒) multiplies its element's qi by 1 + `multiplies` (0.25) × level where the walk first takes that tint, once per route; a **mutable** sign (♊ ♍ ♐ ♓) multiplies its element's qi by 1 + `keeps` (0.25) × level when another tint (Spirit included) replaces it, once per walk, and divides the drain on it by 1 + `drainLess` (0.5) × level (`TUNING.zodiac.modality`). Each is linear in level, so production stays polynomial (ADR 0004). The Zodiac tab shows each element's three signs together under the element levels, cardinal, fixed then mutable. Sulphur's ×2 compounds for every Sol on the route; a planet's Dignity and rectification apply once per route through its glyphs.
- **Conquest**: in tending, the player targets one qliphah bordering the hive. Each glyph bordering the target diverts 25% of the qi passing through it into the target's resistance. A qliphah drains the qi of the glyphs bordering it, but never takes cells back. A conquered cell belongs to the hive until the next swarm. Sanctums stay conquered permanently.
- **Inspector**: each glyph whose drain or diversion is non-zero ends with one conquest line, `Drain 20% · Diverting 0.25 qi/s` beside the target, `Drain 20%` alone elsewhere (spec 04).
- **Resistance**: ring 1 is 1 000 and ring 2 is 8 000. The ♀ sanctum is 42 000 (×5.25) and the ☿ sanctum 24 000 (×3) (re-derived by #135, once the plain player worked a ☉ habit; #133, when paths began to light by contact, had ring 2 at 7 000 and ♀ at 21 500; #89, when the hive began to target for itself after every conquest, had ring 2 at 10 000 and ♀ at 20 000, and before it both were 18 000). The ☿ sanctum borders two ring-1 cells and the ♀ sanctum one.

## Starting varieties

| Planet | Variety | Principle | Effect |
|---|---|---|---|
| ☉ | Sol | Sulphur | Source: emits raw qi at a base rate; multiplies qi passing through it ×2 |
| ☽ | Luna | Salt | Tints Water. During focus, fixes 30% of passing qi into Tide, which is released in the next breather |
| ☿ | Hermes | Mercury | Tints Air. Passes qi without loss and counts as distance 0 for path reach |
| ♀ | Aphrodite | Mercury | Tints Earth. Draws an adjacent stranded source's qi into its own route |

Fire tint arrives with ♂ in Albedo.

## Paths

A path between planets A and B is **active** where they touch (spec 15): a glyph of A borders a glyph of B, or Conduits alone join them. A Thoth jump or a Nogah link counts as bordering; a chain through any other glyph does not. Its strength grows with the number of touching A–B pairs, with diminishing returns. Every path effect is one sentence and one number.

| Path | Planets | Trump | Effect |
|---|---|---|---|
| Samekh | ☉–☽ | Temperance | Tide releases ×1.5 |
| Ayin | ☉–☿ | Devil | Sol emission +50% |
| Nun | ☉–♀ | Death | Stranded qi decays into the nearest route at 20% |
| Resh | ☿–☽ | Sun | Breather length +20% |
| Tzaddi | ♀–☽ | Star | Conquest diversion +10 points |
| Peh | ☿–♀ | Tower | Qi entering a qliphah ignores its drain |

## Sigils

Sigil allowance comes only from conquest milestones. The ☿ sanctum grants the first **Conduit**. That Conduit is kept for good, in every hive after it (spec 13). During Albedo, royal jelly can buy more permanent sigil allowance.

## Sessions and breathers

- Focus session presets are 25, 50 and 90 minutes, plus custom (10–180). Pause is allowed. Every session needs a habit, which can be created inline.
- Away time is reconciled by wall-clock trust accounting and the honesty report, carried over from flowsynth.
- A session with at least 10 credited minutes banks a breather. At most one is held, and a newer one replaces it. Starting a focus session does not consume it.
- Breather length is credited time ÷ 5, from a 5-minute minimum to a 15-minute maximum.
- During a breather, the whole hive runs ×2, Luna releases its Tide, and the Resh path extends the breather.
- A breather pays out only if completed. Its result appears the next time the app is opened.
- The last session's or breather's report shows as a banner across the top of the map on returning to tending, once the honesty question is answered. It stays, with no timer, until × dismisses it or the next focus session or breather begins; nothing has to be clicked to go on (spec 13, which replaced spec 03's `Continue`).
