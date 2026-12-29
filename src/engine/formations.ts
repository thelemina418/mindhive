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
import { PAST_THE_ABYSS } from './formations-abyss';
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
  /**
   * The chevrons falling down a slanting bar: a bar rising from the Heart to the shell's heart, three chevrons hanging below it, each joined to it by one cell.
   * The shell's regions (#489): Plain round the Heart, then the bar Stone, Veiled and Bulwark in turn, so soldiers, melissae and soldiers again lead the way;
   * and each chevron asks for the arm the bar beside it leaves idle: the first Veiled, the second Stone, the last Shrouded. Most of the shell's pollen is in the chevrons.
   */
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
    classes: regions([
      '. . . . . . . . . . . . . . b b b @',
      ' . . . . . . . . . . . v b b b b b',
      '. . . . . . . . . v v v v b b b',
      ' . . . . . . s v v v v v . . . u',
      '. . . . s s s s v v v . . u . u u',
      ' o o o s s s s . . . s . u u u u',
      'H o o o s s . . s . s s . u u u',
      ' o o . . . v . s s s s',
      '. . . v . v v . s s s',
      ' . . v v v v',
      '. . . v v v',
    ]),
    pollen: flowers([
      '. . . . . . . . . . . . . . o p o @',
      ' . . . . . . . . . . . o o o o o o',
      '. . . . . . . . . o o o o o o p',
      ' . . . . . . o p o o o o . . . o',
      '. . . . o o o o o o o . . o . p o',
      ' o o o o o o p . . . o . o o o o',
      'H o o o o o . . o . p o . o o p',
      ' o o . . . p . o o o p',
      '. . . o . o o . o o p',
      ' . . p o o o',
      '. . . o p o',
    ]),
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 5, then the 12 after them.
    demons: sites({ '9,1': 'valefor', '8,-2': 'malphas', '2,3': 'vepar', '14,-4': 'amdusias', '17,-5': 'bael',
      '15,-1': 'valefor', '5,-1': 'buer', '10,-3': 'bael', '11,0': 'amdusias', '3,4': 'malphas', '12,-4': 'buer', '7,2': 'vepar', '3,0': 'bael', '13,0': 'malphas', '5,2': 'amdusias', '17,-3': 'valefor', '11,-2': 'buer' }),
    filled: 5,
  },
  /**
   * The beetle's back (#489, open ground the author asked for in place of a ring): an oval eleven rows wide, its two wings parted by a long seam from the Heart's side, a pit in each wing at either end, the shell's heart in the head at the far end.
   * The shell's regions: the upper wing Veiled and the lower Stone, so either arm may lead and the other wing is the way round; the two meet at a belt of Bulwark across the whole back, then one of Shrouded,
   * and the ground beside the shell's heart is Guarded, which asks for both arms at once.
   */
  thagirion: {
    ...drawn([
      ' . . . . o o o o o o o o o o . . . .',
      '. . . o o o o o o o o o o o o o . . .',
      ' . o o o o o . o o o . o o o o o o .',
      '. o o o o o o o o o o o o o o o o o .',
      ' o o o o o o o o o o o o o o o o o o',
      'H o o o o . . . . . . . o o o o o @ o',
      ' o o o o o o o o o o o o o o o o o o',
      '. o o o o o o o o o o o o o o o o o .',
      ' . o o o o o . o o o . o o o o o o .',
      '. . . o o o o o o o o o o o o o . . .',
      ' . . . . o o o o o o o o o o . . . .',
    ]),
    classes: regions([
      ' . . . . v v v v v v v b b b . . . .',
      '. . . v v v v v v v v v b b u u . . .',
      ' . o o v v v . v v v . b b b u u u .',
      '. o o v v v v v v v v v b b u u u u .',
      ' o o o v v v v v v v v b b b u u g g',
      'H o o o o . . . . . . . b b u u g @ g',
      ' o o o s s s s s s s s b b b u u g g',
      '. o o s s s s s s s s s b b u u u u .',
      ' . o o s s s . s s s . b b b u u u .',
      '. . . s s s s s s s s s b b u u . . .',
      ' . . . . s s s s s s s b b b . . . .',
    ]),
    pollen: flowers([
      ' . . . . o o o o o p o o o o . . . .',
      '. . . o o o p o o o o p p o o o . . .',
      ' . o o o o o . o o o . o o p o o o .',
      '. o o o p o o o p o o o o o o p o o .',
      ' o o o o o o o o o o o o o o o o o o',
      'H o o o o . . . . . . . o o o o o @ o',
      ' o o o o o p o o o p o o o o o o p o',
      '. o o o p o o o o o o o o o o o o o .',
      ' . o o o o o . o o o . o o o o p o .',
      '. . . o o o o p o o p o o o p o . . .',
      ' . . . . o o o o p o o o p o . . . .',
    ]),
    // The shell's demon sites: the first Aeon's 6, then the 12 after them.
    demons: sites({ '8,-1': 'malphas', '7,3': 'focalor', '3,4': 'valefor', '12,0': 'amdusias', '12,3': 'bael', '15,-1': 'buer',
      '5,-4': 'bael', '13,-5': 'vepar', '9,-5': 'buer', '16,2': 'malphas', '6,-2': 'amdusias', '18,-2': 'focalor', '17,-4': 'valefor', '4,1': 'buer', '9,5': 'bael', '14,-3': 'vepar', '11,-2': 'malphas', '2,3': 'buer' }),
    filled: 6,
  },
  /**
   * The beewolf's fan (#489, open ground in place of a zigzag): it opens from the Heart to fifteen rows at its far edge, eight burrows scattered in it, the shell's heart at the tip of its upper corner.
   * The shell's regions: banded across as the beewolf is, Stone, Veiled, Bulwark and Shrouded, each band wider than the last; the last splits, Stone above on the way to the shell's heart and Veiled below, which leads nowhere.
   * The ground beside the shell's heart is Guarded.
   */
  golachab: {
    ...drawn([
      ' . . . . . . . . . . . . . . . . o @',
      '. . . . . . . . . . . . . o o o o o o',
      ' . . . . . . . . . . o o o o o . o o',
      '. . . . . . . . o o o o o o o o o o o',
      ' . . . . . o o o o o o o . o o o o o',
      '. . . o o o o o o . o o o o o o o o o',
      ' o o o o o o o o o o o o o o o o o o',
      'H o o o o o . o o o o o o o o . o o o',
      ' o o o o o o o o o o o o o o o o o o',
      '. . . o o o o o o o o o . o o o o o o',
      ' . . . . . o o o o . o o o o o o o o',
      '. . . . . . . . o o o o o o o o o o o',
      ' . . . . . . . . . . o o o o . o o o',
      '. . . . . . . . . . . . . o o o o o o',
      ' . . . . . . . . . . . . . . . . o o',
    ]),
    classes: regions([
      ' . . . . . . . . . . . . . . . . g @',
      '. . . . . . . . . . . . . u u u s g g',
      ' . . . . . . . . . . b b u u u . s s',
      '. . . . . . . . v v b b b u u u s s s',
      ' . . . . . s v v v b b b . u u s s s',
      '. . . o s s s v v . b b b u u u s s s',
      ' o o o s s s v v v b b b u u u s s s',
      'H o o o s s . v v v b b b u u . s s s',
      ' o o o s s s v v v b b b u u u v v v',
      '. . . o s s s v v v b b . u u u v v v',
      ' . . . . . s v v v . b b u u u v v v',
      '. . . . . . . . v v b b b u u u v v v',
      ' . . . . . . . . . . b b u u . v v v',
      '. . . . . . . . . . . . . u u u v v v',
      ' . . . . . . . . . . . . . . . . v v',
    ]),
    pollen: flowers([
      ' . . . . . . . . . . . . . . . . o @',
      '. . . . . . . . . . . . . o p o o o o',
      ' . . . . . . . . . . o o o o o . o o',
      '. . . . . . . . o o p o o p o o o o o',
      ' . . . . . o o o p o o o . o o p o o',
      '. . . o o p o o o . o o o o o o o o o',
      ' o o o o o o o o o o o o o p o o p o',
      'H o o o o o . o p o o o o o o . o o p',
      ' o o o o o o o o o o o o p o o o o o',
      '. . . o p o o o o o o p . o o o o o o',
      ' . . . . . o p o o . o o o o p o o p',
      '. . . . . . . . o o o o o o o o o p o',
      ' . . . . . . . . . . p o o o . o o o',
      '. . . . . . . . . . . . . p o o o o o',
      ' . . . . . . . . . . . . . . . . o o',
    ]),
    // The shell's demon sites: the first Aeon's 8, then the 12 after them.
    demons: sites({ '8,-2': 'malphas', '8,1': 'halphas', '6,4': 'valefor', '13,-4': 'bael', '11,1': 'amdusias', '11,5': 'focalor', '15,-2': 'buer', '15,2': 'vepar',
      '14,7': 'bael', '20,-5': 'malphas', '4,1': 'halphas', '5,-2': 'buer', '18,-2': 'amdusias', '18,-6': 'valefor', '9,4': 'vinea', '16,4': 'bael', '7,-3': 'focalor', '14,5': 'halphas', '17,2': 'buer', '6,-1': 'vepar' }),
    filled: 8,
  },
  /**
   * The cup under a bar, two teeth rising in it: a broad bar from the Heart, the cup hanging from its east end by one rim, two teeth rising from the cup's floor, the shell's heart at the tip of the far one.
   * The shell's regions (#489): the bar in three lanes, Stone above, Veiled below and the middle Plain and then Guarded, so either arm leads along its own; the rim Bulwark, the cup's floor Shrouded and then Stone,
   * and the far tooth Guarded, one cell wide, where the two arms must beat the last cells together. The near tooth is Bulwark and the cup's far wall Shrouded; both lead nowhere.
   */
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
    classes: regions([
      ' o o s s s s s s s s s s s s s s',
      'H o o o o o o o o g g g g g g g g',
      ' o o v v v v v v v v v v v v v v',
      '. . . . . . . . . . . . . b b',
      ' . . u u . . @ . . b . . . b b',
      '. . u u . . g . . . b . . b b',
      ' . . u u . . g . . b . . . b b',
      '. . u u . . g . . . b . . b b',
      ' . . b b s s s s u u u u b b b',
      '. . b b b s s s s u u u u b b',
    ]),
    pollen: flowers([
      ' o o p o o p o o o o o o o o p o',
      'H o o o o o o o o o p o o o o o p',
      ' o o o o o p o o o p o o o o p o',
      '. . . . . . . . . . . . . o o',
      ' . . o p . . @ . . p . . . o o',
      '. . o o . . o . . . o . . o o',
      ' . . o o . . o . . o . . . o o',
      '. . o o . . o . . . o . . p o',
      ' . . o o o p o o o o o p o o o',
      '. . o o o o o p o o o o o o p',
    ]),
    // The shell's demon sites, a draft for the author (#454): the first Aeon's 7, then the 12 after them.
    demons: sites({ '15,0': 'raum', '6,0': 'malphas', '10,1': 'focalor', '12,5': 'halphas', '6,7': 'valefor', '12,3': 'bael', '8,4': 'buer',
      '3,6': 'raum', '0,4': 'vepar', '9,-1': 'amdusias', '3,1': 'buer', '13,-1': 'bael', '9,8': 'raum', '11,7': 'amdusias', '1,8': 'vinea', '7,8': 'halphas', '-1,7': 'buer', '12,1': 'vepar', '4,-1': 'bael' }),
    filled: 7,
  },
  ...PAST_THE_ABYSS,
};
