/**
 * The Queen (spec 09, What lasts; ADR 0028; #584). One small place on the
 * Tree: the portrait, every power as it stands now, each by its
 * building's sign, and the royal jelly given for them in all, with the one
 * control that opens the sheet. The sheet is where the powers are bought: a
 * row each, its building, what it multiplies now and next, what the hive
 * makes with each, and its price. It stays open as they are bought. Under them, the second hive's slot (`SlotRow`; #605). The
 * control is a way in and no purchase (#586): no price on it and no honey,
 * only how many powers may be raised. In a session both are read, and
 * `permits` refuses every price.
 */
import { useState } from 'preact/hooks';
import { jellyGiven, permits, queenReadout, type GameState, type Intent, type PowerReadout } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { KindMark } from './buildArt';
import { figures } from './figures';
import { JellyAmount, JellyMark } from './goodsArt';
import { Modal } from './Modal';
import { QueenPortrait } from './queenArt';
import { SlotRow } from './SecondHive';
import { capitalise } from './words';

/** What the next level does to the hive now: `honey 1.6/s → 4.8`, or that no bee of it is at work, or no building raised for it. */
function powerNow(r: PowerReadout): string {
  if (!r.raised) return `waits for the ${capitalise(r.kind)}`;
  if (r.after === 0) return 'none at work now';
  const [now, next] = figures(r.before, r.after);
  return `now ${now}/${r.unit} → ${next}`;
}

const buys = (r: PowerReadout): Intent => ({ type: 'buyPower', power: r.planet });

export interface QueenProps {
  state: GameState;
  send: (intent: Intent) => void;
  /** Turns Plan to the second hive, once its slot is bought. */
  onSecond?: (() => void) | undefined;
}

export function QueenPlace({ state: s, send, onSecond }: QueenProps) {
  const [open, setOpen] = useState(false);
  const powers = queenReadout(s);
  // Those the royal jelly held would raise, a session's wait aside.
  const within = powers.filter((r) => !Object.hasOwn(Object(permits(s, buys(r))), 'refused')).length;
  return (
    <section class="tree-group queen-place" aria-label="Queen">
      <div class="tree-head">
        <h2 class="label">Queen</h2>
        <span class="queen-jelly">
          <JellyAmount>{fmt(s.jelly)}</JellyAmount> to give · {fmt(D(jellyGiven(s.queen)))} given
        </span>
      </div>
      <div class="queen-row">
        <QueenPortrait id="queen-place" />
        <ul>
          {powers.map((r) => (
            <li key={r.planet} data-held={r.level > 0 || undefined}>
              <KindMark kind={r.kind} />
              <span>{r.word}</span> <b>×{fmt(D(r.gives))}</b>
            </li>
          ))}
        </ul>
        <button type="button" class="way-in" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <b>Queen powers</b> <span>{within === 0 ? 'none within reach' : `${within} can be raised`}</span>
        </button>
      </div>
      {open && <QueenSheet state={s} send={send} powers={powers} onSecond={onSecond} onClose={() => setOpen(false)} />}
    </section>
  );
}

function QueenSheet({ state: s, send, powers, onSecond, onClose }: QueenProps & { powers: readonly PowerReadout[]; onClose: () => void }) {
  return (
    <Modal class="report-modal" card="report queen-sheet" label="Queen powers" kind="queen" onDismiss={onClose} opensOn=".queen-close">
      <div class="queen-head">
        <QueenPortrait id="queen-sheet" />
        <div>
          <h2>Queen powers</h2>
          <p>Each multiplies what every bee of its building does, in this hive and all after it.</p>
          <p class="queen-jelly">
            <b>{fmt(s.jelly)}</b>
            <JellyMark />
            <span class="visually-hidden"> </span>royal jelly
          </p>
        </div>
      </div>
      <ul>
        {powers.map((r) => {
          const price = fmt(D(r.price));
          return (
            <li key={r.planet} class="tree-row power" data-held={r.level > 0 || undefined}>
              <span class="mark">
                <KindMark kind={r.kind} />
              </span>
              <span class="readout">
                <span class="name">{capitalise(r.kind)}</span>
                <span class="dot"> · </span>
                <span class="lever-word">{r.word}</span>{' '}
                <span class="value">
                  ×{fmt(D(r.gives))} <i>→ ×{fmt(D(r.next))}</i>
                </span>
                <span class="dot"> · </span>
                <span class="effect">{powerNow(r)}</span>
              </span>
              <button type="button" aria-label={`${capitalise(r.kind)}, next level, ${price} royal jelly`} disabled={permits(s, buys(r)) !== true} onClick={() => send(buys(r))}>
                <JellyAmount>{price}</JellyAmount>
              </button>
            </li>
          );
        })}
      </ul>
      <SlotRow
        state={s}
        send={send}
        onPlan={() => {
          onClose();
          onSecond?.();
        }}
      />
      <div class="report-actions">
        <button type="button" class="queen-close" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
