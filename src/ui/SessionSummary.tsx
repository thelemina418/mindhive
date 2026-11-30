import { fmt, type Num } from '../engine/num';
import { PLANET_SYMBOL, type BreatherReport, type SessionConquest, type SessionReport } from '../engine/engine';
import { percent, wholeMinutes } from './format';
import { stoneMadeLine, stoneSegment } from './Stone';

/**
 * The end-of-session summary (spec 03): one line of what the session made, in
 * credited minutes only, then the breather it banked, if any. No paragraphs,
 * and no prompt: it is shown in tending beside the usual controls, and gives
 * way when the next focus session or breather begins. Then what it did for
 * conquest (spec 04): `· ☿ unsealed` for each sanctum it conquered,
 * otherwise `· Qliphah conquered` if it conquered, otherwise `· Conquest +N%`
 * while a target remains, and nothing with none of these. Then, in Rubedo,
 * the stages of the Stone it filled (#52): `· Stone +6%`. A later Stone it
 * made (`made`, the Stones made count) has its own line (#54).
 */
export function SessionSummary({ report, made = null }: { report: SessionReport; made?: number | null }) {
  return (
    <div class="summary">
      <p>{`+${fmt(report.honey)} honey · ${PLANET_SYMBOL[report.planet]} +${wholeMinutes(report.credited)} min${conquestSegment(report.conquest)}${stoneSegment(report.stone)}`}</p>
      <StoneMade made={made} />
      {report.breather !== null && <p>{`Breather banked · ${wholeMinutes(report.breather)} min`}</p>}
      <Swarmed jelly={report.swarmed} />
    </div>
  );
}

/** The summary's conquest segment, its share floored like the Conquest bar so it never shows more than was gained. */
function conquestSegment(conquest: SessionConquest | null): string {
  if (!conquest) return '';
  if (conquest.unsealed.length > 0) return conquest.unsealed.map((p) => ` · ${PLANET_SYMBOL[p]} unsealed`).join('');
  if (conquest.conquered.length > 0) return ' · Qliphah conquered';
  return ` · Conquest +${percent(conquest.gained)}`;
}

/** A finished breather's result (spec 03): what it made, the Tide it released and the Stone it filled (#52), in one line, shown in tending like the summary. */
export function BreatherSummary({ result, made = null }: { result: BreatherReport; made?: number | null }) {
  return (
    <div class="summary">
      <p>{`Breather complete · +${fmt(result.honey)} honey · Tide released ${fmt(result.released)}${stoneSegment(result.stone)}`}</p>
      <StoneMade made={made} />
      <Swarmed jelly={result.swarmed} />
    </div>
  );
}

/** The summary's line for a later Stone made (#54): `The Stone is made · <n>`. */
function StoneMade({ made }: { made: number | null }) {
  const line = stoneMadeLine(made);
  return line ? <p>{line}</p> : null;
}

/** The summary's swarm line, when auto-swarm swarmed as the session or breather ended (#55): `Swarmed · +<jelly> royal jelly`. */
function Swarmed({ jelly }: { jelly: Num | undefined }) {
  return jelly ? <p>{`Swarmed · +${fmt(jelly)} royal jelly`}</p> : null;
}
