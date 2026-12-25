/**
 * The Buildings group (spec 09, The panel; ADR 0033), second in the tending
 * panel: one entry a building, in the levers' order, each two rows.
 *
 *   Its own row   its map mark, its name, its level (`12 + 3`, the levels
 *                 raised and those its planet gives), its caste's place in
 *                 the training queue, and the next level's button with its
 *                 price in honey. Small under them, what its caste makes in
 *                 all, now and with the next level, and the room it has, now
 *                 and with the next level.
 *   Its caste     the panel's row grammar (`MarkRow`): its mark and name, a
 *                 bar of its count against its room, its count, and what is
 *                 wanted of it: `All`, or a number behind it, stepped by a
 *                 tick on the bar or by −/+. The workers have no number: they
 *                 are every bee not trained.
 *
 * The place in the queue is one line of steps, the arrow up from out of it to
 * first: up adds the caste at the queue's end, then moves it up; down moves
 * it down, and from last takes it out.
 *
 * What a row says comes from `leverReadout`, so the gain it promises is what
 * the next second makes. Every control asks `permits`. While a focus session
 * or a breather runs the controls are gone and their room kept (ADR 0025,
 * Focus keeps the panel; #386), and the numbers stay live. An entry names
 * itself to the pointing (`useRows`), so pointing at it rings its cell.
 */
import { groundRoom, leverReadout, permits, PLANET_SYMBOL, queuedAt, waitsFor, type Action, type Caste, type GameState, type Intent, type LeverReadout, type TrainedCaste, type Want } from '../engine/engine';
import { D, fmt, type Num } from '../engine/num';
import { HoneyMark, KindMark } from './buildArt';
import { CasteMark, type Mark } from './CasteMark';
import { Bar, inSession, MarkRow, share, StandIn, Steps, Tag } from './MarkRow';
import { useRows } from './PanelRows';
import { sender } from './send';
import { capitalise, levelWords, turn } from './words';

export interface BuildingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

const CASTE_MARK: Readonly<Record<Caste, Mark>> = { workers: 'worker', nurses: 'nurse', builders: 'builder', soldiers: 'soldier' };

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

/** `now` and `next` to three significant figures, or more where three would write them alike; past a thousand, as `fmt` writes it. */
function figures(now: number, next: number): [string, string] {
  if (now >= 1000) return [fmt(D(now)), fmt(D(next))];
  const at = (n: number, p: number) => (n >= 1000 ? fmt(D(n)) : String(Number(n.toPrecision(p))));
  let p = 3;
  while (p < 6 && now !== next && at(now, p) === at(next, p)) p++;
  return [at(now, p), at(next, p)];
}

/** What a building's caste makes in all, now and with the next level: `honey 4.2/s → 4.85`. */
export function makesLine({ makes, unit, now, next }: LeverReadout): string {
  const [a, b] = figures(now, next);
  return `${makes} ${a}/${unit} → ${b}`;
}

/** The room a building has, now and with the next level: `room 5 → 6`; null for the Heart, whose workers work the ground. */
const roomLine = ({ room, nextRoom }: LeverReadout): string | null => (room === null || nextRoom === null ? null : `room ${fmt(D(room))} → ${fmt(D(nextRoom))}`);

const honey = (price: Num) => `${fmt(price)} honey`;

/** A building's entry: its own row, what its next level gains under it, and its caste's row. */
function Lever({ s, r, send }: { s: GameState; r: LeverReadout; send: (intent: Intent) => void }) {
  const ring = useRows();
  const name = capitalise(r.kind);
  const level = levelWords(r);
  const raise: Intent = { type: 'raise', building: r.kind };
  const trained = r.caste === 'workers' ? null : r.caste;
  const gains = [makesLine(r), roomLine(r)].filter((x) => x !== null).join(' · ');
  return (
    <li class="lever" data-building={r.kind} data-stopped={r.stopped || undefined} {...ring(`building:${r.kind}`)}>
      <div class="lever-row">
        <span class="mark">
          <KindMark kind={r.kind} />
        </span>
        <span class="name">{name}</span>
        <span class="visually-hidden"> · level </span>
        <span class="level">{level}</span>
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
        {r.stopped ? 'stopped · she holds its cell' : gains}
      </p>
      {trained === null ? <Workers s={s} r={r} /> : <Trained s={s} r={r} caste={trained} send={send} />}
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

/** The workers' row: as many as there are, against the room on the ground. */
function Workers({ s, r }: { s: GameState; r: LeverReadout }) {
  const room = groundRoom(s);
  return (
    <MarkRow
      row="workers"
      reads={`Workers · ${r.bees} · room on the ground ${room}`}
      mark={<CasteMark mark="worker" />}
      name="Workers"
      bar={<Bar fill={share(r.bees, room)} tone="workers" />}
      count={fmt(D(r.bees))}
      of={`/ ${fmt(D(room))}`}
    />
  );
}

/** A trained caste's row: its count against its room, and what is wanted of it. */
function Trained({ s, r, caste, send }: { s: GameState; r: LeverReadout; caste: TrainedCaste; send: (intent: Intent) => void }) {
  const room = r.room!;
  const want = r.want!;
  const wanted = want === 'all' ? room : Math.min(want, room);
  const name = capitalise(caste);
  const ask = (n: Want): Intent => ({ type: 'setWant', caste, want: n });
  // Off `All`, the number starts at all the room there is now.
  const all = ask(want === 'all' ? room : 'all');
  const onTick = (e: Event) => {
    const at = Number((e.currentTarget as HTMLInputElement).value);
    // The tick's last place is all the room, which follows the room as it grows.
    const to = ask(at >= room ? 'all' : at);
    if (permits(s, to) === true) send(to);
  };
  const words = want === 'all' ? 'All' : fmt(D(want));
  return (
    <MarkRow
      row={caste}
      reads={`${name} · ${r.bees} · room ${room} · wanted ${words}`}
      mark={<CasteMark mark={CASTE_MARK[caste]} />}
      name={name}
      tag={
        <Tag s={s} label={`All the ${caste} there is room for`} on={want === 'all'} reads disabled={permits(s, all) !== true || (want === 'all' && room === 0)} onClick={() => send(all)}>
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
