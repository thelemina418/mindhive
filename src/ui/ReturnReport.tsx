import { Fragment } from 'preact';
import { fallReplay, permits, reportRun, returnReport, sessionReplay, shellById, shellOf, type Action, type GameState, type ReportLine, type ResearchId } from '../engine/engine';
import { researchName } from './abilityWords';
import { wholeMinutes } from './format';
import { BeeMark, HoneyMark, JellyMark, RenownMark } from './goodsArt';
import { PollenMark } from './pollenArt';
import { Modal } from './Modal';
import { useMemo } from 'preact/hooks';
import { ReportRun } from './ReportRun';
import { lookOf } from './sigils';

/** The lines whose value is an amount of what is drawn, and its mark after it (#589). */
const COUNTED: Partial<Record<ReportLine['kind'], preact.JSX.Element>> = { honey: <HoneyMark />, bounty: <JellyMark />, completion: <JellyMark />, bees: <BeeMark />, pollen: <PollenMark /> };

/** What was researched, each by its name once, with how many times where that is more: `Spearhead · Sharper stings ×3`. */
const researched = (ids: readonly ResearchId[]) =>
  [...new Set(ids)].map((id) => ((n) => `${researchName(id)}${n > 1 ? ` ×${n}` : ''}`)(ids.filter((x) => x === id).length)).join(' · ');

/** Seconds in words, a minute at the least. */
const minutes = (seconds: number) => ((m) => `${m} ${m === 1 ? 'minute' : 'minutes'}`)(Math.max(1, wholeMinutes(seconds)));

export interface ReportsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The end of a session (spec 03; #324): a modal over the whole screen, the
 * card centred on a dimming scrim. First the honesty report while away time
 * is held, `Were you still focusing?`, which says what each answer does and only
 * an answer closes (#697); then the return report, `returnReport(state)` drawn line by line as
 * readouts (`name · number · effect`), set as the panel sets a row: the name
 * at the left, the numbers at the right (#370), and under its header the
 * session's own line, run to its end (`ReportRun`; #512). `Tend`, Esc or a click on the
 * scrim dismisses it. A report whose session saw the shell fall leads with
 * the fall (#400). Where the other hive took over in it, the first's half
 * comes first and the other's under `Samael · took over 30 min ago`
 * (spec 09, The second hive). A breather banked is read in its line and taken from the strip:
 * the report no longer offers it, as that would skip the tending the report
 * opens onto (#400, replacing #386's offer). The same modal on every view. Focus moves into the card as
 * each opens and goes back where it was once both are closed. The map
 * beneath already shows the hive as it now stands. Nothing while neither is
 * owed.
 */
export function Reports({ state: s, dispatch, now }: ReportsProps) {
  const honesty = s.honesty !== null;
  const lines = honesty ? [] : returnReport(s);
  const run = honesty ? null : reportRun(s);
  // Worked out once a report, not once a frame of the clock over it.
  const [replay, hive] = useMemo(() => (honesty ? [null, null] : [sessionReplay(s), fallReplay(s)]), [honesty, s.report, s.map]);
  const kind = honesty ? 'honesty' : lines.length > 0 ? 'return' : null;
  if (kind === null) return null;
  const dismiss = () => {
    if (permits(s, { type: 'dismiss' }) === true) dispatch({ type: 'dismiss', at: now() });
  };
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  return (
    <Modal class="report-modal" card="report" data={{ 'data-report': kind }} kind={kind} label={honesty ? 'Were you still focusing?' : 'Return report'} onDismiss={honesty ? null : dismiss} opensOn=".report-actions button">
      {s.honesty ? (
        <div class="honesty">
          <h2>Were you still focusing?</h2>
          <p>{`The game was out of sight for ${minutes(s.honesty.seconds)}, so it can’t tell. If you were, that time counts as focus and the hive plays it.`}</p>
          {s.report?.kind === 'session' && wholeMinutes(s.report.credited) > 0 && <p>{`Your other ${minutes(s.report.credited)} of focus ${wholeMinutes(s.report.credited) === 1 ? 'counts' : 'count'} either way.`}</p>}
          <div class="report-actions">
            <button type="button" onClick={answer(true)}>
              Yes, count it
            </button>
            <button type="button" onClick={answer(false)}>
              No, leave it out
            </button>
          </div>
        </div>
      ) : (
        <>
          {lines.map((l, i) => (
            // Two hives give a report two halves, so a kind may appear twice: keyed by its place.
            <Fragment key={i}>
              <p class="report-line" data-kind={l.kind}>
                <span class="name">{l.name}</span>
                {l.research === undefined && (l.value !== null || l.detail !== null) && (
                  <>
                    <span class="sep"> · </span>
                    <span class="reading">
                      {l.value !== null && (
                        <span class="value goods-amount">
                          {l.value}
                          {l.hero === undefined ? COUNTED[l.kind] : <RenownMark hero={l.hero} />}
                        </span>
                      )}
                      {l.value !== null && l.detail !== null && ' · '}
                      {l.detail !== null && <span class="effect">{l.detail}</span>}
                    </span>
                  </>
                )}
                {l.research !== undefined && (
                  <>
                    <span class="sep"> · </span>
                    <span class="reading value">{researched(l.research)}</span>
                  </>
                )}
              </p>
              {l.kind === 'header' && run && <ReportRun run={run} hue={lookOf(shellOf(s)).hue} replay={replay} hive={hive} hiveHue={hive === null ? undefined : lookOf(shellById(hive.shell)).hue} />}
            </Fragment>
          ))}
          <div class="report-actions">
            <button type="button" disabled={permits(s, { type: 'dismiss' }) !== true} onClick={dismiss}>
              Tend
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
