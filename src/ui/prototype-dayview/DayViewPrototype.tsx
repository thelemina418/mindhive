/**
 * PROTOTYPE (spec 15, ticket #129). Throwaway; lives only on branch
 * t3/spec15-t6-prototype and is never merged.
 *
 * Question: in the Almanac's day view, should a session block wear
 *   (a) its habit's planet's own engraved hatching or stipple, in gold, with its glyph, or
 *   (b) its planet's traditional colour (an Almanac-only exception to the hue rule), always with its glyph?
 * Both treatments on one page, switched by `?variant=a|b`, the bottom bar or ← →.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PLANET_SYMBOL, type Planet } from '../../engine/hive';
import { creditedMinutes, DAYS, type Entry, type MockDay } from './mock';

export type Variant = 'a' | 'b';
export const VARIANTS: readonly { key: Variant; name: string }[] = [
  { key: 'a', name: 'Engraved hatching in gold' },
  { key: 'b', name: 'Traditional planet colours' },
];

const ORDER: Planet[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];

/** (b): the Golden Dawn's King scale, lifted to read on the near-black ground. */
const COLOUR: Record<Planet, string> = {
  Saturn: '#6f63d0', // indigo
  Jupiter: '#a463dc', // violet
  Mars: '#e0473c', // scarlet
  Sun: '#f0932b', // orange
  Venus: '#34b06c', // emerald
  Mercury: '#e6d64c', // yellow
  Moon: '#5aa6e6', // blue
};

/** (a): each planet's engraving, as an SVG pattern in gold. */
const HATCH_NAME: Record<Planet, string> = {
  Saturn: 'grid cross-hatch',
  Jupiter: 'upright lines',
  Mars: 'diagonal lines',
  Sun: 'fine stipple',
  Venus: 'waves',
  Mercury: 'zigzag',
  Moon: 'level lines',
};

function HatchPatterns() {
  const s = { stroke: 'var(--gold)', 'stroke-width': 0.9, fill: 'none' } as const;
  return (
    <defs>
      <pattern id="h-Saturn" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0.5H6M0.5 0V6" {...s} />
      </pattern>
      <pattern id="h-Jupiter" width="4" height="6" patternUnits="userSpaceOnUse">
        <path d="M1 0V6" {...s} />
      </pattern>
      <pattern id="h-Mars" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M1 0V5" {...s} stroke-width={1.2} />
      </pattern>
      <pattern id="h-Sun" width="3.5" height="3.5" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.75" fill="var(--gold)" />
        <circle cx="2.75" cy="2.75" r="0.75" fill="var(--gold)" />
      </pattern>
      <pattern id="h-Venus" width="10" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 2.5Q2.5 0 5 2.5T10 2.5" {...s} />
      </pattern>
      <pattern id="h-Mercury" width="6" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 4L3 1L6 4" {...s} />
      </pattern>
      <pattern id="h-Moon" width="6" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 2.5H6" {...s} />
      </pattern>
    </defs>
  );
}

const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** The planet whose treatment a block wears: its habit's, or ☉ for a session with no habit (as the history names it). */
const treatmentPlanet = (habit: { planet: Planet } | null): Planet => habit?.planet ?? 'Sun';

/** The fill and stroke a block wears in a treatment. */
function paint(variant: Variant, planet: Planet) {
  return variant === 'a'
    ? { fill: `url(#h-${planet})`, stroke: 'var(--gold)', glyph: 'var(--gold)' }
    : { fill: COLOUR[planet], stroke: COLOUR[planet], glyph: COLOUR[planet] };
}

function describe(e: Entry): string {
  const time = `${hhmm(e.start)}–${hhmm(e.end)}`;
  const mins = `${e.end - e.start} min`;
  if (e.kind === 'breather') return `${time} · Breather · ${mins}`;
  if (e.kind === 'held' && !e.answered) return `${time} · Held away · ${mins} · not yet answered`;
  const { habit, hour } = e.kind === 'session' ? e : e.answered!;
  const who = habit ? `${habit.name} ${PLANET_SYMBOL[habit.planet]}` : `No habit`;
  const away = e.kind === 'held' ? 'Away, answered Working · ' : '';
  return `${time} · ${away}${who} · Hour ${PLANET_SYMBOL[hour]} · ${mins}`;
}

const LANE_TOP = 26;
const LANE_H = 40;
const HOUR_ROW = 22;
const AXIS_H = 20;
const HEIGHT = LANE_TOP + LANE_H + HOUR_ROW + AXIS_H;

/** The 24-hour strip. */
function Strip({ day, variant, picked, pick }: { day: MockDay; variant: Variant; picked: number | null; pick: (i: number | null) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useLayoutEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(() => setWidth(Math.max(720, el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pad = 12;
  const x = (m: number) => pad + (m / 1440) * (width - 2 * pad);

  return (
    <div class="pdv-strip-wrap" ref={wrap}>
      <svg width={width} height={HEIGHT} class="pdv-strip" role="img" aria-label={`Day strip, ${day.label}`}>
        <HatchPatterns />
        {/* The lane: a faint rule above and the baseline below. */}
        <line x1={x(0)} x2={x(1440)} y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H} stroke="var(--gold)" stroke-width={1} />
        <line x1={x(0)} x2={x(1440)} y1={LANE_TOP} y2={LANE_TOP} stroke="var(--gold)" stroke-width={0.5} opacity={0.2} />
        {/* Hour ticks, labelled every three hours. */}
        {Array.from({ length: 25 }, (_, h) => (
          <g key={h}>
            <line x1={x(h * 60)} x2={x(h * 60)} y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H + (h % 3 === 0 ? 6 : 3)} stroke="var(--gold)" stroke-width={0.6} opacity={h % 3 === 0 ? 0.8 : 0.4} />
            {h % 3 === 0 && (
              <text x={x(h * 60)} y={HEIGHT - 4} class="pdv-axis" text-anchor="middle">
                {String(h % 24).padStart(2, '0')}
              </text>
            )}
          </g>
        ))}
        {/* Today: the part of the day still to come is faint, past a dashed now line. */}
        {day.now !== null && (
          <g>
            <line x1={x(day.now)} x2={x(day.now)} y1={LANE_TOP - 4} y2={LANE_TOP + LANE_H + 4} stroke="var(--gold)" stroke-width={1} stroke-dasharray="2 2" />
            <text x={x(day.now) + 3} y={LANE_TOP - 6} class="pdv-axis" opacity={0.7}>
              now
            </text>
          </g>
        )}
        {/* Breathers drawn last, so a tick at a block's edge stays on top. */}
        {[...day.entries.map((e, i) => [e, i] as const)].sort(([a], [b]) => Number(a.kind === 'breather') - Number(b.kind === 'breather')).map(([e, i]) => {
          const x0 = x(e.start);
          const w = Math.max(1, x(e.end) - x0);
          const mid = x0 + w / 2;
          const on = picked === i;
          const select = () => pick(on ? null : i);
          const key = (ev: KeyboardEvent) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              select();
            }
          };
          if (e.kind === 'breather') {
            return (
              <g key={i} class="pdv-hit" role="button" tabIndex={0} aria-label={describe(e)} onClick={select} onKeyDown={key}>
                <rect x={x0 - 3} y={LANE_TOP} width={6} height={LANE_H} fill="transparent" />
                <line x1={x0} x2={x0} y1={LANE_TOP + 8} y2={LANE_TOP + LANE_H} stroke="var(--gold)" stroke-width={on ? 2 : 1} opacity={0.7} />
              </g>
            );
          }
          if (e.kind === 'held' && !e.answered) {
            // Held away time, not yet answered: hollow, a dashed outline and nothing inside.
            return (
              <g key={i} class="pdv-hit" role="button" tabIndex={0} aria-label={describe(e)} onClick={select} onKeyDown={key}>
                <rect x={x0 + 0.5} y={LANE_TOP + 0.5} width={w - 1} height={LANE_H - 1} fill="transparent" stroke="var(--gold)" stroke-width={on ? 1.6 : 0.8} stroke-dasharray="3 3" opacity={0.8} />
                <text x={mid} y={LANE_TOP - 6} class="pdv-glyph" text-anchor="middle" fill="var(--gold)" opacity={0.6}>
                  ?
                </text>
              </g>
            );
          }
          const { habit, hour } = e.kind === 'session' ? e : e.answered!;
          const planet = treatmentPlanet(habit);
          const p = paint(variant, planet);
          const differs = hour !== planet;
          return (
            <g key={i} class="pdv-hit" role="button" tabIndex={0} aria-label={describe(e)} onClick={select} onKeyDown={key}>
              <rect
                x={x0 + 0.5}
                y={LANE_TOP + 0.5}
                width={w - 1}
                height={LANE_H - 1}
                fill={p.fill}
                fill-opacity={variant === 'b' ? 0.75 : 1}
                stroke={p.stroke}
                stroke-width={on ? 2 : 0.9}
                // Answered away time keeps a hint of where it came from: a dotted outline.
                stroke-dasharray={e.kind === 'held' ? '1 2' : undefined}
              />
              {/* The habit's planet's glyph rides above the block. */}
              <text x={mid} y={LANE_TOP - 6} class="pdv-glyph" text-anchor="middle" fill={p.glyph} opacity={habit ? 1 : 0.55}>
                {PLANET_SYMBOL[planet]}
              </text>
              {/* The Hour, only where it differs: a small ringed glyph below, as the planet row rings the Hour. */}
              {differs && (
                <g>
                  <circle cx={mid} cy={LANE_TOP + LANE_H + 11} r={7} fill="var(--ground)" stroke="var(--gold)" stroke-width={0.7} />
                  <text x={mid} y={LANE_TOP + LANE_H + 14.5} class="pdv-hour" text-anchor="middle" fill={variant === 'b' ? COLOUR[hour] : 'var(--gold)'}>
                    {PLANET_SYMBOL[hour]}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Every planet's treatment, side by side, so the seven can be told apart. */
function Legend({ variant }: { variant: Variant }) {
  return (
    <ul class="pdv-legend">
      {ORDER.map((planet) => {
        const p = paint(variant, planet);
        return (
          <li key={planet}>
            <svg width="44" height="22" aria-hidden="true">
              <HatchPatterns />
              <rect x="0.5" y="0.5" width="43" height="21" fill={p.fill} fill-opacity={variant === 'b' ? 0.75 : 1} stroke={p.stroke} stroke-width="0.9" />
            </svg>
            <span style={{ color: p.glyph }}>{PLANET_SYMBOL[planet]}</span>
            <span class="label">{variant === 'a' ? `${planet} · ${HATCH_NAME[planet]}` : planet}</span>
          </li>
        );
      })}
      <li>
        <svg width="44" height="22" aria-hidden="true">
          <rect x="0.5" y="0.5" width="43" height="21" fill="none" stroke="var(--gold)" stroke-width="0.8" stroke-dasharray="3 3" />
        </svg>
        <span class="label">Held away, unanswered</span>
      </li>
      <li>
        <svg width="44" height="22" aria-hidden="true">
          <line x1="22" x2="22" y1="5" y2="22" stroke="var(--gold)" opacity="0.7" />
        </svg>
        <span class="label">Breather</span>
      </li>
      <li>
        <svg width="44" height="22" aria-hidden="true">
          <circle cx="22" cy="11" r="7" fill="none" stroke="var(--gold)" stroke-width="0.7" />
          <text x="22" y="14.5" class="pdv-hour" text-anchor="middle" fill="var(--gold)">♃</text>
        </svg>
        <span class="label">Hour, where it differs</span>
      </li>
    </ul>
  );
}

/** The 30-day chart as the Almanac draws it, each day now a button that opens the strip. */
function DaysChart({ chosen, choose }: { chosen: number; choose: (i: number) => void }) {
  const mins = DAYS.map(creditedMinutes);
  const most = Math.max(1, ...mins);
  return (
    <figure class="chart">
      <figcaption class="label">Last 30 days · click a day</figcaption>
      <div class="chart-plot">
        <span class="chart-max">{`${most} min`}</span>
        <div class="chart-bars pdv-bars">
          {DAYS.map((d, i) => (
            <button
              key={i}
              type="button"
              class={['pdv-day', i === chosen ? 'chosen' : '', mins[i]! > 0 ? '' : 'empty'].filter(Boolean).join(' ')}
              aria-label={`${d.label}, ${mins[i]} min`}
              aria-pressed={i === chosen}
              onClick={() => choose(i)}
            >
              <i style={mins[i]! > 0 ? { height: `${(mins[i]! / most) * 100}%` } : undefined} />
            </button>
          ))}
        </div>
      </div>
      <div class="chart-axis">
        <span>30 days ago</span>
        <span>today</span>
      </div>
    </figure>
  );
}

export function DayViewPrototype({ variant }: { variant: Variant }) {
  const [chosen, setChosen] = useState(DAYS.length - 1);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [chosen]);
  const day = DAYS[chosen]!;
  const mins = creditedMinutes(day);
  const sessions = day.entries.filter((e) => e.kind === 'session').length;
  const pickedEntry = picked === null ? null : day.entries[picked]!;
  return (
    <main class="almanac pdv">
      <p class="pdv-banner label">Prototype · spec 15 ticket 6 · mock data · never merged</p>
      <DaysChart chosen={chosen} choose={setChosen} />
      <section class="pdv-day-view" aria-label="Day view">
        <h3 class="pdv-title">
          {day.label}
          {chosen === DAYS.length - 1 ? ' · today' : ''}
          <span class="pdv-sum">{` · ${Math.floor(mins / 60)} h ${mins % 60} min · ${sessions} sessions`}</span>
        </h3>
        <Strip day={day} variant={variant} picked={picked} pick={setPicked} />
        {/* Inspection is a click, never a tooltip: the picked block's line. */}
        <p class="readout pdv-readout">{pickedEntry ? describe(pickedEntry) : day.entries.length ? 'Click a block for its line.' : 'Nothing on this day.'}</p>
        <Legend variant={variant} />
      </section>
    </main>
  );
}
