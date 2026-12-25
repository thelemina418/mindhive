// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { Reports } from './ReturnReport';
import { advanceTo } from '../engine/engine';
import { armed, raised, trained } from '../engine/ground.test-helper';
import { acted, habited } from '../engine/cadence.test-helper';

const MIN = 60_000;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the return report of the tended hive, drawn (#348)', () => {
  it('draws what the hive did by itself as readouts, after an hour on Lilith', () => {
    // A new game with the Armoury's Queen power, an armoury and a chandlery, and a lodge with 2 builders.
    const s = acted(advanceTo(acted(trained(raised(armed(habited()), { armoury: 1, chandlery: 1 }), { builders: 2 }), { type: 'beginFocus', habit: 'h1', minutes: 60, at: 0 }), 60 * MIN), { type: 'endFocus', at: 60 * MIN });
    const root = document.createElement('div');
    document.body.append(root);
    render(<Reports state={s} dispatch={() => {}} now={() => 60 * MIN} />, root);
    const lines = [...root.querySelectorAll('.report-line')].map((p) => p.textContent);
    expect(lines).toContain('Her raids · 28 · 67 husks struck, 63 died on the wax');
    expect(lines).toContain('Wax laid · 3\u2009969 · 6\u2009767 honey · 68% of the honey made');
    expect(lines).toContain('Cells · +28 · levels raised');
    expect(root.querySelector('.report-line[data-kind="raids"] .value')?.textContent).toBe('28');
  });
});
