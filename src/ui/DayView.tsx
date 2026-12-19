import { signal } from '@preact/signals';
import { almanacNow, dayView, PLANET_SYMBOL, PLANETS, type DayBlock, type DayView as Day, type GameState, type LocalDay, type Planet } from '../engine/engine';

/**
 * The Almanac's day view: a 24-hour strip of one local day, opened by
 * clicking a day in the 30-day chart. Each session is a block of honey at the
 * time it ran, its habit's planet's own hatching laid over it in ink, under
 * that planet's symbol. Breathers are thin ticks; away time held for
 * the honesty report is hollow until answered. A planning view only: nothing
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

/** Each planet's pattern, named for the legend and for a screen reader. */
const HATCH: Record<Planet, string> = {
  Saturn: 'cross-hatched',
  Jupiter: 'upright lines',
  Mars: 'diagonal lines',
  Sun: 'stipple',
  Venus: 'waves',
  Mercury: 'zigzag',
  Moon: 'level lines',
};

/** The pattern a planet's blocks are filled with. */
/** The mark that reads on each planet's hue: `her` (the light mark) on the dark hues, `honey` (the dark mark) on the light ones. */
const ON_PLANET: Record<Planet, 'her' | 'honey'> = { Saturn: 'her', Jupiter: 'her', Mars: 'her', Sun: 'honey', Venus: 'her', Mercury: 'honey', Moon: 'honey' };

export const hatchId = (planet: Planet): string => `day-hatch-${planet}`;

/** Each planet's line pattern as an SVG pattern, line work in ink on the honey a session is drawn on. */
function HatchPatterns() {
  // Each pattern's line work in the mark that reads on its planet's hue (almanac.css): a pattern is drawn where it is defined, so it cannot inherit the block's.
  const on = (p: Planet) => `var(--on-${ON_PLANET[p]})`;
  const lineOf = (p: Planet) => ({ stroke: on(p), 'stroke-width': 0.9, fill: 'none', opacity: 0.6 }) as const;
  return (
    <defs>
      <pattern id={hatchId('Saturn')} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0.5H6M0.5 0V6" {...lineOf('Saturn')} />
      </pattern>
      <pattern id={hatchId('Jupiter')} width="4" height="6" patternUnits="userSpaceOnUse">
        <path d="M1 0V6" {...lineOf('Jupiter')} />
      </pattern>
      <pattern id={hatchId('Mars')} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M1 0V5" {...lineOf('Mars')} stroke-width={1.2} />
      </pattern>
      <pattern id={hatchId('Sun')} width="3.5" height="3.5" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.75" fill={on('Sun')} opacity={0.6} />
        <circle cx="2.75" cy="2.75" r="0.75" fill={on('Sun')} opacity={0.6} />
      </pattern>
      <pattern id={hatchId('Venus')} width="10" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 2.5Q2.5 0 5 2.5T10 2.5" {...lineOf('Venus')} />
      </pattern>
      <pattern id={hatchId('Mercury')} width="6" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 4L3 1L6 4" {...lineOf('Mercury')} />
      </pattern>
      <pattern id={hatchId('Moon')} width="6" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 2.5H6" {...lineOf('Moon')} />
      </pattern>
    </defs>
  );
}

/** Ms into the day as `hh:mm`. */
const clockOf = (ms: number): string => {
  const m = Math.round(ms / 60_000);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** A mark's line: when it ran, what it was, and how long. */
function describe(b: DayBlock, day: Day): string {
  const time = `${clockOf(b.start - day.start)}–${clockOf(b.end - day.start)}`;
  const mins = `${Math.round((b.end - b.start) / 60_000)} min`;
  if (b.kind === 'breather') return `${time} · Breather · ${mins}`;
  if (b.kind === 'held') return `${time} · Away, not yet answered · ${mins}`;
  const who = b.habit ? `${b.habit} ${PLANET_SYMBOL[b.planet]}` : `No habit · ${PLANET_SYMBOL.Sun}`;
  return `${time} · ${who} · ${mins}`;
}

/* The strip's rows, in px: the symbols above the lane, the lane, then the hours. */
const LANE_TOP = 26;
const LANE_H = 40;
const HEIGHT = LANE_TOP + LANE_H + 20;

/** The 24-hour strip, every position a share of the day's width, so it fills its column without measuring. */
function Strip({ day }: { day: Day }) {
  const span = day.end - day.start;
  const pct = (ms: number) => `${(Math.min(span, Math.max(0, ms - day.start)) / span) * 100}%`;
  const hours = Math.round(span / 3_600_000);
  const picked = pickedMark.value?.day === day.day ? pickedMark.value.index : null;
  // Breathers drawn last, so a tick at a block's edge stays on top.
  const order = day.blocks.map((b, i) => [b, i] as const).sort(([a], [b]) => Number(a.kind === 'breather') - Number(b.kind === 'breather'));
  return (
    <svg class="day-strip" width="100%" height={HEIGHT} role="group" aria-label={`The hours of ${day.day}`}>
      <HatchPatterns />
      <line class="day-lane-top" x1="0" x2="100%" y1={LANE_TOP} y2={LANE_TOP} />
      <line class="day-baseline" x1="0" x2="100%" y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H} />
      {Array.from({ length: hours + 1 }, (_, h) => {
        const x = pct(day.start + h * 3_600_000);
        const major = h % 3 === 0;
        return (
          <g key={h} aria-hidden="true">
            <line class={major ? 'day-tick major' : 'day-tick'} x1={x} x2={x} y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H + (major ? 6 : 3)} />
            {major && (
              <text class="day-axis" x={x} y={HEIGHT - 4} text-anchor={h === 0 ? 'start' : h === hours ? 'end' : 'middle'}>
                {String(h).padStart(2, '0')}
              </text>
            )}
          </g>
        );
      })}
      {day.now !== null && (
        <g aria-hidden="true">
          <line class="day-now" x1={pct(day.now)} x2={pct(day.now)} y1={LANE_TOP - 4} y2={LANE_TOP + LANE_H + 4} />
          <text class="day-axis" x={pct(day.now)} dx="3" y={LANE_TOP - 6}>
            now
          </text>
        </g>
      )}
      {order.map(([b, i]) => {
        const x0 = pct(b.start);
        // At least a twentieth of an hour wide, so the shortest session is still drawn.
        const width = `${Math.max(1 / 480, (Math.min(b.end, day.end) - Math.max(b.start, day.start)) / span) * 100}%`;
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
        if (b.kind === 'breather') {
          return (
            <g {...mark}>
              <rect class="day-hit" x={x0} y={LANE_TOP} width="6" height={LANE_H} transform="translate(-3 0)" />
              <line class="day-breather" x1={x0} x2={x0} y1={LANE_TOP + 8} y2={LANE_TOP + LANE_H} />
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
          <g {...mark} data-planet={b.planet}>
            <rect class="day-ground" x={x0} y={LANE_TOP + 0.5} width={width} height={LANE_H - 1} />
            <rect class="day-block" x={x0} y={LANE_TOP + 0.5} width={width} height={LANE_H - 1} fill={`url(#${hatchId(b.planet)})`} data-planet={b.planet} />
            <text class={b.habit ? 'day-symbol' : 'day-symbol no-habit'} x={mid} y={LANE_TOP - 6} text-anchor="middle">
              {PLANET_SYMBOL[b.planet]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The key to the marks on the day shown: each planet's pattern there, then the held time and breathers if any. */
function Legend({ day }: { day: Day }) {
  const sessions = day.blocks.filter((b): b is Extract<DayBlock, { kind: 'session' }> => b.kind === 'session');
  const planets = PLANETS.filter((p) => sessions.some((b) => b.planet === p));
  const swatch = (children: preact.ComponentChildren, planet?: Planet) => (
    <svg width="44" height="22" aria-hidden="true" data-planet={planet}>
      {children}
    </svg>
  );
  return (
    <ul class="day-legend">
      {planets.map((p) => (
        <li key={p}>
          {swatch(
            <>
              <rect class="day-ground" x="0.5" y="0.5" width="43" height="21" />
              <rect class="day-block" x="0.5" y="0.5" width="43" height="21" fill={`url(#${hatchId(p)})`} />
            </>,
            p,
          )}
          <span>{`${PLANET_SYMBOL[p]} ${p} · ${HATCH[p]}`}</span>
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
          {swatch(<line class="day-breather" x1="22" x2="22" y1="5" y2="22" />)}
          <span>Breather</span>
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
