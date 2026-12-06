# 02: Hive

## Geometry

- Axial hex coordinates. The ring of a cell is its hex distance from the Heart at (0,0). Max radius is 5 (91 cells) over the lifetime. The current arc's max radius sets how far the map is shown; rings beyond it render as unmapped darkness.
- Cell states: `open` (owned, may hold one glyph or sigil, or be empty), `sealed` (holds a qliphah), `unmapped`.
- **Opening hive**: the Heart, one open ring-1 cell A, and one open ring-2 cell B, with A between the Heart and B. Every other ring-1 and ring-2 cell is sealed. Rings 3–5 are unmapped.
  - Allowance: ☉ 1, ☽ 1.
  - The intended first puzzle: put Sol on B and Luna on A, so Sol's qi passes through Luna on its way to the Heart.
  - The game must still work if the player does it the other way round. In that case Luna is useless, because no qi passes through it.
- Glyphs and sigils can be moved freely during tending, using drag or click-to-pick, click-to-place. During flow and breathers, placement is locked.

## Routing and rates (analytic)

Recompute `HiveRates` whenever the layout changes. Never compute it per tick.

1. For each source glyph, BFS through occupied cells to the Heart. The route is the shortest path, with ties broken by direction order E, NE, NW, W, SW, SE. Empty open cells and sealed cells break routes; Conduit sigils carry them.
2. Walk each route from source to Heart. Each glyph on it applies its principle once, using the starting varieties in `mechanics-nigredo.md`, and tint is updated (the last tint wins).
3. Arriving qi becomes honey per second: rate × (1 + zodiac multiplier for its element, 0 for raw).
4. Sources without a route are **stranded**, unless an Aphrodite next to them draws their qi into its own route.
5. **Paths** (amended by spec 15): a path A–B is active where a glyph of A touches a glyph of B: it borders it (a Thoth jump or a Nogah link counts), or Conduits alone join them. A chain through any other glyph does not count. Strength = `1 + 0.5·ln(links)`, where links is the number of touching (A glyph, B glyph) pairs on the hive. Apply the effects in `mechanics-nigredo.md`, scaled by strength.
6. Output: honey/s, Tide/s, diversion/s per targeted qliphah, list of active paths with strength, and the route geometry for the renderer.

Base numbers: Sol emits 1 qi/s raw. Sol's Sulphur ×2 applies to qi passing through it, its own emission included.

## Rendering

- SVG hex grid, flat-top hexes. Near-black ground with honey-gold strokes (philosophy.md).
- Glyphs are planetary symbols, drawn as strokes. Qliphoth are broken, dim, inverted strokes. A sanctum shows the dim glyph of the planet it holds.
- In flow and breather, small dots travel each route toward the Heart, coloured by their current tint (raw qi is pale gold). Their speed is cosmetic.
- Active paths: a faint line between the linked planets' glyphs, with its Hebrew letter at the midpoint.

## Inspector

Clicking any cell fills the fixed Inspector panel. Example contents:

```
☽ Luna · Salt · tints 🜄
Fixes 30% of passing qi into Tide
On route from Sol · 2.0 qi/s through
Tide  1 840  · releases in next breather
```

Rules for its content:
- At most 5 lines.
- No sentences beyond the single effect line.
- Numbers are live in flow.

## Acceptance

- Sol on B and Luna on A: honey/s = 2 × 0.7 = 1.4 and Tide/s = 0.6 (Luna fixes 30% of the 2 qi/s passing through).
- Sol on A and Luna on B: honey/s = 2, Tide/s = 0. Luna's Inspector says `No qi passes through`.
- The Samekh path appears only while ☉ and ☽ glyphs share a component.
