import { signal } from '@preact/signals';
import { almanacNow, dayView, PLANET_SYMBOL, PLANETS, type DayBlock, type DayView as Day, type GameState, type LocalDay, type Planet } from '../engine/engine';

/**
 * The Almanac's day view: a strip of one local day, opened by
 * clicking a day in the 30-day chart: its 24 hours, or today's from the hour
 * of its first mark to the hour it has come to (`hoursOf`, #471). Each session is a block at the time it
 * ran, flat in its habit's planet's hue in an ink outline, under that planet's
 * symbol, so the hue is never the only sign of the planet (#412). A breather is a
 * lower block at its real length, with no hue; away time held for
 * the honesty report is hollow until answered. The session or breather
 * running now is paler, and ends in a heavy ink edge that moves with the clock. A planning view only: nothing
 * here touches the hive.
 */

/**
 * The day shown, as a `localDay` key, or null for today. UI state, never
 * saved: the view opens on today.
 */
export const shownDay = signal<string | null>(null);

/** The mark clicked for its line, by its day and place on the strip; UI state, never saved. */
const pickedMark = signal<{ day: string; index: number } | null>(null);

/** Shows `day` (null: today) in the day view. */
export function showDay(day: string | null): void {
  shownDay.value = day;
  pickedMark.value = null;
}

/** Ms into the day as `hh:mm`. */
const clockOf = (ms: number): string => {
  const m = Math.round(ms / 60_000);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** A mark's line: when it ran, what it was, and how long. */
function describe(b: DayBlock, day: Day): string {
  const time = `${clockOf(b.start - day.start)}–${b.kind === 'running' ? 'now' : clockOf(b.end - day.start)}`;
  const mins = `${Math.round((b.end - b.start) / 60_000)} min`;
  if (b.kind === 'breather') return `${time} · Breather · ${mins}`;
  if (b.kind === 'held') return `${time} · Away, not yet answered · ${mins}`;
  if (b.kind === 'running' && b.planet === null) return `${time} · Breather · ${mins} so far`;
  const who = b.habit ? `${b.habit} ${PLANET_SYMBOL[b.planet ?? 'Sun']}` : `No habit · ${PLANET_SYMBOL.Sun}`;
  return `${time} · ${who} · ${mins}${b.kind === 'running' ? ' so far' : ''}`;
}

const HOUR = 3_600_000;

/**
 * The hours the strip runs over, counted from the day's start: all of a past
 * day; today, from the hour its first mark begins in (now's, with none) to
 * the end of the hour now, so the day fills the width (#471).
 */
export function hoursOf(day: Day): { from: number; to: number } {
  const all = Math.round((day.end - day.start) / HOUR);
  if (day.now === null) return { from: 0, to: all };
  const first = Math.min(day.now, ...day.blocks.map((b) => b.start));
  const last = Math.max(day.now, ...day.blocks.map((b) => b.end));
  const from = Math.min(all - 1, Math.max(0, Math.floor((first - day.start) / HOUR)));
  return { from, to: Math.min(all, Math.max(from + 1, Math.ceil((last - day.start) / HOUR))) };
}

/* The strip's rows, in px: `now`, the symbols above the lane, the lane, then the hours. */
const LANE_TOP = 38;
const LANE_H = 40;
/** How far under the lane's top a breather's block begins: lower than a session's. */
const BREATHER_TOP = 14;
const HEIGHT = LANE_TOP + LANE_H + 20;

/** The strip, every position a share of its hours' width, so it fills its column without measuring. */
function Strip({ day }: { day: Day }) {
  const { from, to } = hoursOf(day);
  const [start, end] = [day.start + from * HOUR, day.start + to * HOUR];
  const span = end - start;
  const pct = (ms: number) => `${(Math.min(span, Math.max(0, ms - start)) / span) * 100}%`;
  // An hour named every one, two or three, by how many the strip holds.
  const every = to - from <= 8 ? 1 : to - from <= 16 ? 2 : 3;
  const picked = pickedMark.value?.day === day.day ? pickedMark.value.index : null;
  // Breathers drawn last, so a short one at a block's edge stays on top.
  const order = day.blocks.map((b, i) => [b, i] as const).sort(([a], [b]) => Number(a.kind === 'breather') - Number(b.kind === 'breather'));
  return (
    <svg class="day-strip" data-short={to - from <= 16 || undefined} width="100%" height={HEIGHT} role="group" aria-label={`The hours of ${day.day}`}>
      <line class="day-lane-top" x1="0" x2="100%" y1={LANE_TOP} y2={LANE_TOP} />
      <line class="day-baseline" x1="0" x2="100%" y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H} />
      {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((h) => {
        const x = pct(day.start + h * HOUR);
        const major = h % every === 0;
        return (
          <g key={h} aria-hidden="true">
            <line class={major ? 'day-tick major' : 'day-tick'} x1={x} x2={x} y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H + (major ? 6 : 3)} />
            {major && (
              <text class="day-axis" x={x} y={HEIGHT - 4} text-anchor={h === from ? 'start' : h === to ? 'end' : 'middle'}>
                {String(h).padStart(2, '0')}
              </text>
            )}
          </g>
        );
      })}
      {day.now !== null && (
        <g aria-hidden="true">
          <line class="day-now" x1={pct(day.now)} x2={pct(day.now)} y1={4} y2={LANE_TOP + LANE_H + 4} />
          {/* On a line of its own over the symbols, and on the side of its rule that has room. */}
          <text class="day-axis" x={pct(day.now)} dx={(day.now - start) / span > 0.9 ? -4 : 4} y={12} text-anchor={(day.now - start) / span > 0.9 ? 'end' : 'start'}>
            now
          </text>
        </g>
      )}
      {order.map(([b, i]) => {
        const x0 = pct(b.start);
        // At least a five-hundredth of the strip wide, so the shortest session is still drawn.
        const width = `${Math.max(1 / 480, (Math.min(b.end, end) - Math.max(b.start, start)) / span) * 100}%`;
        const mid = pct(b.start + (b.end - b.start) / 2);
        const on = picked === i;
        const pick = () => {
          pickedMark.value = on ? null : { day: day.day, index: i };
        };
        const mark = {
          key: i,
          role: 'button' as const,
          tabIndex: 0,
          class: on ? 'day-mark picked' : 'day-mark',
          'data-kind': b.kind,
          'aria-label': describe(b, day),
          'aria-pressed': on,
          onClick: pick,
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick();
            }
          },
        };
        // Now's edge: where what runs has come to, moving with the clock.
        const edge = b.kind === 'running' && <line class="day-edge" x1={pct(b.end)} x2={pct(b.end)} y1={LANE_TOP + (b.planet === null ? BREATHER_TOP : 0)} y2={LANE_TOP + LANE_H} />;
        if (b.kind === 'breather' || (b.kind === 'running' && b.planet === null)) {
          return (
            <g {...mark}>
              <rect class="day-hit" x={x0} y={LANE_TOP} width="6" height={LANE_H} transform="translate(-3 0)" />
              <rect class="day-breather" x={x0} y={LANE_TOP + BREATHER_TOP} width={width} height={LANE_H - BREATHER_TOP - 0.5} />
              {edge}
            </g>
          );
        }
        if (b.kind === 'held') {
          return (
            <g {...mark}>
              <rect class="day-held" x={x0} y={LANE_TOP + 0.5} width={width} height={LANE_H - 1} />
            </g>
          );
        }
        return (
          <g {...mark} data-planet={b.planet ?? undefined}>
            <rect class="day-block" x={x0} y={LANE_TOP + 0.5} width={width} height={LANE_H - 1} />
            {edge}
            <text class={b.habit ? 'day-symbol' : 'day-symbol no-habit'} x={mid} y={LANE_TOP - 6} text-anchor="middle">
              {PLANET_SYMBOL[b.planet ?? 'Sun']}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The key to the marks on the day shown: each planet there, its symbol, name and hue, then the held time and breathers if any. */
function Legend({ day }: { day: Day }) {
  const sessions = day.blocks.filter((b): b is Extract<DayBlock, { kind: 'session' }> => b.kind === 'session');
  const planets = PLANETS.filter((p) => sessions.some((b) => b.planet === p));
  const running = day.blocks.find((b) => b.kind === 'running');
  const swatch = (children: preact.ComponentChildren, planet?: Planet) => (
    <svg width="44" height="22" aria-hidden="true" data-planet={planet}>
      {children}
    </svg>
  );
  return (
    <ul class="day-legend">
      {planets.map((p) => (
        <li key={p}>
          {swatch(<rect class="day-block" x="0.5" y="0.5" width="43" height="21" />, p)}
          <span>{`${PLANET_SYMBOL[p]} ${p}`}</span>
        </li>
      ))}
      {day.blocks.some((b) => b.kind === 'held') && (
        <li>
          {swatch(<rect class="day-held" x="0.5" y="0.5" width="43" height="21" />)}
          <span>Away, not yet answered</span>
        </li>
      )}
      {day.blocks.some((b) => b.kind === 'breather') && (
        <li>
          {swatch(<rect class="day-breather" x="0.5" y="7.5" width="43" height="14" />)}
          <span>Breather</span>
        </li>
      )}
      {running?.kind === 'running' && (
        <li data-kind="running">
          {swatch(
            <>
              {running.planet === null ? <rect class="day-breather" x="0.5" y="7.5" width="42" height="14" /> : <rect class="day-block" x="0.5" y="0.5" width="42" height="21" />}
              <line class="day-edge" x1="42.5" x2="42.5" y1={running.planet === null ? 7 : 0} y2="22" />
            </>,
            running.planet ?? undefined,
          )}
          <span>{running.planet === null ? 'Breather now' : `${PLANET_SYMBOL[running.planet]} now`}</span>
        </li>
      )}
    </ul>
  );
}

/** The day view: the day shown, its credited time, its strip, the clicked mark's line and the key. */
export function DayView({ state, localDay }: { state: GameState; localDay: LocalDay }) {
  const today = localDay(almanacNow(state));
  const day = dayView(state, localDay, shownDay.value ?? today);
  const credited = day.blocks.reduce((sum, b) => sum + (b.kind === 'session' ? b.credited : 0), 0);
  const count = day.blocks.filter((b) => b.kind === 'session').length;
  const picked = pickedMark.value?.day === day.day ? day.blocks[pickedMark.value.index] : undefined;
  return (
    <section class="day-view" aria-labelledby="almanac-day">
      <h3 id="almanac-day">
        {day.now === null ? day.day : `${day.day} · today`}
        <span class="day-sum">{` · ${Math.round(credited / 60)} min · ${count} ${count === 1 ? 'session' : 'sessions'}`}</span>
      </h3>
      <div class="day-strip-wrap">
        <Strip day={day} />
      </div>
      {/* Inspection is a click, never a tooltip: the clicked mark's line. */}
      <p class="readout day-readout">{picked ? describe(picked, day) : day.blocks.length ? 'Click a mark for its line.' : 'Nothing on this day.'}</p>
      <Legend day={day} />
    </section>
  );
}
