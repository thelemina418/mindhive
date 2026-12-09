/**
 * Each named shell's formation, drawn by hand (spec 02, Formations; #304,
 * for the author's review): Lilith to Thaumiel, in ladder order. Naamah's is
 * #305's. Each echoes her sigil's character (`src/ui/sigils.ts`), never the
 * sigil itself, and keeps every rule `flaw` checks. The art reads as the map
 * does: `H` the Heart, `@` her heart, `o` ground, `.` a gap; each row is
 * offset half a cell from the next (`drawn`).
 *
 * Data only. Nothing imports it until the author approves the spec; the
 * rebalance (#308) owns each one's size and the depth of her heart.
 */
import { drawn, type Formation } from './formation';
import type { NamedShellId } from './shells';

export const FORMATIONS: Readonly<Record<NamedShellId, Formation>> = {
  /** The slit eye and the barbed spine: an almond of ground with a slit gap for its pupil, so the hive goes round it above or below; from its point one pass, barbed once, runs out to a hook with her heart at its tip. */
  lilith: drawn([
    '. o o . . o o',
    ' . o o o o o',
    '. o o o o o o',
    ' o o o . o o o . o',
    'H o o . . o o o o o o o',
    ' o o o . o o o . o . . o',
    '. o o o o o o . . . @ o',
    ' . o o o o o',
  ]),
  /** The bowl turned over, spilling: two arches nested over the rim, a gap between them and the bowl's hollow under the inner one; three drips fall from the rim, her heart in the drop at the end of the long middle one. */
  gamaliel: drawn([
    '. . . . . o o o',
    ' . . . o o o o o',
    '. . o o . . . o o o o',
    ' . o o . o o o o',
    '. o o . o . . o',
    ' o o . o . . . o . . . . . o o',
    'H o . o . . . o o o o o o o @ o',
    ' o o . o . . . o . . . . . o o',
    '. o o . o . . o',
    ' . o o . o o o o',
    '. . o o . . . o o o o',
    ' . . . o o o o o',
    '. . . . . o o o',
  ]),
  /** The forked staff: a thick shaft crossed by a slanting bar, forking into two tines, each a pass ending in a barb; her heart in the upper barb, the lower tine a dead end. */
  samael: drawn([
    '. . . . . . . . . . . . . . o o',
    ' . . . . . . . . o . . . . o . @',
    '. . . . . . . . o . . . . o',
    ' . . . . . . . o . . . . o',
    '. o o o o o o o . . . . o',
    ' o o o o o o o o o o o o',
    'H o o o o o o o o o o o',
    ' o o o o o o o o o o o o',
    '. o o o o o o . . . . . o',
    ' . . . . o . . . . . . . o',
    '. . . . o . . . . . . . . o',
    ' . . . o . . . . . . . . . o . o',
    '. . . . . . . . . . . . . . o o',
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
  /** The ring broken open with a bar through it: the bar from the Heart enters the ring, which is broken to the north-east, so the hive goes round it by the south; inside, the bar crosses the ring's hollow, cut off from the ring's west side, her heart at its middle and the two spikes across it. */
  thagirion: drawn([
    '. . . . . o o o o',
    ' . . . . o o o o o',
    '. . . . o o',
    ' . . . o o',
    '. . . o o . o . . . o . . o',
    ' o . o o . o . . . . o . o o . . o',
    'H o o o . o o o @ o o o o o o o o o',
    ' o . o o . o . . . . o . o o . . o',
    '. . . o o . o . . . o . o o',
    ' . . . o o . . . . . . o o',
    '. . . . o o . . . . . o o',
    ' . . . . o o o o o o o o',
    '. . . . . o o o o o o o',
  ]),
  /** The zigzag between two brackets: a zigzag pass from the Heart to her heart, a bracket above joined to it at its first peak and a bracket below joined at its last trough. */
  golachab: drawn([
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
  /** The veil: an arch over three bars, the middle one longer, on a ground line; the arch's feet stand on the line, the bars hang from its underside, her heart at the foot of the middle bar. */
  satariel: drawn([
    '. . . . . o o o o o o o o',
    ' . . . . o o o o o o o o o',
    '. . . . o o . . o . . . o o',
    ' . . . o o o . . o . . o o o',
    '. . . o o o . . o . . . o o o',
    ' . . o o . o . . o . . o . o o',
    '. . o o . o . . o . . . o . o o',
    ' . o o . . . . . o . . . . . o o',
    '. . o . . . . . @ . . . . . . o',
    ' o o . . . . . . . . . . . . . o',
    'H o o o o o o o o o o o o o o o o o',
    ' o o o . . . . . . . . . . . o o o',
  ]),
  /** The two horns over a point and a bar: two horns from the west, the Heart at the tip of the upper one, meeting at a base; a pass to the point, a ring of ground round one cell, then to the top of the bar, her heart at its foot. */
  ghagiel: drawn([
    ' o',
    'H o o o o . . . . . . . . . . o o',
    ' o o . o o . . . . . . . . . . o',
    '. . . . o o . . . . . . . . . o o',
    ' . . . . o o . . . . . . . . o o',
    '. . . . . o o . . . o . . . o . o',
    ' . . . . . o o . . o o o . o . o',
    '. . . . . . o o o o o o o o . . o',
    ' . . . . . o o . . o o o . . . o',
    '. . . . . o o . . . o . . . . . o',
    ' . . . . o o . . . . . . . . . o',
    '. . . . o o . . . . . . . . . . o',
    ' o o o o o . . . . . . . . . . @',
    'o o o o o',
  ]),
  /** The two rings yoked, one spike falling from the yoke, crossed once: the Heart on the upper ring, cut just south of it so the hive goes round the north; one cell yokes the rings, the spike runs east from it, crossed once, her heart at its end. */
  thaumiel: drawn([
    ' . o o o o',
    '. o o o o o',
    ' o o . . o o',
    'H o . . . o o',
    ' o o . . o o . . . . . . o',
    '. o o o o o . . . . . . . o',
    ' . o o . . . . . . . . . o',
    '. o . . o o o o o o o o o o o o @',
    ' . o . o o . . . . . . . o',
    '. o . o o o . . . . . . . o',
    ' o o . . o o . . . . . . o',
    'o o . . . o o',
    ' o o . . o o',
    '. o o o o o',
    ' . o o o o',
  ]),
};
