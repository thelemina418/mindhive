/** The twelve hollows' names in the story (ADR 0042): each a gate, after George Ripley's twelve steps of the alchemists' work. */
import type { NamedShellId } from '../engine/engine';

export const GATES: Readonly<Record<NamedShellId, string>> = {
  propylaia: 'The First Gate: Calcination',
  lilith: 'The Second Gate: Dissolution',
  gamaliel: 'The Third Gate: Separation',
  samael: 'The Fourth Gate: Conjunction',
  'aarab-zaraq': 'The Fifth Gate: Putrefaction',
  thagirion: 'The Sixth Gate: Congelation',
  golachab: 'The Seventh Gate: Cibation',
  ghagsheblah: 'The Eighth Gate: Sublimation',
  choronzon: 'The Ninth Gate: Fermentation',
  satariel: 'The Tenth Gate: Exaltation',
  ghagiel: 'The Eleventh Gate: Multiplication',
  thaumiel: 'The Twelfth Gate: Projection',
};
