/**
 * The Front group (spec 04, Orders; spec 02, The tended hive, Push back;
 * ADR 0025, The panel is rows of marks and bars; #383), last in the
 * tending panel, the front's word beside its caption (`Advancing`). Its rows
 * are the panel's grammar (`MarkRow`):
 *
 *   Aim    one row of four choices, the one in effect filled: wide,
 *          deposits, heart, and beeline with the pennant. Beeline cannot
 *          be chosen with none in effect (none drawn, or on Choronzon);
 *          the beeline itself is drawn on the map, through the Inspector
 *          or by a drag. A beeline drawn reads in the row's name
 *          (`… · Beeline · 6 cells · 2 taken · ends at depth 9`), and
 *          its readout stands in the map's line (`ShellMap`).
 *          Pointing at a choice rings the cells it would rank first.
 *   Alarm  on a shell that sends raids (`wax`): its number, with her next
 *          raid small beside it: when it comes, its husks and the wax each
 *          takes. Pointing at it rings the cells it would strike.
 *
 * A cell's own walls and wax are that cell's reading, in the Inspector
 * (`wallsRow`). Every control asks `permits`. While a focus session or a
 * breather runs the controls are gone and their room kept (ADR 0025, Focus
 * keeps the panel; #386): the numbers stay live, and the aim in effect is
 * one word where its choices were.
 */
import { aimInEffect, aimReadout, AIMS, alarmReadout, beelineReadout, frontWord, permits, waitsFor, type Action, type GameState, type Intent } from '../engine/engine';
import { CasteMark } from './CasteMark';
import { D, fmt } from '../engine/num';
import { BELL } from './lineMarks';
import { inSession } from './MarkRow';
import { useRows } from './PanelRows';
import { Pennant } from './Pennant';
import { sender } from './send';

export interface FrontProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether her alarm shows: once the page has disclosed it; unnamed, on a shell that sends raids. */
  wax?: boolean;
}

/** Whole seconds, as the group writes them. */
const seconds = (s: number) => `${Math.ceil(s)} s`;

export function Front({ state: s, dispatch, now, wax = alarmReadout(s) !== null }: FrontProps) {
  const send = sender(s, dispatch, now);
  return (
    <section class="group front" aria-label="Front">
      <h2 class="section-head">
        Front
        <span class="sep"> · </span>
        <span class="front-word" data-slot="front">
          {frontWord(s)}
        </span>
      </h2>
      <AimRow state={s} send={send} />
      {wax && <Alarm state={s} />}
    </section>
  );
}

/** The aim: four choices in one row, the one in effect filled (ADR 0025). */
function AimRow({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const r = aimReadout(s);
  const ring = useRows();
  // The choices wait, as every order does, for the end of focus or a breather.
  const waits = waitsFor(s, 'setAim') !== null;
  const inEffect = aimInEffect(s);
  // A beeline drawn reads beside the aim, in the row's name (spec 04, The beeline).
  const b = beelineReadout(s);
  const beeline = b.effect === null ? '' : ` · ${b.name} · ${b.value} · ${b.effect}`;
  return (
    <div class="mark-row aim-row" {...ring('aim')}>
      <span class="mark">
        <CasteMark mark="soldier" />
      </span>
      <span class="name">{r.name}</span>
      <span class="choice" role="group" aria-label={`${r.name} · ${r.value} · ${r.effect}${beeline}`}>
        {inSession(s) && (
          // In a session the aim is read, not chosen: the one in effect, in its words.
          <b class="set" aria-hidden="true">
            {inEffect === 'beeline' && <Pennant />}
            {inEffect}
          </b>
        )}
        {!inSession(s) &&
          AIMS.map((aim) => {
            const intent: Intent = { type: 'setAim', aim };
            const chosen = inEffect === aim;
            return (
              // Each word names itself too: pointing at one rings the cells it would rank first. Beeline with none in effect is unavailable, in its place.
              <button key={aim} type="button" aria-pressed={chosen} disabled={waits || (!chosen && permits(s, intent) !== true)} onClick={() => permits(s, intent) === true && send(intent)} {...ring(`aim:${aim}`)}>
                {aim === 'beeline' && <Pennant />}
                {aim}
              </button>
            );
          })}
      </span>
    </div>
  );
}

/** Her alarm, with her next raid: when it comes, its husks, and the wax each takes (spec 09, Push back). Pointing at it rings the cells the raid would strike. */
function Alarm({ state: s }: { state: GameState }) {
  const ring = useRows();
  const a = alarmReadout(s);
  if (a === null) return null;
  const husks = (n: number) => `${n} ${n === 1 ? 'husk' : 'husks'}`;
  const wax = (n: number) => `${fmt(D(n))} wax`;
  const next = `the next step brings ${husks(a.next.size)} every ${seconds(a.next.every)}, ${wax(a.next.takes)} each`;
  return (
    <div class="mark-row alarm-row" role="group" aria-label={`Alarm · ${a.alarm} · next raid in ${seconds(a.due)} · ${husks(a.size)}, ${wax(a.takes)} each · ${next}`} data-alarm={a.alarm} {...ring('alarm')}>
      <span class="mark">{BELL}</span>
      <span class="name">Alarm</span>
      <span class="husk">{`raid ${seconds(a.due)} · ${husks(a.size)}, ${wax(a.takes)}${a.size === 1 ? '' : ' each'}`}</span>
      <span class="count">
        <b>{a.alarm}</b>
      </span>
    </div>
  );
}
