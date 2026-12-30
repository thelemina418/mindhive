/**
 * The glance and the layout, checked in a real browser (spec 02, Acceptance;
 * #233, #299). Tests run in happy-dom, which neither lays out nor animates;
 * this plays a fresh hive in Chromium and watches the map, or the layout.
 *
 *   npm run measure -- --record [--minutes 10] [--speed 30] [--seed 5] [--shell lilith] [--nurse]
 *   npm run measure -- --layout [--speed 30] [--seed 5] [--shell lilith] [--nurse]
 *
 * `--layout` plays tending → focus → breather → tending
 * (`scripts/measure-layout-play.ts`) and checks that no region of the hive
 * screen moves or resizes (`scripts/measure-layout.ts`; DESIGN.md, Nothing
 * shifts), printing each shift, and exits as `--record` does.
 *
 * It builds the app in development mode (where `?speed=` works; production
 * compiles it out) into a temporary directory, serves the build on 127.0.0.1
 * at a free port, and opens it at `?speed=<speed>` in a fresh browser context:
 * no save, so a new game, its map seeded by `--seed` (the page's
 * `Math.random` is) and laid out as `--shell` (`?shell=`, spec 06), with an
 * armoury standing (`?standing=armoury`, spec 09: with none, nothing strikes; past
 * Propylaia its Queen power too, #480),
 * and with `--nurse` a nursery and two nurses too (`?standing=nurse`). As the hive is frozen in tending (spec 03), it begins an
 * untimed focus session given to ☉ first. It samples the map every frame for `minutes` of play
 * (minutes × 60 ÷ speed seconds of wall time) and checks, by
 * `scripts/measure-record.ts`, that no bee mark moves more than one cell between
 * consecutive frames and that every struck cell is bitten from the first
 * frame it is struck. It reads the game's clock from the app's save at the
 * end, and fails if the game played under 90% of the minutes asked (the speed
 * was not live). It prints what it recorded, then `passed` or each
 * failure (the frame, the mark or cell, what was seen), and exits 0 on a pass,
 * 1 on a failure or an error, 2 on bad arguments. The server, the browser and
 * the build are gone when it exits, on an error too.
 *
 * Browser: Playwright's Chromium (`npx playwright install chromium`), or the
 * one at `MEASURE_CHROMIUM` (e.g. `MEASURE_CHROMIUM=/usr/bin/chromium`).
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview, type PreviewServer } from 'vite';
import { chromium, type Browser, type Page } from 'playwright';
import { parseArgs, type Args } from './measure-args';
import { checkLayout, layoutReport } from './measure-layout';
import { playLayout } from './measure-layout-play';
import { played, prepare, record } from './measure-page';
import { SAVE_KEY } from '../src/save/store';
import { check } from './measure-record';
import { report } from './measure-report';

const log = (line: string) => void process.stderr.write(`${line}\n`);

/** Builds the app in development mode into `outDir` and serves it on 127.0.0.1 at a free port. */
async function serve(outDir: string): Promise<PreviewServer> {
  log('measure: building (development)…');
  // Vite's build takes `import.meta.env.DEV` from NODE_ENV, not the mode: without this, `?speed=` is compiled out.
  process.env.NODE_ENV = 'development';
  await build({ mode: 'development', logLevel: 'error', build: { outDir, emptyOutDir: true } });
  return preview({ mode: 'development', logLevel: 'error', build: { outDir }, preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } });
}

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  if (!args.ok) {
    log(args.error);
    return 2;
  }
  const outDir = await mkdtemp(join(tmpdir(), 'mindhive-measure-'));
  let server: PreviewServer | null = null;
  let browser: Browser | null = null;
  const stop = () => {
    log('measure: interrupted; closing the browser and the server');
    void browser?.close().finally(() => server?.close());
  };
  process.once('SIGINT', stop).once('SIGTERM', stop);
  try {
    server = await serve(outDir);
    const url = server.resolvedUrls?.local[0];
    if (!url) throw new Error('the preview server gave no address');
    browser = await chromium.launch(process.env.MEASURE_CHROMIUM ? { executablePath: process.env.MEASURE_CHROMIUM } : {});
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // tsx keeps function names with a `__name` helper the page lacks; the page functions need it defined there.
    await page.addInitScript('window.__name = (f) => f');
    await page.addInitScript(prepare, args.seed);
    await page.goto(`${url}?speed=${args.speed}&shell=${args.shell}&standing=${args.standing}`);
    await page.waitForSelector('svg.map .bee[data-mark], .elsewhere, .story');
    // A fresh hive shows its title page and the Opening first (spec 03, Disclosure): Begin goes on to the story, and Skip leaves it for the first screen.
    if (await page.locator('.story').count()) {
      await page.getByRole('button', { name: 'Begin', exact: true }).click();
      await page.getByRole('button', { name: 'Skip', exact: true }).click();
    }
    await page.waitForSelector('svg.map .bee[data-mark], .elsewhere');
    if (await page.locator('.elsewhere').count()) throw new Error('the page shows "Open in another tab": another tab holds the hive');
    const { ok, text } = args.mode === 'layout' ? layoutReport(checkLayout(await playLayout(page, args.speed)), args) : await recordGlance(page, args);
    if (errors.length) throw new Error(`the page threw: ${errors.join('; ')}`);
    process.stdout.write(`${text}\n`);
    return ok ? 0 : 1;
  } finally {
    await browser?.close();
    await server?.close();
    await rm(outDir, { recursive: true, force: true });
  }
}

/** The glance (`--record`): begins an untimed focus session, records `minutes` of play, and checks it. */
async function recordGlance(page: Page, args: Extract<Args, { ok: true }>): Promise<{ ok: boolean; text: string }> {
  // The hive is frozen in tending (spec 03): begin an untimed session given to ☉, which runs up to 180 minutes, before recording.
  await page.getByRole('button', { name: 'Begin focus' }).click();
  const sheet = page.getByRole('dialog', { name: 'Begin focus' });
  await sheet.getByRole('button', { name: 'Sun' }).click();
  await sheet.getByRole('button', { name: 'untimed' }).click();
  await sheet.getByRole('button', { name: 'Begin', exact: true }).click();
  await page.getByRole('button', { name: 'End', exact: true }).waitFor();
  const ms = (args.minutes * 60 * 1000) / args.speed;
  log(`measure: recording ${args.minutes} minutes of play at ×${args.speed} (${(ms / 1000).toFixed(1)} s)…`);
  const frames = await page.evaluate(record, ms);
  return report(check(frames, { asked: args.minutes * 60 * 1000, played: await page.evaluate(played, SAVE_KEY) }), args);
}

main().then(
  (code) => (process.exitCode = code),
  (e: unknown) => {
    log(`measure: ${e instanceof Error ? e.message : String(e)}`);
    process.exitCode = 1;
  },
);
