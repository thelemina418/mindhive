/**
 * The Honey group (spec 09, Honey; The panel; #477), second in the tending
 * panel, between the bees and what honey raises:
 *
 *   The bar       the honey a second, whole: what is kept, what goes to wax,
 *                 and out to its end what the ground held would make with
 *                 every place on it taken. Past that, where workers crowd the
 *                 ground, a tick stands at the places' part. The numbers are
 *                 on one line under it, kept below 0 where wax takes honey
 *                 saved too, and the places free or the workers
 *                 crowding stand beside the caption. While they crowd, that
 *                 number is what the places make now, and reads so.
 *   The deposits  one row a yield her ground has, so no row comes or goes
 *                 while a shell stands: how many are held, and the comb that
 *                 gains most next, raised with the row's button for the
 *                 workers it asks. Small under it, that comb's level and what
 *                 it gains: at once, and with every place taken. `Each` opens
 *                 every deposit of the yield, each a row like it.
 *
 * What it says comes from `honeyReadout` and `depositReadout`, so a comb's
 * gain is what the next second makes. While a session runs the controls are
 * gone and their room kept (ADR 0025), and a list left open stays open.
 */
import { useSignal } from '@preact/signals';
import { depositReadout, depthOf, HEART, honeyReadout, permits, shellOf, showsWalls, type Action, type DepositReadout, type GameState, type Intent, type Yield, type YieldReadout } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { CasteMark } from './CasteMark';
import { figure, signed } from './figures';
import { Comb, fullOn } from './mapArt';
import { inSession, StandIn } from './MarkRow';
import { useRows } from './PanelRows';
import { Rising } from './Rising';
import { sender } from './send';

export interface HoneyGroupProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

const count = (n: number): string => fmt(D(Math.round(n)));

/** The yields above ×1 on the shell's ground, the highest first: the rows the group keeps while she stands. */
const yieldsOf = (s: GameState): Yield[] => ([8, 4] as const).filter((y) => Object.entries(s.map.cells).some(([key, c]) => key !== HEART && c.yield === y));

export function HoneyGroup({ state: s, dispatch, now }: HoneyGroupProps) {
  const send = sender(s, dispatch, now);
  const rows = depositReadout(s);
  return (
    <section class="group honey-group" aria-label="Honey">
      <Whole state={s} />
      <ul class="deposits">
        {yieldsOf(s).map((y) => (
          <Deposits key={y} s={s} of={y} row={rows.find((r) => r.yield === y) ?? null} send={send} />
        ))}
      </ul>
    </section>
  );
}

/** The caption with the places free or crowded beside it, the bar, and its numbers. */
function Whole({ state: s }: { state: GameState }) {
  const h = honeyReadout(s);
  const end = Math.max(h.made, h.wax, h.ground, 1e-9);
  const pc = (n: number): string => `${((100 * n) / end).toFixed(2)}%`;
  const wax = showsWalls(s);
  const kept = h.kept < 0 ? signed(h.kept) : figure(h.kept);
  const tending = !inSession(s);
  const places = h.crowd > 0 ? `${count(h.crowd)} crowding` : h.short > 0 ? `${count(h.short)} ${h.short === 1 ? 'place' : 'places'} free` : 'every place taken';
  const reads = [`Honey · ${figure(h.made)}/s`, `kept ${kept}/s`, ...(wax ? [`to wax ${figure(h.wax)}/s`] : []), `with every place taken ${figure(h.ground)}/s`, places].join(' · ');
  return (
    <>
      <div class="group-head">
        <h2 class="section-head">Honey</h2>
        <span class="honey-places">{places}</span>
      </div>
      <div class="honey-bar" role="img" aria-label={reads}>
        <i class="kept" style={{ width: pc(Math.max(0, h.kept)) }} />
        <i class="to-wax" style={{ width: pc(h.wax) }} />
        {h.made > h.ground && <i class="tick" style={{ left: pc(h.ground) }} />}
      </div>
      <p class="honey-line" aria-hidden="true">
        <span>
          kept <Rising of={h.kept} live={tending}>{kept}</Rising>/s
        </span>
        {wax && (
          <span>
            wax <b>{figure(h.wax)}</b>/s
          </span>
        )}
        <span class="ground">
          {h.crowd > 0 ? 'in places' : 'all places'} <Rising of={h.ground} live={tending}>{figure(h.ground)}</Rising>/s
        </span>
      </p>
    </>
  );
}

/** One yield's row: how many are held, and its best comb, with every deposit of it under `Each`. */
function Deposits({ s, of: y, row, send }: { s: GameState; of: Yield; row: YieldReadout | null; send: (intent: Intent) => void }) {
  const ring = useRows();
  const open = useSignal(false);
  const held = row?.deposits.length ?? 0;
  const many = held > 1;
  const name = `Deposits ×${y}`;
  return (
    <li class="lever deposit-row" data-yield={y} {...ring(`deposits:${y}`)}>
      <div class="lever-row">
        <DepositMark of={y} />
        <span class="name">{name}</span>
        <span class="visually-hidden"> · </span>
        <span class="held">{held === 0 ? 'none held' : `${count(held)} held`}</span>
        <span class="lever-queue">
          {many &&
            (inSession(s) ? (
              <StandIn class="each">Each</StandIn>
            ) : (
              <button type="button" class="each" aria-expanded={open.value} aria-label={`Each of the ×${y} deposits`} onClick={() => (open.value = !open.value)}>
                Each
              </button>
            ))}
        </span>
        {row !== null && <Raise s={s} d={row.best} send={send} />}
      </div>
      <p class="lever-gains">
        <span class="planet" />
        {row !== null && <Gains d={row.best} />}
      </p>
      {many && open.value && (
        <ul class="each-deposit" aria-label={`Each of the ×${y} deposits`}>
          {row!.deposits.map((d) => (
            <li key={d.key} class="lever" {...ring(`deposit:${d.key}`)}>
              <div class="lever-row">
                <span />
                <span class="name">depth {depthOf(shellOf(s), d.key)}</span>
                <span class="held">comb {d.comb}</span>
                <span />
                <Raise s={s} d={d} send={send} />
              </div>
              <p class="lever-gains">
                <Gains d={d} level={false} />
              </p>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** A deposit as the map draws one with a comb on it: its cells filled as its yield is. */
const DepositMark = ({ of: y }: { of: Yield }) => (
  <span class="mark">
    <svg class="kind-mark" viewBox="-3.7 -5.6 7.4 7.4" aria-hidden="true">
      <Comb level={0} full={fullOn(y)} ghost />
    </svg>
  </span>
);

/** The button that raises a comb, priced in the workers it asks; in a session the price alone. */
function Raise({ s, d, send }: { s: GameState; d: DepositReadout; send: (intent: Intent) => void }) {
  const raise: Intent = { type: 'raiseComb', cell: d.key };
  const price = (
    <>
      <CasteMark mark="worker" />
      {count(d.asks)}
    </>
  );
  if (inSession(s)) {
    return (
      <span class="lever-price">
        {price}
        <span class="visually-hidden"> workers the next comb level</span>
      </span>
    );
  }
  return (
    <button type="button" class="buy lever-price" aria-label={`Raise the comb at depth ${depthOf(shellOf(s), d.key)} a level, ${count(d.asks)} workers given up`} disabled={permits(s, raise) !== true} onClick={() => send(raise)}>
      {price}
    </button>
  );
}

/** What a comb's next level gains a second: at once, its workers gone, and with every place on the ground taken. */
function Gains({ d, level = true }: { d: DepositReadout; level?: boolean }) {
  return (
    <>
      <span class="makes">
        {level && `comb ${count(d.comb)} · `}
        {d.may ? (
          <>
            honey <b>{signed(d.gain)}</b>/s now
          </>
        ) : (
          'too few workers'
        )}
      </span>
      <span class="room">all places {signed(d.full)}</span>
    </>
  );
}
