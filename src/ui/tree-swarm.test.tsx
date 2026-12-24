// @vitest-environment happy-dom
/** The Swarm row on the Tree (#471): where the next shell is scouted, the swarm that goes there. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { TreePage } from './Tree';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, type GameState } from '../engine/engine';

const MIN = 60_000;
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

/** The Tree drawn for `state` and drawn again after each action it sends; `click` presses the button of that text or name in `at`. */
function opened(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const page = { root, state, click };
  const draw = () => render(<TreePage state={page.state} dispatch={(a) => ((page.state = acted(page.state, a)), draw())} now={() => page.state.clock ?? 0} />, root);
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
  const s = acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, 10 * MIN), { type: 'endFocus', at: 10 * MIN }, { type: 'dismiss', at: 10 * MIN });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Swarm row on the Tree (#471)', () => {
  it('stands under the scouted shell’s readout, its line following the scout and its asking in its place', async () => {
    const page = opened(onGamaliel());
    const row = () => page.root.querySelector('.tree-group[aria-label="Shells"] > .shell-tree + .swarm-row')!;
    expect(text(row().querySelector('.swarm-line'))).toBe('Swarms to Samael when Gamaliel falls');
    // The jelly leads the page, and is not said again in the row.
    expect(page.root.querySelectorAll('[data-slot="jelly"]')).toHaveLength(1);
    await page.click('Lilith', '.tree');
    await page.click('Scout Lilith', '.tree-readout');
    expect(text(row().querySelector('.swarm-line'))).toBe('Swarms to Lilith when Gamaliel falls');
    await page.click('Swarm', '.swarm-row');
    expect(text(row().querySelector('.readout'))).toBe('Swarm to Lilith · Gamaliel stands · no bounty');
    await page.click('Stay', '.swarm-row');
    expect(page.state.ladder.shell).toBe('gamaliel');
    await page.click('Swarm', '.swarm-row');
    await page.click('Swarm', '.swarm-row');
    expect(page.state.ladder.shell).toBe('lilith');
    // The Tree marks her as the shell attempted now.
    expect(page.root.querySelector('.tree-cell[data-here="true"]')?.getAttribute('aria-label')).toBe('Lilith');
  });
});
