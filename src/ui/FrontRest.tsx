/**
 * What the Inspector shows while no cell is pointed at or selected (#569):
 * the cells of the shell's being worn now, the first to fall first, each its
 * name, the time to its fall, its hold on a bar, and the sum of what wears
 * it a second and what it recovers. One is a button that selects its cell. Nothing
 * while no cell is worn: the block is then blank, at the same size.
 */
import { depthOf, fullShellHold, shellOf, strikePlanOf, type Between, type GameState } from '../engine/engine';
import { titled } from './inspect';
import { sumOn } from './inspectWork';
import { Meter } from './InspectorCard';

/** The most cells shown: two lines of them on the widest foot. */
const MOST = 8;

export function FrontRest({ state, run, onCell }: { state: GameState; run: Between | null; onCell: (key: string) => void }) {
  const { front, deep } = strikePlanOf(state);
  const left = (c: { key: string; strike: number; magic: number; recovery: number }): number => {
    const net = c.strike + c.magic - c.recovery;
    return net > 0 ? state.map.cells[c.key]!.hold.toNumber() / net : Infinity;
  };
  const worn = [...front, ...deep].filter((c) => c.strike + c.magic > 0).sort((a, b) => left(a) - left(b));
  if (worn.length === 0) return null;
  const shell = shellOf(state);
  return (
    <ul class="front-rest" aria-label="Cells being worn">
      {worn.slice(0, MOST).map(({ key }) => {
        const sum = sumOn(state, key);
        if (sum === null) return null;
        const hold = run?.hold(key) ?? state.map.cells[key]!.hold;
        return (
          <li key={key}>
            <button type="button" onClick={() => onCell(key)}>
              <span class="lab">
                <span class="name">{titled(state, key).title}</span> <span class="beside">depth {depthOf(shell, key)}</span> <span class="value">{sum.time === '' ? sum.comes : sum.time}</span>
              </span>
              <Meter fill={Math.max(0, Math.min(1, hold.toNumber() / fullShellHold(shell, key).toNumber()))} />
              <span class="net">
                {sum.terms.map((t) => `${t.sign}${t.sign === '' ? '' : ' '}${t.value} `).join('')}= <b>{sum.net}</b>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
