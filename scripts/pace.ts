// Pace runner (spec 01): a headless scripted player that prints a milestone
// timeline in credited hours against progression-map.md targets, then the
// report's checks (#55). The plain player is binding; searching is the guard.
// Usage: npm run pace [-- --hours N (default 270)] [--seed N] [--player plain|searching] [--tithe light|even|heavy (default light)]
import { parseHours, parsePlayer, parseSeed, parseTithe } from '../src/pace/args';
import { paceFlags } from '../src/pace/checks';
import { formatReport } from '../src/pace/format';
import { MILESTONES, PLAYER_CHECKS, PLAYERS } from '../src/pace/registry';
import { runPace } from '../src/pace/run';

const argv = process.argv.slice(2);
const player = parsePlayer(argv);
const report = runPace({ hours: parseHours(argv), seed: parseSeed(argv), tithe: parseTithe(argv), milestones: MILESTONES, player: PLAYERS[player] });
for (const line of formatReport(report, paceFlags(report, PLAYER_CHECKS[player]))) console.log(line);
