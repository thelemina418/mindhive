import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { inspectPath } from './inspectReadouts';
import { findAll } from './vnode.test-helper';
import { apply, hiveRates, initialState, type Action, type GameState, type Hex } from '../engine/engine';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** Ring 2, beside B. */
const NE_OF_B: Hex = { q: 2, r: -1 };

/** Sol on A and Luna on B (Samekh at strength 1), opening `more` cells and placing `more` Lunas there. */
function samekh(...more: Hex[]): GameState {
  const s = initialState();
  const cells = { ...s.hive.cells, ...Object.fromEntries(more.map((c) => [`${c.q},${c.r}`, { kind: 'open' } as const])) };
  const opened: GameState = { ...s, hive: { ...s.hive, cells, allowance: { planets: { Sun: 1, Moon: 1 + more.length }, sigils: {} } } };
  const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
  return [place('Sol', A), place('Luna', B), ...more.map((c) => place('Luna', c))].reduce(apply, opened);
}

describe('inspectPath', () => {
  it('shows an active path’s name, planets and trump, its effect sentence, and its strength', () => {
    const s = samekh();
    expect(inspectPath('Samekh', hiveRates(s), s.hive)).toEqual(['ס Samekh · ☉–☽ · Temperance', 'Tide releases ×1.5', 'Active · ×1 · 1 link']);
  });

  it('shows the strength to hundredths, never above what it gives', () => {
    // Two links: 1 + 0.5·ln 2 ≈ 1.3466.
    const s = samekh(NE_OF_B);
    expect(inspectPath('Samekh', hiveRates(s), s.hive)[2]).toBe('Active · ×1.34 · 2 links');
  });

  it('shows an Albedo path the same way, and Not active while its planets are apart', () => {
    expect(inspectPath('Teth', hiveRates(initialState()), initialState().hive)).toEqual([
      'ט Teth · ♃–♂ · Strength',
      'Qi diverted into the outer ring counts +50%',
      'Not active',
      'Needs a ♃ glyph and a ♂ glyph in one chain',
    ]);
  });

  it('shows the two ♄ paths, Not active while Kronos is apart from ☉ and ♂', () => {
    const rates = hiveRates(initialState());
    const { hive } = initialState();
    expect(inspectPath('Zain', rates, hive).slice(0, 3)).toEqual(['ז Zain · ♄–☉ · Lovers', 'A crystal’s factor +0.5', 'Not active']);
    expect(inspectPath('Cheth', rates, hive).slice(0, 3)).toEqual(['ח Cheth · ♄–♂ · Chariot', 'Qi diverted counts +25% against resistance', 'Not active']);
  });
});

describe('a path letter on the map', () => {
  const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus' } });

  it('inspects its path when clicked, and the Inspector shows the path’s lines', () => {
    // Drawn while highlighted (spec 13): ☉'s cell is inspected.
    const inspected = signal<Inspected | null>(A);
    const props = { dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected, begin: signal(null) };
    const tree = App({ state: signal(focusing(samekh())), ...props });
    const letter = findAll(tree, (n) => n.props['data-path'] === 'Samekh')[0]!;
    (letter.props.onClick as () => void)();
    expect(inspected.value).toBe('Samekh');
    const panel = findAll(App({ state: signal(focusing(samekh())), ...props }), (n) => n.props.class === 'inspector')[0]!;
    expect(findAll(panel, (n) => n.type === 'p').map((n) => String(n.props.children))).toEqual([
      'ס Samekh · ☉–☽ · Temperance',
      'Tide releases ×1.5',
      'Active · ×1 · 1 link',
    ]);
  });
});

describe('a path from the Heart', () => {
  /** Rubedo, with Hermes beside the Heart and Sol outward of it: Gimel at strength 1. */
  const gimel = (): GameState => {
    const s = { ...initialState(), swarms: 1, unsealed: ['Saturn'] as const, abyssCrossed: true };
    const cells = { ...s.hive.cells, '1,0': { kind: 'open' } as const, '2,0': { kind: 'open' } as const };
    const contents = { '1,0': { kind: 'glyph', planet: 'Mercury', variety: 'Hermes' }, '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } } as const;
    return { ...s, unsealed: ['Saturn'], session: { ...s.session, mode: 'focus' }, hive: { ...s.hive, cells, contents } };
  };

  it('names the Heart as its end in the Inspector', () => {
    expect(inspectPath('Gimel', hiveRates(gimel()), gimel().hive)).toEqual(['ג Gimel · Heart–☉ · High Priestess', 'Spirit reaching the Heart +50%', 'Active · ×1 · 1 link']);
    expect(inspectPath('Beth', hiveRates(initialState()), initialState().hive)).toEqual([
      'ב Beth · Heart–♄ · Magician',
      'Qi leaving a crystal is drained 50% less',
      'Not active',
      'Needs a glyph beside the Heart and a ♄ glyph in one chain',
    ]);
  });

  it('is drawn from the Heart to the glyph, with its letter at the midpoint', () => {
    // Drawn while highlighted (spec 13): ☉'s cell is inspected.
    const props = { dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal<Inspected | null>({ q: 2, r: 0 }), begin: signal(null) };
    const line = findAll(App({ state: signal(gimel()), ...props }), (n) => n.props['data-path'] === 'Gimel')[0]!;
    const [segment] = findAll(line, (n) => n.type === 'line');
    const [letter] = findAll(line, (n) => n.type === 'text');
    const { x1, y1, x2, y2 } = segment!.props as Record<string, string>;
    // The Heart is the map's centre.
    expect([x1, y1]).toEqual(['0.00', '0.00']);
    expect(letter!.props.x).toBe(((Number(x1) + Number(x2)) / 2).toFixed(2));
    expect(letter!.props.y).toBe(((Number(y1) + Number(y2)) / 2).toFixed(2));
    expect(letter!.props.children).toBe('ג');
  });
});

describe('a path to ring 5', () => {
  it('names ring 5 as its end in the Inspector, its effect within the line', () => {
    const rates = hiveRates(initialState());
    const { hive } = initialState();
    expect(inspectPath('Tav', rates, hive)).toEqual(['ת Tav · ☽–ring 5 · Universe', 'Tide fixed +50%', 'Not active', 'Needs a ☽ glyph and a glyph on ring 5 in one chain']);
    expect(inspectPath('Shin', rates, hive).slice(0, 3)).toEqual(['ש Shin · ☿–ring 5 · Judgement', 'Qi diverted into ring 5 counts +25%', 'Not active']);
    expect(inspectPath('Qoph', rates, hive).slice(0, 3)).toEqual(['ק Qoph · ♀–ring 5 · Moon', 'Qi leaving a ring-5 glyph is drained 50% less', 'Not active']);
    for (const path of ['Tav', 'Shin', 'Qoph'] as const) expect(inspectPath(path, rates, hive)[1]!.length).toBeLessThanOrEqual(48);
  });
});

describe('a path from the Supernals cell', () => {
  /** Rubedo, with Sol on ring 2 joined by Hermes to a Hermes on the Supernals cell (5,0): Heh at strength 1. */
  const heh = (): GameState => {
    const s = { ...initialState(), swarms: 1, unsealed: ['Saturn'] as const, abyssCrossed: true };
    const keys = ['2,0', '3,0', '4,0', '5,0'];
    const cells = { ...s.hive.cells, ...Object.fromEntries(keys.map((k) => [k, { kind: 'open' } as const])) };
    const hermes = { kind: 'glyph', planet: 'Mercury', variety: 'Hermes' } as const;
    const contents = { '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' }, '3,0': hermes, '4,0': hermes, '5,0': hermes } as const;
    const hive = { ...s.hive, cells, contents, sanctums: { ...s.hive.sanctums, Supernals: '5,0' } };
    return { ...s, unsealed: ['Saturn'], session: { ...s.session, mode: 'focus' }, hive };
  };

  it('names the Supernals as its end in the Inspector, each line fitting', () => {
    const rates = hiveRates(heh());
    const shown = (['Aleph', 'Daleth', 'Heh', 'Vav'] as const).map((p) => inspectPath(p, rates, heh().hive));
    expect(shown).toEqual([
      ['א Aleph · Heart–Supernals · Fool', 'The Stone fills +25%', 'Not active', 'Needs a glyph beside the Heart in one chain with the Supernals'],
      ['ד Daleth · Supernals–♄ · Empress', 'A crystal’s factor +0.25 per further crystal', 'Not active', 'Needs a ♄ glyph in one chain with the Supernals'],
      ['ה Heh · Supernals–☉ · Emperor', 'Sources emit +20%', 'Active · ×1 · 1 link'],
      ['ו Vav · Supernals–♃ · Hierophant', 'Zeus’s factor +0.25', 'Not active', 'Needs a ♃ glyph in one chain with the Supernals'],
    ]);
    for (const [name, effect] of shown) {
      expect(effect!.length).toBeLessThanOrEqual(48);
      expect(effect).not.toMatch(/[.!]$/);
      for (const part of name!.split('·')) expect(part.trim().split(/\s+/).length).toBeLessThanOrEqual(5);
    }
  });

  it('is drawn from the Supernals cell to the glyph, with its letter at the midpoint', () => {
    // Drawn while highlighted (spec 13): ☉'s cell is inspected.
    const props = { dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal<Inspected | null>({ q: 2, r: 0 }), begin: signal(null) };
    const line = findAll(App({ state: signal(heh()), ...props }), (n) => n.props['data-path'] === 'Heh')[0]!;
    const [segment] = findAll(line, (n) => n.type === 'line');
    const [letter] = findAll(line, (n) => n.type === 'text');
    const { x1, y1, x2, y2 } = segment!.props as Record<string, string>;
    // From 5,0 to 2,0: the Supernals end is 5/2 as far from the centre, on the same ray.
    expect(Number(x1)).toBeCloseTo((5 / 2) * Number(x2), 1);
    expect(Number(y1)).toBeCloseTo((5 / 2) * Number(y2), 1);
    expect(letter!.props.x).toBe(((Number(x1) + Number(x2)) / 2).toFixed(2));
    expect(letter!.props.children).toBe('ה');
  });
});

describe('paths in view (#96)', () => {
  const props = () => ({ dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal<Inspected | null>(A), begin: signal(null) });

  it('draws a highlighted path on the map in tending too', () => {
    const s = samekh();
    expect(s.session.mode).toBe('tending');
    const lines = findAll(App({ state: signal(s), ...props() }), (n) => n.type === 'g' && n.props['data-path'] === 'Samekh');
    expect(lines).toHaveLength(1);
  });
});

describe('the paths strip (#96)', () => {
  const props = (inspected = signal<Inspected | null>(null)) => ({ dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected, begin: signal(null) });
  const strip = (s: GameState, inspected?: Signal<Inspected | null>) =>
    findAll(App({ state: signal(s), ...props(inspected) }), (n) => n.props['aria-label'] === 'Paths')[0]!;
  const letters = (s: GameState) => findAll(strip(s), (n) => n.type === 'button');

  it('lists every Nigredo path by its letter, the lit one lit and the rest dim', () => {
    const buttons = letters(samekh());
    expect(buttons.map((b) => b.props.children)).toEqual(['ס', 'ע', 'נ', 'ר', 'צ', 'פ']);
    expect(buttons.map((b) => b.props['aria-label'])).toEqual([
      'ס Samekh · active',
      'ע Ayin · not active',
      'נ Nun · not active',
      'ר Resh · not active',
      'צ Tzaddi · not active',
      'פ Peh · not active',
    ]);
    expect(String(buttons[0]!.props.class).split(' ')).toContain('lit');
    expect(String(buttons[1]!.props.class).split(' ')).not.toContain('lit');
  });

  it('adds Albedo’s five paths in Albedo, and keeps a later arc’s paths out', () => {
    const albedo: GameState = { ...initialState(), swarms: 1 };
    expect(letters(albedo).map((b) => b.props.children)).toEqual(['ס', 'ע', 'נ', 'ר', 'צ', 'פ', 'ט', 'ל', 'י', 'כ', 'מ']);
    const citrinitas: GameState = { ...initialState(), swarms: 1, unsealed: ['Saturn'] };
    expect(letters(citrinitas)).toHaveLength(13);
    expect(letters({ ...citrinitas, abyssCrossed: true })).toHaveLength(22);
  });

  it('is drawn in every mode, and a click on a letter inspects its path', () => {
    const inspected = signal<Inspected | null>(null);
    const focusing: GameState = { ...samekh(), session: { ...samekh().session, mode: 'focus' } };
    for (const s of [samekh(), focusing]) {
      inspected.value = null;
      const ayin = findAll(strip(s, inspected), (n) => n.type === 'button' && n.props.children === 'ע')[0]!;
      (ayin.props.onClick as () => void)();
      expect(inspected.value).toBe('Ayin');
    }
  });
});

describe('an unlit path’s readout (#96)', () => {
  /** `s` with `glyphs` placed on open cells, whatever the allowance. */
  const placed = (s: GameState, glyphs: Record<string, { planet: 'Sun' | 'Moon' | 'Mercury'; variety: 'Sol' | 'Luna' | 'Hermes' }>): GameState => {
    const cells = { ...s.hive.cells, ...Object.fromEntries(Object.keys(glyphs).map((k) => [k, { kind: 'open' } as const])) };
    const contents = { ...s.hive.contents, ...Object.fromEntries(Object.entries(glyphs).map(([k, g]) => [k, { kind: 'glyph', ...g } as const])) };
    return { ...s, hive: { ...s.hive, cells, contents } };
  };
  const needs = (path: 'Ayin' | 'Samekh' | 'Gimel', s: GameState) => inspectPath(path, hiveRates(s), s.hive)[3];

  it('names its missing end, and the end already placed', () => {
    expect(needs('Ayin', placed(initialState(), { '1,0': { planet: 'Sun', variety: 'Sol' } }))).toBe('Needs a ☿ glyph in one chain with ☉');
    expect(needs('Samekh', placed(initialState(), { '1,0': { planet: 'Moon', variety: 'Luna' } }))).toBe('Needs a ☉ glyph in one chain with ☽');
  });

  it('asks for one chain when both ends are placed apart', () => {
    const apart = placed(initialState(), { '1,0': { planet: 'Sun', variety: 'Sol' }, '-1,0': { planet: 'Moon', variety: 'Luna' } });
    expect(needs('Samekh', apart)).toBe('Needs ☉ and ☽ in one chain');
  });

  it('names the Heart as an anchor end', () => {
    const rubedo: GameState = { ...initialState(), swarms: 1, unsealed: ['Saturn'], abyssCrossed: true };
    // A ☉ glyph two cells out: no chain borders the Heart.
    const away = placed(rubedo, { '2,0': { planet: 'Sun', variety: 'Sol' } });
    expect(needs('Gimel', away)).toBe('Needs a glyph beside the Heart in one chain with ☉');
  });

  it('shows nothing more once lit', () => {
    expect(inspectPath('Samekh', hiveRates(samekh()), samekh().hive)).toHaveLength(3);
  });
});
