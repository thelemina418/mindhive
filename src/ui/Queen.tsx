/**
 * The Queen (spec 09, What lasts; ADR 0028; #584). One small place on the
 * Tree: the portrait, every power as it stands now, each by its
 * building's sign, and the royal jelly given for them in all, with the one
 * control that opens the sheet. The sheet is where the powers are bought: a
 * row each, its building, what it multiplies now and next, what the hive
 * makes with each, and its price; and under them the old comb, which keeps a
 * second hive: all that royal jelly buys is here. It stays open as powers are bought. The
 * control is a way in and no purchase (#586): no price on it and no honey,
 * only how many things are within reach. In a session both are read, and
 * `permits` refuses every price.
 */
import type { Signal } from '@preact/signals';
import { jellyGiven, permits, queenReadout, queenWaits, shellById, storesReadout, type BuildingKind, type GameState, type Intent, type PowerReadout } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { KindMark } from './buildArt';
import { figures } from './figures';
import { HoneyMark, JellyAmount, JellyMark } from './goodsArt';
import { Modal } from './Modal';
import { QueenPortrait } from './queenArt';
import { OldComb } from './SecondHive';
import { capitalise, word } from './words';

/** What each power does, in the sheet: who is faster, and at what. */
const DOES: Readonly<Record<BuildingKind, string>> = {
  heart: 'workers make honey faster',
  nursery: 'bees hatch faster',
  lodge: 'builders raise cells faster',
  armoury: 'soldiers take ground faster',
  chandlery: 'chandlers lay wax faster',
  shrine: 'melissae wear veils down faster',
  'dance floor': 'scouts bring pollen home faster',
};

/** What the next level does to the hive now: `honey 1.6/s → 4.8`, or that no bee of it is at work, or no building raised for it. */
function powerNow(r: PowerReadout): string {
  if (!r.raised) return `waits for the ${capitalise(r.kind)}`;
  if (r.after === 0) return 'none at work now';
  const [now, next] = figures(r.before, r.after);
  return `now ${now}/${r.unit} → ${next}`;
}

const buys = (r: PowerReadout): Intent => ({ type: 'buyPower', power: r.planet });
const STORES: Intent = { type: 'buyPower', power: 'stores' };
const RESTORE: Intent = { type: 'buySlot' };

export interface QueenProps {
  state: GameState;
  send: (intent: Intent) => void;
}

/** `open`: whether the sheet is open; the page's, as its card opens it too. `plans`: the state as the hive planned has it, whose first honey is read. */
export function QueenPlace({ state: s, plans = s, send, open, onSecond }: QueenProps & { plans?: GameState; open: Signal<boolean>; onSecond?: (() => void) | undefined }) {
  const powers = queenReadout(s);
  // What the royal jelly held would pay for, a session's wait aside.
  const within = [...powers.map(buys), STORES, RESTORE].filter((to) => !Object.hasOwn(Object(permits(s, to)), 'refused')).length;
  const restore = () => {
    send(RESTORE);
    open.value = false;
    // Turned to the hive that is to fill it.
    onSecond?.();
  };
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
          <li data-held={s.queen.stores > 0 || undefined}>
            <HoneyMark />
            <span>starting honey</span> <b>×{fmt(D(storesReadout(s).gives))}</b>
          </li>
        </ul>
        <button type="button" class="way-in" aria-haspopup="dialog" onClick={() => (open.value = true)}>
          <b>Queen powers</b> <span>{within === 0 ? 'none within reach' : `${within} within reach`}</span>
        </button>
      </div>
      {open.value && <QueenSheet state={s} plans={plans} send={send} powers={powers} onRestore={restore} onClose={() => (open.value = false)} />}
    </section>
  );
}

function QueenSheet({ state: s, plans, send, powers, onRestore, onClose }: QueenProps & { plans: GameState; powers: readonly PowerReadout[]; onRestore: () => void; onClose: () => void }) {
  const waits = queenWaits(s);
  return (
    <Modal class="report-modal" card="report queen-sheet" label="Queen powers" kind="queen" onDismiss={onClose} opensOn=".queen-close">
      <div class="queen-head">
        <QueenPortrait id="queen-sheet" />
        <div>
          <h2>Queen powers</h2>
          <p>
            Most make a building’s bees better at their work, in this hive and all after it.{waits > 0 && ` You have enough for ${word(waits)}, and the Armoury’s takes ground the soonest.`}
          </p>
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
                <span class="lever-word">{DOES[r.kind]}</span>{' '}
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
        <StoresRow state={s} plans={plans} send={send} />
      </ul>
      <OldComb state={s} onRestore={onRestore} />
      <div class="report-actions">
        <button type="button" class="queen-close" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** The power over what a new hive begins with: no building's, and felt at the next swarm, so it names the next hollow and the honey there. */
function StoresRow({ state: s, plans, send }: QueenProps & { plans: GameState }) {
  const r = storesReadout(plans);
  const price = fmt(D(r.price));
  return (
    <li class="tree-row power" data-held={r.level > 0 || undefined}>
      <span class="mark">
        <HoneyMark />
      </span>
      <span class="readout">
        <span class="name">Starting honey</span>
        <span class="dot"> · </span>
        <span class="lever-word">each new hive begins with more</span>{' '}
        <span class="value">
          ×{fmt(D(r.gives))} <i>→ ×{fmt(D(r.next))}</i>
        </span>
        <span class="dot"> · </span>
        <span class="effect">
          {shellById(r.shell).name}: {fmt(D(r.before))} → {fmt(D(r.after))}
        </span>
      </span>
      <button type="button" aria-label={`Starting honey, next level, ${price} royal jelly`} disabled={permits(s, STORES) !== true} onClick={() => send(STORES)}>
        <JellyAmount>{price}</JellyAmount>
      </button>
    </li>
  );
}
