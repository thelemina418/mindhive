/**
 * The Front group (spec 04, Orders; spec 02, The tended hive, Push back;
 * ADR 0025, The panel is rows of marks and bars; #383), second in the
 * tending panel, the front's word beside its caption (`Advancing`). Its rows
 * are the Bees group's grammar (`MarkRow`):
 *
 *   Aim    one row of four choices, the one in effect filled: wide,
 *          deposits, heart, and beeline with the pennant. Beeline cannot
 *          be chosen with none in effect (none drawn, or on Choronzon);
 *          the beeline itself is drawn on the map, through the Inspector
 *          or by a drag. A beeline drawn reads in the row's name
 *          (`… · Beeline · 6 cells · 2 taken · ends at depth 9`), and
 *          its readout stands in the map's line (`ShellMap`).
 *          Pointing at a choice rings the cells it would rank first.
 *   Walls  on a shell that sends husks (`wax`): a bar of the walls kept
 *          against what a cell can hold, its −/+ steps, and `every`.
 *   Alarm  its number, with her next husk and the wax it takes small
 *          beside it.
 *
 * A cell's own walls and wax are that cell's reading, in the Inspector
 * (`wallsRow`). Every control asks `permits`. While a focus session or a
 * breather runs the controls are gone and their room kept (ADR 0025, Focus
 * keeps the panel; #386): the bars and numbers stay live, the aim in effect
 * is one word where its choices were, and `every` stays as a plain
 * mark while it is on.
 */
import { aimInEffect, AIMS, alarmReadout, beelineReadout, frontWord, keepReadout, ordersReadout, permits, waitsFor, wallsCapNow, type Action, type GameState, type Intent } from '../engine/engine';
import { CasteMark } from './CasteMark';
import { BELL, WALL } from './lineMarks';
import { Bar, inSession, MarkRow, share, Steps, Tag } from './MarkRow';
import { useRows } from './PanelRows';
import { Pennant } from './Pennant';
import { sender } from './send';

export interface FrontProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether her alarm and the walls-kept order show: once the page has disclosed them; unnamed, on a shell that sends husks. */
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
      {wax && <Walls state={s} send={send} />}
    </section>
  );
}

/** The aim: four choices in one row, the one in effect filled (ADR 0025). */
function AimRow({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const r = ordersReadout(s).aim;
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

/** The walls-kept order, and her alarm with her next husk (spec 04, Orders, Walls to keep; #344). */
function Walls({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const a = alarmReadout(s);
  if (a === null) return null;
  const k = keepReadout(s);
  const keep = s.orders.keep;
  const cap = wallsCapNow(s);
  // `every` off, the number kept starts at every wall a cell holds now; on, every wall it ever can.
  const every: Intent = { type: 'setKeep', keep: keep === 'all' ? cap : 'all' };
  const kept = keep === 'all' ? cap : keep;
  const husk = `next husk ${seconds(a.due)} · ${a.takes} wax`;
  return (
    <>
      <MarkRow
        class="walls"
        row="keep"
        reads={`${k.name} · ${k.value} · ${k.effect}`}
        mark={WALL}
        name="Walls"
        tag={
          <Tag s={s} label="Keep every wall a cell can hold" on={keep === 'all'} disabled={permits(s, every) !== true} onClick={() => send(every)}>
            every
          </Tag>
        }
        bar={<Bar fill={share(kept, cap)} />}
        count={String(Math.min(kept, cap))}
        of={`/ ${cap}`}
        steps={<Steps s={s} send={send} fewer={['Keep fewer walls', { type: 'setKeep', keep: kept - 1 }]} more={['Keep more walls', { type: 'setKeep', keep: kept + 1 }]} />}
      />
      <div class="mark-row alarm-row" role="group" aria-label={`Alarm · ${a.alarm} · ${husk}`} data-alarm={a.alarm}>
        <span class="mark">{BELL}</span>
        <span class="name">Alarm</span>
        <span class="husk">{husk}</span>
        <span class="count">
          <b>{a.alarm}</b>
        </span>
      </div>
    </>
  );
}
