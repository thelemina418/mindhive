/**
 * The profile (GLOSSARY.md, Profile; spec 10, The profile card; #690): the
 * player's name and how their snake is drawn on their card. Every look but
 * the first few is earned, by a hollow freed or the snake's own shedding, and
 * one put on stays on whatever comes after. It touches nothing of the hive. Pure.
 */
import type { NamedShellId } from './shells';
import type { GameState } from './state';

export const SKINS = ['ink', 'white', 'gold'] as const;
export const POSES = ['calm', 'tasting', 'asleep', 'striking'] as const;
export const WEARS = ['none', 'leaves', 'bee', 'moon', 'crown'] as const;
/** What may be behind it: plain honey, the Oak as far as it is climbed, or a hollow's ground. */
export const GROUNDS = ['honey', 'oak', 'propylaia', 'lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah'] as const;

export interface Profile {
  /** The player's own name for the card; empty until they give one. */
  readonly name: string;
  readonly skin: (typeof SKINS)[number];
  readonly pose: (typeof POSES)[number];
  readonly wears: (typeof WEARS)[number];
  readonly ground: (typeof GROUNDS)[number];
  /** Whether the card says how long the player has focused. */
  readonly hours: boolean;
}

export const NO_PROFILE: Profile = { name: '', skin: 'ink', pose: 'calm', wears: 'none', ground: 'honey', hours: true };

/** The longest name the card has room for. */
export const NAME_ROOM = 24;

/** The part of the profile a look is of. */
export type LookPart = 'skin' | 'pose' | 'wears' | 'ground';

/** The hollow that gives each look; one not here is there from the start. The skins are the snake's as the story sheds them: white from Aethina, gold at the top of the Oak. */
const GIVEN_BY: { readonly [P in LookPart]: Readonly<Partial<Record<Profile[P], NamedShellId>>> } = {
  skin: { white: 'thagirion', gold: 'thaumiel' },
  pose: { asleep: 'gamaliel', striking: 'samael' },
  wears: { bee: 'propylaia', moon: 'lilith', crown: 'ghagsheblah' },
  ground: { oak: 'propylaia', ...Object.fromEntries(GROUNDS.slice(2).map((id) => [id, id])) },
};

/** The hollow whose freeing gives `look`, or null for one there from the start. */
export const givenBy = <P extends LookPart>(part: P, look: Profile[P]): NamedShellId | null => GIVEN_BY[part][look] ?? null;

/** Whether the player has `look` to put on: from the start, by its hollow freed, or on already. */
export function mayWear<P extends LookPart>(state: Pick<GameState, 'ladder' | 'profile'>, part: P, look: Profile[P]): boolean {
  const from = givenBy(part, look);
  return from === null || state.profile[part] === look || state.ladder.defeats.some((d) => d.shell === from);
}

const PARTS: Readonly<Record<LookPart, readonly string[]>> = { skin: SKINS, pose: POSES, wears: WEARS, ground: GROUNDS };

/** Whether `profile` is a whole one, each look one there is. */
export function profileFits(profile: unknown): profile is Profile {
  if (typeof profile !== 'object' || profile === null) return false;
  const p = profile as Record<string, unknown>;
  return typeof p.name === 'string' && p.name.length <= NAME_ROOM && typeof p.hours === 'boolean' && (Object.keys(PARTS) as LookPart[]).every((part) => PARTS[part].includes(p[part] as string));
}

/** Whether `change` may be made: it leaves a whole profile, and every look in it is the player's. */
export function mayProfile(state: GameState, change: Partial<Profile>): boolean {
  if (!profileFits({ ...state.profile, ...change })) return false;
  return (Object.keys(PARTS) as LookPart[]).every((part) => change[part] === undefined || mayWear(state, part, change[part]));
}
