# The living hive: three directions for the map (#306)

Throwaway. Its only output is the direction the author picks, recorded on #306. Not merged into `src/ui`, and not in the production build: Vite builds only the root `index.html`, and nothing in `src/` imports this folder.

Run: `npm run dev`, then open `/prototypes/living-hive/`. It plays the real engine (`play`) on Lilith at ×30 (`?speed=` overrides), twenty minutes in, with a fort, spur, comb and nectary standing and four sites mocked in (ADR 0018 isn't in the engine yet: here a site is raised once its cell has been held a while). `?warm=<minutes>` plays further in first; `?seed=` picks the layout; `?legend=0` hides the legend.

Keys: `1` `2` `3` switch direction · `L` lose a building (it stands as a site again) · `H` fell her heart (drawn only) · `F` fit · `Space` pause · `R` restart · `G` legend. Wheel or pinch zooms, drag pans (the shipped `viewport.ts` / `mapNavigation.ts`). Pointing at a cell lifts it and lightly marks what it affects.

## The directions

Each draws the same channel map (`docs/design/philosophy.md`, Look): hue = side, fill = held ground (Lilith's darkening with depth), inner texture = yield, rim = contest, centre silhouette = building, outline only = site, tiered marks = bees.

- **A · Plate**, engraved naturalist. Line-led on near-black: a light wax wash inside an engraved double line, stippled deposits, line silhouettes. The contest kept as it ships (rim arc and notches), as the baseline.
- **B · Comb**, wax and honey. Full beeswax fills with soft comb walls, pitted deposits, brood-dark silhouettes and bees. The contest redrawn as a wax band round the hex rim (its length the hold), bitten at its head by the other side's teeth.
- **C · Front**, two bodies. Hive and shell as unbroken masses (deep honey against violet), hatched deposits, Lilith's sigil cut large through her ground. The contest redrawn as walls on the edges where the two sides meet: each wall as long as its cell's hold, the strike's teeth biting in from the attacker's side.

Shared: bees counted like change (`marks.ts`), a mark each per 1, 10 and 100 of a caste at a post, three to a row like dice pips; worker a dot, soldier a triangle pointing on, nurse a diamond; a hundred hollow with a core. Marks keep their identity and walk over held ground; a new one appears where coins were changed or at the Heart. Flourishes are CSS, under 600 ms, and become instant swaps under reduced motion.

Lilith's sigil (`art.tsx`, original): a slit eye that never closes, under a scowling brow, hanging from it a barbed spine that ends in a hook. On her heart in her heart's hue, and cut large through her ground, so the hive erases it as it takes the ground.

Screenshots: `shots/`.
