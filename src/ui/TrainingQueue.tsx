/**
 * The training queue (spec 09, The training queue; #521), one line under the
 * bar of all the castes: the next bees to train, first at the left, each a
 * block in its caste's fill with its planet's symbol, those of one caste in
 * a row together as one block with their number. At the right, in tending,
 * a button for each caste whose building is raised adds one at the end; pressing a block takes one out of
 * it. As bees are trained the line plays itself out, in a session too, and
 * empty it says who is trained then. A block whose building has no room is
 * drawn hollow: it is passed over, and waits.
 */
import { mayTrain, permits, workingNow, type BuildingKind, type GameState, type Intent, type TrainedCaste } from '../engine/engine';
import { KindMark } from './buildArt';
import { MIX } from './MixBar';
import { inSession } from './MarkRow';

/** One of each caste, as a button names it. */
const ONE: Readonly<Record<TrainedCaste, string>> = { nurses: 'nurse', builders: 'builder', soldiers: 'soldier', chandlers: 'chandler', melissae: 'melissa' };

/** Bees of one caste in a row in the queue: how many, where the last of them stands, and whether the first may be trained now. */
export interface Run {
  readonly caste: TrainedCaste;
  readonly n: number;
  readonly last: number;
  readonly may: boolean;
}

/** The queue as it is drawn: a run for each caste in a row. Those with room and those without are runs apart. */
export function runsOf(queue: readonly TrainedCaste[], may: readonly boolean[]): readonly Run[] {
  const runs: Run[] = [];
  queue.forEach((caste, i) => {
    const run = runs.at(-1);
    if (run?.caste === caste && run.may === may[i]) runs[runs.length - 1] = { ...run, n: run.n + 1, last: i };
    else runs.push({ caste, n: 1, last: i, may: may[i]! });
  });
  return runs;
}

/** The most blocks the line shows beside its buttons, and without them; the bees past them are counted. */
const SHOWN = { tending: 4, session: 8 } as const;

const words = ({ caste, n, may }: Run): string => `${n} ${n === 1 ? ONE[caste] : caste}${may ? '' : ', no room yet'}`;

export function TrainingQueue({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const { queue } = s.orders;
  const runs = runsOf(queue, mayTrain({ trained: s.hive.trained, queue }, workingNow(s)));
  const running = inSession(s);
  const shown = runs.slice(0, SHOWN[running ? 'session' : 'tending']);
  const past = queue.length - shown.reduce((n, r) => n + r.n, 0);
  const kindOf = (caste: TrainedCaste): BuildingKind => MIX.find((m) => m.caste === caste)!.kind;
  const trains = MIX.filter((m) => m.caste !== 'workers' && s.buildings[m.kind].level > 0);
  return (
    <div class="training-queue" role="group" aria-label={`Training queue · ${runs.map(words).join(', then ') || 'empty, so every caste with room'}`}>
      <span class="runs">
        {queue.length === 0 && trains.length > 0 && <span class="none">Trains any with room</span>}
        {shown.map((r, i) => {
          const face = (
            <>
              <KindMark kind={kindOf(r.caste)} />
              {r.n > 1 && <b>{r.n}</b>}
            </>
          );
          const waits = r.may ? undefined : '';
          return running ? (
            <span key={i} class="run" data-caste={r.caste} data-waits={waits} aria-hidden="true">
              {face}
            </span>
          ) : (
            <button
              key={i}
              type="button"
              class="run"
              data-caste={r.caste}
              data-waits={waits}
              aria-label={`Take a ${ONE[r.caste]} out of the training queue · ${words(r)}`}
              onClick={() => send({ type: 'setQueue', queue: queue.filter((_, at) => at !== r.last) })}
            >
              {face}
            </button>
          );
        })}
        {past > 0 && <span class="past">+{past}</span>}
      </span>
      {!running && trains.length > 0 && (
        <span class="adds">
          <span class="plus" aria-hidden="true">
            +
          </span>
          {trains.map(({ caste, kind }) => {
            const add: Intent = { type: 'setQueue', queue: [...queue, caste as TrainedCaste] };
            return (
              <button key={caste} type="button" class="add" data-caste={caste} aria-label={`Add a ${ONE[caste as TrainedCaste]} to the training queue`} disabled={permits(s, add) !== true} onClick={() => send(add)}>
                <KindMark kind={kind} />
              </button>
            );
          })}
        </span>
      )}
    </div>
  );
}
