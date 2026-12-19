// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { Reports } from './ReturnReport';
import { advanceTo } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';

const MIN = 60_000;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the return report of the tended hive, drawn (#348)', () => {
  it('draws what the hive did by itself as readouts, after an hour on Lilith', () => {
    const s = acted(advanceTo(acted(habited(), { type: 'beginFocus', habit: 'h1', minutes: 60, at: 0 }), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
    const root = document.createElement('div');
    document.body.append(root);
    render(<Reports state={s} dispatch={() => {}} now={() => 60 * MIN} />, root);
    const lines = [...root.querySelectorAll('.report-line')].map((p) => p.textContent);
    expect(lines).toContain('Her husks · 15 came · 15 died on the wax');
    expect(lines).toContain('Scaffolds · 21 raised · 779 honey · 15% of the honey made');
    expect(lines).toContain('Levels · +18 · cells built up');
    expect(root.querySelector('.report-line[data-kind="husks"] .value')?.textContent).toBe('15 came');
  });
});
