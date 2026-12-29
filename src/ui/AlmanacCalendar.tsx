/**
 * The Almanac's calendar (#659): one month, its weeks from Monday, each day a
 * button that opens it under the calendar. A day is filled from its foot by
 * its focus against the fullest day of the month: in honey, the time the hive
 * is fed, or in a planet's hue with its page open, that planet's time alone.
 * It goes back to the player's first day and no further than today. One day
 * takes the Tab key, the arrows go from it to the others.
 */
import { shownMonth, showDay } from './almanacPlace';
import { dayAfter, dayName, monthAfter, monthName, monthOf, WEEKDAYS, weeksOf } from './calendar';
import { wholeMinutes } from './format';
import type { Planet } from '../engine/engine';

export interface CalendarProps {
  /** Credited seconds by day: all focus, or the open planet's. */
  perDay: ReadonlyMap<string, number>;
  /** The planet whose page is open, or null. */
  planet: Planet | null;
  /** The player's first day. */
  first: string;
  today: string;
  /** The day shown under the calendar. */
  day: string;
}

/** How far each arrow goes, in days. */
const ARROWS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** A turn of the month: a drawn chevron, `by` months on. */
function Turn({ month, by, to }: { month: string; by: -1 | 1; to: boolean }) {
  return (
    <button type="button" class="turn" aria-label={by < 0 ? 'The month before' : 'The month after'} disabled={!to} onClick={() => (shownMonth.value = monthAfter(month, by))}>
      <svg viewBox="0 0 10 10" aria-hidden="true">
        <path d={by < 0 ? 'M6.5,1.5 L3,5 L6.5,8.5' : 'M3.5,1.5 L7,5 L3.5,8.5'} />
      </svg>
    </button>
  );
}

export function Calendar({ perDay, planet, first, today, day }: CalendarProps) {
  const month = shownMonth.value ?? monthOf(day);
  const days = weeksOf(month);
  const most = Math.max(0, ...days.filter((d) => monthOf(d) === month).map((d) => perDay.get(d) ?? 0));
  const open = (d: string) => d >= first && d <= today;
  // The day the Tab key stops on: the one shown, else the month's last that can be opened.
  const stop = days.includes(day) ? day : [...days].reverse().find(open);
  return (
    <section class="calendar" aria-labelledby="almanac-month">
      <div class="page-head">
        <Turn month={month} by={-1} to={month > monthOf(first)} />
        <h3 id="almanac-month" aria-live="polite">
          {monthName(month)}
        </h3>
        <Turn month={month} by={1} to={month < monthOf(today)} />
        {(day !== today || month !== monthOf(today)) && (
          <button type="button" class="to-today" onClick={() => showDay(null)}>
            Today
          </button>
        )}
      </div>
      <div
        class="weeks"
        role="group"
        aria-label={planet === null ? 'Focus by day' : `${planet}’s focus by day`}
        data-planet={planet ?? undefined}
        onKeyDown={(e) => {
          const from = (e.target as HTMLElement).dataset.day;
          const by = ARROWS[e.key];
          if (from === undefined || by === undefined) return;
          e.preventDefault();
          e.currentTarget.querySelector<HTMLElement>(`button[data-day="${dayAfter(from, by)}"]`)?.focus();
        }}
      >
        {WEEKDAYS.map((w) => (
          <span key={w} class="label" aria-hidden="true">
            {w.slice(0, 3)}
          </span>
        ))}
        {days.map((d) => {
          const seconds = perDay.get(d) ?? 0;
          const out = monthOf(d) !== month || undefined;
          const number = Number(d.slice(8));
          if (!open(d)) {
            return (
              <span key={d} class="day" data-out={out} aria-hidden="true">
                {number}
              </span>
            );
          }
          return (
            <button
              key={d}
              type="button"
              class="day"
              data-day={d}
              data-out={out}
              tabIndex={d === stop ? 0 : -1}
              aria-label={`${d === today ? 'Today' : dayName(d, today)}, ${wholeMinutes(seconds)} min`}
              aria-current={d === today ? 'date' : undefined}
              aria-pressed={d === day}
              onClick={() => showDay(d === today ? null : d)}
            >
              {seconds > 0 && <i style={{ height: `${Math.round(Math.max(0.08, Math.min(1, seconds / (most || seconds))) * 1000) / 10}%` }} />}
              <span>{number}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
