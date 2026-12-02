import { describe, expect, it } from 'vitest';
import { apply, CONCEPTS, grimoireSections, hasUnseen, initialState, PATHS, type Concept, type GameState } from './engine';

/** A fresh game whose Grimoire holds `appeared`, of which `seen` are opened. */
const holding = (appeared: Concept[], seen: Concept[] = []): GameState => ({ ...initialState(), grimoire: { appeared, seen } });

const titles = (s: GameState) => grimoireSections(s).map((x) => x.title);
const listed = (s: GameState) => grimoireSections(s).flatMap((x) => x.entries.map((e) => e.concept));

describe('the Grimoire’s sections (spec 15)', () => {
  it('lists the sections in order, each holding its entries, and leaves out a section with none appeared', () => {
    const s = holding(['Heart', 'Qliphoth', 'Sun', 'Tree', 'Paths', 'Samekh', 'Spirit', 'Zodiac', 'Swarm', 'Stone', 'Route']);
    expect(titles(s)).toEqual(['Basics', 'Conquest', 'Planets', 'The Tree', 'Qi', 'Upgrades', 'Swarm', 'The Work']);
    expect(grimoireSections(s)[0]!.entries.map((e) => e.concept)).toEqual(['Opening', 'Heart', 'Route']);
    expect(titles(holding(['Heart', 'Qliphoth']))).toEqual(['Basics', 'Conquest']);
  });

  it('nests each planet’s varieties, then its varieties to come, beneath it, with Conduit after the planets', () => {
    const s = holding(['Conduit', 'Thoth', 'Moon', 'Sun 3', 'Helios', 'Mercury', 'Sun', 'Selene']);
    const planets = grimoireSections(s).find((x) => x.title === 'Planets')!;
    expect(planets.entries.map((e) => [e.concept, e.nested ?? false])).toEqual([
      ['Sun', false],
      ['Helios', true],
      ['Sun 3', true],
      ['Moon', false],
      ['Selene', true],
      ['Mercury', false],
      ['Thoth', true],
      ['Conduit', false],
    ]);
  });

  it('places every fixed concept in exactly one section, but Paths and the paths, which live on the Tree', () => {
    const everything = holding([...CONCEPTS]);
    const all = listed(everything);
    expect(new Set(all).size).toBe(all.length);
    const merged = new Set<Concept>(['Paths', ...(Object.keys(PATHS) as Concept[])]);
    expect(new Set(all)).toEqual(new Set<Concept>(['Opening', ...CONCEPTS.filter((c) => !merged.has(c))]));
  });

  it('lists no path and no Paths entry: they merge into the Tree', () => {
    const s = holding(['Paths', 'Tree', 'Samekh', 'Ayin']);
    expect(listed(s)).toContain('Tree');
    for (const c of ['Paths', 'Samekh', 'Ayin'] as const) expect(listed(s)).not.toContain(c);
  });

  it('marks the Tree unseen while a revealed path is unseen, and opening the Tree clears it', () => {
    const tree = (s: GameState) => grimoireSections(s).flatMap((x) => x.entries).find((e) => e.concept === 'Tree')!;
    const seen = holding(['Paths', 'Tree', 'Samekh'], ['Paths', 'Tree', 'Samekh']);
    expect(tree(seen).seen).toBe(true);
    // Ayin newly revealed: the Tree takes the dot.
    const fresh = holding(['Paths', 'Tree', 'Samekh', 'Ayin'], ['Paths', 'Tree', 'Samekh']);
    expect(tree(fresh).seen).toBe(false);
    expect(hasUnseen(fresh)).toBe(true);
    const opened = apply(fresh, { type: 'markSeen', concept: 'Tree', at: 0 });
    expect(tree(opened).seen).toBe(true);
    expect(opened.grimoire.seen).toContain('Ayin');
  });

  it('counts each section’s entries yet to appear, and nothing more', () => {
    const s = holding(['Heart', 'Qliphoth', 'Tree', 'Paths', 'Samekh']);
    const hidden = Object.fromEntries(grimoireSections(s).map((x) => [x.title, x.hidden]));
    // Basics: Route, Tint, Tide, Breather, Away time. Conquest: all but Qliphoth. The Tree: none; paths are not entries.
    expect(hidden).toEqual({ Basics: 5, Conquest: 6, 'The Tree': 0 });
  });
});
