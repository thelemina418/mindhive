// Pace runner (spec 01): a headless scripted player that prints a milestone
// timeline in credited hours against progression-map.md targets, then the
// report's checks (#55). The plain player is binding; searching is the guard,
// works one habit only (spec 14), and takes as its Hour the planet nearest its next level (spec 15).
// Usage: npm run pace [-- --hours N (default 270)] [--seed N] [--player plain|searching] [--tithe light|even|heavy (default light; plain plays Light only)]
import { parseHours, parseRun, parseSeed } from '../src/pace/args';
import { paceFlags } from '../src/pace/checks';
import { formatReport } from '../src/pace/format';
import { MILESTONES, PLAYER_CHECKS, PLAYER_HOUR, PLAYER_ROTATION, PLAYERS } from '../src/pace/registry';
import { runPace } from '../src/pace/run';

const argv = process.argv.slice(2);
const { player, tithe } = parseRun(argv);
const report = runPace({ hours: parseHours(argv), seed: parseSeed(argv), tithe, milestones: MILESTONES, player: PLAYERS[player], rotation: PLAYER_ROTATION[player], hour: PLAYER_HOUR[player] });
for (const line of formatReport(report, paceFlags(report, PLAYER_CHECKS[player]))) console.log(line);
