import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { D } from '../num/num';

const THIN = ' ';

describe('App', () => {
  it('shows the honey count as a readout through fmt', () => {
    const honey = signal(D(12480));
    expect(render(<App honey={honey} />)).toContain(`Honey · 12${THIN}480`);
  });

  it('uses the shared formatter for large values', () => {
    const honey = signal(D(1.23e45));
    expect(render(<App honey={honey} />)).toContain('Honey · 1.23e45');
  });
});
