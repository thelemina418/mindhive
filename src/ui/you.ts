/** The player's snake as pictures (#690): the woodcuts `scripts/story/you.ts` draws on one sheet, laid over each other, and the prints that may be behind it. */
import type { NamedShellId, Profile } from '../engine/engine';
import { lookOf } from './sigils';
import acherontia from './story/acherontia-after.svg';
import aethina from './story/aethina-after.svg';
import braula from './story/braula-after.svg';
import galleria from './story/galleria-after.svg';
import gate from './story/gate-after.svg';
import mellivora from './story/mellivora-after.svg';
import oak from './story/oak.svg';
import merops from './story/merops-after.svg';
import philanthus from './story/philanthus-after.svg';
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
const PRINTS: Readonly<Record<Exclude<Profile['ground'], 'honey' | 'oak'>, string>> = {
  propylaia: gate, lilith: galleria, gamaliel: braula, samael: acherontia, 'aarab-zaraq': merops, thagirion: aethina, golachab: philanthus, ghagsheblah: mellivora,
};

/** The sheet the snake is drawn on, and the prints'. */
export const SHEET = { wide: 480, high: 624 } as const;
export const PRINT = { wide: 480, high: 600 } as const;
/** The cell its head is shown in: its middle and its reach on the sheet. */
export const CELL_AT = { x: 250, y: 264, r: 238 } as const;
/** How much of a print the hollow's hue covers. */
export const WASH = 0.72;

/** The woodcuts of `profile`'s snake, the undermost first. */
export const layers = ({ skin, pose, wears }: Profile): readonly string[] => [SNAKES[skin][pose], ...(wears === 'none' ? [] : [WORN[wears]])];

/** The print behind it and the hue over that, honey over the Oak; null for plain honey. */
export const printOf = ({ ground }: Profile): { readonly print: string; readonly hue: string } | null =>
  ground === 'honey' ? null : ground === 'oak' ? { print: oak, hue: 'var(--honey)' } : { print: PRINTS[ground], hue: lookOf({ id: ground satisfies NamedShellId }).hue };

/** Rays out of the head, over plain honey. */
export const RAYS = Array.from({ length: 24 }, (_, i) => {
  const at = (turn: number) => `${(250 + 640 * Math.cos(turn)).toFixed(1)} ${(250 + 640 * Math.sin(turn)).toFixed(1)}`;
  const turn = (i / 24) * 2 * Math.PI;
  return `M250 250L${at(turn - 0.05)}L${at(turn + 0.05)}Z`;
}).join('');
/** How light they are. */
export const RAYS_LIGHT = 0.3;

/** The cell's outline on the sheet. */
export const CELL_PATH = `M${Array.from({ length: 6 }, (_, i) => {
  const turn = Math.PI / 6 + (i * Math.PI) / 3;
  return `${(CELL_AT.x + CELL_AT.r * Math.cos(turn)).toFixed(1)} ${(CELL_AT.y + CELL_AT.r * Math.sin(turn)).toFixed(1)}`;
}).join('L')}Z`;
