/**
 * A day's strip in the Almanac: its hours from the first it has a mark in to
 * the last, today's to the hour it has come to (`hoursOf`, #471, #659). Each
 * session is a block at the time it ran, flat in its planet's hue in an ink
 * outline, under that planet's symbol, so the hue is never the only sign of
 * the planet (#412). A breather is a lower block at its real length, with no
 * hue; away time held for the honesty report is hollow until answered. The
 * session or breather running now is paler, and ends in a heavy ink edge that
 * moves with the clock. The ledger under it says each in words, so the strip
 * is a picture and nothing on it is pressed.
 */
import { PLANET_SYMBOL, type DayView as Day } from '../engine/engine';

const HOUR = 3_600_000;

/**
 * The hours the strip runs over, counted from the day's start: from the hour
 * its first mark begins in to the end of its last's, or today, of the hour
 * now, so a day's marks fill the width (#471, #659).
 */
export function hoursOf(day: Day): { from: number; to: number } {
  const all = Math.round((day.end - day.start) / HOUR);
  const now = day.now === null ? [] : [day.now];
  if (day.blocks.length === 0 && day.now === null) return { from: 0, to: all };
  const first = Math.max(day.start, Math.min(...now, ...day.blocks.map((b) => b.start)));
  const last = Math.max(...now, ...day.blocks.map((b) => b.end));
  const from = Math.min(all - 1, Math.floor((first - day.start) / HOUR));
  return { from, to: Math.min(all, Math.max(from + 1, Math.ceil((last - day.start) / HOUR))) };
}

/* The strip's rows, in px: `now`, the symbols above the lane, the lane, then the hours. */
const LANE_TOP = 38;
const LANE_H = 40;
/** How far under the lane's top a breather's block begins: lower than a session's. */
const BREATHER_TOP = 14;
const HEIGHT = LANE_TOP + LANE_H + 20;

/** The strip, every position a share of its hours' width, so it fills its column without measuring. */
export function DayStrip({ day }: { day: Day }) {
  const { from, to } = hoursOf(day);
  const [start, end] = [day.start + from * HOUR, day.start + to * HOUR];
  const span = end - start;
  const pct = (ms: number) => `${(Math.min(span, Math.max(0, ms - start)) / span) * 100}%`;
  // An hour named every one, two or three, by how many the strip holds.
  const every = to - from <= 8 ? 1 : to - from <= 16 ? 2 : 3;
  // Breathers drawn last, so a short one at a block's edge stays on top.
  const order = day.blocks.map((b, i) => [b, i] as const).sort(([a], [b]) => Number(a.kind === 'breather') - Number(b.kind === 'breather'));
  return (
    <svg class="day-strip" width="100%" height={HEIGHT} aria-hidden="true">
      <line class="day-lane-top" x1="0" x2="100%" y1={LANE_TOP} y2={LANE_TOP} />
      <line class="day-baseline" x1="0" x2="100%" y1={LANE_TOP + LANE_H} y2={LANE_TOP + LANE_H} />
      {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((h) => {
        const x = pct(day.start + h * HOUR);
        const major = h % every === 0;
        return (
          <g key={h}>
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
        <g>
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
        const mark = { key: i, class: 'day-mark', 'data-kind': b.kind };
        // Now's edge: where what runs has come to, moving with the clock.
        const edge = b.kind === 'running' && <line class="day-edge" x1={pct(b.end)} x2={pct(b.end)} y1={LANE_TOP + (b.planet === null ? BREATHER_TOP : 0)} y2={LANE_TOP + LANE_H} />;
        if (b.kind === 'breather' || (b.kind === 'running' && b.planet === null)) {
          return (
            <g {...mark}>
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
            <text class="day-symbol" x={mid} y={LANE_TOP - 6} text-anchor="middle">
              {PLANET_SYMBOL[b.planet ?? 'Sun']}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
