// Pace runner (spec 01, spec 02): a headless scripted plain player that prints
// a milestone timeline in credited time against progression-map.md's targets,
// then the chunk's checks.
// Usage: npm run pace [-- --hours N (default 330, the ladder's cap)] [--seed N (default 0)] [--minutes N (a session's length, default 50)]
// The run plays the ladder (spec 06) and ends at Shell 11's fall (spec 08), or at the hours asked.
// Each seed's imported start (spec 07) is run too, in 50-minute sessions, from the built-v30 fixture's planet time and deeds, to Choronzon's fall: reported, never judged.
// Re-deriving (ADR 0005, How to re-derive):
//   [--seeds 0,1,4,5,7,42]  runs each seed and prints one Markdown table, each target missed marked ✗
//   [--override <TUNING path>=<JSON>]...  patches TUNING in this run only (e.g. --override strike.margin=0)
import { applyOverrides, parseOverrides } from '../src/pace/overrides';

const argv = process.argv.slice(2);
// Before the engine loads, so nothing reads TUNING unpatched.
const overrides = parseOverrides(argv);
applyOverrides(overrides);

const { initialState } = await import('../src/engine/engine');
const { formatGrid, formatReport } = await import('../src/pace/format');
const { LADDER_HOURS, runPace } = await import('../src/pace/run');
const { FOCUS_MINUTES } = await import('../src/pace/cycle');
const { BUILT_FIXTURE, runImported } = await import('../src/pace/imported');
const { importBuilt } = await import('../src/save/built-import');
const { readFileSync } = await import('node:fs');
const built = importBuilt(JSON.parse(readFileSync(BUILT_FIXTURE, 'utf8')));

const value = (flag: string): string | undefined => {
  const at = argv.indexOf(flag);
  return at === -1 ? undefined : argv[at + 1];
};
const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};
const wholeSeed = (s: string): number => (/^\d+$/.test(s) ? Number(s) : fail(`a seed is a whole number, got "${s}"`));

const hours = Number(value('--hours') ?? LADDER_HOURS);
if (!(hours > 0)) fail('--hours takes a positive number of credited hours');
const minutes = Number(value('--minutes') ?? FOCUS_MINUTES);
if (!(minutes >= 10 && minutes <= 180)) fail('--minutes takes a session’s length, 10 to 180');
const seeds = value('--seeds');
if (seeds !== undefined) {
  const patched = overrides.map((o) => `${o.path}=${JSON.stringify(o.value)}`).join(' · ');
  console.log(`Pace grid · ${hours}h · ${minutes}-minute sessions · ${patched === '' ? 'TUNING as committed' : `overrides ${patched}`}`);
  console.log('');
  const rows = seeds.split(',').map((s) => {
    const seed = wholeSeed(s);
    return { seed, report: runPace(hours, initialState(seed), undefined, minutes), imported: runImported(hours, built, seed) };
  });
  for (const line of formatGrid(rows)) console.log(line);
} else {
  const seed = wholeSeed(value('--seed') ?? '0');
  for (const line of formatReport(runPace(hours, initialState(seed), undefined, minutes), seed, runImported(hours, built, seed))) console.log(line);
}
