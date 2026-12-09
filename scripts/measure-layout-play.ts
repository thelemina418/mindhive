/**
 * What `npm run measure -- --layout` plays (#299): from a fresh hive in
 * tending, through a focus session (paused once) long enough to bank a
 * breather, its return report, the breather, its return report, and back to
 * tending, inspecting the Heart and clearing it in each mode. It samples the
 * layout (`sampleLayout`) a few frames in each settled step and every frame
 * through the session and the breather, where the honey grows; the return
 * reports between them are not sampled.
 */
import type { Page } from 'playwright';
import { HEART } from '../src/engine/map';
import { REGIONS, type Sample } from './measure-layout';
import { sampleLayout } from './measure-page';

/** Minutes of play the focus session runs: past the 10 credited minutes that bank a breather. */
const FOCUS_MINUTES = 11;

/** Plays the run on `page`, the first screen showing, the clock at ×`speed`, and returns every frame sampled. */
export async function playLayout(page: Page, speed: number): Promise<Sample[]> {
  const minute = 60_000 / speed;
  const since = await page.evaluate(() => Date.now());
  const samples: Sample[] = [];
  const watch = async (step: string, ms = 300) => void samples.push(...(await page.evaluate(sampleLayout, { regions: REGIONS, step, ms, since })));
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const heart = page.locator(`svg.map [data-cell="${HEART}"]`);
  /**
   * Inspects the Heart, then clears the Inspector with a second click,
   * watching each. The click is dispatched on the cell: a held cell's ground
   * is unfilled, so a pointer at its middle lands on the map behind it.
   */
  const inspect = async (mode: string) => {
    await heart.dispatchEvent('click');
    await page.locator('.inspector p').first().waitFor();
    await watch(`${mode}, the Heart inspected`);
    await heart.dispatchEvent('click');
    await page.locator('.inspector[data-empty]').waitFor({ state: 'attached' });
    await watch(`${mode}, cleared`);
  };
  /** Closes the return report the step before opened. */
  const tend = async () => {
    await button('Tend').click();
    await page.locator('[aria-label="Return report"]').waitFor({ state: 'detached' });
  };

  await watch('tending');
  await inspect('tending');

  await button('Begin focus').click();
  const sheet = page.getByRole('dialog', { name: 'Begin focus' });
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
  await tend();
  await watch('tending after focus');

  await button(/^Take breather/).click();
  await button('Return early').waitFor();
  await watch('breather', 2 * minute);
  await inspect('breather');
  await button('Return early').click();
  await tend();
  await watch('tending after the breather');
  return samples;
}
