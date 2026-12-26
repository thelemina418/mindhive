/**
 * The Buildings group (spec 09, The panel; ADR 0033; #500), third in the
 * tending panel: one entry a building, in the levers' order, read from what
 * the hive has to what it can buy.
 *
 *   What it has    its planet's symbol, as the map draws it, its name and its
 *                  level (`12 + 3`, the levels raised and those its planet
 *                  gives); under them what its caste makes now, in all.
 *   Its caste      how many there are and of what room, and the caste's name.
 *                  Pressed, it opens the caste's settings under the row, one
 *                  caste's at a time: the number wanted (`All`, or a number
 *                  behind it), its place in the training queue, for the
 *                  builders their priority (which of the hive's cells they
 *                  raise first, three choices, the one set filled, as the
 *                  aim's are), and the next level in full. What is set and is not the default shows
 *                  on the row. The workers have nothing to set: they are
 *                  every bee not trained, against the ground's places.
 *   What it buys   the next level's button (`Upgrade`): what it gains, and
 *                  its price in honey. It is what the panel is for, so it is
 *                  the largest thing on the row and the one thing filled.
 *
 * The place in the queue is one line of steps, the arrow up from out of it to
 * first: up adds the caste at the queue's end, then moves it up; down moves
 * it down, and from last takes it out.
 *
 * What a row says comes from `leverReadout`, so the gain it promises is the
 * gain made. Every control asks `permits`. While a focus session
 * or a breather runs the controls are gone and their room kept (ADR 0025,
 * Focus keeps the panel; #386), and the numbers stay live. An entry names
 * itself to the pointing (`useRows`), so pointing at it rings its cell.
 */
import { DEFAULT_ORDERS, freeCell, groundPlaces, leverReadout, permits, priorityReadout, PRIORITIES, queuedAt, waitsFor, type Action, type BuildingKind, type Caste, type GameState, type Intent, type LeverReadout, type Priority, type TrainedCaste, type Want } from '../engine/engine';
import { useSignal } from '@preact/signals';
import { D, fmt, toNumber } from '../engine/num';
import { figure, figures, signed } from './figures';
import { HoneyMark, KindMark } from './buildArt';
import { CasteMark, type Mark } from './CasteMark';
import { Bar, inSession, MarkRow, share, StandIn, Steps, Tag } from './MarkRow';
import { Chevron, Upgrade } from './Upgrade';
import { useRows } from './PanelRows';
import { Rising } from './Rising';
import { sender } from './send';
import { capitalise, levelWords, turn } from './words';

export interface BuildingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

const CASTE_MARK: Readonly<Record<Caste, Mark>> = { workers: 'worker', nurses: 'nurse', builders: 'builder', soldiers: 'soldier', chandlers: 'chandler', melissae: 'melissa' };

export function Buildings({ state: s, dispatch, now }: BuildingsProps) {
  const send = sender(s, dispatch, now);
  // One caste's settings open at a time. The page's own, never saved.
  const open = useSignal<BuildingKind | null>(null);
  return (
    <section class="group buildings" aria-label="Buildings">
      <h2 class="section-head">Buildings</h2>
      <ul class="levers">
        {leverReadout(s).map((r) => (
          <Lever key={r.kind} s={s} r={r} send={send} open={open.value === r.kind} toggle={() => (open.value = open.value === r.kind ? null : r.kind)} />
        ))}
      </ul>
    </section>
  );
}

/** What a building's caste makes now, as its row reads it: `strike 5.4/s`; or why it makes nothing. */
export function nowLine({ makes, unit, now, next, staff, stopped, kind, idle }: LeverReadout): string {
  if (stopped) return 'she holds its cell';
  if (idle !== null) return idle === 'full' ? 'every wall stands' : 'no cell to wall yet';
  if (kind === 'armoury' && staff > 0 && next === 0) return 'her front holds';
  return `${makes} ${figure(now)}/${unit}`;
}

/** What the next level gains, on its button: what the caste makes more (`+1.65/s`); where that is nothing, the room it adds (`+3 room`). */
export function gainLine({ now, next, unit, room, nextRoom }: LeverReadout): string {
  if (next > now) return `${signed(next - now)}/${unit}`;
  return room !== null && nextRoom !== null && nextRoom > room ? `+${fmt(D(nextRoom - room))} room` : '+1 level';
}

/**
 * The next level in full, in the caste's settings and the button's name: what
 * the caste comes to make, with the bees that takes once they are trained,
 * and the room the level adds: `strike 7.05/s with 6 soldiers, room +3`.
 */
export function nextLine(r: LeverReadout): string {
  const { makes, unit, now, next, staff, bees: there, caste, kind, idle, room, nextRoom, stopped } = r;
  const adds = room === null || nextRoom === null ? '' : `room +${fmt(D(nextRoom - room))}`;
  if (stopped || idle !== null) return adds || 'one level more';
  if (kind === 'armoury' && staff > 0 && next === 0) return `her front holds against ${fmt(D(staff))}, ${adds}`;
  const manned = staff > there ? ` with ${fmt(D(staff))} ${caste}` : '';
  return `${makes} ${figures(now, next)[1]}/${unit}${manned}${adds && `, ${adds}`}`;
}

/** The honey a second the caste's work takes now, the chandlers' alone: `takes 2.4 honey/s`; null while it takes none. */
export const takesLine = ({ takes }: LeverReadout): string | null => (takes > 0 ? `takes ${figure(takes)} honey/s` : null);

/** How many chandlers or melissae `All` is, where the front has work for fewer than there is room for; null where all is the room. */
export const allLine = ({ all, room }: LeverReadout): string | null => (all === null || room === null || all >= room ? null : `All is ${fmt(D(all))} now, as the front has work for. Queue them to fill the room`);

/** A building's entry: what it has at the left, how many of its caste, and its next level on the button; and under them its caste's settings, once opened. */
function Lever({ s, r, send, open, toggle }: { s: GameState; r: LeverReadout; send: (intent: Intent) => void; open: boolean; toggle: () => void }) {
  const ring = useRows();
  const name = capitalise(r.kind);
  const raise: Intent = { type: 'raise', building: r.kind };
  // Its first level stands on a cell of the hive's: with none free, honey is not what it waits for.
  const homeless = s.buildings[r.kind].cell === null && freeCell(s) === null;
  const trained = r.caste === 'workers' ? null : r.caste;
  return (
    <li class="lever" data-building={r.kind} data-stopped={r.stopped || undefined} {...ring(`building:${r.kind}`)}>
      <div class="lever-row">
        <span class="mark">
          <KindMark kind={r.kind} />
        </span>
        <span class="title">
          <span class="name">{name}</span>
          <span class="visually-hidden"> · level </span>
          <span class="level">
            <Rising of={r.level + r.free} live={!inSession(s)}>
              {levelWords(r)}
            </Rising>
          </span>
        </span>
        <span class="makes">{nowLine(r)}</span>
        {trained === null ? <Workers s={s} r={r} /> : <Staff s={s} r={r} caste={trained} open={open} toggle={toggle} />}
        <Upgrade
          s={s}
          gain={homeless ? 'no free cell' : gainLine(r)}
          price={
            <>
              <HoneyMark />
              {fmt(r.price)}
            </>
          }
          paid="honey"
          saved={share(toNumber(s.honey.div(r.price)), 1)}
          label={`Raise the ${name} a level, ${fmt(r.price)} honey · ${homeless ? 'no free cell to stand on' : nextLine(r)}`}
          intent={raise}
          send={send}
        />
      </div>
      {trained !== null && open && (
        <div class="caste-set" role="group" aria-label={`${capitalise(trained)}, how many and when`}>
          <Wanted s={s} r={r} caste={trained} send={send} />
          <Queue s={s} caste={trained} place={r.place} send={send} />
          {trained === 'builders' && <PriorityRow s={s} send={send} />}
          <p class="caste-notes">
            <span>Next level: {nextLine(r)}</span>
            {takesLine(r) !== null && <span>{takesLine(r)}</span>}
            {allLine(r) !== null && <span>{allLine(r)}</span>}
          </p>
        </div>
      )}
    </li>
  );
}

/** How many of a caste there are and of what room, its name under them, and what has been set of it where that is not the default: the number wanted, and its place in the training queue. In tending it opens the caste's settings. */
function Staff({ s, r, caste, open, toggle }: { s: GameState; r: LeverReadout; caste: TrainedCaste; open: boolean; toggle: () => void }) {
  const ring = useRows();
  const place = r.place === null ? null : turn(r.place + 1);
  const wanted = r.want === 'all' ? null : `${fmt(D(r.want!))} wanted`;
  const { priority } = s.orders;
  const sent = caste === 'builders' && priority !== DEFAULT_ORDERS.priority ? SENT[priority] : null;
  const set = [place, wanted, sent].filter((x) => x !== null);
  const reads = `${capitalise(caste)} · ${fmt(D(r.bees))} · room ${fmt(D(r.room!))} · wanted ${r.want === 'all' ? 'All' : fmt(D(r.want!))}${r.place === null ? '' : ` · ${turn(r.place + 1)} in the training queue`}${sent === null ? '' : ` · ${sent}`}`;
  const inner = (
    <>
      <Count caste={caste} n={r.bees} of={r.room!} />
      <span class="of-caste" data-set={set.length > 0 || undefined}>
        <Chevron />
        {wanted === null && sent === null && <Under caste={caste} n={r.bees} of={r.room!} />}
        {set.map((x) => (
          <span key={x}>{x}</span>
        ))}
      </span>
    </>
  );
  return inSession(s) ? (
    <span class="staff" role="group" aria-label={reads} {...ring(caste)}>
      {inner}
    </span>
  ) : (
    <button type="button" class="staff" aria-label={reads} aria-expanded={open} onClick={toggle} {...ring(caste)}>
      {inner}
    </button>
  );
}

interface CountProps {
  caste: Caste;
  n: number;
  of: number;
}

/** Whether a count and its room are too long for one line beside a building's name: the room then stands under the count, in the caste's name's place. */
const long = ({ n, of }: CountProps): boolean => fmt(D(n)).length + fmt(D(of)).length > 7;

/** A caste's count against its room, led by its map mark. */
const Count = (c: CountProps) => (
  <span class="count">
    <CasteMark mark={CASTE_MARK[c.caste]} />
    <b>{fmt(D(c.n))}</b>
    {!long(c) && <span class="of"> / {fmt(D(c.of))}</span>}
  </span>
);

/** What stands under the count: the caste's name, or the room where the count's line has none. */
const Under = (c: CountProps) => (long(c) ? <span class="caste-room">of {fmt(D(c.of))}</span> : <span class="caste-word">{c.caste}</span>);

/** A caste's place in the training queue, and the steps up and down it (spec 09, The training queue). */
function Queue({ s, caste, place, send }: { s: GameState; caste: TrainedCaste; place: number | null; send: (intent: Intent) => void }) {
  const { queue } = s.orders;
  const last = queue.length - 1;
  const set = (to: number | null): Intent => ({ type: 'setQueue', queue: queuedAt(queue, caste, to) });
  const up = place === null ? { label: `Add the ${caste} to the training queue`, to: set(queue.length) } : { label: `Move the ${caste} up the training queue`, to: set(Math.max(0, place - 1)) };
  const down = place === null || place === last ? { label: `Take the ${caste} out of the training queue`, to: set(null) } : { label: `Move the ${caste} down the training queue`, to: set(place + 1) };
  const word = place === null ? null : turn(place + 1);
  const step = (at: { label: string; to: Intent }, arrow: string) =>
    inSession(s) ? (
      <StandIn>{arrow}</StandIn>
    ) : (
      <button type="button" aria-label={at.label} disabled={permits(s, at.to) !== true} onClick={() => send(at.to)}>
        {arrow}
      </button>
    );
  return (
    <MarkRow
      class="queue"
      reads={`Training queue · ${caste} · ${word ?? 'not in it'}`}
      mark={null}
      name="Training queue"
      bar={<span class="place">{word ?? 'not in it'}</span>}
      steps={
        <>
          {step(up, '↑')}
          {step(down, '↓')}
        </>
      }
    />
  );
}

/** The workers against the ground's places: every bee not trained, so there is nothing to set. The name says how many crowd. */
function Workers({ s, r }: { s: GameState; r: LeverReadout }) {
  const ring = useRows();
  const places = groundPlaces(s);
  const crowd = Math.max(0, r.bees - places);
  const n = (x: number) => fmt(D(x));
  return (
    <span class="staff" role="group" aria-label={`Workers · ${n(r.bees)} · ${n(places)} places${crowd > 0 ? ` · ${n(crowd)} crowding` : ''}`} {...ring('workers')}>
      <Count caste="workers" n={r.bees} of={places} />
      <span class="of-caste">
        <Under caste="workers" n={r.bees} of={places} />
      </span>
    </span>
  );
}

/** Each priority in a word, on its choice; the readout names it in full. */
const PRIORITY_WORD: Readonly<Record<Priority, string>> = { deposits: 'deposits', front: 'front', buildings: 'buildings' };

/** Where the builders go first, on their building's row while it is not the default. */
const SENT: Readonly<Record<Priority, string>> = { deposits: 'to deposits', front: 'to the front', buildings: 'to buildings' };

/** The builders' priority, in their settings: three choices in one row, the one set filled, drawn as the aim's (`Front.tsx`). Pointing at one rings the cells it would have them raise. */
function PriorityRow({ s, send }: { s: GameState; send: (intent: Intent) => void }) {
  const ring = useRows();
  const r = priorityReadout(s);
  const waits = waitsFor(s, 'setPriority') !== null;
  const set = s.orders.priority;
  return (
    <div class="mark-row aim-row" {...ring('priority')}>
      <span class="name">{r.name}</span>
      <span class="choice" role="group" aria-label={`${r.name} · ${r.value}`}>
        {inSession(s) ? (
          <b class="set" aria-hidden="true">
            {PRIORITY_WORD[set]}
          </b>
        ) : (
          PRIORITIES.map((priority) => {
            const intent: Intent = { type: 'setPriority', priority };
            const words = priorityReadout({ orders: { ...s.orders, priority } }).value;
            return (
              <button key={priority} type="button" aria-label={capitalise(words)} aria-pressed={set === priority} disabled={waits} onClick={() => permits(s, intent) === true && send(intent)} {...ring(`priority:${priority}`)}>
                {PRIORITY_WORD[priority]}
              </button>
            );
          })
        )}
      </span>
    </div>
  );
}

/** How many of a caste are wanted: `All`, or a number behind it, stepped along the bar of its count against its room, or by −/+. */
function Wanted({ s, r, caste, send }: { s: GameState; r: LeverReadout; caste: TrainedCaste; send: (intent: Intent) => void }) {
  const room = r.room!;
  const want = r.want!;
  const wanted = r.wanted!;
  const name = capitalise(caste);
  const ask = (n: Want): Intent => ({ type: 'setWant', caste, want: n });
  // Off `All`, the number starts at what all of them are now, and never below those there are: a number under them would send bees back to be workers, which only `−` and the tick may do (#514).
  const all = ask(want === 'all' ? Math.max(r.all!, r.bees) : 'all');
  const onTick = (e: Event) => {
    const at = Number((e.currentTarget as HTMLInputElement).value);
    // The tick's last place is all the room, which follows the room as it grows. Where `all` is fewer than that, it is the number.
    const to = ask(at >= room && r.all === room ? 'all' : at);
    if (permits(s, to) === true) send(to);
  };
  const words = want === 'all' ? 'All' : fmt(D(want));
  return (
    <MarkRow
      reads={`${name} · ${fmt(D(r.bees))} · room ${fmt(D(room))} · wanted ${words}`}
      mark={null}
      name="Wanted"
      tag={
        <Tag s={s} label={r.all! < room ? `All the ${caste} the front has work for` : `All the ${caste} there is room for`} on={want === 'all'} reads disabled={permits(s, all) !== true || (want === 'all' && room === 0)} onClick={() => send(all)}>
          {words}
        </Tag>
      }
      bar={
        inSession(s) ? (
          <Bar fill={share(r.bees, room)} tone={caste} end tick={share(wanted, Math.max(1, room))} />
        ) : (
          <Bar fill={share(r.bees, room)} tone={caste} end>
            <input
              type="range"
              class="tick-range"
              min={0}
              max={Math.max(1, room)}
              step={1}
              value={wanted}
              aria-label={`${name} wanted`}
              aria-valuetext={words}
              disabled={waitsFor(s, 'setWant') !== null || room === 0}
              onInput={onTick}
            />
          </Bar>
        )
      }
      steps={<Steps s={s} send={send} fewer={[`Want fewer ${caste}`, ask(wanted - 1)]} more={[`Want more ${caste}`, ask(wanted + 1)]} />}
    />
  );
}
