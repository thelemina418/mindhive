/**
 * Each named shell's formation, drawn by hand (spec 02, Formations; #304,
 * approved by the author on 2026-12-09): Propylaia (`PROPYLAIA`, #305), then Lilith
 * to Thaumiel, in ladder order. Each echoes its shell's sigil (`src/ui/sigils.ts`), never the
 * sigil itself, and keeps every rule `flaw` checks. The art reads as the map
 * does: `H` the Heart, `@` the shell's heart, `o` ground, `.` a gap; each row is
 * offset half a cell from the next (`drawn`).
 *
 * Data only: each shell carries its own (`shells.ts`). The rebalance (#308)
 * re-derives the holds against them.
 */
import { drawn, flowers, regions, sites, type Formation } from './formation';
import type { NamedShellId } from './shells';

/**
 * Propylaia, the threshold shell (#305, approved by the author on 2026-12-09;
 * spec 06, Propylaia, the threshold): the open door. A small court round the Heart, a wall of gaps with
 * one door in it, a pass one cell wide, and beyond it a chamber with a gap
 * hung in it before the shell's heart, so the hive goes round it above or below.
 * 27 cells, the shell's heart 7 deep along the ground; the size is #308's to settle.
 * Two ×4 deposits are fixed, one in the shell's court (`4`, at `3,-2`), so the first
 * session always sees one, and one in the shell's chamber at `4,2` (spec 06, As
 * played). The shell's demons (#341; named by #424): Malphas on the far side of the door
 * `4,0`, Bael at `5,1` and Buer at `6,-1`, both beside the shell's heart, the
 * whole of its list. Small enough to read at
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
  demons: sites({ '4,0': 'malphas', '5,1': 'bael', '6,-1': 'buer', '4,1': 'bael', '2,0': 'buer', '5,-2': 'malphas', '7,-1': 'buer' }),
  filled: 3,
};

/** The cell of Propylaia's door: the one pass from its court into its chamber. */
export const PROPYLAIA_DOOR = '3,0';

export const FORMATIONS: Readonly<Record<NamedShellId, Formation>> = {
  propylaia: PROPYLAIA,
  /** The slit eye and the barbed spine: an almond of ground under a brow, a slit gap for its pupil so the hive goes round it above or below; from its point one pass into a spine two cells wide, barbed once, to a hook with the shell's heart at its tip. */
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
    // As played (spec 06, Lilith, as played; #344): the shell's deposits fixed, as Propylaia's are, so every attempt meets the ground every played round met, and its demons, the whole of its list.
    deposits: { '3,-3': 4, '1,2': 4, '6,-1': 8, '4,3': 4, '10,-2': 4, '9,1': 8, '12,-1': 4 },
    demons: sites({ '6,0': 'buer', '8,0': 'malphas', '10,0': 'bael', '11,-1': 'buer', '3,-1': 'buer', '5,1': 'bael', '9,-1': 'malphas', '12,0': 'bael' }),
    filled: 4,
  },
  /**
   * The bowl turned over, spilling: two arches nested over a rim two cells wide, a gap between them and the bowl's hollow under the inner one; three drips fall from the rim, the shell's heart in the drop at the end of the long middle one, two cells wide.
   * The shell's regions (#482): the rim beside the Heart, the hollow and the head of the middle drip Plain; the arch above Veiled and the arch below Stone, so either arm opens a way out of the rim;
   * then the long drip Stone across both its lanes, and Shrouded across both before the shell's heart, so neither arm walks it alone (#483).
   */
  gamaliel: {
    ...drawn([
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
    classes: regions([
      '. . . . . v v v v',
      ' . . . v v v v v v',
      '. . v v . . . v v v v v',
      ' . o o . o o o v v',
      '. o o . o o . o o',
      ' o o . o o . . o o s s s u u u',
      'H o . o o . . o o s s s u u @ u',
      ' o o . o o . . o o . . . . u u',
      '. o o . o o . o o',
      ' . o o . o o o s s',
      '. . s s . . . s s s s s',
      ' . . . s s s s s s',
      '. . . . . s s s s',
    ]),
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 6, then the 12 after them.
    demons: sites({ '7,-5': 'malphas', '6,5': 'buer', '13,-4': 'vepar', '12,-1': 'buer', '12,0': 'vepar', '13,0': 'bael',
      '6,3': 'malphas', '9,-3': 'bael', '4,-1': 'buer', '10,-6': 'buer', '11,-4': 'malphas', '4,6': 'bael', '9,4': 'vepar', '3,5': 'buer', '3,-3': 'malphas', '1,3': 'bael', '4,1': 'vepar', '8,-1': 'malphas' }),
    filled: 6,
  },
  /**
   * The forked staff: a thick shaft crossed by a slanting bar, forking into two tines two cells wide, each ending in a barb; the shell's heart in the upper barb, the lower tine a dead end.
   * The shell's regions (#485): Plain round the Heart; the shaft Veiled, so melissae open the way in, with a few Plain cells down its middle; the neck and the upper tine Stone for soldiers, Bulwark at the barb;
   * the bar's upper arm Stone and its lower Veiled; and the lower tine Veiled and then Shrouded, which leads nowhere and holds the most of the shell's pollen.
   */
  samael: {
    ...drawn([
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
    classes: regions([
      '. . . . . . . . . . . . . . b b b',
      ' . . . . . . . . s . . . . s b . @',
      '. . . . . . . . s . . . . s s',
      ' . . . . . . . s . . . . s s',
      '. o o v v v v v . . . . s s',
      ' o o o v v v v v s s s s s',
      'H o o o v v o v v s s s',
      ' o o o v v v o v s s s s v',
      '. o o v v v v . . . . . v v',
      ' . . . . v . . . . . . . v v',
      '. . . . v . . . . . . . . v v',
      ' . . . v . . . . . . . . . v u . u',
      '. . . . . . . . . . . . . . u u u',
    ]),
    pollen: flowers([
      '. . . . . . . . . . . . . . o o o',
      ' . . . . . . . . p . . . . o o . @',
      '. . . . . . . . o . . . . o o',
      ' . . . . . . . o . . . . o p',
      '. o p o o o o o . . . . o o',
      ' o o o o o p o o o o o o o',
      'H o o o o o o o o p o o',
      ' o o o p o o o o o o o o o',
      '. o o o o o p . . . . . p o',
      ' . . . . o . . . . . . . o p',
      '. . . . o . . . . . . . . p o',
      ' . . . p . . . . . . . . . o p . p',
      '. . . . . . . . . . . . . . p o p',
    ]),
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 5, then the 12 after them.
    demons: sites({ '12,-1': 'amdusias', '12,5': 'vepar', '7,-1': 'buer', '14,-3': 'bael', '17,-6': 'malphas',
      '11,-5': 'malphas', '1,5': 'buer', '4,1': 'bael', '9,1': 'amdusias', '11,2': 'vepar', '6,-2': 'malphas', '2,2': 'buer', '3,3': 'buer', '13,6': 'bael', '9,-1': 'malphas', '9,-3': 'bael', '5,2': 'amdusias' }),
    filled: 5,
  },
  /** The chevrons falling down a slanting bar: a bar rising from the Heart to the shell's heart, three chevrons hanging below it, each joined to it by one cell. */
  'aarab-zaraq': {
    ...drawn([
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
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 5, then the 12 after them.
    demons: sites({ '9,1': 'valefor', '8,-2': 'malphas', '2,3': 'vepar', '14,-4': 'amdusias', '17,-5': 'bael',
      '15,-1': 'valefor', '5,-1': 'buer', '10,-3': 'bael', '11,0': 'amdusias', '3,4': 'malphas', '12,-4': 'buer', '7,2': 'vepar', '3,0': 'bael', '13,0': 'malphas', '5,2': 'amdusias', '17,-3': 'valefor', '11,-2': 'buer' }),
    filled: 5,
  },
  /** The ring broken open with a bar through it: the bar from the Heart enters the ring, which is broken to the north-east, so the hive goes round it by the south; inside, the bar crosses the ring's hollow two cells wide, cut off from the ring's west side, the shell's heart at its middle and the two spikes across it. */
  thagirion: {
    ...drawn([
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
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 6, then the 12 after them.
    demons: sites({ '7,5': 'focalor', '3,3': 'malphas', '4,6': 'valefor', '10,4': 'bael', '12,0': 'amdusias', '10,0': 'buer',
      '16,0': 'focalor', '9,-6': 'vepar', '6,-4': 'malphas', '5,1': 'buer', '6,-1': 'bael', '14,-1': 'malphas', '11,-2': 'valefor', '2,5': 'bael', '8,6': 'buer', '12,2': 'vepar', '2,1': 'amdusias', '10,-5': 'buer' }),
    filled: 6,
  },
  /** The zigzag between two brackets: a zigzag two cells wide from the Heart to the shell's heart, a bracket above joined to it at its first peak and a bracket below joined at its last trough, each two cells deep. */
  golachab: {
    ...drawn([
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
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 8, then the 12 after them.
    demons: sites({ '12,-4': 'halphas', '5,-3': 'malphas', '6,2': 'focalor', '9,-1': 'bael', '13,1': 'amdusias', '5,4': 'valefor', '13,3': 'buer', '10,6': 'vepar',
      '8,-6': 'halphas', '12,0': 'malphas', '16,-7': 'buer', '4,-1': 'bael', '8,1': 'amdusias', '15,2': 'halphas', '12,-6': 'valefor', '4,6': 'buer', '11,-2': 'focalor', '18,-6': 'bael', '5,0': 'buer', '7,7': 'vinea' }),
    filled: 8,
  },
  /** The cup under a bar, two teeth rising in it: a broad bar from the Heart, the cup hanging from its east end by one rim, two teeth rising from the cup's floor, the shell's heart at the tip of the far one. */
  ghagsheblah: {
    ...drawn([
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
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 7, then the 12 after them.
    demons: sites({ '15,0': 'raum', '6,0': 'malphas', '10,1': 'focalor', '12,5': 'halphas', '6,7': 'valefor', '12,3': 'bael', '8,4': 'buer',
      '3,6': 'raum', '0,4': 'vepar', '9,-1': 'amdusias', '3,1': 'buer', '13,-1': 'bael', '9,8': 'raum', '11,7': 'amdusias', '1,8': 'vinea', '7,8': 'halphas', '-1,7': 'buer', '12,1': 'vepar', '4,-1': 'bael' }),
    filled: 7,
  },
  /** The spiral that breaks into dashes as it unwinds (#308): a spiral two cells wide, two turns round the shell's heart from the Heart on its west edge, each turn walled from the next so the hive goes all the way round before it turns inward; the outer edge of the outer turn broken into dashes; a short dead end below the Heart. */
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
  /** The veil (#308): an arch over three bars and a ground line two cells deep, the Heart at the line's west end; the arch's east foot stands on the line, its west foot hangs short, so the hive walks the line east and comes back along the arch; the bars hang from its underside, the shell's heart at the foot of the middle one, longer and two cells wide. */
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
  /** The two horns over a point and a bar (#308): two horns from the west, each bent back on itself, meeting at a base; the Heart at the tip of the upper one, the lower a dead end; a run two cells wide east to the point, a ring of ground round one cell, then a run two cells wide up to the top of the bar, two cells wide, the shell's heart at its foot (48 deep). */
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
  /** The two rings yoked, one spike falling from the yoke, crossed once: the Heart on the upper ring, broken where the yoke would meet it; one cell joins the rings at the west, and the lower ring is cut beside it, so the hive goes round it to the yoke; the spike falls from the yoke two cells wide, crossed once, and turns back west under the rings to the shell's heart at its end (#308). */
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
