/**
 * The second hive (spec 09, The second hive; #602), in three places. At the
 * foot of Plan (`SecondPlace`), the slot: its price, then a way to begin a
 * hive in it, then the hive at rest there, always of one size; each opens the
 * sheet. The sheet (`SecondSheet`) says what a second hive is and buys the
 * slot, says what is about to begin and begins it, or sets the two hives
 * side by side, with the choice of when they change places in a session. On
 * the line over the map, in every view, one button changes them about
 * (`SwapButton`). `permits` answers for each.
 */
import { useSignal } from '@preact/signals';
import { bees, fallen, isBanished, leadsNext, permits, playing, secondTo, shellById, shellOf, slotPrice, swapped, toHeart, within, type Action, type GameState, type Intent, type SwapsAt } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { CellEmblem } from './CellEmblem';
import { span } from './format';
import { BeeMark, HoneyMark, JellyAmount } from './goodsArt';
import { Emblem, Portrait } from './heroArt';
import { HERO_NAMES } from './heroWords';
import { Modal } from './Modal';
import { sender } from './send';
import { lookOf } from './sigils';

interface SecondProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** The hive at rest, as it would stand playing; null with none. */
const other = (s: GameState): GameState | null => (s.second?.hive ? playing(s, s.second.hive) : null);

const SWAP: Intent = { type: 'swap' };

/** Two arrows about each other. */
const SwapMark = () => (
  <svg class="swap-mark" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 5.5H13M9.8 2.3L13 5.5L9.8 8.7M14 10.5H3M6.2 7.3L3 10.5L6.2 13.7" />
  </svg>
);

/** Changes the hives about at once: it costs nothing, and the same press undoes it. */
export function SwapButton({ state: s, dispatch, now }: SecondProps) {
  const rests = other(s);
  if (rests === null) return null;
  const shell = shellOf(rests);
  const look = lookOf(shell);
  return (
    <button type="button" class="swap" aria-label={`Swap to the hive at ${within(shell)}`} style={{ '--shell': look.hue }} disabled={permits(s, SWAP) !== true} onClick={() => sender(s, dispatch, now)(SWAP)}>
      <SwapMark />
      <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
      <span class="to">{shell.name}</span>
    </button>
  );
}

export function SecondPlace({ state: s, dispatch, now, onSwarmed }: SecondProps & { onSwarmed?: (() => void) | undefined }) {
  const open = useSignal(false);
  const rests = other(s);
  const shell = rests === null ? null : shellOf(rests);
  const look = shell === null ? null : lookOf(shell);
  return (
    <>
      <button type="button" class="second-place" data-held={rests !== null || undefined} aria-haspopup="dialog" style={look === null ? undefined : { '--shell': look.hue }} onClick={() => (open.value = true)}>
        {rests !== null && shell !== null && look !== null ? (
          <>
            <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
            <b>{shell.name}</b> <span class="word">{fallen(rests) ? 'banished' : 'at rest'}</span>
          </>
        ) : (
          <>
            <b>Second hive</b> <span class="word">{s.second === null ? <JellyAmount>{slotPrice()}</JellyAmount> : 'begin one'}</span>
          </>
        )}
      </button>
      {open.value && <SecondSheet state={s} dispatch={dispatch} now={now} onClose={() => (open.value = false)} onBegun={onSwarmed} />}
    </>
  );
}

function SecondSheet({ state: s, dispatch, now, onClose, onBegun }: SecondProps & { onClose: () => void; onBegun?: (() => void) | undefined }) {
  const send = sender(s, dispatch, now);
  const title = s.second === null ? 'A second hive' : s.second.hive === null ? `Begin a hive at ${within(shellById(secondTo(s)))}` : 'Two hives';
  /** The sheet's one action, beside `Close`. */
  const act = (intent: Intent, word: preact.ComponentChildren, then: () => void = onClose) => (
    <div class="report-actions">
      <button type="button" class="second-close" onClick={onClose}>
        Close
      </button>
      <button
        type="button"
        class="second-act"
        disabled={permits(s, intent) !== true}
        onClick={() => {
          send(intent);
          then();
        }}
      >
        {word}
      </button>
    </div>
  );
  return (
    <Modal class="report-modal" card="report second-sheet" label={title} kind={title} onDismiss={onClose} opensOn=".second-close">
      {s.second === null ? (
        <>
          <h2>{title}</h2>
          <p>Keep two hives, and play one at a time. The other waits just as it was left: it makes nothing, and nothing strikes it.</p>
          <p>Once a heart falls in a session, the other hive takes over, so the rest of the session is not lost. In tending the two swap freely.</p>
          <p class="second-soft">Each has its own shell, Hero, honey and buildings, and no two share a shell or a Hero. Royal jelly, Queen powers, renown and sphere powers serve both.</p>
          {/* It stays open, on what the slot is for. */}
          {act({ type: 'buySlot' }, <>Buy the slot · <JellyAmount>{slotPrice()}</JellyAmount></>, () => {})}
        </>
      ) : s.second.hive === null ? (
        <>
          <Beginning state={s} title={title} />
          {act({ type: 'beginSecond' }, 'Begin', () => {
            onClose();
            onBegun?.();
          })}
        </>
      ) : (
        <>
          <h2>{title}</h2>
          <div class="second-pair">
            <Stands state={s} word="Playing" />
            <Stands state={swapped(s)} word="At rest" />
          </div>
          <When at={s.second.swapsAt} send={send} />
          {act(SWAP, 'Swap')}
        </>
      )}
    </Modal>
  );
}

/** What is about to begin: the shell and the Hero planned, and what becomes of the hive that plays now. */
function Beginning({ state: s, title }: { state: GameState; title: string }) {
  const look = lookOf(shellById(secondTo(s)));
  const next = leadsNext(s);
  const hero = next === null || next.id === s.hero?.id ? null : next.id;
  return (
    <>
      <div class="swarm-pair" style={{ '--shell': look.hue }}>
        {hero === null ? <CellEmblem mark={{ side: 'hive', hero }} /> : <Portrait hero={hero} id="second" />}
        <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
      </div>
      <h2>{title}</h2>
      <p>{hero !== null ? `The ${HERO_NAMES[hero]} leads it, as planned.` : 'It has no Hero yet. One can be chosen once it has begun, before its first session.'}</p>
      <p class="second-soft">
        {`The hive at ${within(shellOf(s))} waits as it stands${s.hero === null ? '' : `, the ${HERO_NAMES[s.hero.id]} with it`}. The shell, the Hero and the vows are those chosen on Plan.`}
      </p>
    </>
  );
}

/** One of the two hives as it stands. */
function Stands({ state: s, word }: { state: GameState; word: string }) {
  const shell = shellOf(s);
  const look = lookOf(shell);
  const cells = Object.values(s.map.cells);
  const held = cells.filter((c) => c.side === 'hive').length;
  const far = toHeart(s);
  return (
    <section aria-label={`${word}: ${shell.name}`} style={{ '--shell': look.hue }}>
      <h3>{word}</h3>
      <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
      <p class="second-name">{shell.name}</p>
      <p>{fallen(s) ? isBanished(shell) : `${far} ${far === 1 ? 'cell' : 'cells'} from its heart`}</p>
      <p>{`${held} of ${cells.length} cells`}</p>
      <p>
        <span class="goods-amount">
          {fmt(s.honey)}
          <HoneyMark />
        </span>{' '}
        <span class="goods-amount">
          {fmt(D(bees(s).total))}
          <BeeMark />
        </span>
        <span class="visually-hidden"> honey and bees</span>
      </p>
      <p class="second-led">
        {s.hero === null ? (
          'No Hero'
        ) : (
          <>
            <Emblem hero={s.hero.id} /> {HERO_NAMES[s.hero.id]}
          </>
        )}
      </p>
      <p class="second-soft">{`played ${span(s.hive.played)}`}</p>
    </section>
  );
}

const WHEN: readonly (readonly [SwapsAt, string])[] = [
  ['fall', 'when the heart falls'],
  ['last', 'once every cell is taken'],
];

/** When the other hive takes over in a session. */
function When({ at, send }: { at: SwapsAt; send: (intent: Intent) => void }) {
  return (
    <div class="second-when">
      <p id="second-when">In a session, swap</p>
      <span class="choice" role="group" aria-labelledby="second-when">
        {WHEN.map(([swapsAt, words]) => (
          <button key={swapsAt} type="button" aria-pressed={at === swapsAt} onClick={() => at !== swapsAt && send({ type: 'setSwapsAt', swapsAt })}>
            {words}
          </button>
        ))}
      </span>
    </div>
  );
}
