import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { advance, apply, CONCEPTS, VARIETIES, varietyGrant, type Variety, initialState, PATHS, reveal, ROUTES_ENTRY, PLANET_SYMBOL, TUNING, type Action, type Concept, type GameState, type Planet } from '../engine/engine';
import { App, type View } from './App';
import { entryFor, Grimoire } from './Grimoire';
import { findAll } from './vnode.test-helper';

// philosophy.md, Words rule 4 (as in copy.test.ts).
const BANNED = [
  'unlock', 'boost', 'enhance', 'powerful', 'synergy', 'seamless', 'journey',
  'unleash', 'harness', 'empower', 'optimize', 'level up', 'amazing',
];

/** Every entry the Grimoire lists: the fixed concepts but Paths and the paths, which merge into the Tree (spec 15), and each planet's milestone entries. */
const ALL: Concept[] = [
  'Opening',
  ...CONCEPTS.filter((c) => c !== 'Paths' && !(c in PATHS)),
  ...(Object.keys(PLANET_SYMBOL) as Planet[]).flatMap((p) => TUNING.varietyLevels.map((m): Concept => `${p} ${m}`)),
];

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe('Grimoire entries', () => {
  for (const concept of ALL) {
    it(`${concept} has a title and a body of at most 80 words, with no banned word or exclamation mark`, () => {
      const { title, body } = entryFor(concept);
      expect(title).not.toBe('');
      expect(words(body)).toBeGreaterThan(0);
      // The Tree holds the Paths entry's words as its second paragraph (spec 15): each is held to the limit.
      for (const paragraph of body.split('\n\n')) expect(words(paragraph)).toBeLessThanOrEqual(80);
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

  it('credits the bee metaphor in the Heart entry without calling qi nectar (#191)', () => {
    const { body } = entryFor('Heart');
    expect(body).toContain('The hive refines qi into honey as bees refine nectar.');
    for (const concept of ALL) expect(entryFor(concept).body).not.toMatch(/qi (is|as) nectar|nectar of qi/i);
  });

  it('gives ☉ Dignity like any planet in the Dignity entry (ADR 0013)', () => {
    const { body } = entryFor('Dignity');
    expect(body).not.toContain('☉ has none');
    expect(body).toContain('every planet, ☉ included');
  });

  it('names the planet and the level in a variety-to-come entry', () => {
    const { title, body } = entryFor('Sun 3');
    expect(title).toBe('☉ Sun · Lv 3');
    expect(body).toContain('☉');
  });

  it('covers the five element levels in the Zodiac entry: what each makes its qi worth at the Heart, raw qi on a slower curve, and the signs under them', () => {
    const { title, body } = entryFor('Zodiac');
    expect(title).toBe('Zodiac');
    for (const part of ['five element levels', '🜂 Fire', '🜄 Water', '🜁 Air', '🜃 Earth', 'raw qi', 'worth', 'Heart', 'slower curve', 'Spirit takes none', 'twelve signs', 'ruler is unsealed', 'swarm']) expect(body).toContain(part);
    expect(body).not.toContain('triplicity');
    expect(body).not.toContain('strengthens');
  });

  it('says in the Tint entry that honey follows its element level, and raw qi has its own', () => {
    const { body } = entryFor('Tint');
    expect(body).toContain('element level');
    expect(body).toContain('Raw qi');
    expect(body).not.toContain('triplicity');
    expect(body).not.toContain('counts as Fire');
  });

  it('takes the Zodiac entry’s numbers from TUNING', () => {
    const { body } = entryFor('Zodiac');
    expect(body).toContain(`+${Math.round(TUNING.elements.bonus.Fire * 100)}%`);
    expect(body).toContain(`+${Math.round(TUNING.elements.bonus.Raw * 100)}%`);
    const { generates, multiplies, keeps } = TUNING.zodiac.modality;
    for (const share of [generates, multiplies, keeps]) expect(body).toContain(`+${Math.round(share * 100)}% a level`);
  });

  it('says in the Zodiac entry that the signs open from Albedo under their element, each acting on its element’s qi by its modality (#207)', () => {
    const { body } = entryFor('Zodiac');
    for (const part of ['from Albedo', 'under its element', 'cardinal sign (♈ ♋ ♎ ♑)', 'adds qi of its own', 'fixed sign (♉ ♌ ♏ ♒)', 'once per route', 'mutable sign (♊ ♍ ♐ ♓)', 'after another tint', 'drained less']) {
      expect(body, part).toContain(part);
    }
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

  it('mentions the two ♄ paths in the Tree entry, which holds the Paths words (spec 15)', () => {
    const { body } = entryFor('Tree');
    expect(body).toContain(entryFor('Paths').body);
    expect(body).toContain('crystals on Zain (♄–☉)');
    expect(body).toContain('conquest on Cheth (♄–♂)');
  });

  it('says in the Conduit entry why to place one (#96)', () => {
    const { body } = entryFor('Conduit');
    for (const part of ['one chain', 'touch for paths', 'without changing their qi', 'never drain', 'run along the qliphoth', 'adds nothing to a route’s honey']) expect(body).toContain(part);
  });

  it('draws a small diagram for the entries a picture helps', () => {
    for (const concept of ['Heart', 'Route', 'Tint', 'Tree'] as const) expect(entryFor(concept).diagram, concept).toBeTruthy();
  });
});

describe('the Grimoire', () => {
  /** A first session of one minute, ended and dismissed back to tending: the Grimoire is disclosed. */
  /** A first, untimed minute of focus, ended and dismissed: an untimed session that short discloses no Breather. */
  const played = () => {
    // A session with no habit feeds only ☉, so no Dignity discloses its entry.
    const begun = apply(initialState(), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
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

  /** The Tree's page over `s`, rendered. */
  const page = (s: GameState) => render(Grimoire({ state: s, entry: signal<Concept | null>('Tree'), dispatch: () => {}, now: () => 0 }));
  /** The Tree page's path rows over `s`. */
  const rows = (s: GameState) => findAll(Grimoire({ state: s, entry: signal<Concept | null>('Tree'), dispatch: () => {}, now: () => 0 }), (n) => n.props['data-path-row'] !== undefined);

  it('gives each revealed path a row under the Tree: letter, trump, ends, effect and strength now (spec 15)', () => {
    const s = reveal(samekh());
    expect(rows(s).map((n) => n.props['data-path-row'])).toEqual(['Samekh']);
    const html = page(s);
    for (const part of ['ס', 'Samekh', 'Temperance', '☉–☽', PATHS.Samekh.effect, 'Active now · ×1']) expect(html, part).toContain(part);
    // A path revealed but not active now reads so.
    const both: GameState = { ...s, grimoire: { ...s.grimoire, appeared: [...s.grimoire.appeared, 'Lamed'] } };
    expect(rows(both).map((n) => n.props['data-path-row'])).toEqual(['Samekh', 'Lamed']);
    expect(page(both)).toContain('Not active now');
    expect(page(both)).toContain('♂–☉');
  });

  it('keeps an unrevealed path’s effect to itself, on the Tree and in the rows', () => {
    const t = tree(reveal(samekh()));
    const titleOf = (path: string) => findAll(t.pathOf(path), (n) => n.type === 'title').map((n) => String(n.props.children));
    expect(titleOf('Samekh')).toEqual([`ס Samekh · Temperance — ${PATHS.Samekh.effect}`]);
    expect(titleOf('Ayin')).toEqual([]);
    expect(page(reveal(samekh()))).not.toContain(PATHS.Ayin.effect);
  });

  it('has no entry of a path’s own: a path opens the Tree (spec 15)', () => {
    for (const path of Object.keys(PATHS) as Concept[]) expect(entryFor(path).title, path).toBe('The Tree');
  });

  it('opens no other entry when a path on the Tree is clicked', () => {
    const t = tree(allRevealed(samekh()));
    (t.pathOf('Samekh').props.onClick as () => void)();
    (t.pathOf('Ayin').props.onClick as () => void)();
    expect(t.entry.value).toBe('Tree');
    expect(t.sent).toEqual([]);
  });
});

describe('the Grimoire’s sections (spec 15)', () => {
  /** A game whose Grimoire holds `appeared`, none opened, rendered with the count toggle `on`. */
  const view = (appeared: Concept[], on = false) => {
    const counts = signal(on);
    const props = { state: { ...initialState(), grimoire: { appeared, seen: [] } }, entry: signal<Concept | null>(null), dispatch: () => {}, now: () => 0, counts };
    return { counts, html: () => render(Grimoire(props)), find: (m: (n: VNode<Record<string, unknown>>) => boolean) => findAll(Grimoire(props), m as never) };
  };

  it('heads each section, its entries beneath it, a planet’s varieties nested', () => {
    const v = view(['Heart', 'Qliphoth', 'Sun', 'Helios', 'Tree', 'Paths', 'Samekh']);
    const heads = v.find((n) => n.type === 'h3').map((n) => n.props.children);
    expect(heads).toEqual(['The Heart', 'Conquest', 'Planets', 'The Tree']);
    const nested = v.find((n) => n.type === 'li' && n.props['data-nested'] === true);
    expect(nested).toHaveLength(1);
    expect(v.html()).not.toContain('>ס Samekh</button>');
  });

  it('shows no count while the toggle is off, and each section’s nameless count once on', () => {
    const v = view(['Heart', 'Qliphoth']);
    expect(v.html()).not.toContain('yet to appear');
    const toggle = v.find((n) => n.type === 'button' && n.props.class === 'quiet grimoire-count-toggle');
    expect(toggle).toHaveLength(1);
    expect(toggle[0]!.props['aria-pressed']).toBe(false);
    (toggle[0]!.props.onClick as () => void)();
    expect(v.counts.value).toBe(true);
    const html = v.html();
    expect(html).toContain('· 5 yet to appear');
    expect(html).toContain('· 6 yet to appear');
    // No hidden entry's name shows anywhere.
    for (const hidden of ['Route', 'Tide', 'Tithe', 'Abyss', 'Sanctum', 'Swarm', 'Stone', 'Planets']) expect(html, hidden).not.toContain(hidden);
  });
});

/** Every second and third variety, in `VARIETIES` order. */
const LATER = (Object.values(VARIETIES) as (readonly Variety[])[]).flatMap((vs) => vs.slice(1));

describe('a later variety’s entry (#162)', () => {
  it.each(LATER)('%s opens with its grant, from the catalogue and TUNING, and ends with the planet’s varieties granted so far', (variety) => {
    const { planet, ordinal, arc } = varietyGrant(variety);
    const glyph = PLANET_SYMBOL[planet];
    const level = TUNING.varietyLevels[ordinal - 2];
    const { body } = entryFor(variety as Concept);
    expect(body.startsWith(`${variety} is the ${ordinal === 2 ? 'second' : 'third'} ${glyph} variety, granted at ${glyph} level ${level} in ${arc}. `)).toBe(true);
    const sharing = VARIETIES[planet]!.slice(0, ordinal);
    const names = `${sharing.slice(0, -1).join(', ')} and ${sharing.at(-1)}`;
    expect(body.endsWith(` ${names} share the ${glyph} allowance; choose which to place.`)).toBe(true);
  });
});
