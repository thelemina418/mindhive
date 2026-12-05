# Progression map

The macro shape of the game. The numbers are targets for the pace runner, not formulas.

## Pacing law

Cost always grows faster than production. When growth slows, the game opens a new unlock rather than flattening the curve. The law holds by construction: anything bought repeatedly with honey costs exponentially more per level and adds polynomially to production (ADR 0004). Each arc adds a new kind of play and automates one that the player has mastered.

## Two bottlenecks

- **Real hours buy options.** Planet level (from credited focus time on attuned habits) grants allowance and varieties. Honey cannot speed it up.
- **Honey buys strength.** Zodiac signs and later decks raise output.
- **Qi pays for conquest.** Conquest is fed by diverting qi, which means honey forgone, never by spending honey.
- **Royal jelly buys permanence.** The Queen row holds permanent strength, sigil allowance and starting kits.
- **Arcs grant automation.** Automation is never bought.

## Horizon

Assumes about 1.5–2 credited hours per day.

| Arc | Credited hours (cumulative) | Max hive radius | Cells |
|---|---|---|---|
| Start | 0 | Heart + 2 open | 3 |
| Nigredo | 0–15h | 2 | 19 |
| Albedo | 15–60h | 3 | 37 |
| Citrinitas | 60–140h | 4 | 61 |
| Rubedo | 140–250h (from the crossing, 125–145h; the Stone at about 250h) | 5 (from the first hive founded after the crossing) | 91 |
| Post-game | 250h+ | 5 | 91 |

Rings beyond the current arc are visible as dark, unmapped territory.

## Arcs

| Arc | New play | Automated | Gate |
|---|---|---|---|
| Nigredo | Routing qi to the Heart, first conquests, ☿ and ♀ sanctums, zodiac | none | First swarm (worthwhile at about 8–10h) |
| Albedo | Paths become the main puzzle, ♂ and ♃ sanctums, deeper ☽ breathers, royal-jelly upgrades | Conquest targeting | Unseal ♄ |
| Citrinitas | ♄ crystallisation, Spirit qi, more sigils, second upgrade deck (decans) | Zodiac auto-buy | Cross the Abyss (the hardest wall; a large burst of unlocks waits on the far side) |
| Rubedo | Kether/Spirit routing at the Heart, the Philosopher's Stone, ring 5, the last nine paths, ♄'s, ♂'s and ♃'s new varieties | Swarm (auto-swarm at a threshold) | Complete the Stone (its later stages wait for royal jelly), then endless post-game |

## Planets

| Planet | Native element | Native principle | Role on the hive |
|---|---|---|---|
| ☉ Sun | raw (all four) | Sulphur | Source: radiates fresh qi |
| ☽ Moon | 🜄 Water | Salt | Reservoir: fixes Tide during focus, releases it in breathers |
| ☿ Mercury | 🜁 Air | Mercury | Conductor: carries qi and extends path reach |
| ♀ Venus | 🜄 Water / 🜃 Earth | Mercury | Attractor: pulls qi in, joins chains, harmonises elements |
| ♂ Mars | 🜂 Fire | Sulphur | Ignition and conquest: burns qi into force against qliphoth |
| ♃ Jupiter | 🜁 Air / 🜂 Fire | Sulphur | Expansion: multiplies everything in a surrounding ring |
| ♄ Saturn | 🜃 Earth | Salt | Limit and crystallisation: fixes qi into lasting multipliers, works by restriction |

Varieties can depart from their planet's native element and principle.

Unlock order, ascending the Tree: ☉ ☽ (start) → ☿ → ♀ → ♂ → ♃ → ♄ → (Supernals/Spirit).

- Each locked planet waits in a visible sanctum. Conquering it unseals the planet permanently, and later swarms start with that sanctum open.
- Planet level thresholds grow roughly quadratically, e.g. 0.5, 1.5, 3, 5, 8, 12, 17h on that planet. ☉ levels from all credited focus (ADR 0011), on its own table: 0.5, 2, 5.5, 9, 15.5h… of all focus.
- Each level grants +1 allowance of that planet. Milestone levels (3, 7, 12…) also grant a new variety, alongside the allowance rather than instead of it: a planet's allowance is shared by its varieties, so no placed glyph loses its allowance.

## Swarm

| | |
|---|---|
| Resets | Honey, Tide, placement, conquests (except sanctums), element levels, zodiac and decan purchases, crystals, Dignity |
| Keeps | Planet levels, attunements, lifetime focus time, unsealed planets, royal jelly, Queen row purchases, revealed decans, the Abyss crossed, the Stone, Stones made, vows taken and fulfilled (listed once vows are disclosed) |
| Royal jelly | Bounded by geometric milestones reached (conquests and sanctums), not only by raw honey, so that swarm timing stays predictable |
| New hive | A seeded, fresh qliphoth layout, with resistance scaled by swarm count |
| Cadence | First swarm at about 8–10h; later swarms every 4–8h during Albedo, lengthening in later arcs |
| Vows | Once a hive has conquered every cell it maps, vows are taken and set aside in the bivouac. Each multiplies the royal jelly a swarm pays, stacked vows multiplying; each is fulfilled once, for good, the first time a hive bound by it conquers every cell it maps, and its reward acts from the next hive founded |
| Auto-swarm | From Rubedo, the same swarm taken by itself where honey is credited, once its jelly reaches the player's threshold; the setting is kept by every swarm |

## Qliphoth

- Each hive's layout is generated from a seed. Sanctums sit in fixed rings: ☿ and ♀ in ring 2, ♂ and ♃ in ring 3, ♄ in ring 4, Supernals in ring 5. Their positions within each ring vary per swarm.
- Resistance is a table per arc, derived from the pace of a plain player when the arc is built, and scaled by swarm count (ADR 0005).
- Albedo's table is derived (#75, `docs/build-log.md`) together with the Queen row's conquest multiplier and the royal jelly the ♄ sanctum waits for: ring 3 is low enough that a hive conquers all of it, and the ♂ and ♃ sanctums are the cells a hive must grow strong enough for (`mechanics-albedo.md`).
- The ♄ sanctum is mapped once ♂ and ♃ are unsealed and the swarms have paid 615 royal jelly in all (500 until #89).
- Citrinitas's table is derived (#31, re-derived with the averse shells and the Supernals' points by #37, `docs/build-log.md`): rings 1–3 and the sanctum multiples are Albedo's, ring 4 is 100 000, the six averse shells on ring 4's corners are ×1 to ×1.6 of ring 4, rising in the order of the spheres, and the Supernals sanctum is ×60 000 of ring 4, accepting only Spirit, its points Binah and Chokmah lighting at three tenths and six tenths of it (#48). Twelve zodiacal shells stand on ring 3's corners and ring 4's side midpoints at their ring's resistance, the six planetary shells gate the Supernals, and a fallen shell rectifies its sign or planet ×1.5 until the swarm (#44–#48). With the gate the Abyss is crossed at about 125–145h (spec 07), so the table's 140h boundary falls inside that window. It is mapped (its mark is drawn from the start of the arc) once the swarms have paid 1 350 royal jelly in all, and a hive holds it rather than swarming while Spirit diverts into it (`mechanics-citrinitas.md`).
- Rubedo's table is derived (#63, `docs/build-log.md`): Citrinitas's rings 1–4, and ring 5 at ×2.5 ring 4 (250 000). Rubedo arrives with the crossing; radius 5 comes with the next hive (ADR 0006).
- Some qliphoth accept only qi of one tint.

## Stone and post-game

- The Philosopher's Stone is a multi-swarm Rubedo project. Spirit qi routed into the Heart fills it through four colour stages. In the first Stone, White, Yellow and Red wait for 1 950, 2 600 and 3 070 royal jelly paid in all, so the Stone is made at about 250h on every seed (#63; re-derived by #89: see the build log, 11).
- Completing it ends the designed game with a quiet finale. **Multiplicatio**, the endless post-game, follows: the Stone multiplies itself and numbers pass e308.
- These are a framework; the builder improvises within it.
