// Pace runner (spec 01): a headless scripted "reasonable player" that prints a
// milestone timeline in credited hours against progression-map.md targets.
// Usage: npm run pace [-- --hours N] [--seed N]
import { parseHours, parseSeed } from '../src/pace/args';
import { formatReport } from '../src/pace/format';
import { MILESTONES, STRATEGIES } from '../src/pace/registry';
import { runPace } from '../src/pace/run';

const argv = process.argv.slice(2);
const report = runPace({ hours: parseHours(argv), seed: parseSeed(argv), milestones: MILESTONES, strategies: STRATEGIES });
for (const line of formatReport(report)) console.log(line);
