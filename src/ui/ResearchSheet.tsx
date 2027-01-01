/**
 * The Research screen (spec 09, Research; #716), a sheet on the reports'
 * scrim and card, opened from the Buildings (`Research.tsx`) and by key: all
 * that pollen gives, in one place. At its head what the scouts study now, how
 * far it has come and how long it has to go, and under it the queue, in
 * order, each with the way to study it first and to take it out. Then a
 * row a building: its pair, and the one that never runs out. Each is a
 * toggle: pressed it is queued, pressed again it is not. Set in tending alone,
 * and read at any time. Styled in research.css.
 */
import { useEffect, useRef } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { lastQueue, permits, queuedWith, researchReadout, TUNING, waitsFor, type Action, type BuildingKind, type GameState, type ResearchId, type ResearchItem, type ResearchReadout, type ResearchRow } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { About } from './About';
import { researchLine, researchName } from './abilityWords';
import { KindMark } from './buildArt';
import { Modal } from './Modal';
import { inSession } from './MarkRow';
import { PollenMark } from './pollenArt';
import { leftWords, shareOf } from './Research';
import { sender } from './send';
import { capitalise } from './words';

/** What the screen is open at: a building's row, its head, or closed. */
export type ResearchOpen = BuildingKind | 'head' | null;

export interface ResearchSheetProps {
  state: GameState;
  open: Signal<ResearchOpen>;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function ResearchSheet(props: ResearchSheetProps) {
  const r = props.open.value === null ? null : researchReadout(props.state);
  return r === null ? null : <Sheet {...props} r={r} />;
}

const Pollen = ({ of }: { of: number }) => (
  <span class="goods-amount">
    {fmt(D(of))}
    <PollenMark />
    <span class="visually-hidden"> pollen</span>
  </span>
);

function Sheet({ state: s, open, dispatch, now, r }: ResearchSheetProps & { r: ResearchReadout }) {
  const send = sender(s, dispatch, now);
  const { queue } = s.research;
  const set = (to: readonly ResearchId[]) => send({ type: 'setResearch', queue: to });
  const close = () => (open.value = null);
  const again = queue.length === 0 ? lastQueue(s) : [];
  const waits = waitsFor(s, 'setResearch') !== null;
  const list = useRef<HTMLUListElement>(null);
  const at = open.value;
  // Opened from a building, its row is there to read.
  useEffect(() => list.current?.querySelector(`[data-building="${at}"]`)?.scrollIntoView?.({ block: 'nearest' }), [at]);
  return (
    <Modal class="report-modal" card="report research-sheet" label="Research" kind="research" onDismiss={close} opensOn=".research-close">
      <div class="research-head">
        <h2>Research</h2>
        <Pollen of={r.pollen} />
      </div>
      <div class="research-now">
        {r.now === null ? (
          <p>{queue.length > 0 ? 'What you queued waits for its building’s level.' : waits ? 'Nothing was queued for this session.' : 'Choose what your scouts study. They work on it while you focus.'}</p>
        ) : (
          <>
            <p class="research-studied">
              <b>{researchName(r.now.id)}</b> <span>{leftWords(r)}</span>
            </p>
            <span class="research-bar" role="img" aria-label={`${shareOf(r.now)}% studied`}>
              <i style={{ width: `${shareOf(r.now)}%` }} />
            </span>
          </>
        )}
        <p class="research-scouts">
          {[r.students > 0 ? `${scouts(r.students)} studying` : null, r.fetching > 0 ? `${scouts(r.fetching)} fetching ${fmt(D(r.brings))} pollen an hour` : 'no pollen in reach'].filter((x) => x !== null).join(', ')}
        </p>
        {r.next.length > 0 && (
          <ol class="research-queue" aria-label="Next">
            {r.next.map((i) => (
              <li key={i.id}>
                {waits ? (
                  <span>{researchName(i.id)}</span>
                ) : (
                  <>
                    <button type="button" aria-label={`Study ${researchName(i.id)} first`} onClick={() => set([i.id, ...queue.filter((q) => q !== i.id)])}>
                      {researchName(i.id)}
                    </button>
                    <button type="button" class="out" aria-label={`Take ${researchName(i.id)} out of the queue`} onClick={() => set(queue.filter((q) => q !== i.id))}>
                      ×
                    </button>
                  </>
                )}
              </li>
            ))}
          </ol>
        )}
        {again.length > 0 && !waits && (
          <button type="button" class="research-again" onClick={() => set(again)}>
            Same as your last hive
          </button>
        )}
      </div>
      <ul class="research-rows" ref={list}>
        {r.rows.map((row) => (
          <Row key={row.kind} s={s} row={row} at={at === row.kind} set={set} />
        ))}
      </ul>
      {!inSession(s) && <About state={s} page="Pollen and research" />}
      <div class="report-actions">
        <button type="button" class="research-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}

const scouts = (n: number): string => `${fmt(D(Math.round(n)))} ${Math.round(n) === 1 ? 'scout' : 'scouts'}`;

function Row({ s, row, at, set }: { s: GameState; row: ResearchRow; at: boolean; set: (to: readonly ResearchId[]) => void }) {
  return (
    <li data-building={row.kind} data-at={at || undefined}>
      <h3>
        <KindMark kind={row.kind} /> {capitalise(row.kind)} <span class="level">{row.level}</span>
      </h3>
      <div class="research-pair">
        {row.pair.map((i) => (
          <Study key={i.id} s={s} row={row} i={i} set={set} />
        ))}
        <Study s={s} row={row} i={row.boost} times={row.boost.times} set={set} />
      </div>
    </li>
  );
}

/** What a research not yet open to the scouts waits for, or why it never will be; null for any other. */
function barred(row: ResearchRow, { id, stands }: ResearchItem): string | null {
  if (stands === 'shut') return 'The other was chosen';
  if (stands !== 'ahead') return null;
  return id === row.kind ? 'After an ability' : `At level ${row.waits}`;
}

/** One thing to study: what it is, what it does, and how it stands. */
function Study({ s, row, i, times, set }: { s: GameState; row: ResearchRow; i: ResearchItem; times?: number; set: (to: readonly ResearchId[]) => void }) {
  const { queue } = s.research;
  const to = i.place !== null ? queue.filter((q) => q !== i.id) : queuedWith(s, i.id);
  const more = times === undefined ? null : Math.round((TUNING.research.gives ** times - 1) * 100);
  const why = barred(row, i);
  const inner = (
    <>
      <b>{researchName(i.id)}</b>
      <span class="does">{researchLine(i.id)}</span>
      <span class="study-foot">
        {i.stands === 'done' ? (
          'Done'
        ) : (
          <>
            {i.stands === 'now' ? <span class="place">{`${shareOf(i)}%`}</span> : i.place !== null && <span class="place">{`No. ${i.place}`}</span>}
            {why !== null && <span>{why}</span>}
            {i.stands !== 'shut' && <Pollen of={i.price} />}
            {more !== null && more > 0 && <span class="so-far">{`+${more}% so far`}</span>}
          </>
        )}
      </span>
    </>
  );
  const data = { 'data-stands': i.stands, 'data-more': times === undefined ? undefined : true };
  return i.stands === 'done' || i.stands === 'shut' || inSession(s) ? (
    <div class="study" data-queued={i.place !== null || undefined} {...data}>
      {inner}
    </div>
  ) : (
    <button type="button" class="study" aria-pressed={i.place !== null} disabled={permits(s, { type: 'setResearch', queue: to }) !== true} onClick={() => set(to)} {...data}>
      {inner}
    </button>
  );
}
