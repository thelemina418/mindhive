import { describe, expect, it, vi } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { Elsewhere } from './Elsewhere';
import { findButton } from './vnode.test-helper';
import { cssRules } from './css.test-helper';

describe('Elsewhere', () => {
  it('shows nothing while this tab holds the hive', () => {
    expect(render(<Elsewhere held={signal(true)} useHere={() => {}} />)).toBe('');
  });

  it('tells the player the hive is open in another tab, with Use here', () => {
    const html = render(<Elsewhere held={signal(false)} useHere={() => {}} />);
    expect(html.replace(/<[^>]+>/g, '')).toBe('Open in another tab · Use here');
  });

  it('takes the hive back when Use here is pressed', () => {
    const useHere = vi.fn();
    findButton(Elsewhere({ held: signal(false), useHere }), 'Use here')!.props.onClick();
    expect(useHere).toHaveBeenCalledOnce();
  });

  it('sits over the page, fixed, so it never shifts the layout', () => {
    const rule = cssRules().find((r) => r.sel === '.elsewhere' && !r.media);
    expect(rule?.body).toMatch(/position:\s*fixed/);
    expect(rule?.body).toMatch(/inset:\s*0/);
  });
});
