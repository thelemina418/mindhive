/** `npm run measure`'s command line (#233): the mode (`--record` the glance, `--layout` the layout, #299), how many minutes of play (`--record` only), at what speed, from what seed, on what shell, and whether an armoury (#342) or a nectary (#277) stands or nurses (#278) are hatched. */
import { isShellId, type ShellId } from '../src/engine/shells';

/** What `npm run measure` can begin with: a kind standing, or nurses hatched. */
export type Standing = 'armoury' | 'nectary' | 'nurse';

/** What a run checks: the glance (`--record`, #233) or the layout (`--layout`, #299). */
export type Mode = 'record' | 'layout';

export type Args =
  | { readonly ok: true; readonly mode: Mode; readonly minutes: number; readonly speed: number; readonly seed: number; readonly shell: ShellId; readonly standing: Standing | null }
  | { readonly ok: false; readonly error: string };

export const USAGE = 'usage: npm run measure -- --record [--minutes 10] [--speed 30] [--seed 5] [--shell lilith] [--armoury | --nectary | --nurse]\n       npm run measure -- --layout [--speed 30] [--seed 5] [--shell lilith] [--armoury | --nectary | --nurse]';

/** A number above zero, or null. */
const positive = (text: string): number | null => (/^\d+(\.\d+)?$/.test(text) && Number(text) > 0 ? Number(text) : null);
/** A whole number from 0 to 2³² − 1, or null. */
const seedOf = (text: string): number | null => (/^\d+$/.test(text) && Number(text) < 2 ** 32 ? Number(text) : null);

/** Reads `argv` (the arguments after `--`). Every refusal ends with the usage. */
export function parseArgs(argv: readonly string[]): Args {
  const fail = (why: string): Args => ({ ok: false, error: `${why}\n${USAGE}` });
  let mode: Mode | null = null;
  let [minutes, speed, seed] = [10, 30, 5];
  let shell: ShellId = 'lilith';
  let standing: Standing | null = null;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i]!;
    if (flag === '--record' || flag === '--layout') {
      if (mode) return fail(`${flag} after --${mode}: give one mode`);
      mode = flag.slice(2) as Mode;
      continue;
    }
    if (flag === '--armoury' || flag === '--nectary' || flag === '--nurse') {
      standing = flag.slice(2) as Standing;
      continue;
    }
    const value = argv[++i];
    if (value === undefined) return fail(`${flag} needs a value`);
    if (flag === '--minutes' || flag === '--speed') {
      const n = positive(value);
      if (n === null) return fail(`bad ${flag.slice(2)} "${value}": write a number above 0, e.g. 10`);
      if (flag === '--minutes') minutes = n;
      else speed = n;
    } else if (flag === '--seed') {
      const n = seedOf(value);
      if (n === null) return fail(`bad seed "${value}": write a whole number from 0, e.g. 5`);
      seed = n;
    } else if (flag === '--shell') {
      if (!isShellId(value)) return fail(`bad shell "${value}": write a shell's id, e.g. ghagsheblah`);
      shell = value;
    } else return fail(`unknown argument ${flag}`);
  }
  if (!mode) return fail('no mode given');
  return { ok: true, mode, minutes, speed, seed, shell, standing };
}
