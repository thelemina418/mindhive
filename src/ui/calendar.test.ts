/** The calendar's arithmetic on day keys (#659). */
import { describe, expect, it } from 'vitest';
import { dayAfter, dayName, monthAfter, monthName, weeksOf } from './calendar';

describe('the calendar', () => {
  it('holds a month in six weeks from the Monday on or before its first', () => {
    const december = weeksOf('2026-12');
    expect([december.length, december[0], december[1], december.at(-1)]).toEqual([42, '2026-11-30', '2026-12-01', '2027-01-10']);
    // A month that begins on a Monday begins the page, and one that begins on a Sunday ends its first week.
    expect([weeksOf('2027-02')[0], weeksOf('2027-08')[6]]).toEqual(['2027-02-01', '2027-08-01']);
  });

  it('counts days and months over a year’s end and a leap day', () => {
    expect([dayAfter('2026-12-31', 1), dayAfter('2028-03-01', -1), dayAfter('2026-12-29', -7)]).toEqual(['2027-01-01', '2028-02-29', '2026-12-22']);
    expect([monthAfter('2026-12', 1), monthAfter('2027-01', -1), monthAfter('2027-01', 1)]).toEqual(['2027-01', '2026-12', '2027-02']);
  });

  it('names a day with its year only in another year', () => {
    expect([monthName('2026-12'), dayName('2026-12-23', '2026-12-29'), dayName('2026-12-31', '2027-01-02')]).toEqual(['December 2026', 'Wednesday 23 December', 'Thursday 31 December 2026']);
  });
});
