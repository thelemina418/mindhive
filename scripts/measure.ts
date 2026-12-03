/**
 * Layout measurements in a real browser (#147). Tests run in happy-dom, which
 * lays nothing out; this loads a named game state in Chromium at given
 * viewports and prints what it measures.
 *
 *   npm run measure -- --state <fixture> --viewport WxH [--viewport WxH …] [--screenshot <dir>] [--select q,r]
 *
 * It builds the app into a temporary directory, serves the build on
 * 127.0.0.1 at a free port, and for each viewport opens one fresh browser
 * context with the fixture's save (`src/fixtures/fixtures.ts`, written by the
 * save store's own serialiser) under `SAVE_KEY`, the clock fixed at the
 * state's own. One tab per context, so the one-tab rule (ADR 0009) never
 * freezes it; the run fails if the "Open in another tab" cover or the Opening
 * (a save that did not load) shows. `--select q,r` clicks that map cell
 * before measuring, as a player selects it: `--select 0,0` has the Inspector
 * read the Heart with its breakdown, which the docked Heart leaves out. The server, the browser and the build are
 * gone when it exits, on an error too.
 *
 * Browser: Playwright's Chromium (`npx playwright install chromium`), or the
 * one at `MEASURE_CHROMIUM` (e.g. `MEASURE_CHROMIUM=/usr/bin/chromium`).
 *
 * Output: one JSON object per viewport on stdout, a line each (progress goes
 * to stderr):
 *
 *   {
 *     "viewport": { "width", "height" },
 *     "scrolls": { "x": boolean, "y": boolean },   // the document scrolls that way
 *     "regions": { "<name>": { "x", "y", "width", "height" } | null, … },
 *     "overlaps": [ { "a": "map-toolbar", "b": "<cell q,r>", "area" }, … ],
 *     "panel": "Tending" | "Focus" | "Breather" | "Bivouac" | null,
 *     "inspectorText": { "lineWidth", "pxPerChar", "charsPerLine" } | null,
 *     "zodiacRow": number | null
 *   }
 *
 * Boxes are CSS pixels from the viewport's top left (`getBoundingClientRect`);
 * a region not on the page is null. The regions are named in
 * `scripts/measure-page.ts`. An overlap is a map cell (its outline's box, as
 * much as the map's frame shows) crossing the map toolbar, with the square
 * pixels they share; none is `[]`. `inspectorText` is the Inspector's line
 * width (inside its padding) and, over its paragraphs' lines that wrapped,
 * the most pixels a character takes on one (on average) and the fewest
 * characters one holds: the Heart's line count assumes these. Both are null
 * when no line wrapped. `zodiacRow` is the Zodiac table's widest row at its
 * natural width (the table set to `max-content`), its spacing in, where
 * `regions.zodiacHead` is that row as the column lays it out.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview, type PreviewServer } from 'vite';
import { chromium, type Browser } from 'playwright';
import { FIXTURES, saveText } from '../src/fixtures/fixtures';
import { SAVE_KEY } from '../src/save/store';
import { parseArgs, type Viewport } from './measure-args';
import { collect, REGIONS } from './measure-page';
import { report } from './measure-report';

/** The clock a state with none yet (a fresh game) is opened at: any fixed wall-clock ms. */
const NO_CLOCK = 1_700_000_000_000;

const log = (line: string) => void process.stderr.write(`${line}\n`);

/** Builds the app into `outDir` and serves it on 127.0.0.1 at a free port. */
async function serve(outDir: string): Promise<PreviewServer> {
  log('measure: building…');
  await build({ logLevel: 'error', build: { outDir, emptyOutDir: true } });
  return preview({ logLevel: 'error', build: { outDir }, preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } });
}

/** The fixture `name` opened at `viewport` in a context of its own: its measurements, and a screenshot if asked. */
async function measure(browser: Browser, url: string, name: string, viewport: Viewport, { screenshot, select }: { screenshot: string | null; select: string | null }) {
  const state = FIXTURES[name]!();
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(state.clock ?? NO_CLOCK);
    // tsx keeps function names with a `__name` helper the page lacks; `collect` needs it defined there.
    await page.addInitScript('window.__name = (f) => f');
    await page.addInitScript(([key, text]) => localStorage.setItem(key, text), [SAVE_KEY, saveText(state)] as const);
    await page.goto(url);
    await page.waitForSelector('.screen, .opening');
    await page.evaluate(() => document.fonts.ready);
    if (select) {
      const cell = page.locator(`.hive-map g.cell[data-cell="${select}"]`);
      if (!(await cell.count())) throw new Error(`the map has no cell ${select}`);
      await cell.click();
    }
    // Two frames, so the Inspector's fit (which waits on layout) has run.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    if (select && !(await page.locator(`.hive-map g.cell[data-cell="${select}"][data-inspected="true"]`).count())) throw new Error(`the cell ${select} could not be selected`);
    if (errors.length) throw new Error(`the page threw: ${errors.join('; ')}`);
    if (await page.locator('.elsewhere').count()) throw new Error('the page shows "Open in another tab": another tab holds the hive');
    if (await page.locator('.opening').count()) throw new Error(`the page shows the Opening: the ${name} save did not load`);
    const { panelKind, inspectorText, zodiacRow, ...raw } = await page.evaluate(collect, { regions: { ...REGIONS }, viewport });
    if (screenshot) await page.screenshot({ path: join(screenshot, `${name}-${viewport.width}x${viewport.height}.png`) });
    return { ...report(raw), panel: panelKind, inspectorText, zodiacRow };
  } finally {
    await context.close();
  }
}

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2), Object.keys(FIXTURES));
  if (!args.ok) {
    log(args.error);
    return 2;
  }
  if (args.screenshot) await mkdir(args.screenshot, { recursive: true });
  const outDir = await mkdtemp(join(tmpdir(), 'mindhive-measure-'));
  let server: PreviewServer | null = null;
  let browser: Browser | null = null;
  try {
    server = await serve(outDir);
    const url = server.resolvedUrls?.local[0];
    if (!url) throw new Error('the preview server gave no address');
    browser = await chromium.launch(process.env.MEASURE_CHROMIUM ? { executablePath: process.env.MEASURE_CHROMIUM } : {});
    for (const viewport of args.viewports) {
      log(`measure: ${args.state} at ${viewport.width}×${viewport.height}`);
      process.stdout.write(`${JSON.stringify(await measure(browser, url, args.state, viewport, args))}\n`);
    }
    return 0;
  } finally {
    await browser?.close();
    await server?.close();
    await rm(outDir, { recursive: true, force: true });
  }
}

main().then(
  (code) => (process.exitCode = code),
  (e: unknown) => {
    log(`measure: ${e instanceof Error ? e.message : String(e)}`);
    process.exitCode = 1;
  },
);
