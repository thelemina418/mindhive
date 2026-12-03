import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { inspectPlanet, inspectSign } from './inspectReadouts';
import { ZodiacTab } from './ZodiacTab';
import { signReadout } from './zodiacReadout';
import { entryFor } from './Grimoire';
import { hexOf, hiveRates, honeyBreakdown, keyOf, PLANET_SYMBOL, SIGNS, type CellState, type GameState, type Hex } from '../engine/engine';
import { ELEMENT_SYMBOL } from './format';
import { fmt } from '../engine/num';
import { besideSupernals, citrinitasState } from '../engine/abyss.test-helper';
import { besideSaturn } from '../engine/saturn.test-helper';

const html = (s: GameState, inspected: Hex | null = null) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(inspected)} begin={signal(null)} />);

/** The inner markup of `cell` as the map draws it. */
const drawn = (h: string, cell: Hex) => h.match(new RegExp(`<g[^>]*data-cell="${keyOf(cell)}"[^>]*>(.*?)</g>`))![1]!;

type Sealed = Extract<CellState, { kind: 'sealed' }>;

describe('the averse shells on the map', () => {
  it('draws each shell’s planet glyph inverted and dim, apart from a sanctum’s', () => {
    const s = citrinitasState();
    const h = html(s);
    for (const [planet, k] of Object.entries(s.hive.shells)) {
      const inner = drawn(h, hexOf(k!));
      expect(inner).toMatch(new RegExp(`<text class="averse"[^>]*transform="rotate\\(180[^"]*"[^>]*>${PLANET_SYMBOL[planet as keyof typeof PLANET_SYMBOL]}</text>`));
      expect(inner).not.toContain('class="sanctum"');
    }
  });

  it('keeps a locked shell’s lock symbol, the glyph moved clear of it', () => {
    const s = citrinitasState();
    const locked = Object.values(s.hive.shells).map((k) => k!).find((k) => (s.hive.cells[k] as Sealed).lock !== null);
    const k = locked ?? s.hive.shells.Moon!;
    const cells = { ...s.hive.cells, [k]: { ...(s.hive.cells[k] as Sealed), lock: 'Water' as const } };
    const inner = drawn(html({ ...s, hive: { ...s.hive, cells } }), hexOf(k));
    expect(inner).toContain(`class="lock"`);
    expect(inner).toContain(`class="element water"`);
    expect(inner).toContain(ELEMENT_SYMBOL.Water);
    expect(inner).toContain('class="averse corner"');
  });

  it('draws no averse glyph once the shell has fallen', () => {
    const s = citrinitasState();
    const k = s.hive.shells.Sun!;
    const h = html({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [k]: { kind: 'open' } }, conquered: [k] } });
    expect(drawn(h, hexOf(k))).not.toContain('averse');
  });
});

describe('the averse shells in the Inspector', () => {
  it('reads the shell’s name and planet, then as any qliphah', () => {
    const s = citrinitasState();
    const cell = hexOf(s.hive.shells.Sun!);
    const at = s.hive.cells[keyOf(cell)] as Sealed;
    const lines = inspect(cell, s, hiveRates(s));
    expect(lines.slice(0, 3)).toEqual(['Thagirion · averse of ☉', 'Conquering it rectifies ☉ until the swarm', `Resistance ${fmt(at.resistance)} · 0%`]);
    if (at.lock) expect(lines[3]).toBe(`Accepts ${ELEMENT_SYMBOL[at.lock]} only`);
  });

  it('dims the name line, as the glyph is on the map', () => {
    const s = citrinitasState();
    expect(html(s, hexOf(s.hive.shells.Moon!))).toMatch(/<p class="dim">Gamaliel · averse of ☽<\/p>/);
  });

  it('names ♄’s sanctum by its averse, Satariel', () => {
    const { cell, state } = besideSaturn();
    expect(inspect(cell, state, hiveRates(state))[0]).toBe('♄ Sanctum · Saturn · Satariel');
  });
});

describe('the Averse shells Grimoire entry', () => {
  it('is titled Averse shells and names all six and Satariel', () => {
    const { title, body } = entryFor('Averse shells');
    expect(title).toBe('Averse shells');
    for (const name of ['Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', 'Gamchicoth', 'Satariel']) expect(body).toContain(name);
  });
});

describe('the zodiacal shells on the map and in the Inspector (#45)', () => {
  it('draws each shell’s sign glyph inverted and dim', () => {
    const s = citrinitasState();
    const h = html(s);
    for (const [sign, k] of Object.entries(s.hive.signShells)) {
      const { symbol } = SIGNS.find((x) => x.name === sign)!;
      expect(drawn(h, hexOf(k!))).toMatch(new RegExp(`<text class="averse[^"]*"[^>]*transform="rotate\\(180[^"]*"[^>]*>${symbol}\uFE0E</text>`));
    }
  });

  it('reads the shell’s name and sign, then as any qliphah', () => {
    const s = citrinitasState();
    const cell = hexOf(s.hive.signShells.Leo!);
    expect(inspect(cell, s, hiveRates(s)).slice(0, 2)).toEqual(['Shalehbiron · averse of ♌', 'Conquering it rectifies ♌ until the swarm']);
  });
});

describe('the gated Abyss in the Inspector (#47)', () => {
  it('says the Supernals sanctum is closed while planetary shells stand, and no longer once they have fallen', () => {
    const s = citrinitasState();
    const cell = hexOf(s.hive.sanctums.Supernals!);
    expect(inspect(cell, s, hiveRates(s))).toContain('Closed while 6 of the six planetary shells stand');
    const open = besideSupernals(s).state;
    expect(inspect(cell, open, hiveRates(open)).some((l) => l.startsWith('Closed while'))).toBe(false);
  });
});

describe('rectified signs and planets on screen (#46)', () => {
  const open = (s: GameState, k: string): GameState => ({ ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [k]: { kind: 'open' } }, conquered: [...s.hive.conquered, k] } });

  it('reads a rectified sign’s level with what it counts for in the Inspector; its cell carries the mark alone (spec 16)', () => {
    const s = { ...citrinitasState(), zodiac: { Leo: 3 } };
    expect(signReadout(s, SIGNS.find((x) => x.name === 'Leo')!)).toMatch(/^♌ Leo · 3 · /);
    const rectified = open(s, s.hive.signShells.Leo!);
    expect(signReadout(rectified, SIGNS.find((x) => x.name === 'Leo')!)).toMatch(/^♌ Leo · 3 ×1\.5 · /);
    const row = render(<ZodiacTab state={rectified} dispatch={() => {}} now={() => 0} onSelect={() => {}} onSelectDecan={() => {}} />);
    expect(row).toMatch(/<button[^>]*data-sign="Leo"[^>]*class="rectified"/);
    expect(row.match(/class="rectified"/g)).toHaveLength(1);
    expect(row).toMatch(/data-sign="Leo"[^>]*>♌\uFE0E Leo · 3 · /);
    expect(row).not.toContain('×1.5');
    expect(inspectSign('Leo', rectified)).toContain('Rectified until the swarm · its levels count ×1.5');
    expect(inspectSign('Leo', s).some((l) => l.includes('Rectified'))).toBe(false);
  });

  it('reads a rectified planet beside its allowance and under its signs', () => {
    const s = citrinitasState();
    const rectified = open(s, s.hive.shells.Sun!);
    expect(html(s)).not.toContain('rectified ×');
    expect(html(rectified)).toMatch(/☉ Sun · \d+ left · rectified ×1\.5/);
    expect(inspectPlanet('Sun', rectified)).toContain('☉ rectified until the swarm · ×1.5');
    expect(inspectSign('Leo', rectified)).toContain('☉ rectified until the swarm · ×1.5');
  });

  it('reads a rectified planet’s sign line as the honey breakdown does: the signs alone, the rectification on its own line', () => {
    const rectified = open({ ...citrinitasState(), zodiac: { Leo: 3 } }, citrinitasState().hive.shells.Sun!);
    const line = inspectSign('Leo', rectified).find((l) => l.startsWith('Every route through a ☉ glyph'));
    expect(line).toMatch(/^Every route through a ☉ glyph ×1\.75 · /);
    const signs = honeyBreakdown(rectified).rows.find((r) => typeof r.factor === 'object' && r.factor.part === 'signs' && r.factor.planet === 'Sun');
    expect(signs?.nominal).toBe(1.75);
  });
});
