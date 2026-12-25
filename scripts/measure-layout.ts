/**
 * The layout check (#299; DESIGN.md, The No-Shift Rule), over the boxes
 * `npm run measure -- --layout` sampled from the hive screen: nothing on it
 * changes size or position when a number, mode or selection changes. Every
 * region in `REGIONS` keeps, in every sampled frame, the box it had in the
 * first, to within `TOLERANCE` px. A region missing from a frame fails too.
 *
 * It also asks that the run covered what it claims: that the honey crossed a
 * digit boundary (its stored amount gained a digit) while it was watched.
 */

/** A region the check watches: what it is called in the report, and the selector that finds it. */
export interface Region {
  readonly name: string;
  readonly selector: string;
}

/**
 * The hive screen's fixed slots, in the frame #301 gave it and #368
 * rearranged: the session's control and the ledger's slots on the top strip,
 * the front's word beside the Front group's caption, the map and its line
 * beneath, the session's line along the map's foot (#370), the Inspector's
 * block in the map's foot (#323 had it a strip under the ledger), and the
 * column's one panel. In focus and a breather the panel is the tending panel
 * with its controls gone (ADR 0025; #386), so its Bees, Honey, Buildings and Front groups and
 * the front's word are watched in every mode, as is the mix of castes under the
 * bee count. A later layout changes the frame, not this list's meaning: keep
 * each region's name and point its selector at the new markup.
 */
export const REGIONS: readonly Region[] = [
  { name: 'session bar', selector: '.session-bar' },
  { name: 'ledger', selector: '.ledgers' },
  { name: 'Honey slot', selector: '.ledger[data-slot="honey"]' },
  { name: 'Bees slot', selector: '.ledger[data-slot="bees"]' },
  { name: 'front slot', selector: '.front-word[data-slot="front"]' },
  { name: 'map', selector: 'svg.map' },
  { name: "map's line", selector: '.map-tools' },
  { name: 'Inspector', selector: '.inspector' },
  { name: 'panel', selector: '.column .panel' },
  { name: "session's line", selector: '.session-line' },
  { name: 'mix of castes', selector: '.ledger[data-slot="bees"] .mix-strip' },
  { name: 'Bees group', selector: '.column .panel .group.bees' },
  { name: 'Honey group', selector: '.column .panel .group.honey-group' },
  { name: 'Buildings group', selector: '.column .panel .group.buildings' },
  { name: 'Front group', selector: '.column .panel .group.front' },
];

/** How far, in CSS px, an edge may move before it counts: sub-pixel rounding, not a shift. */
export const TOLERANCE = 0.5;

/** A region's box in the page, CSS px. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** One sampled frame: the step of the run it was in, when (ms since the run began), each region's box (null when absent), and the ledger's honey, `1 204 · +2.0/s`. */
export interface Sample {
  readonly step: string;
  readonly ms: number;
  readonly boxes: Readonly<Record<string, Box | null>>;
  readonly honey: string;
}

/** A region that moved, resized or went missing: the first frame it did in a step, and in how many frames of that step. */
export interface Shift {
  readonly region: string;
  readonly step: string;
  readonly ms: number;
  readonly was: Box;
  readonly now: Box | null;
  readonly frames: number;
}

export interface LayoutChecked {
  readonly samples: number;
  readonly steps: readonly string[];
  /** The honey's stored amount at its fewest and most digits. */
  readonly honey: { readonly from: string; readonly to: string };
  readonly shifts: readonly Shift[];
  /** Why the run proves nothing, or null. */
  readonly empty: string | null;
}

/** The digits in the honey's stored amount: `1 204 · +2.0/s` has 4. */
export const honeyDigits = (honey: string): number => (honey.split(' · ')[0]?.match(/\d/g) ?? []).length;

const moved = (a: Box, b: Box): boolean => Math.abs(a.x - b.x) > TOLERANCE || Math.abs(a.y - b.y) > TOLERANCE || Math.abs(a.width - b.width) > TOLERANCE || Math.abs(a.height - b.height) > TOLERANCE;

/** Checks `samples` against their first frame's boxes, region by region (`regions`, `REGIONS` by default). */
export function checkLayout(samples: readonly Sample[], regions: readonly Region[] = REGIONS): LayoutChecked {
  const steps = [...new Set(samples.map((s) => s.step))];
  const first = samples[0];
  const byDigits = [...samples].sort((a, b) => honeyDigits(a.honey) - honeyDigits(b.honey));
  const honey = { from: byDigits[0]?.honey.split(' · ')[0] ?? '', to: byDigits.at(-1)?.honey.split(' · ')[0] ?? '' };
  const base = { samples: samples.length, steps, honey };
  if (!first) return { ...base, shifts: [], empty: 'no frames were sampled' };
  const missing = regions.filter((r) => !first.boxes[r.name]);
  if (missing.length) return { ...base, shifts: [], empty: `the first frame (${first.step}) has no ${missing.map((r) => r.name).join(', ')}` };
  const shifts = new Map<string, Shift>();
  for (const s of samples) {
    for (const { name } of regions) {
      const was = first.boxes[name]!;
      const now = s.boxes[name] ?? null;
      if (now && !moved(was, now)) continue;
      const key = `${name}\n${s.step}`;
      const seen = shifts.get(key);
      shifts.set(key, seen ? { ...seen, frames: seen.frames + 1 } : { region: name, step: s.step, ms: s.ms, was, now, frames: 1 });
    }
  }
  const crossed = honeyDigits(honey.from) !== honeyDigits(honey.to);
  return { ...base, shifts: [...shifts.values()], empty: crossed ? null : `the honey never crossed a digit boundary (it stayed at ${honey.to || 'nothing'}): play longer` };
}

const box = (b: Box | null) => (b ? `${b.width.toFixed(1)}×${b.height.toFixed(1)} at (${b.x.toFixed(1)}, ${b.y.toFixed(1)})` : 'missing');
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What `npm run measure -- --layout` prints, and whether it passed. */
export function layoutReport(checked: LayoutChecked, { speed, seed }: { speed: number; seed: number }): { ok: boolean; text: string } {
  const head = `measure: watched the hive screen's layout at ×${speed} from seed ${seed}: ${plural(checked.samples, 'frame')} over ${plural(checked.steps.length, 'step')} (${checked.steps.join(' → ')}), the honey ${checked.honey.from} → ${checked.honey.to}.`;
  if (checked.empty) return { ok: false, text: `${head}\nmeasure: FAILED, ${checked.empty}.` };
  if (!checked.shifts.length) return { ok: true, text: `${head}\nmeasure: passed. ${REGIONS.map((r) => r.name).join(', ')}: none moved or resized.` };
  const lines = checked.shifts.map((s) => `  ${s.region}, in ${s.step} (${(s.ms / 1000).toFixed(2)} s, ${plural(s.frames, 'frame')}): was ${box(s.was)}, now ${box(s.now)}`);
  return { ok: false, text: [head, `measure: FAILED, ${plural(checked.shifts.length, 'shift')}:`, ...lines].join('\n') };
}
