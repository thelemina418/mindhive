/**
 * The Honey group (spec 09, Honey; The panel; #477), second in the tending
 * panel, between the bees and what honey raises:
 *
 *   The bar       the honey a second, whole: what is kept, what goes to wax,
 *                 and out to its end what the ground held would make with
 *                 every place on it taken. Past that, where workers crowd the
 *                 ground, a tick stands at the places' part. The numbers are
 *                 on one line under it, kept below 0 where wax takes honey
 *                 saved too, and beside the caption how many workers the
 *                 ground still has room for (pointed at, it rings the cells
 *                 with room), or how many crowd it.
 *   The deposits  one row a yield the shell's ground has, so no row comes or goes
 *                 while a shell stands, in a building's own row (#500): the
 *                 level of the comb that gains most next, and what it gains
 *                 with every place taken; how many are held, which opens every
 *                 deposit of the yield, each a row like it; and the button
 *                 that raises that comb, with what it gains at once and the
 *                 workers it asks.
 *
 * What it says comes from `honeyReadout` and `depositReadout`, so a comb's
 * gain is what the next second makes. While a session runs the controls are
 * gone and their room kept (ADR 0025), and a list left open stays open.
 */
import { useSignal } from '@preact/signals';
import { depositReadout, depthOf, HEART, honeyReadout, shellOf, showsWalls, type Action, type DepositReadout, type GameState, type Intent, type Yield, type YieldReadout } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { CasteMark } from './CasteMark';
import { figure, signed } from './figures';
import { hex, Corners } from './mapArt';
import { inSession } from './MarkRow';
import { useRows } from './PanelRows';
import { Chevron, Upgrade } from './Upgrade';
import { Rising } from './Rising';
import { sender } from './send';

export interface HoneyGroupProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

const count = (n: number): string => fmt(D(Math.round(n)));

/** The yields above ×1 on the shell's ground, the highest first: the rows the group keeps while it stands. */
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

/** The caption with the room left or the workers crowding beside it, the bar, and its numbers. */
function Whole({ state: s }: { state: GameState }) {
  const ring = useRows();
  const h = honeyReadout(s);
  const end = Math.max(h.made, h.wax, h.ground, 1e-9);
  const pc = (n: number): string => `${((100 * n) / end).toFixed(2)}%`;
  const wax = showsWalls(s);
  const kept = h.kept < 0 ? signed(h.kept) : figure(h.kept);
  const tending = !inSession(s);
  const places = h.crowd > 0 ? `${count(h.crowd)} crowding` : h.short > 0 ? `room for ${count(h.short)} ${h.short === 1 ? 'worker' : 'workers'}` : 'ground full';
  const reads = [`Honey · ${figure(h.made)}/s`, `kept ${kept}/s`, ...(wax ? [`to wax ${figure(h.wax)}/s`] : []), `with the ground full ${figure(h.ground)}/s`, places].join(' · ');
  return (
    <>
      <div class="group-head">
        <h2 class="section-head">Honey</h2>
        <span class="honey-places" {...ring('room')}>
          {places}
        </span>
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
          ground full <Rising of={h.ground} live={tending}>{figure(h.ground)}</Rising>/s
        </span>
      </p>
    </>
  );
}

/** One yield's row: how many are held, what its best comb would gain, and every deposit of it once opened. */
function Deposits({ s, of: y, row, send }: { s: GameState; of: Yield; row: YieldReadout | null; send: (intent: Intent) => void }) {
  const ring = useRows();
  const open = useSignal(false);
  const held = row?.deposits.length ?? 0;
  const many = held > 1;
  const each = (
    <>
      <span class="count">
        <b>{count(held)}</b>
        <span class="of"> held</span>
      </span>
      {many && (
        <span class="of-caste" aria-hidden={inSession(s) || undefined}>
          <Chevron />
          each
        </span>
      )}
    </>
  );
  return (
    <li class="lever deposit-row" data-yield={y} {...ring(`deposits:${y}`)}>
      <div class="lever-row">
        <DepositMark of={y} />
        <span class="title">
          <span class="name">Deposits ×{y}</span>
          <span class="visually-hidden"> · </span>
          {row === null ? <span class="held">none held</span> : <CombLevel d={row.best} />}
        </span>
        <span class="makes">{row !== null && <Full d={row.best} />}</span>
        {many && !inSession(s) ? (
          <button type="button" class="staff each" aria-expanded={open.value} aria-label={`${count(held)} held · each of the ×${y} deposits`} onClick={() => (open.value = !open.value)}>
            {each}
          </button>
        ) : (
          held > 0 && <span class="staff each">{each}</span>
        )}
        {row !== null && <Raise s={s} d={row.best} send={send} />}
      </div>
      {many && open.value && (
        <ul class="each-deposit" aria-label={`Each of the ×${y} deposits`}>
          {row!.deposits.map((d) => (
            <li key={d.key} class="lever" {...ring(`deposit:${d.key}`)}>
              <div class="lever-row">
                <span class="mark" />
                <span class="title">
                  <span class="name">Depth {depthOf(shellOf(s), d.key)}</span>
                  <CombLevel d={d} />
                </span>
                <span class="makes">
                  <Full d={d} />
                </span>
                <Raise s={s} d={d} send={send} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** A deposit as the map draws one of the hive's: its cell, the corners its yield fills. */
const DepositMark = ({ of: y }: { of: Yield }) => (
  <span class="mark">
    <svg class="deposit-mark" viewBox="-9.2 -10.4 18.4 20.8" aria-hidden="true">
      <polygon class="cell" points={hex(1)} />
      <Corners yield={y} />
    </svg>
  </span>
);

const CombLevel = ({ d }: { d: DepositReadout }) => <span class="held">comb {count(d.comb)}</span>;

/** What a comb's next level gains a second with every place on the ground taken, beside what its button says it gains at once. */
const Full = ({ d }: { d: DepositReadout }) => <>ground full {signed(d.full)}/s</>;

/** The button that raises a comb: what it gains at once, its workers gone, and the workers it asks. */
function Raise({ s, d, send }: { s: GameState; d: DepositReadout; send: (intent: Intent) => void }) {
  return (
    <Upgrade
      s={s}
      gain={d.may ? `${signed(d.gain)}/s` : 'too few'}
      price={
        <>
          <CasteMark mark="worker" />
          {count(d.asks)}
        </>
      }
      paid="workers"
      loses={d.gain < 0}
      label={`Raise the comb at depth ${depthOf(shellOf(s), d.key)} a level, ${count(d.asks)} workers given up · ${d.may ? `honey ${signed(d.gain)}/s now, ${signed(d.full)}/s with the ground full` : 'too few workers'}`}
      intent={{ type: 'raiseComb', cell: d.key }}
      send={send}
    />
  );
}
