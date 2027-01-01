/** The abilities in words (spec 09, Pollen and abilities; #486): each one's name, and what it does in a line. Pure. */
import { isEndless, TUNING, type AbilityId, type BuildingKind, type ResearchId } from '../engine/engine';

const ABILITY_NAME: Readonly<Record<AbilityId, string>> = {
  richGround: 'Rich ground',
  openMeadow: 'Open meadow',
  broodSong: 'Brood song',
  quickStudies: 'Quick studies',
  foundations: 'Foundations',
  scaffolding: 'Scaffolding',
  spearhead: 'Spearhead',
  rams: 'Rams',
  thickWax: 'Thick wax',
  burningWax: 'Burning wax',
  choir: 'Choir',
  unveiling: 'Unveiling',
  fullBaskets: 'Full baskets',
  waggleDance: 'Waggle dance',
};

/** What each does. `src/engine/abilities.test.ts` holds each line to what is played. */
export const ABILITY_LINE: Readonly<Record<AbilityId, string>> = {
  richGround: 'Deposits give half as much honey again',
  openMeadow: 'Every cell that is no deposit gives three times the honey',
  broodSong: 'Bees hatch a third again as fast',
  quickStudies: 'Every building has room for a third more bees, and only a quarter of the hive must stay workers',
  foundations: 'Each level of the Heart’s cell strengthens every caste by 1.5% more',
  scaffolding: 'A cell taken starts as high as the best of the hive’s beside it',
  spearhead: 'Soldiers strike twice as hard at the first cell of their aim',
  rams: 'The hollow’s cells block half as much strike',
  thickWax: 'Cells hold twice as many walls, and a husk takes a quarter less wax',
  burningWax: 'A husk that dies on wax burns an eighth off the hold of each of the hollow’s cells beside it',
  choir: 'Melissae crowding a cell do half the work, not a quarter',
  unveiling: 'Where melissae work, the hollow’s cells block no strike',
  fullBaskets: 'Scouts bring three times the pollen, and a pollen cell taken pays three times as much',
  waggleDance: 'Soldiers and melissae work twice as hard on a cell where scouts are',
};


/** What each building's own research is called, which may be studied again and again (#716). */
const MORE_NAME: Readonly<Record<BuildingKind, string>> = {
  heart: 'Sweeter honey',
  nursery: 'Warmer brood',
  lodge: 'Surer hands',
  armoury: 'Sharper stings',
  chandlery: 'Smoother wax',
  shrine: 'Clearer song',
  'dance floor': 'Quicker wings',
};

const MORE = `${Math.round((TUNING.research.gives - 1) * 100)}%`;

/** What it does each time. */
const MORE_LINE: Readonly<Record<BuildingKind, string>> = {
  heart: `Workers make ${MORE} more honey`,
  nursery: `Nurses hatch bees ${MORE} faster`,
  lodge: `Builders work ${MORE} faster`,
  armoury: `Soldiers strike ${MORE} harder`,
  chandlery: `Chandlers lay wax ${MORE} faster`,
  shrine: `Melissae’s magic is ${MORE} stronger`,
  'dance floor': `Scouts fetch and study ${MORE} faster`,
};

/** The name of anything that may be researched, and what it does in a line. */
export const researchName = (id: ResearchId): string => (isEndless(id) ? MORE_NAME[id] : ABILITY_NAME[id]);
export const researchLine = (id: ResearchId): string => (isEndless(id) ? MORE_LINE[id] : ABILITY_LINE[id]);
