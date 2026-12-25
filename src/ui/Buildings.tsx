/**
 * The Buildings group (spec 09, The panel; ADR 0033), third in the tending
 * panel: one entry a building, in the levers' order, each two rows and the Lodge three.
 *
 *   Its own row   its map mark, its name, its level (`12 + 3`, the levels
 *                 raised and those its planet gives), its caste's place in
 *                 the training queue, and the next level's button with its
 *                 price in honey. Small under them, what its caste makes in
 *                 all, now and with the next level once the bees it names are
 *                 trained, and the room the level adds. The Chandlery's has
 *                 one line more: the honey a second its wax takes now. It
 *                 says how many `All` is, where the front has work for
 *                 fewer than there is room for; the Shrine's says it in
 *                 the room's place, since more room adds none then.
 *   Its caste     the panel's row grammar (`MarkRow`): its mark and name, a
 *                 bar of its count against its room, its count, and what is
 *                 wanted of it: `All`, or a number behind it, stepped by a
 *                 tick on the bar or by −/+. The workers have no number: they
 *                 are every bee not trained, against the ground's places, and
 *                 past those the places apart, the bar full.
 *
 * Under the builders one row more, their priority (spec 09, Cells): which of
 * the hive's cells they raise first, three choices, the one set filled, as
 * the aim's are.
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
import { groundPlaces, leverReadout, permits, PLANET_SYMBOL, priorityReadout, PRIORITIES, queuedAt, waitsFor, type Action, type Caste, type GameState, type Intent, type LeverReadout, type Priority, type TrainedCaste, type Want } from '../engine/engine';
import { D, fmt, type Num } from '../engine/num';
import { figure, figures } from './figures';
import { HoneyMark, KindMark } from './buildArt';
import { CasteMark, type Mark } from './CasteMark';
import { Bar, inSession, MarkRow, share, StandIn, Steps, Tag } from './MarkRow';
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
  return (
    <section class="group buildings" aria-label="Buildings">
      <h2 class="section-head">Buildings</h2>
      <ul class="levers">
        {leverReadout(s).map((r) => (
          <Lever key={r.kind} s={s} r={r} send={send} />
        ))}
      </ul>
    </section>
  );
}

/**
 * What a building's caste makes in all, now and with the next level once its
 * bees are trained: `strike 5.4/s → 7.05 with 6`, the number with those there
 * are now left out. A strike the front would hold against says that instead,
 * and so do chandlers with nothing to lay.
 */
export function makesLine({ makes, unit, now, next, staff, bees: there, kind, idle }: LeverReadout): string {
  if (idle !== null) return idle === 'full' ? 'every wall stands' : 'walls the front · no cell to wall yet';
  const [a, b] = figures(now, next);
  const manned = staff > there ? ` with ${fmt(D(staff))}` : '';
  if (kind === 'armoury' && staff > 0 && next === 0) return `${makes} ${a}/${unit} · her front holds against ${fmt(D(staff))}`;
  return `${makes} ${a}/${unit} → ${b}${manned}`;
}

/** The room a level adds: `room +1`; null for the Heart, whose workers work the ground. */
const roomLine = ({ room, nextRoom }: LeverReadout): string | null => (room === null || nextRoom === null ? null : `room +${fmt(D(nextRoom - room))}`);

/** The honey a second the caste's work takes now, the chandlers' alone: `takes 2.4 honey/s`; null while it takes none. */
export const takesLine = ({ takes }: LeverReadout): string | null => (takes > 0 ? `takes ${figure(takes)} honey/s` : null);

/** How many chandlers or melissae `All` is, where the front has work for fewer than there is room for: `all is 6 now`; null where all is the room. */
export const allLine = ({ all, room }: LeverReadout): string | null => (all === null || room === null || all >= room ? null : `all is ${fmt(D(all))} now`);

const honey = (price: Num) => `${fmt(price)} honey`;

/** A gains line with what the next level brings it to, the number the price is weighed against, in ink. */
function Emphasised({ line }: { line: string }) {
  const [now, next] = line.split(' → ');
  if (next === undefined) return <>{line}</>;
  const [to, ...rest] = next.split(' ');
  return (
    <>
      {now} → <b>{to}</b>
      {rest.length > 0 && ` ${rest.join(' ')}`}
    </>
  );
}

/** A building's entry: its own row, what its next level gains under it, and its caste's row. */
function Lever({ s, r, send }: { s: GameState; r: LeverReadout; send: (intent: Intent) => void }) {
  const ring = useRows();
  const name = capitalise(r.kind);
  const level = levelWords(r);
  const raise: Intent = { type: 'raise', building: r.kind };
  const trained = r.caste === 'workers' ? null : r.caste;
  const room = (r.kind === 'shrine' ? allLine(r) : null) ?? roomLine(r);
  const takes = takesLine(r);
  return (
    <li class="lever" data-building={r.kind} data-stopped={r.stopped || undefined} {...ring(`building:${r.kind}`)}>
      <div class="lever-row">
        <span class="mark">
          <KindMark kind={r.kind} />
        </span>
        <span class="name">{name}</span>
        <span class="visually-hidden"> · level </span>
        <span class="level">
          <Rising of={r.level + r.free} live={!inSession(s)}>
            {level}
          </Rising>
        </span>
        <span class="lever-queue">{trained !== null && <Queue s={s} caste={trained} place={r.place} send={send} />}</span>
        {inSession(s) ? (
          <span class="lever-price">
            <HoneyMark />
            {fmt(r.price)}
            <span class="visually-hidden"> honey the next level</span>
          </span>
        ) : (
          <button type="button" class="buy lever-price" aria-label={`Raise the ${name} a level, ${honey(r.price)}`} disabled={permits(s, raise) !== true} onClick={() => send(raise)}>
            <HoneyMark />
            {fmt(r.price)}
          </button>
        )}
      </div>
      <p class="lever-gains">
        <span class="planet" aria-hidden="true">
          {PLANET_SYMBOL[r.planet]}
        </span>
        <span class="makes">{r.stopped ? 'stopped · she holds its cell' : <Emphasised line={makesLine(r)} />}</span>
        {!r.stopped && room !== null && <span class="room">{room}</span>}
      </p>
      {r.kind === 'chandlery' && (
        <p class="lever-gains lever-takes">
          <span class="planet" />
          <span class="makes">{takes ?? 'takes no honey now'}</span>
          {allLine(r) !== null && <span class="room">{allLine(r)}</span>}
        </p>
      )}
      {trained === null ? <Workers s={s} r={r} /> : <Trained s={s} r={r} caste={trained} send={send} />}
      {trained === 'builders' && <PriorityRow s={s} send={send} />}
    </li>
  );
}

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
    <span class="steps queue" role="group" aria-label={`Training queue · ${caste} · ${word ?? 'not in it'}`}>
      <b class="place" aria-hidden="true">
        {word ?? '–'}
      </b>
      {step(up, '↑')}
      {step(down, '↓')}
    </span>
  );
}

/** The workers' row: as many as there are against the ground's places (`6 / 8`); past them the bar is full, and the places stand in the steps' place (`37`, `8 places`). The row's name says how many crowd. */
function Workers({ s, r }: { s: GameState; r: LeverReadout }) {
  const places = groundPlaces(s);
  const crowd = Math.max(0, r.bees - places);
  const n = (x: number) => fmt(D(x));
  return (
    <MarkRow
      row="workers"
      reads={`Workers · ${n(r.bees)} · ${n(places)} places${crowd > 0 ? ` · ${n(crowd)} crowding` : ''}`}
      mark={<CasteMark mark="worker" />}
      name="Workers"
      bar={<Bar fill={share(r.bees, places)} tone="workers" />}
      count={n(r.bees)}
      of={crowd > 0 ? undefined : `/ ${n(places)}`}
      steps={crowd > 0 ? <span class="places">{n(places)} places</span> : undefined}
    />
  );
}

/** Each priority in a word, on its choice; the readout names it in full. */
const PRIORITY_WORD: Readonly<Record<Priority, string>> = { deposits: 'deposits', front: 'front', buildings: 'buildings' };

/** The builders' priority: three choices in one row, the one set filled, drawn as the aim's (`Front.tsx`). Pointing at one rings the cells it would have them raise. */
function PriorityRow({ s, send }: { s: GameState; send: (intent: Intent) => void }) {
  const ring = useRows();
  const r = priorityReadout(s);
  const waits = waitsFor(s, 'setPriority') !== null;
  const set = s.orders.priority;
  return (
    <div class="mark-row aim-row" {...ring('priority')}>
      <span class="mark">
        <CasteMark mark="builder" />
      </span>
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

/** A trained caste's row: its count against its room, and what is wanted of it. */
function Trained({ s, r, caste, send }: { s: GameState; r: LeverReadout; caste: TrainedCaste; send: (intent: Intent) => void }) {
  const room = r.room!;
  const want = r.want!;
  const wanted = r.wanted!;
  const name = capitalise(caste);
  const ask = (n: Want): Intent => ({ type: 'setWant', caste, want: n });
  // Off `All`, the number starts at what all of them are now.
  const all = ask(want === 'all' ? r.all! : 'all');
  const onTick = (e: Event) => {
    const at = Number((e.currentTarget as HTMLInputElement).value);
    // The tick's last place is all the room, which follows the room as it grows. Where `all` is fewer than that, it is the number.
    const to = ask(at >= room && r.all === room ? 'all' : at);
    if (permits(s, to) === true) send(to);
  };
  const words = want === 'all' ? 'All' : fmt(D(want));
  return (
    <MarkRow
      row={caste}
      reads={`${name} · ${fmt(D(r.bees))} · room ${fmt(D(room))} · wanted ${words}`}
      mark={<CasteMark mark={CASTE_MARK[caste]} />}
      name={name}
      tag={
        <Tag s={s} label={caste === 'chandlers' || caste === 'melissae' ? `All the ${caste} the front has work for` : `All the ${caste} there is room for`} on={want === 'all'} reads disabled={permits(s, all) !== true || (want === 'all' && room === 0)} onClick={() => send(all)}>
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
      count={fmt(D(r.bees))}
      of={`/ ${fmt(D(room))}`}
      steps={<Steps s={s} send={send} fewer={[`Want fewer ${caste}`, ask(wanted - 1)]} more={[`Want more ${caste}`, ask(wanted + 1)]} />}
    />
  );
}
