import { describe, expect, it, vi } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { StaleNotice } from './StaleNotice';

/** The Reload button in the notice's own output, if any. */
function reloadButton(tree: VNode | null): VNode<{ onClick: () => void }> | undefined {
  if (!tree) return undefined;
  const props = tree.props as { children?: unknown };
  if (tree.type === 'button' && props.children === 'Reload') return tree as VNode<{ onClick: () => void }>;
  for (const k of ([] as unknown[]).concat(props.children ?? [])) {
    if (k && typeof k === 'object' && 'props' in k) {
      const hit = reloadButton(k as VNode);
      if (hit) return hit;
    }
  }
  return undefined;
}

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
    reloadButton(tree)!.props.onClick();
    expect(reload).toHaveBeenCalledOnce();
  });
});
