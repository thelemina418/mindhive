/**
 * The formations of Choronzon and the three supernal shells, drawn as
 * `formations.ts` draws the rest, and apart from it for its length. All Plain
 * ground, with no demon sites, and pollen drawn by the seed, so they can be
 * played (#489), until each has a design of its own. Data only.
 */
import { drawn, type Formation } from './formation';

export const PAST_THE_ABYSS: Readonly<Record<'choronzon' | 'satariel' | 'ghagiel' | 'thaumiel', Formation>> = {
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
