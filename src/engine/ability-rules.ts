/**
 * What the abilities a hive has taken do to each second (spec 09, Pollen and
 * abilities; #486), laid over what its Hero does. Taking one is
 * `abilities.ts`'s. Pure.
 */
import type { Acting } from './acting';
import type { AbilityId } from './ability-state';
import { TUNING } from './tuning';

const T = TUNING.abilities;

/** What each ability changes, over what acts already. */
const CHANGES: Readonly<Record<AbilityId, (acting: Acting) => Partial<Acting>>> = {
  richGround: ({ flow }) => ({ flow: { ...flow, deposits: flow.deposits * T.richGround } }),
  openMeadow: () => ({ meadow: T.openMeadow }),
  broodSong: ({ hatch }) => ({ hatch: hatch * T.broodSong }),
  quickStudies: () => ({ room: T.quickStudies.room, stay: T.quickStudies.stay }),
  foundations: () => ({ core: T.foundations }),
  // An Architect's Footings do this and more.
  scaffolding: ({ footings }) => ({ footings: footings ?? { walls: TUNING.wax.taken, work: false } }),
  spearhead: () => ({ spear: T.spearhead }),
  rams: () => ({ rams: T.rams }),
  thickWax: () => ({ thick: T.thickWax }),
  burningWax: () => ({ burns: T.burningWax }),
  choir: () => ({ choir: T.choir }),
  unveiling: () => ({ unveils: true }),
  fullBaskets: () => ({ baskets: T.fullBaskets }),
  waggleDance: () => ({ waggle: T.waggleDance }),
};

/** The share of its strike rating a cell of the shell's turns by, with that many `melissae` working on it: Rams' half, and none of it where an Unveiling's melissae are. */
export const strikeCounts = ({ rams, unveils }: Pick<Acting, 'rams' | 'unveils'>, melissae: number): number => (unveils && melissae > 0 ? 0 : rams);

/** `acting` with what `abilities` do. */
export const withAbilities = (acting: Acting, abilities: readonly AbilityId[]): Acting => abilities.reduce<Acting>((out, a) => ({ ...out, ...CHANGES[a](out) }), acting);
