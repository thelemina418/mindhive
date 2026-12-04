/**
 * The Weight vow (spec 17; GLOSSARY: Vow): its definition for the registry
 * (`VOWS` in vows.ts). Its hardship and its fulfilled reward are their own
 * ticket's. Imports only types from vows.ts, which imports this.
 */
import type { VowDef } from './vows';

export const WEIGHT: VowDef = {
  id: 'Weight',
  hardship: 'every resistance multiplied',
  reward: 'a permanent conquest multiplier',
  effect: {},
  fulfilled: {},
};
