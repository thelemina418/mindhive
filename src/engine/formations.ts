/**
 * Each named shell's formation, drawn by hand (spec 02, Formations; #304,
 * approved by the author on 2026-12-09): Naamah (`NAAMAH`, #305), then Lilith
 * to Thaumiel, in ladder order. Each echoes her sigil's character (`src/ui/sigils.ts`), never the
 * sigil itself, and keeps every rule `flaw` checks. The art reads as the map
 * does: `H` the Heart, `@` her heart, `o` ground, `.` a gap; each row is
 * offset half a cell from the next (`drawn`).
 *
 * Data only: each shell carries hers (`shells.ts`). The rebalance (#308)
 * re-derives the holds against them.
 */
import { drawn, type Formation } from './formation';
import type { NamedShellId } from './shells';

/**
 * Naamah, the threshold shell (#305, approved by the author on 2026-12-09;
 * spec 06, Naamah, the threshold): the open door. A small court round the Heart, a wall of gaps with
 * one door in it, a pass one cell wide, and beyond it a chamber with a gap
 * hung in it before her heart, so the hive goes round it above or below.
 * 27 cells, her heart 7 deep along the ground; the size is #308's to settle.
 * A ×4 deposit is fixed in her court (`4`, at `3,-2`), so the first session
 * always sees one. Small enough to read at once: every word of a formation
 * (ground, gap, pass, going round) shows in it.
 */
export const NAAMAH: Formation = drawn([
  '  o 4 . o o o',
  ' o o . . o o o',
  'H o o o o . @ o',
  ' o o . . o o o',
  '  o o . o o o',
]);

/** The cell of Naamah's door: the one pass from her court into her chamber. */
export const NAAMAH_DOOR = '3,0';

export const FORMATIONS: Readonly<Record<NamedShellId, Formation>> = {
  naamah: NAAMAH,
  /** The slit eye and the barbed spine: an almond of ground under a brow, a slit gap for its pupil so the hive goes round it above or below; from its point one pass into a spine two cells wide, barbed once, to a hook with her heart at its tip. */
  lilith: drawn([
    '. o o . . o o',
    ' . o o o o o',
    '. o o o o o o . . o',
    ' o o o . o o o . o o o o',
    'H o o . . o o o o o o o o',
    ' o o o . o o o . . o . . o',
    '. o o o o o o . . . . @ o',
    ' . o o o o o',
  ]),
  /** The bowl turned over, spilling: two arches nested over a rim two cells wide, a gap between them and the bowl's hollow under the inner one; three drips fall from the rim, her heart in the drop at the end of the long middle one, two cells wide. */
  gamaliel: drawn([
    '. . . . . o o o o',
    ' . . . o o o o o o',
    '. . o o . . . o o o o o',
    ' . o o . o o o o o',
    '. o o . o o . o o',
    ' o o . o o . . o o o o o o o o',
    'H o . o o . . o o o o o o o @ o',
    ' o o . o o . . o o . . . . o o',
    '. o o . o o . o o',
    ' . o o . o o o o o',
    '. . o o . . . o o o o o',
    ' . . . o o o o o o',
    '. . . . . o o o o',
  ]),
  /** The forked staff: a thick shaft crossed by a slanting bar, forking into two tines two cells wide, each ending in a barb; her heart in the upper barb, the lower tine a dead end. */
  samael: drawn([
    '. . . . . . . . . . . . . . o o o',
    ' . . . . . . . . o . . . . o o . @',
    '. . . . . . . . o . . . . o o',
    ' . . . . . . . o . . . . o o',
    '. o o o o o o o . . . . o o',
    ' o o o o o o o o o o o o o',
    'H o o o o o o o o o o o',
    ' o o o o o o o o o o o o o',
    '. o o o o o o . . . . . o o',
    ' . . . . o . . . . . . . o o',
    '. . . . o . . . . . . . . o o',
    ' . . . o . . . . . . . . . o o . o',
    '. . . . . . . . . . . . . . o o o',
  ]),
  /** The chevrons falling down a slanting bar: a bar rising from the Heart to her heart, three chevrons hanging below it, each joined to it by one cell. */
  'aarab-zaraq': drawn([
    '. . . . . . . . . . . . . . o o o @',
    ' . . . . . . . . . . . o o o o o o',
    '. . . . . . . . . o o o o o o o',
    ' . . . . . . o o o o o o . . . o',
    '. . . . o o o o o o o . . o . o o',
    ' o o o o o o o . . . o . o o o o',
    'H o o o o o . . o . o o . o o o',
    ' o o . . . o . o o o o',
    '. . . o . o o . o o o',
    ' . . o o o o',
    '. . . o o o',
  ]),
  /** The ring broken open with a bar through it: the bar from the Heart enters the ring, which is broken to the north-east, so the hive goes round it by the south; inside, the bar crosses the ring's hollow two cells wide, cut off from the ring's west side, her heart at its middle and the two spikes across it. */
  thagirion: drawn([
    '. . . . . o o o o',
    ' . . . . o o o o o',
    '. . . . o o',
    ' . . . o o',
    '. . . o o . o . . . o . . o',
    ' o . o o . o . . . . o . o o . . o',
    'H o o o . o o o @ o o o o o o o o o',
    ' o . o o . o o o o o o . o o . . o',
    '. . . o o . o . . . o . o o',
    ' . . . o o . . . . . . o o',
    '. . . . o o . . . . . o o',
    ' . . . . o o o o o o o o',
    '. . . . . o o o o o o o',
  ]),
  /** The zigzag between two brackets: a zigzag two cells wide from the Heart to her heart, a bracket above joined to it at its first peak and a bracket below joined at its last trough, each two cells deep. */
  golachab: drawn([
    ' . . o o o o o o o o o o o o o',
    '. . o o o o o o o o o o o o o o',
    ' . o . . . . . . . . . . . . . o',
    '. . o o . . . . . . o o',
    ' . o o o . . . . . o o o',
    '. o o o o . . . . o o o o',
    ' o o . o o . . . o o . o o',
    'H o . . o o . . o o . . o o . . @',
    ' o . . . o o . o o . . . o o . o o',
    '. . . . . o o o o . . . . o o o o',
    ' . . . . . o o o . . . . . o o o',
    '. . . . . . o o . . . . . . o o',
    ' . o . . . . . . . . . . . . . o',
    '. . o o o o o o o o o o o o o o',
    ' . . o o o o o o o o o o o o o',
  ]),
  /** The cup under a bar, two teeth rising in it: a broad bar from the Heart, the cup hanging from its east end by one rim, two teeth rising from the cup's floor, her heart at the tip of the far one. */
  ghagsheblah: drawn([
    ' o o o o o o o o o o o o o o o o',
    'H o o o o o o o o o o o o o o o o',
    ' o o o o o o o o o o o o o o o o',
    '. . . . . . . . . . . . . o o',
    ' . . o o . . @ . . o . . . o o',
    '. . o o . . o . . . o . . o o',
    ' . . o o . . o . . o . . . o o',
    '. . o o . . o . . . o . . o o',
    ' . . o o o o o o o o o o o o o',
    '. . o o o o o o o o o o o o o',
  ]),
  /** The spiral that breaks into dashes as it unwinds: two rings of ground round her heart, each cut once so the hive goes most of the way round before the one cell into the next; the outer turn broken into dashes, each joined inward by one cell. */
  choronzon: drawn([
    '. . . o . . . o o o',
    ' . . o o . . . o',
    '. . o . o o o o o',
    ' . . . o . . . . o',
    '. . . o . o o o . o . o',
    ' o . o . o . . o . o o o',
    'H o o . o . @ . o . o . o',
    ' o . . o . o . o . o',
    '. . . o . o o o . o',
    ' . . . o . . . . o',
    '. . . . o o o o o o o',
    ' . . . o . . . . . o',
    '. . . o o o . . . o',
  ]),
  /** The veil: an arch over three bars on a ground line two cells deep; the arch's feet stand on the line, the bars hang from its underside, her heart at the foot of the middle one, longer and two cells wide. */
  satariel: drawn([
    '. . . . . o o o o o o o o',
    ' . . . . o o o o o o o o o',
    '. . . . o o . . o o . . o o',
    ' . . . o o o . . o o . o o o',
    '. . . o o o . . o o . . o o o',
    ' . . o o . o . . o o . o . o o',
    '. . o o . o . . o o . . o . o o',
    ' . o o . . . . . o o . . . . o o',
    '. . o . . . . . @ o . . . . . o',
    ' o o . . . . . . . . . . . . . o',
    'H o o o o o o o o o o o o o o o o o',
    ' o o o o o o o o o o o o o o o o o',
  ]),
  /** The two horns over a point and a bar: two horns from the west, the Heart at the tip of the upper one, meeting at a base; a pass to the point, a ring of ground round one cell, then a short pass to the middle of the bar, two cells wide, her heart at its foot. */
  ghagiel: drawn([
    ' o',
    'H o o o o . . . . . . . . . o o',
    ' o o . o o . . . . . . . . . o o',
    '. . . . o o . . . . . . . . o o',
    ' . . . . o o . . . . . . . . o o',
    '. . . . . o o . . . o . . . o o',
    ' . . . . . o o . . o o o . . o o',
    '. . . . . . o o o o o o o o o o',
    ' . . . . . o o . . o o o . . o o',
    '. . . . . o o . . . o . . . o o',
    ' . . . . o o . . . . . . . . o o',
    '. . . . o o . . . . . . . . o o',
    ' o o o o o . . . . . . . . . o o',
    'o o o o o . . . . . . . . . o @',
  ]),
  /** The two rings yoked, one spike falling from the yoke, crossed once: the Heart on the upper ring, broken where the yoke would meet it; one cell joins the rings at the west, and the lower ring is cut beside it, so the hive goes round it to the yoke; the spike runs east from the yoke two cells wide, crossed once, her heart at its end. */
  thaumiel: drawn([
    ' . o o o o',
    '. o o o o o',
    ' o o . . o o',
    'H o . . . o o',
    ' o o . . o o . . . . . . o',
    '. o o o o o . . . . . . . o',
    ' . o o . . . . . . . . . o',
    '. o . . o o o o o o o o o o o o @',
    ' . o . o o o o o o o o o o o o o',
    '. o . o o o . . . . . . . o',
    ' o o . . o o . . . . . . o',
    'o o . . . o o',
    ' o o . . o o',
    '. o o o o o',
    ' . o o o o',
  ]),
};
