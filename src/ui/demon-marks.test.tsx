// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { demonsOf, initialState, neighbours, shellById, strikePlanOf, type DemonKind, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { alsoHeld, trained } from '../engine/ground.test-helper';
import { inspection, inspectorLines } from './inspect';

/**
 * The shells' demons on the map and in the Inspector (spec 02, The shells'
 * demons; `DESIGN.md`, the map): a mark a kind, a reaching one faint while
 * it sleeps, a demon's husk flying from its own cell, and its rule written
 * whole in the Inspector.
 */

function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  render(
    <App
      state={signal(acted(state, { type: 'seeOpening', at: 0 }))}
      dispatch={() => {}}
      now={() => 0}
      view={signal<View>('hive')}
      selected={signal<string | null>(null)}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  return root;
}

afterEach(() => {
  document.body.innerHTML = '';
});

const first = (state: GameState, kind: DemonKind): string => Object.entries(demonsOf(shellById(state.ladder.shell))).find(([, k]) => k === kind)![0];

describe('the shells\' demons on the map', () => {
  it('draws each kind Golachab stands by a mark of its own, a reaching one faint while it sleeps', () => {
    const s = initialState(5, 'golachab');
    const root = draw(s);
    const marks = [...root.querySelectorAll('svg.map [data-demon]')];
    const kinds = new Set(marks.map((m) => m.getAttribute('data-demon')));
    expect(kinds).toEqual(new Set(Object.values(demonsOf(shellById('golachab')))));
    const halphas = root.querySelector(`svg.map [data-cell="${first(s, 'halphas')}"] [data-demon]`)!;
    expect(halphas.hasAttribute('data-asleep')).toBe(true);
    const bael = root.querySelector(`svg.map [data-cell="${first(s, 'bael')}"] [data-demon]`)!;
    expect(bael.hasAttribute('data-asleep')).toBe(false);
    const drawn = (kind: string) => [...root.querySelectorAll(`svg.map [data-demon="${kind}"] > *`)].map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}:${e.getAttribute('d') ?? e.getAttribute('points') ?? ''}`).join(' ');
    expect(new Set([...kinds].map((k) => drawn(k!))).size).toBe(kinds.size);
  });

  it('flies a demon\'s husk from its own cell', () => {
    const s = initialState(5, 'golachab');
    const halphas = first(s, 'halphas');
    const flying: GameState = { ...s, husks: { ...s.husks, flying: [{ target: '1,0', left: 3, from: halphas }] } };
    const root = draw(flying);
    expect(root.querySelectorAll('svg.map [data-husk="1,0"]')).toHaveLength(1);
  });
});

describe('the shells\' demons in the Inspector', () => {
  it('writes the rule whole, and whether a reaching one sleeps', () => {
    const s = initialState(5, 'golachab');
    const halphas = first(s, 'halphas');
    const [head] = inspectorLines(s, halphas);
    expect(head).toMatch(/^Halphas · demon · Golachab’s · depth \d+ · asleep · wakes within 3 · Shrouded · turns 25% of strike, 97% of magic · husks at the front’s cell nearest it, every 2× her heart’s$/);
    const focalor = first(s, 'focalor');
    expect(inspectorLines(s, focalor)[0]).toMatch(/the levels of the hive’s cells within 2 count ×0\.5$/);
    // Awake once the front comes within three cells of it.
    const near = alsoHeld(s, neighbours(shellById('golachab'), halphas)[0]!);
    expect(inspectorLines(near, halphas)[0]).toMatch(/· awake · Shrouded · turns 25% of strike, 97% of magic · husks at/);
  });

  it('writes the rules as #483 has them: a Vepar never asleep, an Amdusias by its distance, a Bael by its one soldier, a Raum by its three levels', () => {
    const ruleOf = (id: 'gamaliel' | 'samael' | 'ghagsheblah', kind: DemonKind) => inspection(initialState(5, id), first(initialState(5, id), kind));
    const vepar = ruleOf('gamaliel', 'vepar');
    expect([vepar.rule, vepar.ground]).toEqual(['a husk of its own with every raid, at the front’s cell nearest it', 'Bulwark · turns 97% of strike, 25% of magic']);
    expect(vepar.under.join(' ')).not.toMatch(/awake|asleep/);
    expect(ruleOf('gamaliel', 'bael').rule).toBe('only the first soldier at each edge strikes in full');
    expect(ruleOf('samael', 'amdusias').rule).toBe('her alarm +2 while it stands within 3 of the hive’s ground');
    expect(ruleOf('ghagsheblah', 'raum').rule).toBe('the hive’s building nearest it works 3 levels lower');
  });

  it('says why a cell of the front is passed over: what every place taken would wear is less than it recovers (#483)', () => {
    // Four soldiers and no power on Gamaliel: her first cells recover more than all their places wear.
    const s = trained(alsoHeld(initialState(5, 'gamaliel'), '1,1', '2,-1'), { soldiers: 4 });
    const idle = strikePlanOf(s).front;
    expect(idle.every((c) => c.strike === 0)).toBe(true);
    // With no bee at work anywhere the front's own word says it.
    expect(inspectorLines(s, idle[0]!.key).join()).not.toContain('every place');
    const soft = { ...s, map: { ...s.map, cells: { ...s.map.cells, '0,2': { ...s.map.cells['0,2']!, hold: D(1) } } } };
    const other = strikePlanOf(soft).front.find((c) => c.key !== '0,2' && c.full < c.recovery)!;
    expect(inspectorLines(soft, other.key).at(-1)).toMatch(/^passed over · every place taken wears [\d.]+\/s$/);
  });

  it('gives the rule a line of its own on the card, apart from the line that is cut short (#471)', () => {
    const s = initialState(5, 'golachab');
    const { under, rule } = inspection(s, first(s, 'halphas'));
    expect(rule).toBe('husks at the front’s cell nearest it, every 2× her heart’s');
    expect(under).not.toContain(rule);
    expect(inspection(s, '1,0').rule).toBeUndefined();
  });
});
