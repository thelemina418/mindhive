// Pace runner (spec 01): a headless scripted plain player that prints a
// milestone timeline in credited hours against progression-map.md's targets,
// then the flat-stretch check, judged per attempt.
// Usage: npm run pace [-- --hours N (default 10)]
import { formatReport } from '../src/pace/format';
import { runPace } from '../src/pace/run';

const argv = process.argv.slice(2);
const at = argv.indexOf('--hours');
const hours = at === -1 ? 10 : Number(argv[at + 1]);
if (!(hours > 0)) {
  console.error('--hours takes a positive number of credited hours');
  process.exit(1);
}
for (const line of formatReport(runPace(hours))) console.log(line);
