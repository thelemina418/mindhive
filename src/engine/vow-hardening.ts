/**
 * The Hardening vow (spec 17; GLOSSARY: Vow): its definition for the registry
 * (`VOWS` in vows.ts). Its hardship and its fulfilled reward are their own
 * ticket's. Imports only types from vows.ts, which imports this.
 */
import type { VowDef } from './vows';

export const HARDENING: VowDef = {
  id: 'Hardening',
  hardship: 'each conquest hardens the qliphoth bordering it',
  reward: 'each conquest weakens the qliphoth bordering it',
  effect: {},
  fulfilled: {},
};
