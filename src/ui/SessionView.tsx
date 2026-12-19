/**
 * The session view (ADR 0024; dance-floor.md, The hive screen, During focus;
 * #370): what the panel's space holds while a focus session or a breather
 * runs, in the panel's own box, so nothing beside it moves. The session's
 * clock, large, under a word that says what it counts (`Time left`,
 * `Elapsed`, `Overrun`, `Paused`); the habit and the plan; then what the hive
 * has gained (cells taken, honey made, bees hatched), built and lost since the session began, each a readout that is
 * there from the first second (`sessionTally`); and the orders the bees are
 * carrying out, as one quiet line of words. Nothing here is a control: the
 * orders wait for tending, and are never drawn as if they could be changed.
 * The clock that pauses and `End` are the session's control, on the strip.
 */
import { alarmReadout, breatherRate, habitById, keepReadout, ordersReadout, pastPlanSeconds, PLANET_SYMBOL, sessionBreather, sessionTally, TALLY_GROUPS, type Disclosed, type GameState, type OrderReadout, type TallyGroup } from '../engine/engine';
import { Readout } from './Bees';
import { timer, wholeMinutes } from './format';
import { focusClock } from './SessionBar';
import { Jelly } from './Swarm';

const GROUP_NAME: Readonly<Record<TallyGroup, string>> = { gained: 'Gained', built: 'Built', lost: 'Lost' };

/** What the clock counts, in a word: the time left, or in overrun, an untimed session and a pause, that. */
export function clockWord(s: GameState): string {
  if (s.session.mode === 'breather') return 'Time left';
  if (s.session.paused) return 'Paused';
  if (s.session.minutes === null) return 'Elapsed';
  return pastPlanSeconds(s) > 0 ? 'Overrun' : 'Time left';
}

/** The rows under the clock: the habit and the plan of a focus session with the breather it banks, or a breather's length and the rate the hive plays at. */
function planRows(s: GameState): OrderReadout[] {
  if (s.session.mode === 'breather') {
    const rate = Math.round(breatherRate(s) * 100) / 100;
    return [{ name: 'Length', value: `${wholeMinutes(s.breather?.length ?? 0)} min`, effect: `the hive plays ×${rate}` }];
  }
  const h = habitById(s, s.session.habit);
  const banks = sessionBreather(s);
  const breather = banks === null ? null : 'banks' in banks ? `banks a ${wholeMinutes(banks.banks)} min breather` : `banks a breather after ${wholeMinutes(banks.after)} min`;
  return [
    { name: 'Habit', value: h ? `${h.name} ${PLANET_SYMBOL[h.planet]}` : 'none', effect: null },
    { name: 'Plan', value: s.session.minutes === null ? 'untimed' : `${s.session.minutes} min`, effect: breather },
  ];
}

/** The orders the bees carry out, each a name and what it is set to: read, never set, here. */
function standingOrders(s: GameState, wax: boolean): OrderReadout[] {
  const r = ordersReadout(s);
  return [{ ...r.castes, effect: null }, { ...r.push, effect: null }, { ...r.rally, effect: null }, ...(wax && alarmReadout(s) !== null ? [{ ...keepReadout(s), effect: null }] : [])];
}

export interface SessionViewProps {
  state: GameState;
  /** What the page has disclosed (`disclose`): the buildings' and the wax's rows show once their groups have. */
  disclosed: ReadonlySet<Disclosed>;
}

export function SessionView({ state: s, disclosed }: SessionViewProps) {
  const breather = s.session.mode === 'breather';
  const tally = sessionTally(s, { buildings: disclosed.has('buildings'), wax: disclosed.has('wax') });
  const b = s.breather;
  const clock = breather ? timer(b ? Math.max(0, b.length - b.elapsed) : 0) : focusClock(s);
  const name = breather ? 'Breather' : 'Session';
  return (
    <>
      <section class="group session-clock" aria-label={name}>
        <h2 class="section-head">
          {name}
          <span class="sep"> · </span>
          <span class="clock-word">{clockWord(s)}</span>
        </h2>
        {/* The strip's clock is the timer a reader is told of; this is the same reading, large. */}
        <p class="big-clock">{clock}</p>
        {planRows(s).map((r) => (
          <div key={r.name} class="order-row">
            <Readout r={r} />
          </div>
        ))}
      </section>
      {TALLY_GROUPS.map((g) => (
        <section key={g} class="group tally" data-tally={g} aria-label={GROUP_NAME[g]}>
          <h2 class="section-head">{GROUP_NAME[g]}</h2>
          {tally[g].map((r) => (
            <div key={r.name} class="order-row">
              <Readout r={r} />
            </div>
          ))}
        </section>
      ))}
      <section class="group orders-read" aria-label="Orders">
        <h2 class="section-head">
          Orders
          <span class="sep"> · </span>
          <span class="waits">set in tending</span>
        </h2>
        <p class="standing-orders">
          {standingOrders(s, disclosed.has('wax')).map((r, i) => (
            <>
              {i > 0 && ' · '}
              <span class="part">
                {r.name} <span class="value">{r.value}</span>
              </span>
            </>
          ))}
        </p>
      </section>
      <p class="swarm-row session-jelly">
        <Jelly state={s} />
      </p>
    </>
  );
}
