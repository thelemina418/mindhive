import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { Inspector, inspect } from './Inspector';
import { heartReadout, inspectSign, routeRows } from './inspectReadouts';
import { D } from '../engine/num';
import { advance, hiveRates, initialState, isMapped, keyOf, type Action, type GameState, type Hex, type HoneyBreakdown } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { laidOut } from '../engine/target.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const run = laidOut;
const readout = (cell: Hex, s: GameState) => inspect(cell, s, hiveRates(s));

describe('inspect', () => {
  it('with Sol on B and Luna on A, shows Luna’s name, effect, route and Tide lines', () => {
    const s = { ...run(initialState(), place('Sol', B), place('Luna', A)), tide: D(1840) };
    expect(readout(A, s)).toEqual([
      '☽ Luna · Salt · tints 🜄',
      'Fixes 30% of passing qi into Tide',
      'On route from Sol · 1.8 qi/s through',
      'Tide  1 840  · releases in next breather',
      'Drain 20%',
    ]);
  });

  it('with Sol on A and Luna on B, says no qi passes through Luna', () => {
    const s = run(initialState(), place('Sol', A), place('Luna', B));
    expect(readout(B, s)).toContain('No qi passes through');
  });

  it('shows a routed source’s route and the honey/s its qi makes', () => {
    const s = run(initialState(), place('Sol', B), place('Luna', A));
    expect(readout(B, s)).toEqual([
      '☉ Sol · Sulphur · source',
      'Emits raw qi and multiplies passing qi ×2',
      'On route to Heart · 1.0 qi/s through',
      'Honey · 1.0/s from this source',
      'Drain 10%',
    ]);
  });

  it('names the other sources on a source’s route', () => {
    const opened = initialState();
    const s = run(
      { ...opened, hive: { ...opened.hive, allowance: { planets: { Sun: 2 }, sigils: {} } } },
      place('Sol', B),
      place('Sol', A),
    );
    expect(readout(A, s)[2]).toBe('On route from Sol · 2.8 qi/s through');
  });

  describe('drain', () => {
    it('shows a drained glyph’s drain alone on its conquest line, off the route line', () => {
      const s = run(initialState(), place('Sol', B), place('Luna', A));
      expect(readout(A, s)[2]).toBe('On route from Sol · 1.8 qi/s through');
      expect(readout(A, s).at(-1)).toBe('Drain 20%');
      expect(readout(B, s)[2]).toBe('On route to Heart · 1.0 qi/s through');
      expect(readout(B, s).at(-1)).toBe('Drain 10%');
    });

    it('shows no drain for an undrained cell', () => {
      // A Conduit is never drained, though four qliphoth border A.
      const s = run(initialState(), place('Sol', B));
      const conduit: GameState = {
        ...s,
        hive: { ...s.hive, contents: { ...s.hive.contents, '1,0': { kind: 'sigil', sigil: 'Conduit' } }, allowance: { ...s.hive.allowance, sigils: { Conduit: 1 } } },
      };
      expect(readout(A, conduit)[2]).toBe('On route from Sol · 1.8 qi/s through');
      expect(readout(A, conduit).join(' ')).not.toMatch(/Drain/);
    });
  });

    it('marks a stranded source Stranded, with no honey line', () => {
    const s = run(initialState(), place('Sol', B));
    expect(readout(B, s).slice(2)).toEqual(['Stranded']);
  });

  it('names the tint a variety gives, as the catalogue declares it', () => {
    const s = initialState();
    const hermes: GameState = { ...s, hive: { ...s.hive, contents: { '1,0': { kind: 'glyph', planet: 'Mercury', variety: 'Hermes' } } } };
    expect(readout(A, hermes)[0]).toBe('☿ Hermes · Mercury · tints 🜁');
  });

  it('says Aphrodite pulls any adjacent source through her route, stranded or not', () => {
    const s = initialState();
    const aphrodite: GameState = { ...s, hive: { ...s.hive, contents: { '1,0': { kind: 'glyph', planet: 'Venus', variety: 'Aphrodite' } } } };
    const effect = readout(A, aphrodite)[1]!;
    expect(effect).toBe('Pulls adjacent sources’ qi through its route');
    expect(effect).not.toMatch(/stranded/i);
  });

  it('names Ares, a Fire-tinting Sulphur, and its doubling of what it diverts, in one line', () => {
    const s = initialState();
    const ares: GameState = { ...s, hive: { ...s.hive, contents: { '1,0': { kind: 'glyph', planet: 'Mars', variety: 'Ares' } } } };
    const [name, effect] = readout(A, ares);
    expect(name).toBe('♂ Ares · Sulphur · tints 🜂');
    expect(effect).toBe('Qi it diverts counts ×2 against resistance');
    expect(effect).not.toMatch(/[.!]$/);
    expect(effect!.length).toBeLessThanOrEqual(48);
  });

  it('names Zeus, an Air-tinting Sulphur, and his once-per-route factor, in one line', () => {
    const s = initialState();
    const zeus: GameState = { ...s, hive: { ...s.hive, contents: { '1,0': { kind: 'glyph', planet: 'Jupiter', variety: 'Zeus' } } } };
    const [name, effect] = readout(A, zeus);
    expect(name).toBe('♃ Zeus · Sulphur · tints 🜁');
    expect(effect).toBe('Each route through or beside him: qi ×1.5');
    expect(effect).not.toMatch(/[.!]$/);
    expect(effect!.length).toBeLessThanOrEqual(48);
  });

  describe('cells without a glyph', () => {
    const puzzle = () => ({ ...run(initialState(), place('Sol', B), place('Luna', A)), honey: D(12480) });
    /** The first hive (its ☿ sanctum at (-1,2)) with a Conduit on A. */
    const marked = (): GameState => {
      const s = initialState();
      return {
        ...s,
        hive: {
          ...s.hive,
          contents: { '1,0': { kind: 'sigil', sigil: 'Conduit' } },
        },
      };
    };

    it('shows the Heart with the honey store and honey/s', () => {
      expect(readout({ q: 0, r: 0 }, puzzle())).toEqual(['Heart · Honey 12\u2009480 · 1.0/s']);
    });

    it('shows an empty open cell as empty', () => {
      expect(readout(B, initialState())).toEqual(['Open cell · empty']);
    });

    it('shows a qliphah with its ring, what conquering it does and its resistance', () => {
      expect(readout({ q: 0, r: -1 }, initialState())).toEqual([
        'Qliphah · ring 1',
        'Conquering it adds the cell to the hive',
        'Resistance 1\u2009000 · 0%',
      ]);
    });

    it('shows a sanctum with the glyph of the planet it holds, and its resistance', () => {
      expect(readout({ q: -1, r: 2 }, marked())).toEqual(['☿ Sanctum · Mercury', 'Conquering it unseals Mercury', 'Resistance 24\u2009000 · 0%']);
    });

    it('shows the one tint a locked qliphah accepts', () => {
      // The first hive locks (2,-1), beside A and B, to Air.
      expect(readout({ q: 2, r: -1 }, initialState())).toEqual([
        'Qliphah · ring 2',
        'Conquering it adds the cell to the hive',
        'Resistance 8\u2009000 · 0%',
        'Accepts 🜁 only',
      ]);
      const s = initialState();
      const water: GameState = {
        ...s,
        hive: { ...s.hive, cells: { ...s.hive.cells, '2,-1': { kind: 'sealed', sanctum: null, resistance: D(1e6), lock: 'Water' } } },
      };
      expect(readout({ q: 2, r: -1 }, water)[3]).toBe('Accepts 🜄 only');
    });

    it('gives no readout for a cell under fog, beyond the arc, whatever its stored state', () => {
      expect(readout({ q: 3, r: 0 }, initialState())).toEqual([]);
    });

    it('shows a Conduit with its effect, its route line, and why to place one (#96)', () => {
      expect(readout(A, marked())).toEqual([
        '◇ Conduit · sigil',
        'Joins two glyphs so they touch for paths',
        'No qi passes through',
        'Never drained · runs along the qliphoth',
        'Changes no qi · adds no honey',
      ]);
    });

    it('gives every cell at most 5 lines, none but the effect line (the second) a sentence', () => {
      const states = [puzzle(), marked(), run(initialState(), place('Sol', A), place('Luna', B)), run(initialState(), place('Sol', B))];
      const cells: Hex[] = [];
      for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) cells.push({ q, r });
      for (const s of states) {
        // A cell under fog has no readout; the map never inspects one.
        for (const c of cells.filter((c) => isMapped(s.hive, c))) {
          const lines = readout(c, s);
          expect(lines.length).toBeGreaterThan(0);
          expect(lines.length).toBeLessThanOrEqual(5);
          lines.forEach((line, i) => {
            expect(line).not.toMatch(/[.!]$/);
            // A readout is name · number · effect: short parts between the dots.
            if (i !== 1) for (const part of line.split('·')) expect(part.trim().split(/\s+/).length).toBeLessThanOrEqual(5);
          });
        }
      }
    });
  });

  it('reads its numbers from the state, so they change as focus advances', () => {
    let s = startFocus(run(initialState(), place('Sol', B), place('Luna', A)), 0);
    const before = readout(A, s);
    s = advance(s, 100, 'focus');
    expect(readout(A, s)[3]).toBe('Tide  54  · releases in next breather');
    expect(readout(A, s)).not.toEqual(before);
    expect(readout({ q: 0, r: 0 }, s)[0]).toBe('Heart · Honey 100 · 1.0/s');
  });
});

describe('inspect with sign levels', () => {
  it('with Leo 1 on the first hive, reads the multiplied rates hiveRates reports', () => {
    // Sol: 1 ×2 ×1.25 = 2.5, drained 10% → 2.25 into Luna; 1.26 honey/s at the Heart.
    const s = { ...run(initialState(), place('Sol', B), place('Luna', A)), zodiac: { Leo: 1 } };
    expect(readout(A, s)[2]).toBe('On route from Sol · 2.2 qi/s through');
    expect(readout(B, s)[3]).toBe('Honey · 1.2/s from this source');
    expect(readout({ q: 0, r: 0 }, s)[0]).toMatch(/· 1\.2\/s$/);
  });
});

describe('inspectSign', () => {
  it('shows a sealed sign as its name, ruler and sealed', () => {
    expect(inspectSign('Scorpio', initialState())).toEqual(['♏ Scorpio · ruled by ♂ · sealed']);
  });

  it('shows an open sign’s readout, its ruler’s multiplier and its triplicity’s honey bonus', () => {
    const s = { ...initialState(), zodiac: { Leo: 3 } };
    expect(inspectSign('Leo', s)).toEqual(['♌ Leo · 3 · 205', 'Adds no honey/s on this layout', 'Every route through a ☉ glyph ×1.75 · 0/0 routes', '+25% for each level of a ☉ sign', '🜂 Fire honey +30%']);
  });

  it('counts the whole triplicity in the honey bonus, and an unbought sign as ×1', () => {
    const s = { ...initialState(), zodiac: { Leo: 2, Aries: 1 } };
    expect(inspectSign('Cancer', s)).toEqual(['♋ Cancer · 0 · 80', 'Adds no honey/s on this layout', 'Every route through a ☽ glyph ×1 · 0/0 routes', '+25% for each level of a ☽ sign', '🜄 Water honey +0%']);
    expect(inspectSign('Leo', s)[4]).toBe('🜂 Fire honey +30%');
  });

  it('says in plain words which routes a sign multiplies, and how many of them pass its ruler: ☽ on 1 of 2', () => {
    // Sol on B routes through Luna on A; Sol on C beside the Heart passes no ☽.
    const C: Hex = { q: 0, r: 1 };
    const base = initialState();
    const s0 = { ...base, zodiac: { Cancer: 3 }, hive: { ...base.hive, cells: { ...base.hive.cells, [keyOf(C)]: { kind: 'open' as const } }, allowance: { planets: { Sun: 2, Moon: 1 }, sigils: {} } } };
    const s = run(s0, place('Sol', B), place('Luna', A), place('Sol', C));
    expect(inspectSign('Cancer', s).slice(2, 4)).toEqual(['Every route through a ☽ glyph ×1.75 · 1/2 routes', '+25% for each level of a ☽ sign']);
    expect(inspectSign('Leo', s)[2]).toBe('Every route through a ☉ glyph ×1 · 2/2 routes');
  });
});

describe('the honey breakdown (spec 12)', () => {
  const C: Hex = { q: 0, r: 1 };
  /** The first hive with C opened, room for two ☉ and a ☽, and ☽ at Cancer 3. */
  const roomy = (): GameState => {
    const base = initialState();
    return { ...base, zodiac: { Cancer: 3 }, hive: { ...base.hive, cells: { ...base.hive.cells, [keyOf(C)]: { kind: 'open' } }, allowance: { planets: { Sun: 2, Moon: 1 }, sigils: {} } } };
  };

  it('groups Sol on B through Luna on A: sources, a route row a planet, along, lost, at the Heart and the paths', () => {
    // Sol: 1 ×2, drained 10%; Luna fixes 30%, ☽ ×1.75, drained 20%; Cancer's Water +30%: 1 × 2 × 0.7 × 1.75 × 0.72 × 1.3 = 2.29.
    const s = run({ ...initialState(), zodiac: { Cancer: 3 } }, place('Sol', B), place('Luna', A));
    expect(heartReadout(s, hiveRates(s))).toEqual({
      sources: '1 ☉ · 1.0 qi/s',
      routes: [
        { planet: '☉', signs: '×1', decans: '—', rectified: '—', dignity: '—', routes: '1/1' },
        { planet: '☽', signs: '×1.75', decans: '—', rectified: '—', dignity: '—', routes: '1/1' },
      ],
      noRoute: null,
      along: ['Sulphur ×2 on the longest route'],
      lost: ['Tide −30%', 'Drain −28%'],
      atHeart: ['🜄 ×1.3'],
      paths: ['Samekh'],
    });
  });

  it('folds the planets that reach no route into one line, and lists what is diverted among the lost', () => {
    const s = run(roomy(), place('Sol', A), place('Luna', C), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    const heart = heartReadout(s, hiveRates(s));
    expect(heart.routes.map((r) => r.planet)).toEqual(['☉']);
    expect(heart.noRoute).toBe('☽ · no route');
    expect(heart.lost).toContain('Diverted −25%');
  });

  it('gives a decan factor its own count where it reaches fewer routes than its planet', () => {
    const b = {
      sources: { count: 2, byPlanet: { Sun: 2 }, qi: D(2) },
      routes: 2,
      rows: [
        { factor: { part: 'signs', planet: 'Sun' }, effect: 1, routes: 2, nominal: 1.5 },
        { factor: { part: 'shapes', planet: 'Sun' }, effect: 1.1, routes: 1, nominal: 1.2 },
        { factor: { part: 'dignity', planet: 'Sun' }, effect: 1.2, routes: 2, nominal: 1.2 },
      ],
      elements: [],
      honey: D(3),
    } as const satisfies HoneyBreakdown;
    expect(routeRows(b)).toEqual([{ planet: '☉', signs: '×1.5', decans: '×1.2 on 1', rectified: '—', dignity: '×1.2', routes: '2/2' }]);
  });

  it('draws the Routes as a table with header cells, its paths as letter buttons that open the path', () => {
    const s = run({ ...initialState(), zodiac: { Cancer: 3 } }, place('Sol', B), place('Luna', A));
    const opened: string[] = [];
    const html = render(<Inspector state={s} rates={hiveRates(s)} inspected={{ q: 0, r: 0 }} dispatch={() => {}} now={() => 0} onPath={(p) => opened.push(p)} />);
    // Its caption names it for a screen reader; on screen its small-caps head row heads it, a line saved (#141).
    expect(html).toMatch(/<table[^>]*>\s*<caption class="visually-hidden">Routes<\/caption>/);
    expect(html).toMatch(/<th[^>]*scope="col"[^>]*>Signs<\/th>/);
    expect(html).toMatch(/<th[^>]*scope="row"[^>]*>☉︎?<\/th>/);
    expect(html).toMatch(/<button[^>]*aria-label="Samekh"[^>]*>ס<\/button>/);
    expect(html).not.toMatch(/ {2}/);
  });

  it('reads in one line a group, a table row a planet: about twelve lines in an Albedo hive', () => {
    const s = run({ ...initialState(), zodiac: { Cancer: 3 } }, place('Sol', B), place('Luna', A));
    const html = render(<Inspector state={s} rates={hiveRates(s)} inspected={{ q: 0, r: 0 }} dispatch={() => {}} now={() => 0} />);
    const lines = [...html.matchAll(/<(p|tr|caption(?![^>]*visually-hidden))\b/g)];
    // Heart and Honey, Sources, the Routes head row and two planets, Along, Lost, At Heart, Paths.
    expect(lines).toHaveLength(9);
  });

  it('leads with the Heart and its honey/s once, without doubled spaces', () => {
    const s = run(initialState(), place('Sol', B), place('Luna', A));
    expect(readout({ q: 0, r: 0 }, s)[0]).toBe('Heart · Honey 0 · 1.0/s');
  });

  it('shows the breakdown beneath the Heart’s readout, and nowhere else', () => {
    const s = run(roomy(), place('Sol', B), place('Luna', A));
    const html = (inspected: Hex) => render(<Inspector state={s} rates={hiveRates(s)} inspected={inspected} dispatch={() => {}} now={() => 0} />);
    expect(html({ q: 0, r: 0 })).toContain('aria-label="How honey is made"');
    expect(html({ q: 0, r: 0 })).toContain('Sulphur ×2 on the longest route');
    expect(html(A)).not.toContain('How honey is made');
  });
});

describe('the Inspector’s triplicity line (#80)', () => {
  const html = (sign: 'Leo' | 'Cancer' | 'Gemini' | 'Taurus', s: GameState) =>
    render(<Inspector state={s} rates={hiveRates(s)} inspected={sign} dispatch={() => {}} now={() => 0} />);

  it('draws each triplicity’s element symbol in its element’s hue, the rest of the line gold', () => {
    const s = { ...initialState(), unsealed: ['Mercury', 'Venus'] as const, zodiac: { Leo: 3 } } as GameState;
    const cases = { Leo: ['fire', '🜂', 'Fire honey +30%'], Cancer: ['water', '🜄', 'Water honey +0%'], Gemini: ['air', '🜁', 'Air honey +0%'], Taurus: ['earth', '🜃', 'Earth honey +0%'] } as const;
    for (const [sign, [cls, symbol, rest]] of Object.entries(cases)) {
      expect(html(sign as keyof typeof cases, s), sign).toContain(`<p><span class="element ${cls}">${symbol}</span> ${rest}</p>`);
    }
  });

  it('draws a sealed sign’s line with no element symbol and no hue', () => {
    expect(html('Taurus', initialState())).not.toContain('class="element');
  });
});
