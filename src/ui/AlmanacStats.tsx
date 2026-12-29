/**
 * The Almanac's figures and bars (#407, item 7; #659). A planet's focus time
 * is drawn in that planet's own hue (DESIGN.md, The Side Rule), flat, its
 * symbol in ink beside it, so the hue is never the only sign of it.
 */
import { span, wholeMinutes as minutes } from './format';
import { PLANET_SYMBOL, type AlmanacPlanet, type AlmanacStats, type Planet } from '../engine/engine';

/** Sums seconds. */
export const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/** A share of the fullest, as a height or width in percent, to a tenth. */
const pct = (n: number, most: number): string => `${most > 0 ? Math.round((Math.min(n, most) / most) * 1000) / 10 : 0}%`;

/** A planet's symbol, drawn in ink at a size it is read at, before whatever names it. */
export const Symbol = ({ planet }: { planet: Planet }) => <span class="planet-symbol">{PLANET_SYMBOL[planet]}</span>;

/**
 * A bar of focus time against its room (the panel's bar, DESIGN.md, The Row
 * Rule): a faint track filled from the left flat in the planet's hue.
 * `over` marks the end where the count passes its
 * room (a day's intention met).
 */
export function FocusBar({ share, planet, over = false }: { share: number; planet: Planet; over?: boolean }) {
  return (
    <span class="focus-bar" data-over={over || undefined} aria-hidden="true">
      <i class="fill" data-planet={planet} style={{ width: `${Math.round(Math.max(0, Math.min(1, share)) * 1000) / 10}%` }} />
    </span>
  );
}

/** Three figures under their captions, as the top strip's are: all focus, or one planet's. */
export function Figures({ figures }: { figures: readonly (readonly [string, string])[] }) {
  return (
    <div class="stat-grid">
      {figures.map(([label, value]) => (
        <div key={label} class="stat total">
          <span class="label">{label}</span>
          <span class="value">{value}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * A planet's 30 days as a small bar strip (spec 03, Almanac): a column a day
 * in its hue, oldest first, scaled to its fullest day, from its first
 * session's day, the days not yet come a fainter tick at the right, until it
 * spans the last 30 (#412); the last 7 in the full hue, the older paler; a day
 * with no time a faint tick. Its label reads the 7-day total and the strip's.
 */
export function Strip({ planet, last7, days, toCome }: { planet: Planet; last7: readonly number[]; days: readonly number[]; toCome: number }) {
  const most = Math.max(0, ...days);
  const week = days.length - 7;
  const n = days.length;
  const label =
    toCome === 0
      ? `${planet}, last 30 days: 7 days · ${span(sum(last7))} · 30 days · ${span(sum(days))}`
      : most === 0
        ? `${planet}, no time yet`
        : n === 1
          ? `${planet}, its first day, today: ${span(sum(days))}`
          : `${planet}, ${n} days from its first session: 7 days · ${span(sum(last7))} · ${n} days · ${span(sum(days))}`;
  return (
    <figure class="days-strip">
      <figcaption class="label">{toCome === 0 ? 'Last 30 days' : n === 1 ? 'First day' : `First ${n} days`}</figcaption>
      <p class="strip" data-planet={planet} role="img" aria-label={label}>
        {days.map((seconds, i) => (
          <i key={i} class={[i >= week ? 'week' : '', seconds > 0 ? '' : 'empty'].filter(Boolean).join(' ') || undefined} style={seconds > 0 ? { height: pct(seconds, most) } : undefined} />
        ))}
        {Array.from({ length: toCome }, (_, i) => (
          <i key={`to-come-${i}`} class="to-come" aria-hidden="true" />
        ))}
      </p>
    </figure>
  );
}

/** The share of all focus a planet needs for its symbol to stand under its part, and for its percent beside it. */
const NAMED = 0.04;
const COUNTED = 0.09;

/** All focus as one bar, split between the planets in Tree order, each part's symbol and percent under it where there is room for them. */
function Split({ planets, total }: { planets: readonly AlmanacPlanet[]; total: number }) {
  const parts = planets.filter((p) => p.total > 0);
  if (parts.length === 0) return null;
  const share = (p: AlmanacPlanet) => `${Math.round((p.total / total) * 100)}%`;
  return (
    <div class="split" role="img" aria-label={`All focus by planet: ${parts.map((p) => `${p.planet} ${share(p)}`).join(', ')}`}>
      {parts.map((p) => (
        <span key={p.planet} data-planet={p.planet} style={{ flexGrow: p.total }}>
          <i />
          {p.total / total >= NAMED && <Symbol planet={p.planet} />}
          {p.total / total >= COUNTED && share(p)}
        </span>
      ))}
    </div>
  );
}

/** Today against each intention set: the planet, a bar whose end is marked once it is met, and the minutes. */
function Intentions({ planets }: { planets: readonly AlmanacPlanet[] }) {
  const set = planets.filter((p) => p.intention !== null);
  if (set.length === 0) return null;
  return (
    <section class="intentions" aria-labelledby="almanac-intentions">
      <h4 id="almanac-intentions" class="label">
        Intentions today
      </h4>
      <ul>
        {set.map((p) => (
          <li key={p.planet}>
            <span>
              <Symbol planet={p.planet} /> {p.planet}
            </span>
            <FocusBar share={p.today / (p.intention! * 60)} planet={p.planet} over={p.today >= p.intention! * 60} />
            <span class="value">{`${minutes(p.today)} / ${p.intention} min`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** All focus, under the comb while no planet's page is open: its three figures, how it is split between the planets, and today's intentions. */
export function AllFocus({ stats, planets }: { stats: AlmanacStats; planets: readonly AlmanacPlanet[] }) {
  return (
    <section class="planet-page" aria-labelledby="almanac-focus">
      <div class="page-head">
        <h3 id="almanac-focus">All focus</h3>
        <span class="fact">{`${stats.sessions} ${stats.sessions === 1 ? 'session' : 'sessions'} · longest ${span(stats.longest)}`}</span>
      </div>
      <Figures
        figures={[
          ['All time', span(stats.total)],
          ['7 days', span(stats.week)],
          ['Today', span(stats.today)],
        ]}
      />
      <Split planets={planets} total={stats.total} />
      <Intentions planets={planets} />
    </section>
  );
}
