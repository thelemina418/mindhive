/**
 * The Regrowth vow (spec 17; GLOSSARY: Vow): its definition for the registry
 * (`VOWS` in vows.ts). Its hardship and its fulfilled reward are their own
 * ticket's. Imports only types from vows.ts, which imports this.
 */
import type { VowDef } from './vows';

export const REGROWTH: VowDef = {
  id: 'Regrowth',
  hardship: 'every qliphah regrows a share of its resistance while the hive produces',
  reward: 'qi beyond a resistance carries into the next target',
  effect: {},
  fulfilled: {},
};
