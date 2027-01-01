/**
 * What `npm run measure -- --layout` plays (#299, #301): from a fresh hive in
 * tending, through a focus session (paused once) long enough to bank a
 * breather, its return report, the
 * tending panel scrolled to its foot, the breather, its return report, and back to
 * tending, inspecting the Heart and clearing it in each mode, and pointing
 * the mouse at cells while the Heart is pinned (#302). It samples the
 * layout (`sampleLayout`) a few frames in each settled step, in each return
 * report while it is open, with the panel scrolled, and every frame through the session
 * and the breather, where the honey grows.
 */
import type { Page } from 'playwright';
import { HEART } from '../src/engine/map';
import { REGIONS, type Sample } from './measure-layout';
import { sampleLayout } from './measure-page';

/** Minutes of play the focus session runs: past the 10 credited minutes that bank a breather, and long enough for the honey to gain a digit with a margin (at 13 it ends about 100 short of 1,000 on three cells of workers, the fourth the armoury's, #475). */
const FOCUS_MINUTES = 22;

/** Plays the run on `page`, the first screen showing, the clock at ×`speed`, and returns every frame sampled. */
export async function playLayout(page: Page, speed: number): Promise<Sample[]> {
  const minute = 60_000 / speed;
  const since = await page.evaluate(() => Date.now());
  const samples: Sample[] = [];
  const watch = async (step: string, ms = 300) => void samples.push(...(await page.evaluate(sampleLayout, { regions: REGIONS, step, ms, since })));
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const heart = page.locator(`svg.map [data-cell="${HEART}"]`);
  /**
   * Points the mouse at a cell of the hive's front, one of the shell's the soldiers
   * strike and one deep in its ground, each previewed in the Inspector, then
   * moves it off the map, watching each (#302).
   */
  const point = async (mode: string) => {
    const cells = [
      ['the hive’s front', 'svg.map .cell.held[data-front]'],
      ['a struck cell', 'svg.map [data-struck]'],
      ['the shell’s ground', 'svg.map .cell.shell:not(:has(.traces))'],
    ] as const;
    for (const [name, selector] of cells) {
      const cell = page.locator(selector).last();
      if ((await cell.count()) === 0) continue;
      const box = (await cell.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
      await page.locator('svg.map .pointed').waitFor();
      await watch(`${mode}, pointing at ${name}`, 150);
    }
    await page.mouse.move(1, 1);
    await page.locator('svg.map .pointed').waitFor({ state: 'detached' });
    await watch(`${mode}, the pointer off the map`, 150);
  };
  /**
   * Inspects the Heart, points at other cells while it is pinned, then clears
   * the Inspector with a second click, watching each. The clicks are
   * dispatched on the cell, so no pointer lands on it.
   */
  const inspect = async (mode: string) => {
    await heart.dispatchEvent('click');
    await page.locator('.inspector p').first().waitFor();
    await watch(`${mode}, the Heart inspected`);
    await point(mode);
    await heart.dispatchEvent('click');
    await page.locator('.inspector:is([data-rest], [data-card]):visible').waitFor({ state: 'attached' });
    await watch(`${mode}, cleared`);
  };
  /** Watches the return report the step before opened, then closes it. */
  const tend = async (after: string) => {
    await page.locator('[aria-label="Return report"]').waitFor();
    await watch(`the return report after ${after}`);
    // A report that banks a breather offers it first, and `Keep tending` in `Tend`'s place (#386).
    await button(/^(Keep tending|Tend)$/).click();
    await page.locator('[aria-label="Return report"]').waitFor({ state: 'detached' });
  };

  await watch('tending');
  await inspect('tending');

  await button('Begin focus').click();
  const sheet = page.getByRole('dialog', { name: 'Begin focus' });
  await sheet.getByRole('button', { name: 'Sun' }).click();
  await sheet.getByRole('button', { name: 'untimed' }).click();
  await sheet.getByRole('button', { name: 'Begin', exact: true }).click();
  await button('End').waitFor();
  await watch('focus', (FOCUS_MINUTES / 2) * minute);
  await inspect('focus');
  await button('Pause').click();
  await watch('paused');
  await button('Resume').click();
  await watch('focus', (FOCUS_MINUTES / 2) * minute);
  await button('End').click();
  await tend('focus');
  await watch('tending after focus');
  // The tending panel (#322, #368): its groups stand, Bees, Honey and Buildings. The panel is scrolled to its foot and back, and moves for neither.
  const sections = await page.locator('.column .panel > section').count();
  if (sections < 3) throw new Error(`the tending panel shows ${sections} groups after the session: Bees, Honey and Buildings should all stand`);
  const panel = page.locator('.column .panel');
  await panel.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await watch('the panel scrolled');
  await panel.evaluate((el) => el.scrollTo(0, 0));
  await watch('the panel at its top');

  await button(/^Take breather/).click();
  await button('Return early').waitFor();
  await watch('breather', 2 * minute);
  await inspect('breather');
  await button('Return early').click();
  await tend('the breather');
  await watch('tending after the breather');
  return samples;
}
