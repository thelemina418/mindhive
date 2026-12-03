/**
 * The mechanics docs' resistance tables against `TUNING` (#148). Each arc's
 * doc holds one table under `<!-- tuning:resistance -->`, hand-written; this
 * test fails when it and `TUNING.resistance[arc]` or `swarmFactor` disagree,
 * naming the doc, the row and the value expected.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TUNING, type BuiltArc } from './catalogue';
import { SANCTUM_CELLS } from './generate';
import { PLANET_SYMBOL, type SanctumHolder } from './hive';

const MARKER = '<!-- tuning:resistance -->';
const ARCS: readonly BuiltArc[] = ['Nigredo', 'Albedo', 'Citrinitas', 'Rubedo'];

/**
 * The ring whose resistance a sanctum multiplies (`resistance()` and
 * `saturnCell` in generate.ts): its own ring, or the arc's outermost when it
 * lies beyond the radius (♄ in Albedo). The Supernals and the shells take ring 4's.
 */
const sanctumRing = (holder: SanctumHolder, rings: number): number =>
  Math.min(holder === 'Supernals' ? 4 : SANCTUM_CELLS.find((s) => s.planet === holder)!.ring, rings);

/** One row the doc must hold: a multiple of a ring (or none), and the absolute value it comes to (or none). */
interface Row {
  readonly multiple?: number;
  readonly of?: string;
  readonly value?: number;
}

const expected = (arc: BuiltArc): Map<string, Row> => {
  const { rings, sanctums, shells } = TUNING.resistance[arc];
  const rows = new Map<string, Row>();
  rings.forEach((value, i) => rows.set(`Ring ${i + 1}`, { value }));
  for (const [holder, multiple] of Object.entries(sanctums) as [SanctumHolder, number][]) {
    const r = sanctumRing(holder, rings.length);
    const name = holder === 'Supernals' ? 'Supernals' : PLANET_SYMBOL[holder];
    rows.set(`${name} sanctum`, { multiple, of: `of ring ${r}`, value: rings[r - 1]! * multiple });
  }
  for (const [planet, multiple] of Object.entries(shells ?? {}) as [keyof typeof PLANET_SYMBOL, number][]) {
    rows.set(`${PLANET_SYMBOL[planet]} shell`, { multiple, of: 'of ring 4', value: rings[3]! * multiple });
  }
  rows.set('Swarm factor', { multiple: TUNING.conquest.swarmFactor, of: 'per swarm' });
  return rows;
};

/** A number as the docs write it: `1 000`, `5.25`, `3/8`, with or without `×`. */
const parseNumber = (s: string): number => {
  const t = s.replace(/[×\s]/g, '');
  const [a, b] = t.split('/');
  return b === undefined ? Number(a) : Number(a) / Number(b);
};

/** The marked table's rows, keyed by the first column: `| Cell | Multiple | Resistance |`. */
const parse = (doc: string): { count: number; rows: Map<string, { multiple: string; value: string }> } => {
  const lines = doc.split('\n');
  const at = lines.flatMap((l, i) => (l.trim() === MARKER ? [i] : []));
  const rows = new Map<string, { multiple: string; value: string }>();
  if (at.length !== 1) return { count: at.length, rows };
  const after = lines.slice(at[0]! + 1);
  const end = after.findIndex((l) => !l.startsWith('|'));
  const table = end === -1 ? after : after.slice(0, end);
  for (const line of table.slice(2)) {
    const [cell = '', multiple = '', value = ''] = line.split('|').slice(1, -1).map((c) => c.trim());
    rows.set(cell, { multiple, value });
  }
  return { count: 1, rows };
};

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
const show = (n: number) => String(Number(n.toPrecision(12)));

/** Every disagreement between `file`'s marked table and `TUNING`, one line each. */
const drift = (arc: BuiltArc, file: string, doc: string): string[] => {
  const { count, rows } = parse(doc);
  if (count !== 1) return [`${file}: has ${count} ${MARKER} tables, expected exactly 1`];
  const out: string[] = [];
  const want = expected(arc);
  for (const [cell, row] of want) {
    const got = rows.get(cell);
    if (!got) {
      const parts = [row.multiple !== undefined ? `×${show(row.multiple)} ${row.of}` : '', row.value !== undefined ? show(row.value) : ''];
      out.push(`${file}: no row "${cell}", expected ${parts.filter(Boolean).join(' = ')}`);
      continue;
    }
    if (row.multiple !== undefined) {
      const m = got.multiple.match(/^×([\d./]+(?: \d{3})*) (.+)$/);
      if (!m || !near(parseNumber(m[1]!), row.multiple) || m[2] !== row.of) out.push(`${file}: row "${cell}" multiple is "${got.multiple}", expected ×${show(row.multiple)} ${row.of}`);
    }
    if (row.value !== undefined && !near(parseNumber(got.value), row.value)) out.push(`${file}: row "${cell}" resistance is "${got.value}", expected ${show(row.value)}`);
  }
  for (const cell of rows.keys()) if (!want.has(cell)) out.push(`${file}: row "${cell}" is not in TUNING.resistance.${arc}`);
  return out;
};

describe('the mechanics docs’ resistance tables (#148)', () => {
  for (const arc of ARCS) {
    const file = `mechanics-${arc.toLowerCase()}.md`;
    it(`${file} has one marked table equal to TUNING.resistance.${arc} and swarmFactor`, () => {
      const doc = readFileSync(join(import.meta.dirname, '../../docs/design', file), 'utf8');
      expect(drift(arc, file, doc)).toEqual([]);
    });
  }

  it('names the doc, the row and the expected value on a mismatch', () => {
    const doc = readFileSync(join(import.meta.dirname, '../../docs/design/mechanics-nigredo.md'), 'utf8').replace(/^\| Ring 2 \| \| [\d ]+ \|$/m, '| Ring 2 | | 7 |');
    const ring2 = TUNING.resistance.Nigredo.rings[1]!;
    expect(drift('Nigredo', 'mechanics-nigredo.md', doc)).toEqual([`mechanics-nigredo.md: row "Ring 2" resistance is "7", expected ${ring2}`]);
  });
});
