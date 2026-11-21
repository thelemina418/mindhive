// Pace runner (spec 01): a headless scripted "reasonable player" that prints a
// milestone timeline in credited hours against progression-map.md targets.
// Usage: npm run pace [-- --hours N]
import { parseHours } from '../src/pace/args';
import { formatReport } from '../src/pace/format';
import { MILESTONES, STRATEGIES } from '../src/pace/registry';
import { runPace } from '../src/pace/run';

const report = runPace({ hours: parseHours(process.argv.slice(2)), milestones: MILESTONES, strategies: STRATEGIES });
for (const line of formatReport(report)) console.log(line);
