/**
 * Each named shell's formation, drawn by hand (spec 02, Formations; #304,
 * approved by the author on 2026-12-09): Propylaia (`PROPYLAIA`, #305), then Lilith
 * to Thaumiel, in ladder order. Each echoes her sigil's character (`src/ui/sigils.ts`), never the
 * sigil itself, and keeps every rule `flaw` checks. The art reads as the map
 * does: `H` the Heart, `@` her heart, `o` ground, `.` a gap; each row is
 * offset half a cell from the next (`drawn`).
 *
 * Data only: each shell carries hers (`shells.ts`). The rebalance (#308)
 * re-derives the holds against them.
 */
import { drawn, sites, type Formation } from './formation';
import type { NamedShellId } from './shells';

/**
 * Propylaia, the threshold shell (#305, approved by the author on 2026-12-09;
 * spec 06, Propylaia, the threshold): the open door. A small court round the Heart, a wall of gaps with
 * one door in it, a pass one cell wide, and beyond it a chamber with a gap
 * hung in it before her heart, so the hive goes round it above or below.
 * 27 cells, her heart 7 deep along the ground; the size is #308's to settle.
 * Two ×4 deposits are fixed, one in her court (`4`, at `3,-2`), so the first
 * session always sees one, and one in her chamber at `4,2` (spec 06, As
 * played). Her demons (#341; named by #424): Malphas at her door's far side
 * `4,0`, Bael at `5,1` and Buer at `6,-1`, both beside her heart, the
 * whole of her list. Small enough to read at
 * once: every word of a formation (ground, gap, pass, going round) shows in it.
 */
export const PROPYLAIA: Formation = {
  ...drawn([
    '  o 4 . o o o',
    ' o o . . o o o',
    'H o o o o . @ o',
    ' o o . . o o o',
    '  o o . o 4 o',
  ]),
  demons: sites({ '4,0': 'malphas', '5,1': 'bael', '6,-1': 'buer' }),
};

/** The cell of Propylaia's door: the one pass from her court into her chamber. */
export const PROPYLAIA_DOOR = '3,0';

export const FORMATIONS: Readonly<Record<NamedShellId, Formation>> = {
  propylaia: PROPYLAIA,
  /** The slit eye and the barbed spine: an almond of ground under a brow, a slit gap for its pupil so the hive goes round it above or below; from its point one pass into a spine two cells wide, barbed once, to a hook with her heart at its tip. */
  lilith: {
    ...drawn([
      '. o o . . o o',
      ' . o o o o o',
      '. o o o o o o . . o',
      ' o o o . o o o . o o o o',
      'H o o . . o o o o o o o o',
      ' o o o . o o o . . o . . o',
      '. o o o o o o . . . . @ o',
      ' . o o o o o',
    ]),
    // As played (spec 06, Lilith, as played; #344): her deposits fixed, as Propylaia's are, so every attempt meets the ground every played round met, and her demons, the whole of her list.
    deposits: { '3,-3': 4, '1,2': 4, '6,-1': 8, '4,3': 4, '10,-2': 4, '9,1': 8, '12,-1': 4 },
    demons: sites({ '6,0': 'buer', '8,0': 'malphas', '10,0': 'bael', '11,-1': 'buer' }),
  },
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
  /** The spiral that breaks into dashes as it unwinds (#308): a spiral two cells wide, two turns round her heart from the Heart on its west edge, each turn walled from the next so the hive goes all the way round before it turns inward; the outer edge of the outer turn broken into dashes; a short dead end below the Heart. */
  choronzon: drawn([
    'o o o . o o o . o o o . o o o',
    ' o o o o o o o o o o o o o o o',
    'o o . . . . . . . . . . . o o',
    ' o o . o o o o o o o o o . o .',
    'o o . o o o o o o o o o . o o',
    ' o o . o o . . . . . o o . o o',
    'H o . o o . o o @ . o o . o .',
    ' o . . o o . o o . . o o . o o',
    'o . . o o . o o o o o o . o o',
    ' . . . o o . o o o o o o . o .',
    '. . . o o . . . . . . . . o o',
    ' . . . o o o o o o o o o o o o',
    '. . . o o . o o o . o o o o o',
  ]),
  /** The veil (#308): an arch over three bars and a ground line two cells deep, the Heart at the line's west end; the arch's east foot stands on the line, its west foot hangs short, so the hive walks the line east and comes back along the arch; the bars hang from its underside, her heart at the foot of the middle one, longer and two cells wide. */
  satariel: drawn([
    ' . . . . . . o o o o o o o o o . . .',
    '. . . o o o o o o o o o o o o o o o',
    ' . . o o o o o o o o o o o o o o o o',
    '. . o o . . o o . . o o . o o . o o',
    ' . . o o . . o o . . o o . o o . o o',
    '. . o o . . o o . . o o . o o . o o',
    ' . . o o . . o o . . o o . o o . o o',
    '. . o o . . o o . . o o . o o . o o',
    ' . . o o . . . . . . o o . . . . o o',
    '. . o o . . . . . . @ o . . . . o o',
    ' . . . . . . . . . . . . . . . . o o',
    '. . . . . . . . . . . . . . . . o o',
    ' o . . . . . . . . . . . . . . . o o',
    'H o o o o o o o o o o o o o o o o o',
    ' o o o o o o o o o o o o o o o o o o',
  ]),
  /** The two horns over a point and a bar (#308): two horns from the west, each bent back on itself, meeting at a base; the Heart at the tip of the upper one, the lower a dead end; a run two cells wide east to the point, a ring of ground round one cell, then a run two cells wide up to the top of the bar, two cells wide, her heart at its foot (48 deep). */
  ghagiel: drawn([
    ' o o o o o o o o o o o . . . o o o o o',
    'H o o o o o o o o o o . . . o o . o o',
    ' o . . . . . . . . o o . . . o o . o o',
    '. . . o o o o o o o o . . . o o . o o',
    ' . . . o o o o o o o o . . . o o . o o',
    '. . . o o . . . . . . . o o o . . o o',
    ' . . . o o o o o o o o o o . o . . o o',
    '. . . o o o o o o o o o o o o . . o o',
    ' . . . o o . . . . . . . . . . . . o o',
    '. . . o o o o o o o o . . . . . . o o',
    ' . . . o o o o o o o o . . . . . . o o',
    '. . . . . . . . . o o . . . . . . o o',
    ' o o o o o o o o o o o . . . . . . o o',
    'o o o o o o o o o o o . . . . . . o o',
    ' . . . . . . . . . . . . . . . . . o @',
  ]),
  /** The two rings yoked, one spike falling from the yoke, crossed once: the Heart on the upper ring, broken where the yoke would meet it; one cell joins the rings at the west, and the lower ring is cut beside it, so the hive goes round it to the yoke; the spike falls from the yoke two cells wide, crossed once, and turns back west under the rings to her heart at its end (#308). */
  thaumiel: drawn([
    '. o o o o o o o o o o o o . . . . . .',
    ' . o o o o o o o o o . o o . . . . . .',
    '. o o . . . . . . . . H o . . . . . .',
    ' . o o o o o o o o . . o . . . . . . .',
    '. o o o o o o o o . . . . . o o o o .',
    ' . o . . . . . . . . . o o o o o o o .',
    '. o o . . o o o o o o o o . . . o o .',
    ' . o o . . o o o o o o o o . . . o o .',
    '. o o . . . . . . . . o o . o o o o o',
    ' . o o o o o o o o o o o o . . . o o .',
    '. o o o o o o o o o o o o . . . o o .',
    ' . . . . . . . . . . . . . . . . o o .',
    '. . . . . . . . . . . . . . . . o o .',
    ' . . . . @ o o o o o o o o o o o o o .',
    '. . . . o o o o o o o o o o o o o o .',
  ]),
};
