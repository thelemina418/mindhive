/** `npm run measure`'s command line (#147): a fixture, one or more viewports, where to put screenshots, and a cell to select first. */

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export type Args =
  | { readonly ok: true; readonly state: string; readonly viewports: readonly Viewport[]; readonly screenshot: string | null; readonly select: string | null }
  | { readonly ok: false; readonly error: string };

export const USAGE = 'usage: npm run measure -- --state <fixture> --viewport WxH [--viewport WxH …] [--screenshot <dir>] [--select q,r]';

/** `WxH` in whole CSS pixels, both above zero, or null. */
function viewportOf(text: string): Viewport | null {
  const m = /^(\d+)x(\d+)$/.exec(text);
  if (!m) return null;
  const [width, height] = [Number(m[1]), Number(m[2])];
  return width > 0 && height > 0 ? { width, height } : null;
}

/** Reads `argv` (the arguments after `--`), against the fixture names `fixtures`. Every refusal lists the fixtures. */
export function parseArgs(argv: readonly string[], fixtures: readonly string[]): Args {
  const fail = (why: string): Args => ({ ok: false, error: `${why}\n${USAGE}\nfixtures: ${fixtures.join(', ')}` });
  let state: string | null = null;
  let screenshot: string | null = null;
  let select: string | null = null;
  const viewports: Viewport[] = [];
  for (let i = 0; i < argv.length; i += 2) {
    const [flag, value] = [argv[i]!, argv[i + 1]];
    if (value === undefined) return fail(`${flag} needs a value`);
    if (flag === '--state') state = value;
    else if (flag === '--screenshot') screenshot = value;
    else if (flag === '--select') {
      if (!/^-?\d+,-?\d+$/.test(value)) return fail(`bad cell "${value}": write it as q,r, e.g. 0,0 for the Heart`);
      select = value;
    } else if (flag === '--viewport') {
      const v = viewportOf(value);
      if (!v) return fail(`bad viewport "${value}": write it as WxH in whole pixels, e.g. 1280x800`);
      viewports.push(v);
    } else return fail(`unknown argument ${flag}`);
  }
  if (state === null) return fail('no --state given');
  if (!fixtures.includes(state)) return fail(`unknown fixture "${state}"`);
  if (!viewports.length) return fail('no --viewport given');
  return { ok: true, state, viewports, screenshot, select };
}
