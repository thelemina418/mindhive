/** The ground of the shells from A'arab Zaraq to Gha'agsheblah (spec 09, The two arms; #489): regions that ask for both arms, each shell's in an order of its own, and pollen off the road. */
import { describe, expect, it } from 'vitest';
import { classOf, demonsOf, depthOf, heartOf, mapCells, neighbours, ratingsOf, shellById, type Shell, type ShellId } from './engine';

const DRAWN = ['aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah'] as const;
const CLASSED: readonly ShellId[] = ['gamaliel', 'samael', ...DRAWN];

/** Whether bees kept off whatever turns `arm` could walk from the Heart to `to`. */
function reaches(shell: Shell, arm: 'strike' | 'magic', to: string): boolean {
  const seen = new Set(['0,0']);
  const queue = ['0,0'];
  for (let i = 0; i < queue.length; i++)
    for (const n of neighbours(shell, queue[i]!)) {
      if (seen.has(n) || ratingsOf(shell, n)[arm] >= 90) continue;
      seen.add(n);
      queue.push(n);
    }
  return seen.has(to);
}

/** The arms a shortest road to the shell's heart asks for in turn, by its regions: a demon's cell and what turns both or neither ask for none. */
function order(shell: Shell): string[] {
  const road = [heartOf(shell)];
  while (depthOf(shell, road[0]!) > 0) road.unshift(neighbours(shell, road[0]!).find((n) => depthOf(shell, n) === depthOf(shell, road[0]!) - 1)!);
  return road.flatMap((key) => (demonsOf(shell)[key] ? [] : ratingsOf(shell, key).strike >= 90 ? ['melissae'] : ratingsOf(shell, key).magic >= 90 ? ['soldiers'] : [])).filter((arm, i, all) => arm !== all[i - 1]);
}

describe('the regions of the shells past Samael (#489)', () => {
  it('bar the way to every heart to either arm alone', () => {
    for (const id of CLASSED) {
      const shell = shellById(id);
      expect([reaches(shell, 'strike', heartOf(shell)), reaches(shell, 'magic', heartOf(shell))], id).toEqual([false, false]);
    }
  });

  it('ask for the arms in an order of each shell’s own', () => {
    expect(order(shellById('aarab-zaraq'))).toEqual(['soldiers', 'melissae', 'soldiers']);
    expect(order(shellById('thagirion'))).toEqual(['melissae', 'soldiers', 'melissae']);
    expect(order(shellById('golachab'))).toEqual(['soldiers', 'melissae', 'soldiers', 'melissae', 'soldiers']);
    // Thagirion's two wings let either arm lead, as far as the belt across them.
    const back = shellById('thagirion');
    expect([reaches(back, 'strike', '11,1'), reaches(back, 'magic', '10,-1')]).toEqual([true, true]);
    // Gha'agsheblah's bar lets either arm lead along a lane of its own, all the way to the cup's rim.
    const shell = shellById('ghagsheblah');
    expect([reaches(shell, 'strike', '15,-1'), reaches(shell, 'magic', '14,1')]).toEqual([true, true]);
  });

  it('guard the ground beside the hearts of Thagirion and Gha’agsheblah as the hearts themselves are', () => {
    for (const id of ['thagirion', 'ghagsheblah'] as const) {
      const shell = shellById(id);
      for (const key of neighbours(shell, heartOf(shell))) expect(classOf(shell, key), `${id} ${key}`).toBe('guarded');
    }
  });

  it('leave the first ground Plain, and draw one cell in five to nine with pollen, none on a demon', () => {
    for (const id of DRAWN) {
      const shell = shellById(id);
      for (const { key } of mapCells(shell)) if (depthOf(shell, key) <= 2) expect(classOf(shell, key), `${id} ${key}`).toBe('plain');
      const pollen = shell.formation.pollen!;
      const share = mapCells(shell).length / pollen.length;
      expect(share, id).toBeGreaterThan(5);
      expect(share, id).toBeLessThan(9);
      expect(pollen.filter((key) => demonsOf(shell)[key] !== undefined), id).toEqual([]);
    }
  });
});
