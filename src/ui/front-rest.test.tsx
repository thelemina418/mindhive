// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { apply } from '../engine/engine';
import { army, crafted } from '../engine/ground.test-helper';
import { inspectorText } from './inspector.test-helper';
import { opened, playing, textOf } from './panel-play.test-helper';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Inspector while no cell is inspected (#569)', () => {
  /** A hive on Lilith whose soldiers wear cells of the shell's, past its first screens. */
  const worn = () => apply(army(crafted({}, 300), 150), { type: 'seeOpening', at: 0 });
  const list = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('.inspector[data-empty] .front-rest button')];

  it('lists the cells being worn, each its time and its sum, and opens the one pressed', () => {
    const app = playing(worn());
    expect(list(app.root).length).toBeGreaterThan(0);
    expect(textOf(list(app.root)[0])).toMatch(/^Cell depth \d+ (\d+ s|\d+:\d\d(:\d\d)?) ?[\d.]+ − [\d.]+ = [\d.]+\/s$/);
    app.click(list(app.root)[0]!);
    expect(inspectorText(app.root)![0]).toMatch(/^Cell · Lilith’s · depth/);
    expect(list(app.root)).toEqual([]);
  });

  it('is blank while none is worn', () => {
    const app = playing(opened('lilith'));
    expect(app.root.querySelector('.inspector[data-empty]')!.childElementCount).toBe(0);
  });
});
