import { describe, expect, it, vi } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { StaleNotice } from './StaleNotice';
import { findButton } from './vnode.test-helper';

describe('StaleNotice', () => {
  it('shows nothing while this tab holds the newest save', () => {
    expect(render(<StaleNotice stale={signal(false)} reload={() => {}} />)).toBe('');
  });

  it('tells the player a newer save is in another tab, with a Reload', () => {
    const html = render(<StaleNotice stale={signal(true)} reload={() => {}} />);
    expect(html.replace(/<[^>]+>/g, '')).toBe('Newer save in another tab · Reload');
  });

  it('reloads when Reload is pressed', () => {
    const reload = vi.fn();
    const tree = StaleNotice({ stale: signal(true), reload });
    findButton(tree, 'Reload')!.props.onClick();
    expect(reload).toHaveBeenCalledOnce();
  });
});
