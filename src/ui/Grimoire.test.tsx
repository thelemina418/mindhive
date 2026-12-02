import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { advance, apply, CONCEPTS, initialState, PATHS, reveal, ROUTES_ENTRY, PLANET_SYMBOL, TUNING, type Action, type Concept, type GameState, type Planet } from '../engine/engine';
import { App, type View } from './App';
import { entryFor, Grimoire } from './Grimoire';
import { findAll } from './vnode.test-helper';

// philosophy.md, Words rule 4 (as in copy.test.ts).
const BANNED = [
  'unlock', 'boost', 'enhance', 'powerful', 'synergy', 'seamless', 'journey',
  'unleash', 'harness', 'empower', 'optimize', 'level up', 'amazing',
];

/** Every concept the engine can reveal: the fixed ones, and each planet's milestone entries. */
const ALL: Concept[] = [
  'Opening',
  ...CONCEPTS,
  ...(Object.keys(PLANET_SYMBOL) as Planet[]).flatMap((p) => TUNING.varietyLevels.map((m): Concept => `${p} ${m}`)),
];

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe('Grimoire entries', () => {
  for (const concept of ALL) {
    it(`${concept} has a title and a body of at most 80 words, with no banned word or exclamation mark`, () => {
      const { title, body } = entryFor(concept);
      expect(title).not.toBe('');
      expect(words(body)).toBeGreaterThan(0);
      expect(words(body)).toBeLessThanOrEqual(80);
      for (const text of [title, body]) {
        expect(text).not.toContain('!');
        for (const w of BANNED) expect(text.toLowerCase()).not.toContain(w);
      }
    });
  }

  it('says in the Element lock entry that raw qi is not Fire for a lock, though it is for honey (spec 14)', () => {
    const { body } = entryFor('Element lock');
    expect(body).toContain('Raw qi is not Fire for a lock');
    expect(body).toMatch(/counts as Fire for honey/);
  });

  it('names the planet and the level in a variety-to-come entry', () => {
    const { title, body } = entryFor('Sun 3');
    expect(title).toBe('☉ Sun · Lv 3');
    expect(body).toContain('☉');
  });

  it('covers rulers, +25% to the ruler’s multiplier once per route, triplicities, +10% a level and raw qi counting as Fire in the Zodiac entry', () => {
    const { title, body } = entryFor('Zodiac');
    expect(title).toBe('Zodiac');
    for (const part of ['ruler', '+25% to its ruler’s multiplier', 'once', 'every route', 'triplicity', '+10%', 'Raw qi counts as Fire']) expect(body).toContain(part);
    expect(body).not.toContain('×1.25');
  });

  it('says in the Tint entry that honey follows its element’s triplicity and raw qi counts as Fire, not a zodiac multiplier or ×1', () => {
    const { body } = entryFor('Tint');
    expect(body).toContain('triplicity');
    expect(body).toContain('Raw qi counts as Fire');
    expect(body).not.toContain('zodiac multiplier');
    expect(body).not.toContain('×1.');
  });

  it('takes the Zodiac entry’s numbers from TUNING', () => {
    const { body } = entryFor('Zodiac');
    expect(body).toContain(`+${Math.round(TUNING.zodiac.rulerBonus * 100)}% to its ruler’s multiplier`);
    expect(body).toContain(`+${Math.round(TUNING.zodiac.triplicityBonus * 100)}%`);
  });

  it('titles the Route entry Routes, kept under its id so links and saves still find it (spec 12)', () => {
    expect(ROUTES_ENTRY).toBe('Route');
    expect(entryFor(ROUTES_ENTRY).title).toBe('Routes');
  });

  it('says in the Routes entry what a route is, that each planet’s signs act once on every route through its glyphs, so winding collects more, and that a glyph beside the Heart cuts a route short', () => {
    const { body } = entryFor(ROUTES_ENTRY);
    for (const part of ['chain', 'source to the Heart', 'once on every route', 'one of its glyphs', 'winds through more planets collects more', 'beside the Heart', 'short', 'stranded']) {
      expect(body, part).toContain(part);
    }
  });

  it('mentions the two ♄ paths in the Paths entry', () => {
    const { body } = entryFor('Paths');
    expect(body).toContain('crystals on Zain (♄–☉)');
    expect(body).toContain('conquest on Cheth (♄–♂)');
  });

  it('says in the Conduit entry why to place one (#96)', () => {
    const { body } = entryFor('Conduit');
    for (const part of ['one chain', 'paths reach across it', 'without changing their qi', 'never drain', 'run along the qliphoth', 'adds nothing to a route’s honey']) expect(body).toContain(part);
  });

  it('draws a small diagram for the entries a picture helps', () => {
    for (const concept of ['Heart', 'Route', 'Tint', 'Paths'] as const) expect(entryFor(concept).diagram, concept).toBeTruthy();
  });
});

describe('the Grimoire', () => {
  /** A first session of one minute, ended and dismissed back to tending: the Grimoire is disclosed. */
  /** A first, untimed minute of focus, ended and dismissed: an untimed session that short discloses no Breather. */
  const played = () => {
    const habit = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    const begun = apply(habit, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
    const s = apply(advance(begun, 60, 'focus'), { type: 'endFocus', at: 60_000 });
    return apply(s, { type: 'dismiss', at: 60_000 });
  };
  const seenAll = (s: GameState): GameState => s.grimoire.appeared.reduce((t, concept) => apply(t, { type: 'markSeen', concept, at: 0 }), s);

  /** The App over a state signal, sending actions through the engine, with the view and opened entry signals. */
  const ui = (start: GameState, view = signal<View>('hive')) => {
    const state = signal(start);
    const sent: Action[] = [];
    const entry = signal<Concept | null>(null);
    const dispatch = (a: Action) => {
      sent.push(a);
      state.value = apply(state.value, a);
    };
    const props = { state, dispatch, now: () => 7, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view, entry };
    const html = () => render(<App {...props} />);
    const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(App(props), match as never);
    const click = (label: string) => {
      const hit = find((n) => n.type === 'button' && n.props.children === label);
      expect(hit, label).toHaveLength(1);
      (hit[0]!.props.onClick as () => void)();
    };
    const grimoireButton = () => find((n) => n.type === 'button' && n.props.children === 'Grimoire')[0]!;
    return { state, sent, view, entry, html, find, click, grimoireButton };
  };

  it('marks the entry point with one quiet dot while any appeared entry is unseen', () => {
    expect(ui(played()).grimoireButton().props['data-unseen']).toBe(true);
    expect(ui(seenAll(played())).grimoireButton().props['data-unseen']).toBeUndefined();
  });

  it('keeps its heading for a screen reader but hides it from sight', () => {
    const h2 = ui(played(), signal<View>('grimoire')).find((n) => n.type === 'h2');
    expect(h2.map((n) => [n.props.children, n.props.class])).toEqual([['Grimoire', 'visually-hidden']]);
  });

  it('marks each unseen entry in the list with the quiet dot until it is opened', () => {
    const u = ui(played());
    u.click('Grimoire');
    const dotted = () => u.find((n) => n.type === 'button' && n.props['data-unseen'] === true).map((n) => n.props.children);
    expect(dotted()).toEqual(['Grimoire', 'Heart', 'Qliphoth', 'Element lock', 'Sanctum']);
    u.click('Heart');
    expect(dotted()).toEqual(['Grimoire', 'Qliphoth', 'Element lock', 'Sanctum']);
    expect(u.html()).toMatch(/<button type="button" aria-pressed="false" data-unseen="true">Qliphoth<\/button>/);
    expect(u.html()).toMatch(/<button type="button" aria-pressed="true">Heart<\/button>/);
  });

  it('draws element symbols in their element’s hue, in the list, the entry and its diagram', () => {
    const s = played();
    const u = ui({ ...s, grimoire: { ...s.grimoire, appeared: [...s.grimoire.appeared, 'Tint', 'Spirit'] } });
    u.click('Grimoire');
    u.click('Tint');
    const tint = u.html();
    expect(tint).toContain('<tspan class="element water">🜄</tspan>');
    expect(tint).toMatch(/<button type="button" aria-pressed="false" data-unseen="true"><span class="element spirit">🜀<\/span> Spirit<\/button>/);
    u.entry.value = 'Spirit';
    expect(u.html()).toContain('<h3><span class="element spirit">🜀</span> Spirit</h3>');
  });

  it('lists the appeared entries by title, and nothing else', () => {
    const u = ui(played());
    u.click('Grimoire');
    const html = u.html();
    expect(html).toMatch(/<section[^>]*aria-label="Grimoire"/);
    expect(html).toContain('>Heart</button>');
    expect(html).toContain('>Qliphoth</button>');
    expect(html).not.toContain('>Tide</button>');
  });

  it('opens an entry in place, marking it seen, and the dot clears once each is opened', () => {
    const u = ui(played());
    u.click('Grimoire');
    u.click('Heart');
    expect(u.sent).toEqual([{ type: 'markSeen', concept: 'Heart', at: 7 }]);
    expect(u.entry.value).toBe('Heart');
    expect(u.html()).toMatch(/<article[^>]*aria-label="Heart"/);
    expect(u.state.value.grimoire.seen).toEqual(['Heart']);
    u.click('Qliphoth');
    u.click('Element lock');
    u.click('Sanctum');
    u.click('Hive');
    expect(u.grimoireButton().props['data-unseen']).toBeUndefined();
  });

  it('sets the entries in a list beside the opened entry, the opened one marked', () => {
    const u = ui(played());
    u.click('Grimoire');
    u.click('Qliphoth');
    const view = u.find((n) => n.type === 'section' && n.props['aria-label'] === 'Grimoire')[0]!;
    const list = findAll(view, (n) => n.type === 'nav' && n.props['aria-label'] === 'Entries');
    expect(list).toHaveLength(1);
    const pressed = findAll(list[0]!, (n) => n.type === 'button' && n.props['aria-pressed'] === true).map((n) => n.props.children);
    expect(pressed).toEqual(['Qliphoth']);
    expect(u.html()).toMatch(/<article[^>]*aria-label="Qliphoth"/);
  });

  it('says whether an entry is open, so a phone shows the list or the entry', () => {
    const u = ui(played());
    u.click('Grimoire');
    const open = () => u.find((n) => n.type === 'section' && n.props['aria-label'] === 'Grimoire')[0]!.props['data-open'];
    expect(open()).toBeUndefined();
    u.click('Heart');
    expect(open()).toBe(true);
  });

  it('goes back from an entry to the list without sending anything, the entry staying seen', () => {
    const u = ui(played());
    u.click('Grimoire');
    u.click('Heart');
    u.click('All entries');
    expect(u.entry.value).toBeNull();
    expect(u.sent).toEqual([{ type: 'markSeen', concept: 'Heart', at: 7 }]);
    expect(u.state.value.grimoire.seen).toEqual(['Heart']);
    expect(u.html()).not.toContain('<article');
  });

  it('opens no popup or view when a reveal happens', () => {
    const u = ui(seenAll(played()));
    // Sol beside the Heart: Sun and Route appear.
    u.state.value = apply(u.state.value, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
    expect(u.state.value.grimoire.appeared).toEqual(expect.arrayContaining(['Sun', 'Route']));
    const html = u.html();
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('<dialog');
    expect(html).not.toContain('<article');
    expect(u.view.value).toBe('hive');
    expect(u.entry.value).toBeNull();
    expect(u.grimoireButton().props['data-unseen']).toBe(true);
  });
});

describe('the Tree (#96)', () => {
  /** The Grimoire over `s`, the Tree opened, its dispatches and the entry opened collected. */
  const tree = (s: GameState) => {
    const entry = signal<Concept | null>('Tree');
    const sent: Action[] = [];
    const state: GameState = { ...s, grimoire: { appeared: [...s.grimoire.appeared, 'Paths', 'Tree'], seen: [] } };
    const out = Grimoire({ state, entry, dispatch: (a) => sent.push(a), now: () => 0 });
    const paths = findAll(out, (n) => n.props['data-tree-path'] !== undefined);
    const pathOf = (name: string) => paths.find((n) => n.props['data-tree-path'] === name)!;
    const stateOf = (name: string) => String(pathOf(name).props.class).split(' ').find((c) => ['lit', 'possible', 'locked'].includes(c));
    return { out, entry, sent, paths, pathOf, stateOf };
  };

  /** Sol beside the Heart and Luna behind it: Samekh active. */
  const samekh = (): GameState => {
    const s = initialState();
    const cells = { ...s.hive.cells, '1,0': { kind: 'open' } as const, '2,0': { kind: 'open' } as const };
    const contents = { '1,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' }, '2,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' } } as const;
    return { ...s, hive: { ...s.hive, cells, contents } };
  };

  it('is an entry of its own, with words under the limit', () => {
    expect(CONCEPTS).toContain('Tree');
    expect(entryFor('Tree').title).toBe('The Tree');
  });

  it('draws the ten sephiroth and the 22 paths, the anchors labelled as copy names them', () => {
    const t = tree(samekh());
    expect(t.paths).toHaveLength(22);
    const spheres = findAll(t.out, (n) => n.props['data-sephirah'] !== undefined);
    expect(spheres).toHaveLength(10);
    const labels = spheres.map((n) => String(n.props['aria-label']));
    for (const label of ['Heart', 'Supernals', 'ring 5', '☉', '☽', '☿', '♀', '♂', '♃', '♄']) expect(labels).toContain(label);
  });

  it('marks each path lit, possible in this arc, or locked to a later arc', () => {
    const t = tree(samekh());
    expect(t.stateOf('Samekh')).toBe('lit');
    expect(t.stateOf('Ayin')).toBe('possible');
    expect(t.stateOf('Teth')).toBe('locked');
    expect(t.stateOf('Beth')).toBe('locked');
    const albedo = tree({ ...samekh(), swarms: 1 });
    expect(albedo.stateOf('Teth')).toBe('possible');
    expect(albedo.stateOf('Zain')).toBe('locked');
  });

  /** Every path revealed: each has been active once, so each has appeared. */
  const allRevealed = (s: GameState): GameState => ({ ...s, grimoire: { appeared: [...s.grimoire.appeared, ...(Object.keys(PATHS) as Concept[])], seen: [] } });

  it('reveals a path’s own entry when the path is first active, and not before (spec 14)', () => {
    const appeared = reveal(samekh()).grimoire.appeared;
    expect(appeared).toContain('Samekh');
    expect(appeared).not.toContain('Ayin');
  });

  it('opens each of the 22 paths’ own entry once revealed, with its letter, trump and effect (spec 14)', () => {
    const t = tree(allRevealed({ ...samekh(), swarms: 1, unsealed: ['Saturn'], abyssCrossed: true }));
    for (const path of Object.keys(PATHS) as (keyof typeof PATHS)[]) {
      (t.pathOf(path).props.onClick as () => void)();
      expect(t.entry.value).toBe(path);
      const { title, body } = entryFor(path);
      const { letter, trump, effect } = PATHS[path];
      expect(title).toBe(`${letter} ${path}`);
      expect(body).toContain(trump);
      expect(body).toContain(effect);
    }
  });

  it('names a planet path’s two ends in its entry', () => {
    expect(entryFor('Lamed').body).toContain('joins ♂ to ☉');
  });

  it('shows a revealed path’s current strength in its entry, and its line on hover; an unrevealed path no effect', () => {
    const s = reveal(samekh());
    const t = tree(s);
    const titleOf = (path: string) => findAll(t.pathOf(path), (n) => n.type === 'title').map((n) => String(n.props.children));
    expect(titleOf('Samekh')).toEqual([`ס Samekh · Temperance — ${PATHS.Samekh.effect}`]);
    expect(titleOf('Ayin')).toEqual([]);
    expect(t.pathOf('Ayin').props['aria-label']).not.toContain(PATHS.Ayin.effect);
    // Clicking an unrevealed path opens the Paths entry, as before.
    (t.pathOf('Ayin').props.onClick as () => void)();
    expect(t.entry.value).toBe('Paths');
    expect(findAll(tree(allRevealed(samekh())).pathOf('Lamed'), (n) => n.type === 'title').map((n) => String(n.props.children))).toEqual([
      'ל Lamed · Justice — Locked qliphoth take other qi at 25%',
    ]);
    // The opened entry reads the path's strength now: Samekh lit at ×1, Ayin not active.
    const page = (path: Concept) => render(Grimoire({ state: allRevealed(s), entry: signal<Concept | null>(path), dispatch: () => {}, now: () => 0 }));
    expect(page('Samekh')).toContain('Active now · ×1');
    expect(page('Ayin')).toContain('Not active now');
  });

  it('opens a path’s own entry once it has one, else the Paths entry', () => {
    const t = tree(samekh());
    (t.pathOf('Samekh').props.onClick as () => void)();
    expect(t.entry.value).toBe('Paths');
    const rubedo: GameState = { ...samekh(), swarms: 1, unsealed: ['Saturn'], abyssCrossed: true, grimoire: { appeared: ['Gimel'], seen: [] } };
    const r = tree(rubedo);
    (r.pathOf('Gimel').props.onClick as () => void)();
    expect(r.entry.value).toBe('Gimel');
  });
});
