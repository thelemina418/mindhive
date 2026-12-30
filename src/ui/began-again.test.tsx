// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { KEY } from '../save/store.test-helper';
import { initialState } from '../engine/engine';

/** A version 14 save made on Lilith mid-attempt (`src/save/tended-hive-save.test.ts` describes it). */
const MID = readFileSync(join(import.meta.dirname, '../save/fixtures/v14-mid-attempt.save.json'), 'utf8');
/** A version 14 save made in the bivouac, which a later save version retired. */
const BIVOUAC = readFileSync(join(import.meta.dirname, '../save/fixtures/v14-bivouac.save.json'), 'utf8');

/** A fake browser whose storage holds `text`; `open` again is a reload. */
function inBrowser(text: string) {
  const b = browser(initialState(5));
  b.storage.setItem(KEY, text);
  const open = () => {
    const tab = b.open();
    const root = document.createElement('div');
    document.body.append(root);
    const redraw = () =>
      render(
        <App
          state={tab.state}
          dispatch={tab.dispatch}
          now={b.now}
          view={signal<View>('hive')}
          selected={signal<string | null>(null)}
          saves={{ exportText: tab.exportText, importText: tab.importText, clearSave: tab.clearSave }}
        />,
        root,
      );
    redraw();
    return { tab, root, redraw };
  };
  return { b, open };
}

const plate = (root: Element) => root.querySelector('[aria-label="Begun again"]');
const text = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim();

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the plate of an attempt begun again (#350)', () => {
  it('shows a save made mid-attempt, in place of the screen, its two lines and one dismiss control', () => {
    const { root } = inBrowser(MID).open();
    const shown = plate(root)!;
    expect([...shown.querySelectorAll('p:not(.carried-actions)')].map(text)).toEqual([
      'Galleria · the attempt begins again under the hive’s new rules',
      'Nothing lasting was lost · planet time, habits, royal jelly, Queen powers, achievements, hollows freed, vows',
    ]);
    expect([...root.querySelectorAll('button')].map(text)).toEqual(['Continue']);
    expect(root.querySelector('svg.map')).toBeNull();
  });

  it('is marked seen when dismissed, and a reload never shows it again', async () => {
    const { b, open } = inBrowser(MID);
    const first = open();
    plate(first.root)!.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.waitFor(() => expect(first.tab.state.value.beganAgain).toBe('seen'));
    first.redraw();
    expect(plate(first.root)).toBeNull();
    // A save from before the Heroes, past its first hollow, is then told of the first it meets.
    expect(first.root.querySelector('.plate-says[data-shown] b')?.textContent).toBe('Warrior');
    first.tab.page.pagehide();
    b.pass(1_000);
    expect(b.stored().beganAgain).toBe('seen');
    expect(plate(open().root)).toBeNull();
  });

  it('shows a save made in the bivouac too, on the shell its next attempt was for: its hive starts afresh', () => {
    const { root } = inBrowser(BIVOUAC).open();
    expect(text(plate(root)!.querySelector('p')!)).toBe('Braula · the attempt begins again under the hive’s new rules');
  });

  it('never shows on a new game', () => {
    const { root } = inBrowser('').open();
    expect(plate(root)).toBeNull();
  });
});
