/**
 * The Wards vow (spec 17; GLOSSARY: Vow): its definition for the registry
 * (`VOWS` in vows.ts). Its hardship and its fulfilled reward are their own
 * ticket's. Imports only types from vows.ts, which imports this.
 */
import type { VowDef } from './vows';

export const WARDS: VowDef = {
  id: 'Wards',
  hardship: 'one qliphah per ring takes diverted qi only from two glyphs at once',
  reward: '+1 permanent Conduit',
  effect: {},
  fulfilled: {},
};
