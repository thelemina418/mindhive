/** `npm run measure`'s command line (#233): the recording mode, how many minutes of play, at what speed, from what seed, on what shell, and whether a spur stands (#276). */
import { isShellId, type ShellId } from '../src/engine/shells';

export type Args =
  | { readonly ok: true; readonly mode: 'record'; readonly minutes: number; readonly speed: number; readonly seed: number; readonly shell: ShellId; readonly spur: boolean }
  | { readonly ok: false; readonly error: string };

export const USAGE = 'usage: npm run measure -- --record [--minutes 10] [--speed 30] [--seed 5] [--shell lilith] [--spur]';

/** A number above zero, or null. */
const positive = (text: string): number | null => (/^\d+(\.\d+)?$/.test(text) && Number(text) > 0 ? Number(text) : null);
/** A whole number from 0 to 2³² − 1, or null. */
const seedOf = (text: string): number | null => (/^\d+$/.test(text) && Number(text) < 2 ** 32 ? Number(text) : null);

/** Reads `argv` (the arguments after `--`). Every refusal ends with the usage. */
export function parseArgs(argv: readonly string[]): Args {
  const fail = (why: string): Args => ({ ok: false, error: `${why}\n${USAGE}` });
  let mode: 'record' | null = null;
  let [minutes, speed, seed] = [10, 30, 5];
  let shell: ShellId = 'lilith';
  let spur = false;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i]!;
    if (flag === '--record') {
      if (mode) return fail('--record given twice');
      mode = 'record';
      continue;
    }
    if (flag === '--spur') {
      spur = true;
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
  return { ok: true, mode, minutes, speed, seed, shell, spur };
}
