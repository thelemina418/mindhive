// @vitest-environment happy-dom
/** The save's copies (#629): as a file and as text, what the last one lacks, and a save that could not be read. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { COPY_AFTER, copiedAt, copyDue, noteCopy, sinceCopy } from './copies';
import { SaveControls } from './SaveControls';
import * as keeper from './keeper';

const H = 3600;
const settle = () => new Promise((done) => setTimeout(done, 0));

function controls(credited: number, over: Partial<Parameters<typeof SaveControls>[0]> = {}) {
  const root = document.createElement('div');
  document.body.append(root);
  const importText = vi.fn((_: string) => true as const);
  render(<SaveControls exportText={() => 'the save'} credited={credited} now={() => new Date(2026, 11, 29, 9).getTime()} importText={importText} {...over} />, root);
  return {
    root,
    importText,
    line: () => root.querySelector('.since')?.textContent ?? null,
    dotted: () => root.querySelector('summary')!.hasAttribute('data-unseen'),
    box: () => root.querySelector('textarea')!.value,
    async press(name: string) {
      [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!.click();
      await settle();
    },
  };
}

beforeEach(() => {
  localStorage.clear();
  copiedAt.value = null;
});
afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('copies of the save', () => {
  it('says nothing before there is focus to keep, then that there is none, and marks it once five hours stand on it', () => {
    expect(controls(0).line()).toBeNull();
    const early = controls(2 * H);
    expect([early.line(), early.dotted()]).toEqual(['no copy yet', false]);
    expect(controls(COPY_AFTER).dotted()).toBe(true);
  });

  it('saves the game to a file named by the day, and counts from it', async () => {
    const saved = vi.spyOn(keeper, 'saveFile').mockImplementation(() => {});
    const c = controls(6 * H);
    await c.press('Save to a file');
    expect(saved).toHaveBeenCalledWith('mindhive-2026-12-29.json', 'the save');
    expect([c.line(), c.dotted()]).toEqual(['copied', false]);
    expect(localStorage.getItem('mindhive:copied')).toBe(String(6 * H));
  });

  it('counts the text and an import as copies too', async () => {
    const c = controls(6 * H);
    await c.press('Export');
    expect([c.box(), copyDue(6 * H)]).toEqual(['the save', false]);
    copiedAt.value = null;
    await c.press('Import');
    await settle();
    expect(c.importText).toHaveBeenCalledWith('the save');
    expect(copyDue(6 * H)).toBe(false);
  });

  it('counts a game begun again from its own start, not from the copy of the one before', () => {
    noteCopy(40 * H);
    expect(sinceCopy(2 * H)).toBe(2 * H);
    expect(sinceCopy(41 * H)).toBe(H);
  });

  it('offers back a save that could not be read, by its day', async () => {
    const text = JSON.stringify({ savedAt: new Date(2026, 11, 20).getTime() });
    const c = controls(0, { setAside: () => [text, 'broken'] });
    expect([...c.root.querySelectorAll('.aside span')].map((e) => e.textContent)).toEqual(['A save this version could not read · 2026-12-20', 'A save this version could not read']);
    await c.press('Show its text');
    expect(c.box()).toBe(text);
  });
});
