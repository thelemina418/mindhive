# 04: Orders, combs and the beeline

> **The deeper hive** ([spec 09](09-the-deeper-hive.md), 2026-12-24). Where the two differ, spec 09 wins.
>
> - **Still stands**: the aim, combs and the beeline, below. Melissae will follow the aim too.
> - **Taken out by #475**, built as spec 09's **Buildings** and **Bees**: placement, sites, deployment, building copies and their levels, the build-up order, propolis, the caste mix, and the plain player that used them. What they were is in ADRs 0018, 0019 and 0027, in `docs/build-log.md` (**Rewrite 04** and **The tended hive**) and in this file's history.
> - **Its numbers replaced by #476**: a comb's.
> - **To go with later tickets**: the walls to keep (#479).

What the player tells the hive to pursue, and what a deposit is worth building up.

## Orders

Set only in tending, acting from the next played second. The swarm keeps them. How many of each caste are wanted, and the training queue, are orders too: spec 09, **Bees**.

- **Aim.** It ranks the front's cells for the soldiers: `wide` takes first the cell they could strike hardest with every edge full, then the shallowest; `deposits` the least, over the shell's deposits, of the distance to one less its yield ÷ 4, then as `wide`; `heart` the cell nearest her heart along the ground, then the hardest struck; `beeline` the beeline's next cell, then as `wide` (**The beeline**).
- **The builders' priority** (#476). Which of the hive's cells the builders raise first: `Deposits`, `The front` or `Under the buildings` (spec 09, **Cells**). It is `orders.priority`, `deposits` to begin with; `setPriority` waits for tending. Its row stands under the Builders' in the Lodge's entry of the panel.
- **Walls to keep** *(until #479)*. How many walls the hive keeps on each of its cells of the front (spec 02, Push back): every wall a cell can hold, by a tick box that is on to begin with, or a number the player names when it is off. One number for the whole hive. It is `orders.keep`; `setKeep` waits for tending; a number above what a cell can hold keeps all it can.

### Guardrails

- **The build carries itself out.** Nothing needs the player during a session.
- **Orders are small agency, not the pace lever.** Keep the aim even where its numbers matter little.
- **No building's place matters to the front.** *(Author's decision, Lilith's rounds 4 and 5.)* "Having these required things needing to be on the front seems like an anti-pattern", since buildings can't be moved while a session runs.

### Disclosure

A control appears when the thing it acts on exists (`philosophy.md`, Disclosure). The buildings and their castes are there from the first screen. The wax section and her alarm are not shown on Propylaia: they first appear on a shell whose heart sends husks. What the page has disclosed is kept while it is open, so nothing moves when its thing goes; reopened, the page discloses what exists then. Hekate's line names each as it appears (ADR 0020). `src/engine/disclosure.ts`, `src/ui/disclosure.ts`.

**An attempt in progress when the hive's core is replaced begins again** on the same shell, with everything permanent untouched, and one plate says so, once. *(Author's decision, 2026-12-18, for the tended hive; #475 does the same.)*

## Pace targets

- **The early buys**: the plain player raises its first building at its first tending (spec 09, **The plain player**), so every attempt has something to buy at its start.
- **The first deposit** falls within an attempt's first session.
- **Propylaia and Lilith are set by play** (ADR 0019): the runner pins the plain player's falls on them and judges them only by the hard checks, no flat stretch over 3 hours, no flicker, a fall on every seed. Their soft targets are reported, not judged.
- Past Lilith every shell falls within its band (`progression-map.md`, The ladder) with the plain player, derived by ADR 0005's method.

Since #474 and until the ladder is re-derived the pins are not met; `docs/build-log.md` (#474, #475) has the times as they stand.

## Combs

Decided by the author on 2026-12-19, in the triage grilling of #406, from the author's playtest: the comb "should be something that just can be built up on any deposit", and raising it might "sacrifice worker bees". Built by #442. Spec 09, **Cells**, gave it other numbers, built by #476 and written here.

- **The comb is a deposit's own build-up, not a building.** Every held deposit has a comb, at level 0 until raised. It is never placed, and can't stand off a deposit. It is raised from its yield's row in the panel (spec 09, **Honey**; #477).
- **Raised with workers, in tending, at once.** `raiseComb {cell}` gives up that level's workers on the spot: they leave the hive, and the hatching makes up for them in time. No honey. Refused while the hive has fewer workers than the level asks. Level 1 asks 5 workers, each level after 2.6 times the last, rounded (5, 13, 34, 88), the same on every shell.
- **No top level.** Each level multiplies the deposit's honey by 1.3, and gives no places. It multiplies with the deposit's yield and the cell's level.
- **A lost cell keeps its comb's level**; it works again when the hive retakes the cell. A swarm clears every comb.
- **On the map** the bees go into the comb as it is raised (the `comb` flourish, `MapFlourish.tsx`), and its level reads on its cell in bars, with no top; on a lost cell it is dashed.
- **The Inspector** of a held deposit reads `Comb · level 2 · honey ×1.69 · next: 34 workers`. It offers no button: everything bought is a row in the panel (#477).
- **The Goal** reads `Raise a comb on a deposit` while a deposit is held, no comb on a held cell is raised, and no shell has ever fallen.
- **A comb level raised is not a ground event** (`progression-map.md`, Pacing law).
- **The state** is `combs`, a record from a deposit's key to its level. `TUNING.comb`: `asks` 5, `dearer` 2.6, `honey` 1.3. The workers are taken from the brood at once.
- **The plain player**, each tending once its honey is spent, raises the comb that gains the most honey now, and goes on while one gains any (spec 09, **The plain player**; #477).

## The beeline (#452)

Decided by the author on 2026-12-20, in the triage grilling of #424: "Rally seems a bit inadequate for what will be needed - I'm thinking of enhancing or replacing it with a Direction where you can draw a path from the front, connecting cells you want the bees to take in order up to and including the destination." In the prototype's rounds 5 and 6 the author never set the rally marker. *Built by #455* (**Made exact by #455**, below); not played. It replaces every **Rally marker** above.

- **The beeline replaces the rally marker** (GLOSSARY, Beeline). A beeline of one cell is what the marker was.
- **A chain of her cells**, each beside the one before, the first beside the hive's ground. Soldiers take them in order, up to and including the last. The target is always the first cell of the chain the hive doesn't hold.
- **Drawn in tending.** Tapping one cell of hers draws the shortest beeline to it: fewest cells from the hive's ground, then the least hold in all, ties by key. Dragging from the hive's ground across her cells draws an exact one. Drawing one replaces the last; one at a time.
- **It is the aim's fourth choice**, where rally was (ADR 0025). Drawing one sets the aim to it. Soldiers who can't reach its next cell strike wide. When its last cell falls the beeline is done, and the aim goes back to what it was before.
- **It keeps its shape** when she retakes ground behind it: the hive works back along it. It is cleared by the player, by its last cell falling, or by the swarm.
- **Choronzon scatters it** (spec 08): on her no beeline can be drawn, and the control is shown unavailable, as the marker's was.
- **On the map** it is drawn as one line through its cells from the hive's ground to a pennant on the last, the cells already taken drawn as done. The look is `DESIGN.md`'s. The readout: `Beeline · 6 cells · 2 taken · ends at depth 9`, or `Beeline · none`.
- **Elsewhere**: where a spec says the rally marker, read the beeline.
- **The plain player** draws none, but a tapped beeline to a waking Halphas (spec 02, **Demons**).

### Made exact by #455

What #455 built, exactly (`src/engine/beeline.ts`; `src/ui/tracing.ts`; `src/pace/beeline.ts`).

- **The orders' `beeline`** is `{ cells, was }` or null: the chain, and the aim it was drawn over (never `beeline`). The aim's fourth choice is `beeline` (was `rally`). `setBeeline { beeline }` (was `setRally`) takes a chain or null; it waits for the end of focus and breathers, and is legal when it changes something and the chain is one (`isChain`): her cells, none twice, the first beside a held cell, each beside the one before. Not on Choronzon (`scattered`). `TUNING.rally` is gone: the beeline has no number.
- **The strike** (`ranked` in `strike.ts`): under the aim `beeline` the next cell (`nextOf`: the first of the chain the hive doesn't hold) goes first when it is on the front (`frontOf`), and `wide` ranks the rest; when it is not, the order is `wide`'s.
- **Done**: in `play`, the second its last cell is taken the beeline is cleared and an aim of `beeline` goes back to `was` (`unlined`), even if cells before it were never taken. The player clearing it does the same. **The swarm** clears it (`begin`), the aim going back to `was`; so does a save begun again by an old migration.
- **The tap** (`shortestBeeline(state, to)`): the fewest of her cells from a cell beside the hive's ground, then the least hold in all (her cells' holds now, summed), ties toward the step from the cell with the lower key. The Inspector's `Beeline` (the pennant before it) draws it on any cell of hers it reaches; on the beeline's last cell it reads `Clear beeline`.
- **The drag** (`tracing.ts`, `mapNavigation.ts`'s `trace`): in tending, off Choronzon, a drag that starts on a held cell beside her ground draws instead of panning (a drag from any other cell still pans; one from a building still carries it). Each cell passed over is added if it is hers, beside the last and not on the chain; passing back over the cell before the last takes the last off; before the first of her cells the start may move along the hive's ground. The chain drawn so far is drawn as it goes, and let go it is sent as `setBeeline`.
- **On the map** (`BeelineLine`, `BeelineEnd` in `frontArt.tsx`, `beeline.css`): one ink line, cased in the sheet's ground, from the middle of a held cell beside its first cell (the first such by key; none once she holds them all) through the middle of each of its cells, drawn under the cells' marks; a step into a cell taken is thin and faint (`data-done`); the pennant stands on the last cell. While the aim is not `beeline` both are dashed. The bees of the pennant's cell stand beside it, as beside a building.
- **The readout** `beelineReadout`: `Beeline · 6 cells · 2 taken · ends at depth 9`, or `Beeline · none`. It stands at the left of the map’s line, under the map (on a window from 1088 px wide under `Fit`, where the Inspector covers the line’s left; #477), from the first beeline drawn (`showsBeeline`, its Grimoire entry flagged), `Beeline · none` once cleared, cut short rather than wrapped so the line keeps its height (the review of #459); it is read in the aim row's name while one is drawn (`Aim · beeline · striking depth 4 · Beeline · …`) and on each of its cells' cards in the Inspector (`beeline · 6 cells · …`). A cell's spoken name says `beeline, cell 3` (`, its end`, `, not aimed at`). Choronzon's cards say `beeline scattered`.
- **The Grimoire**: the Rally marker entry is the Beeline entry, flagged when one is first drawn; its figure is a line from the hive's cell through two of hers to the pennant.
- **Save v34** (`src/save/beeline-migration.ts`): a rally marker set is a beeline of that one cell, drawn over `wide`, on whatever cell it stood (it acts once the hive stands beside it); an aim of `rally` is `beeline`, or `wide` with no marker; the Grimoire's Rally marker entry, read or flagged, is its Beeline entry. `rally` is a cut word (`src/words.test.ts`).
- **The plain player** (`drawBeeline`, first in its tending): a tapped beeline to an awake Halphas (spec 02, **Demons**), or with none awake to an awake Raum or Valefor (**The shells' demons**), the one whose tapped beeline has the fewest cells, ties by key. It draws again only when that demon changes; a beeline left once its demon falls ends by itself.
