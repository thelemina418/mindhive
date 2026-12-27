// @vitest-environment happy-dom
/** The top of the Tree (#577): this hive and the next, following what is marked and who is chosen. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { TreePage } from './Tree';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HERO_ABILITIES, type GameState, type HeroId } from '../engine/engine';

const MIN = 60_000;
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

/** The Tree drawn for `state` and drawn again after each action it sends; `click` presses the button of that text or name in `at`. */
function opened(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const page = { root, state, click, heroes: [] as HeroId[] };
  const draw = () => render(<TreePage state={page.state} dispatch={(a) => ((page.state = acted(page.state, a)), draw())} now={() => page.state.clock ?? 0} onHero={(id) => page.heroes.push(id)} />, root);
  async function click(name: string, at: string) {
    const button = [...root.querySelectorAll<HTMLElement>(`${at} button, ${at} .tree-cell`)].find((b) => text(b) === name || b.getAttribute('aria-label') === name);
    if (!button) throw new Error(`no ${name}`);
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((done) => setTimeout(done));
  }
  draw();
  return page;
}

/** Tending on Gamaliel, Lilith fallen in the session before. */
const onGamaliel = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, 10 * MIN), { type: 'endFocus', at: 10 * MIN }, { type: 'dismiss', at: 10 * MIN });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the top of the Tree (#577)', () => {
  it('follows the mark, and its asking stands in its line’s place', async () => {
    const page = opened(onGamaliel());
    const next = () => text(page.root.querySelector('.tree-plan [data-hive="next"] .shell'));
    const line = () => text(page.root.querySelector('.swarm-line'));
    expect([next(), line()]).toEqual(['Samael', 'The moment Gamaliel is banished, mid-session too, the hive swarms to Samael.']);
    await page.click('Lilith', '.tree');
    await page.click('Mark Lilith', '.tree-readout');
    expect([next(), line()]).toEqual(['Lilith', 'The moment Gamaliel is banished, mid-session too, the hive swarms to Lilith.']);
    await page.click('Swarm', '.swarm-row');
    expect(line()).toBe('Swarm to Lilith · Gamaliel stands · no bounty');
    await page.click('Stay', '.swarm-row');
    expect(page.state.ladder.shell).toBe('gamaliel');
    await page.click('Swarm', '.swarm-row');
    await page.click('Swarm', '.swarm-row');
    expect(page.state.ladder.shell).toBe('lilith');
    // The Tree marks the shell as the shell attempted now.
    expect(page.root.querySelector('.tree-cell[data-here="true"]')?.getAttribute('aria-label')).toBe('Lilith');
  });
});

describe('who leads, on the Tree (#577)', () => {
  /** On Gamaliel, played, led by the Warrior with Breach and Charge, the Architect won too. */
  const led = (): GameState => {
    const s = onGamaliel();
    const trees = { ...s.heroes.trees, warrior: { ...s.heroes.trees.warrior, abilities: HERO_ABILITIES.warrior } };
    return { ...s, hero: { id: 'warrior', slots: [{ ability: 'breach', form: 'plain' }, { ability: 'charge', form: 'plain' }], uses: {}, own: null }, heroes: { ...s.heroes, picked: ['warrior', 'architect'], trees } };
  };
  const chosen = (root: Element) => [...root.querySelectorAll('.hero-cells [aria-pressed="true"]')].map((b) => b.getAttribute('aria-label'));
  const hero = (root: Element, hive: string) => text(root.querySelector(`.tree-plan [data-hive="${hive}"] .led`));

  it('shows the Hero chosen, and pressing another plans it for the next hive, this one led as it was', async () => {
    const page = opened(led());
    expect(chosen(page.root)).toEqual(['Warrior']);
    expect(text(page.root.querySelector('.hero-who'))).toBe('Warrior');
    await page.click('Architect', '.hero-cells');
    expect(chosen(page.root)).toEqual(['Architect']);
    expect([hero(page.root, 'this'), hero(page.root, 'next')]).toEqual(['Warrior', 'Architect']);
    expect(page.state.hero?.id).toBe('warrior');
    // Back to the first, with the slots it had.
    await page.click('Warrior', '.hero-cells');
    expect(page.state.heroes.next).toMatchObject({ id: 'warrior', slots: [{ ability: 'breach' }, { ability: 'charge' }] });
  });

  it('opens the page of one not won, and of the one chosen by its button, choosing nothing', async () => {
    const page = opened(led());
    await page.click('Matriarch, not won yet', '.hero-cells');
    await page.click('Abilities', '.hero-chose');
    expect(page.heroes).toEqual(['matriarch', 'warrior']);
    expect(page.state.heroes.next).toBeNull();
  });

  it('chooses who leads this hive while it has played nothing', async () => {
    const s = led();
    const page = opened(acted(s, { type: 'swarm', at: s.clock! }));
    expect(text(page.root.querySelector('.hero-chosen .tree-head'))).toBe('Herofor this hive');
    await page.click('Architect', '.hero-cells');
    expect(page.state.hero?.id).toBe('architect');
    expect(text(page.root.querySelector('.tree-plan [data-hive="this"] .note'))).toBe('only its Hero is open');
  });

  it('waits in a session', async () => {
    const s = led();
    const page = opened(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: s.clock! }));
    await page.click('Architect', '.hero-cells');
    expect(page.state.heroes.next).toBeNull();
    expect(page.root.querySelector('.hero-cells [aria-label="Architect"]')?.getAttribute('aria-disabled')).toBe('true');
  });
});
