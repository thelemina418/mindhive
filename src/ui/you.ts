/** The player's snake as pictures (#690): the woodcuts `scripts/story/you.ts` draws on one sheet, laid over each other (what is behind it is `youGrounds.ts`'s). */
import type { Profile } from '../engine/engine';
import bee from './story/you-bee.svg';
import crown from './story/you-crown.svg';
import goldAsleep from './story/you-gold-asleep.svg';
import goldCalm from './story/you-gold-calm.svg';
import goldStriking from './story/you-gold-striking.svg';
import goldTasting from './story/you-gold-tasting.svg';
import inkAsleep from './story/you-ink-asleep.svg';
import inkCalm from './story/you-ink-calm.svg';
import inkStriking from './story/you-ink-striking.svg';
import inkTasting from './story/you-ink-tasting.svg';
import leaves from './story/you-leaves.svg';
import moon from './story/you-moon.svg';
import whiteAsleep from './story/you-white-asleep.svg';
import whiteCalm from './story/you-white-calm.svg';
import whiteStriking from './story/you-white-striking.svg';
import whiteTasting from './story/you-white-tasting.svg';

const SNAKES: Readonly<Record<Profile['skin'], Readonly<Record<Profile['pose'], string>>>> = {
  ink: { calm: inkCalm, tasting: inkTasting, asleep: inkAsleep, striking: inkStriking },
  white: { calm: whiteCalm, tasting: whiteTasting, asleep: whiteAsleep, striking: whiteStriking },
  gold: { calm: goldCalm, tasting: goldTasting, asleep: goldAsleep, striking: goldStriking },
};
const WORN: Readonly<Record<Exclude<Profile['wears'], 'none'>, string>> = { leaves, bee, moon, crown };

/** The sheet the snake is drawn on. */
export const SHEET = { wide: 480, high: 624 } as const;
/** The cell its head is shown in: its middle and its reach on the sheet. */
export const CELL_AT = { x: 250, y: 264, r: 238 } as const;

/** The woodcuts of `profile`'s snake, the undermost first. */
export const layers = ({ skin, pose, wears }: Profile): readonly string[] => [SNAKES[skin][pose], ...(wears === 'none' ? [] : [WORN[wears]])];

/** The cell's outline on the sheet. */
export const CELL_PATH = `M${Array.from({ length: 6 }, (_, i) => {
  const turn = Math.PI / 6 + (i * Math.PI) / 3;
  return `${(CELL_AT.x + CELL_AT.r * Math.cos(turn)).toFixed(1)} ${(CELL_AT.y + CELL_AT.r * Math.sin(turn)).toFixed(1)}`;
}).join('L')}Z`;
