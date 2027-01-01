/** The profile card's words (#690): each look's name, what gives those not had yet, and how a count is written. Pure. */
import { givenBy, shellById, type GameState, type LookPart, type Profile } from '../engine/engine';

export const count = (n: number): string => n.toLocaleString('en');

export const LOOKS: { readonly [P in LookPart]: Readonly<Partial<Record<Profile[P], string>>> } = {
  skin: { ink: 'Ink', white: 'White', gold: 'Gold' },
  pose: { calm: 'Calm', tasting: 'Tasting the air', asleep: 'Asleep', striking: 'Striking' },
  wears: { none: 'Nothing', leaves: 'Leaves', bee: 'A bee', moon: 'A moon', crown: 'A crown' },
  ground: { honey: 'Honey', oak: 'The Oak' },
};

export const PARTS = { skin: 'Skin', pose: 'Pose', wears: 'Wears', ground: 'Behind it' } as const satisfies Record<LookPart, string>;

/** A look's name: a hollow's own for its ground, kept back until the hollow is known. */
export const lookName = <P extends LookPart>(part: P, look: Profile[P]): string => LOOKS[part][look] ?? shellById(givenBy(part, look)!).name;

/** How a look not had yet is come by: `free Galleria`, or that it is further up where that hollow isn't known by name. */
export function comesBy<P extends LookPart>(state: GameState, part: P, look: Profile[P], known: (shell: string) => boolean): string {
  const from = givenBy(part, look);
  if (from === null) return '';
  if (from === 'propylaia') return 'pass the Gate';
  return known(from) || state.ladder.shell === from ? `free ${shellById(from).name}` : 'further up the Oak';
}
