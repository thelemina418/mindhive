/**
 * The Almanac's marks and bars (#407, item 7): the focus time drawn in the
 * Dance Floor's idiom (ADR 0024). A planet's focus time is drawn in that
 * planet's own hue, the Almanac's alone (DESIGN.md, The Side Rule), its
 * symbol in ink and its own line pattern laid over the hue, as the day view
 * draws it (`DayView.tsx`); the 30 days, all the time the hive is fed, in honey.
 */
import { span, wholeMinutes as minutes } from './format';
import { DayView, showDay, shownDay } from './DayView';
import { PLANET_SYMBOL, type AlmanacDay, type AlmanacStats, type GameState, type LocalDay, type Planet } from '../engine/engine';

/** Sums seconds. */
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/** A share of the fullest, as a height or width in percent, to a tenth. */
const pct = (n: number, most: number): string => `${most > 0 ? Math.round((Math.min(n, most) / most) * 1000) / 10 : 0}%`;

/** A planet's symbol, drawn in ink at a size it is read at, before whatever names it. */
export const Symbol = ({ planet }: { planet: Planet }) => <span class="planet-symbol">{PLANET_SYMBOL[planet]}</span>;

/**
 * A bar of focus time against its room (the panel's bar, DESIGN.md, The Row
 * Rule): a faint track filled from the left in honey, the planet's line
 * pattern laid over the fill. `over` marks the end where the count passes its
 * room (a day's intention met).
 */
export function FocusBar({ share, planet, over = false }: { share: number; planet: Planet; over?: boolean }) {
  return (
    <span class="focus-bar" data-over={over || undefined} aria-hidden="true">
      <i class="hatched" data-planet={planet} style={{ width: `${Math.round(Math.max(0, Math.min(1, share)) * 1000) / 10}%` }} />
    </span>
  );
}

/**
 * The last 30 days as one series of columns (the dataviz skill): a column of
 * honey a day on an ink baseline, scaled to the fullest day, whose minutes
 * label the top. The last 7 days stand in full honey, the older ones paler, as
 * honey pales on the map; today in honey's ink outline, named beneath. Each day
 * is a button that opens it in the day view, the day shown ringed. The history
 * is its table.
 */
function DaysChart({ days }: { days: readonly AlmanacDay[] }) {
  const most = Math.max(0, ...days.map((d) => d.seconds));
  const today = days.at(-1)?.seconds ?? 0;
  const last = days.length - 1;
  const shown = shownDay.value ?? days.at(-1)?.day;
  const label = `Focus per day, last 30 days. Most in a day: ${minutes(most)} min. Today: ${minutes(today)} min.`;
  return (
    <figure class="chart">
      <figcaption class="label">Last 30 days</figcaption>
      <div class="chart-plot">
        <span class="chart-max" aria-hidden="true">{`${minutes(most)} min`}</span>
        <div class="chart-bars" role="group" aria-label={label}>
          {/* A day with no time is a short faint tick on the baseline, so the chart reads as days, not as stray rules. */}
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              class={d.day === shown ? 'chart-day shown' : 'chart-day'}
              aria-label={`${d.day}, ${minutes(d.seconds)} min`}
              aria-pressed={d.day === shown}
              onClick={() => showDay(i === last ? null : d.day)}
            >
              <i
                class={[i === last ? 'today' : '', i > last - 7 ? 'week' : '', d.seconds > 0 ? '' : 'empty'].filter(Boolean).join(' ') || undefined}
                style={d.seconds > 0 ? { height: pct(d.seconds, most) } : undefined}
              />
            </button>
          ))}
        </div>
      </div>
      <div class="chart-axis" aria-hidden="true">
        <span>30 days ago</span>
        <span>today</span>
      </div>
    </figure>
  );
}

/**
 * A habit's last 30 days as a small bar strip (spec 03, Almanac): a column
 * a day in its planet's hue, oldest first, scaled to its fullest day; the
 * last 7 in the full hue, the older paler; a day with no time a faint tick. Its label reads
 * the 7- and 30-day totals.
 */
export function Strip({ name, planet, last7, last30 }: { name: string; planet: Planet; last7: readonly number[]; last30: readonly number[] }) {
  const most = Math.max(0, ...last30);
  const week = last30.length - last7.length;
  return (
    <p class="strip" data-planet={planet} role="img" aria-label={`${name}, last 30 days: 7 days · ${span(sum(last7))} · 30 days · ${span(sum(last30))}`}>
      {last30.map((seconds, i) => (
        <i key={i} class={[i >= week ? 'week' : '', seconds > 0 ? '' : 'empty'].filter(Boolean).join(' ') || undefined} style={seconds > 0 ? { height: pct(seconds, most) } : undefined} />
      ))}
    </p>
  );
}

/**
 * Each planet's time as a row of the panel's grammar: its symbol as the
 * mark, its name, a bar against the fullest planet in honey under the
 * planet's own line pattern, and its time as the count.
 */
function PlanetRows({ planets }: { planets: AlmanacStats['planets'] }) {
  const most = Math.max(0, ...planets.map((p) => p.seconds));
  return (
    <ul class="planet-rows">
      {planets.map(({ planet, seconds }) => (
        <li key={planet} class="stat planet">
          <span class="label">
            <Symbol planet={planet} /> {planet}
          </span>
          <FocusBar share={most > 0 ? seconds / most : 0} planet={planet} />
          <span class="value">{span(seconds)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The focus time as a whole: the three totals as large ledger figures under
 * their captions, the session count and the longest session beside the
 * group's caption as its fact; then each planet's time as a row of marks and
 * bars; then the 30-day chart and the day view beneath it.
 */
export function Stats({ stats, state, localDay }: { stats: AlmanacStats; state: GameState; localDay: LocalDay }) {
  const totals: [string, string][] = [
    ['All time', span(stats.total)],
    ['7 days', span(stats.week)],
    ['Today', span(stats.today)],
  ];
  const counts: [string, string][] = [
    ['Sessions', String(stats.sessions)],
    ['Longest', span(stats.longest)],
  ];
  return (
    <section class="stats" aria-labelledby="almanac-stats">
      <div class="group-head">
        <h3 id="almanac-stats">Focus</h3>
        <span class="stat-counts">
          {counts.map(([label, value]) => (
            <span key={label} class="stat">
              <span class="label">{label}</span>
              <span class="value">{value}</span>
            </span>
          ))}
        </span>
      </div>
      <div class="stat-grid">
        {totals.map(([label, value]) => (
          <div key={label} class="stat total">
            <span class="label">{label}</span>
            <span class="value">{value}</span>
          </div>
        ))}
      </div>
      {stats.planets.length > 0 && (
        <div class="planets">
          <h3>Planets</h3>
          <PlanetRows planets={stats.planets} />
        </div>
      )}
      <DaysChart days={stats.days} />
      <DayView state={state} localDay={localDay} />
    </section>
  );
}
