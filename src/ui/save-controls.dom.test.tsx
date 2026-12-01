// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { SaveControls } from './SaveControls';

/** The Save controls in a real (happy-dom) document, counting what they ask of the tab. */
function mount() {
  const calls = { exported: 0, cleared: 0 };
  const root = document.createElement('div');
  document.body.append(root);
  act(() => {
    render(
      <SaveControls
        exportText={() => (calls.exported++, 'SAVE-TEXT')}
        importText={() => true}
        clearSave={() => void calls.cleared++}
      />,
      root,
    );
  });
  const button = (name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent === name);
  const click = (name: string) => act(() => button(name)!.click());
  const dialog = () => root.querySelector('[role="alertdialog"]');
  const text = () => root.querySelector<HTMLTextAreaElement>('textarea')!.value;
  return { root, calls, button, click, dialog, text };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Clear save', () => {
  it('sits under Save, and asks before clearing anything', () => {
    const m = mount();
    expect(m.root.querySelector('details.save')!.contains(m.button('Clear save')!)).toBe(true);
    m.click('Clear save');
    expect(m.calls.cleared).toBe(0);
    expect(m.dialog()!.textContent).toContain('Clear the save and start a new game?');
  });

  it('offers to export first, which writes the save text out and keeps the question open', () => {
    const m = mount();
    m.click('Clear save');
    m.click('Export first');
    expect(m.text()).toBe('SAVE-TEXT');
    expect(m.calls.cleared).toBe(0);
    expect(m.dialog()).not.toBeNull();
  });

  it('clears the save once confirmed', () => {
    const m = mount();
    m.click('Clear save');
    act(() => m.dialog()!.querySelector<HTMLButtonElement>('button.confirm')!.click());
    expect(m.calls.cleared).toBe(1);
    expect(m.dialog()).toBeNull();
  });

  it('keeps the save on Cancel', () => {
    const m = mount();
    m.click('Clear save');
    m.click('Cancel');
    expect(m.calls.cleared).toBe(0);
    expect(m.dialog()).toBeNull();
  });
});
