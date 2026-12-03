import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { inspect } from './Inspector';
import { entryFor, Grimoire } from './Grimoire';
import { generateHive, hexOf, hiveRates, TUNING, keyOf, ring, type Concept, type GameState, type Hex } from '../engine/engine';
import { fmt } from '../engine/num';
import { SATURN_JELLY, saturnHive } from '../engine/saturn.test-helper';
import { besideSupernals, citrinitasState, holdingSupernals } from '../engine/abyss.test-helper';

const html = (s: GameState, inspected: Hex | null = null) =>
  render(<App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(inspected)} begin={signal(null)} />);

/** The `data-state` and inner markup of `cell` as the map draws it. */
const drawn = (h: string, cell: Hex) => h.match(new RegExp(`<g[^>]*data-state="([a-z]+)"[^>]*data-cell="${keyOf(cell)}"[^>]*>(.*?)</g>`))!;

describe('the Abyss on the map', () => {
  it('draws ring 5 as the Abyss once ♄ is unsealed, and the Supernals cell with three dim points', () => {
    const s = citrinitasState();
    const h = html(s);
    const site = hexOf(s.hive.sanctums.Supernals!);
    expect(h.match(/data-state="abyss"/g)).toHaveLength(30 - 1);
    expect(h.match(/data-state="unmapped"/g)).toBeNull();
    const [, kind, inner] = drawn(h, site);
    expect(kind).toBe('sealed');
    expect(inner!.match(/class="supernal"/g)).toHaveLength(3);
    expect(inner).not.toContain('🜀');
  });

  it('draws neither before ♄ is unsealed', () => {
    const s = saturnHive();
    const h = html(s);
    expect(h).not.toContain('data-state="abyss"');
    expect(drawn(h, hexOf(s.hive.sanctums.Supernals!))[1]).toBe('unmapped');
    expect(h).not.toContain('class="supernal"');
  });

  it('draws the Supernals mark from the start of Citrinitas, on its unmapped cell before `abyssJelly` is paid', () => {
    const s = citrinitasState();
    const early = { ...s, hive: generateHive(s.seed, 3, s.unsealed, SATURN_JELLY) };
    const [, kind, inner] = drawn(html(early), hexOf(early.hive.sanctums.Supernals!));
    expect(kind).toBe('abyss');
    expect(inner!.match(/class="supernal"/g)).toHaveLength(3);
  });

  it('brightens the Supernals’ points in turn, Binah, Chokmah, then Kether, as the sanctum absorbs Spirit (#36)', () => {
    const { cell, state } = besideSupernals();
    const litAt = (s: GameState) => [...drawn(html(s), cell)[2]!.matchAll(/class="supernal lit" data-point="([A-Za-z]+)"/g)].map((m) => m[1]);
    expect(litAt(state)).toEqual([]);
    expect(litAt(holdingSupernals(state, 0.4))).toEqual(['Binah']);
    expect(litAt(holdingSupernals(state, 0.6))).toEqual(['Binah', 'Chokmah']);
    expect(drawn(html(holdingSupernals(state, 0.6)), cell)[2]!.match(/class="supernal"/g)).toHaveLength(1);
  });

  it('draws the Abyss in the Albedo hive ♄ fell in, from that moment', () => {
    const s = saturnHive();
    const fell = { ...s, unsealed: [...s.unsealed, 'Saturn' as const], hive: { ...s.hive, cells: { ...s.hive.cells, [s.hive.sanctums.Saturn!]: { kind: 'open' as const } } } };
    const h = html(fell);
    expect(h.match(/data-state="abyss"/g)!.length).toBeGreaterThan(0);
    expect(drawn(h, hexOf(s.hive.sanctums.Supernals!))[2]).toContain('class="supernal"');
  });
});

describe('the Supernals sanctum in the Inspector', () => {
  it('reads `Supernals · <resistance> · Spirit only`, what conquering it does, and its share absorbed', () => {
    const { cell, state } = besideSupernals();
    const at = state.hive.cells[keyOf(cell)]!;
    const resistance = at.kind === 'sealed' ? fmt(at.resistance) : '';
    expect(inspect(cell, state, hiveRates(state))).toEqual([`Supernals · ${resistance} · Spirit only`, 'Conquering it crosses the Abyss', 'Absorbed 0% · Binah lights at 30%']);
  });

  it('names the points lit and the share the next lights at (#36)', () => {
    const { cell, state } = besideSupernals();
    const absorbedLine = (share: number) => {
      const s = holdingSupernals(state, share);
      return inspect(cell, s, hiveRates(s))[2];
    };
    // A threshold reads rounded up, so once the floored share absorbed reaches it the point is lit.
    expect(absorbedLine(0.05)).toBe('Absorbed 5% · Binah lights at 30%');
    expect(absorbedLine(0.4)).toBe('Absorbed 40% · Binah lit · Chokmah lights at 60%');
    expect(absorbedLine(0.7)).toBe('Absorbed 70% · Binah, Chokmah lit · Kether crosses at 100%');
  });

  it('offers Target once it borders the hive, and not before', () => {
    const { cell, state } = besideSupernals();
    expect(html(state, cell)).toMatch(/>Target</);
    const far = citrinitasState();
    expect(html(far, hexOf(far.hive.sanctums.Supernals!))).not.toMatch(/>Target</);
  });

  it('says when an unmapped Supernals sanctum will be mapped', () => {
    const s = citrinitasState();
    const early = { ...s, hive: generateHive(s.seed, 3, s.unsealed, SATURN_JELLY) };
    const site = hexOf(early.hive.sanctums.Supernals!);
    expect(inspect(site, early, hiveRates(early))).toEqual(['Supernals · beyond this arc', `Mapped once ${TUNING.abyssJelly} royal jelly has been paid in all`]);
  });

  it('names an Abyss cell', () => {
    const s = citrinitasState();
    const abyss = Object.keys(s.hive.cells).map(hexOf).find((c) => ring(c) === 5 && keyOf(c) !== s.hive.sanctums.Supernals)!;
    expect(inspect(abyss, s, hiveRates(s))).toEqual(['Abyss · beyond this arc']);
  });
});

describe('the Abyss Grimoire entry', () => {
  const opened = (s: GameState) => {
    const state = { ...s, grimoire: { appeared: [...s.grimoire.appeared, 'Abyss' as Concept], seen: [] } };
    return render(<Grimoire state={state} entry={signal<Concept | null>('Abyss')} dispatch={() => {}} now={() => 0} />);
  };

  it('is titled Abyss and names the Supernals and Spirit', () => {
    const { title, body } = entryFor('Abyss');
    expect(title).toBe('Abyss');
    expect(body).toContain('Supernals');
    expect(body).toContain('Spirit');
  });

  it('adds its coda once the Abyss is crossed', () => {
    expect(opened(citrinitasState())).not.toContain('The Abyss is crossed');
    expect(opened({ ...citrinitasState(), abyssCrossed: true })).toContain('The Abyss is crossed');
  });

  it("names the Tree's turn in its coda: Kether is found at the Heart, never named it (#166)", () => {
    const line = 'Kether, lit beyond the Abyss, is found at the Heart.';
    expect(opened(citrinitasState())).not.toContain(line);
    expect(opened({ ...citrinitasState(), abyssCrossed: true })).toContain(line);
  });
});
