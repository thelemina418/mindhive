/**
 * The formations' review sheet (#304): each named shell's formation, and a
 * few seeds of a numbered shell's, drawn in the shell's hue at the size the
 * map fits it to at 1280 × 800 (`GLANCE`), depth shaded along the ground, the
 * Heart and the shell's heart marked, each cell's depth written small. One PNG a
 * formation, for the author to review a formation by eye. Propylaia's comes
 * first (#305), and its sigil closer, beside Lilith's (`sigil-propylaia.png`).
 * A deposit the formation fixes is marked with its yield. Each demon site
 * (#454) is ringed and named with its place in the list and its kind: the
 * first Aeon's fill in a solid ring, the sites after it in a dashed one. A
 * formation with regions (#489) is drawn in its classes' grain and with its
 * pollen, as the map draws them, in place of the depths; the shell's heart
 * and the first Aeon's demons have their own classes there.
 *
 *   npx tsx scripts/formations-sheet.ts <out-dir> [--places 11] [--seeds 1,2,3,4]
 *
 * Browser: Playwright's Chromium, or the one at `MEASURE_CHROMIUM`.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { h } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { chromium } from 'playwright';
import { axialOf, DEMON_CLASS, shellAt, SHELLS, type CellClass } from '../src/engine/engine';
import { cellPxAtFit, depthsOn, GLANCE, type Formation } from '../src/engine/formation';
import { FORMATIONS } from '../src/engine/formations';
import { gapLines, numberedFormation } from '../src/engine/numbered-formation';
import { ClassGrain } from '../src/ui/classArt';
import { R } from '../src/ui/geometry';
import { Flower } from '../src/ui/pollenArt';
import { groundOn, lookOf } from '../src/ui/sigils';

/** The light sheet's ground, honey and ink (src/ui/style.css): the sheet is drawn on it. */
const GROUND = '#f4efe2';
const HONEY = '#e8a316';
const INK = '#22201c';
const ON_SHELL = '#f4efe2';

const SQRT3 = Math.sqrt(3);
const HEADER = 56;
const hex = (x: number, y: number, s: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(x + s * Math.cos(a)).toFixed(2)},${(y + s * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

/** The map's own styles for the grain and the flower (map-classes.css), in the sheet's colours. */
const MARKS = `.grain path{fill:none;stroke:${ON_SHELL};stroke-opacity:.6;stroke-width:.36;stroke-linecap:round}.grain .scale{stroke-width:.44;stroke-opacity:.66}.grain .ridge{stroke-width:.5;stroke-opacity:.8}.grain .veil{stroke-width:.92}.grain .eye{stroke-width:1.3;stroke-opacity:.8}.flower :is(path,circle){fill:${HONEY};stroke:${INK};stroke-width:.4}.flower circle{fill:${INK}}`;

/** A classed formation's grain and flower on one cell, `s` px to its radius. */
const ground = (x: number, y: number, s: number, cls: CellClass, fill: string, pollen: boolean, marked: boolean): string =>
  `<g transform="translate(${x},${y}) scale(${s / R})">${renderToString(h(ClassGrain, { ground: cls, under: marked ? 'heart' : pollen ? 'pollen' : null, fill }))}${pollen ? renderToString(h(Flower, { reach: 'worked' })) : ''}</g>`;

/** One formation as an SVG page: the map's box at 1280 × 800, fitted as the map fits it, under a line naming it. */
function page(title: string, formation: Formation, hue: string, sigil: readonly string[]): string {
  const depths = depthsOn(formation);
  const sites = formation.demons ?? [];
  const filled = Math.min(formation.filled ?? sites.length, sites.length);
  const deepest = Math.max(...depths.values());
  const at = formation.cells.map((key) => ({ key, ...axialOf(key) }));
  const xs = at.map(({ q, r }) => SQRT3 * (q + r / 2));
  const ys = at.map(({ r }) => 1.5 * r);
  const { width: W, height: H } = GLANCE.map;
  const s = cellPxAtFit(formation) / SQRT3; // px per cell radius
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const ox = W / 2 - ((x0 + x1) / 2) * s;
  const oy = HEADER + H / 2 - ((y0 + y1) / 2) * s;
  const cells = at
    .map(({ key }, i) => {
      const [x, y] = [ox + xs[i]! * s, oy + ys[i]! * s];
      const d = depths.get(key)!;
      const fill = d <= 1 ? HONEY : groundOn(hue, (d - 2) / Math.max(1, deepest - 2), 'light');
      const site = sites.findIndex((t) => t.cell === key);
      const { classes } = formation;
      const stands = site >= 0 && site < filled;
      const isHeart = key === formation.shellHeart;
      const grain = classes ? ground(x, y, s, isHeart ? 'guarded' : stands ? DEMON_CLASS[sites[site]!.kind] : (classes[key] ?? 'plain'), fill, formation.pollen?.includes(key) ?? false, stands || isHeart) : '';
      if (classes && site >= filled) return `<polygon points="${hex(x, y, s * 0.97)}" fill="${fill}" stroke="${GROUND}" stroke-width="${s * 0.06}"/>${grain}<polygon points="${hex(x, y, s * 0.8)}" fill="none" stroke="${ON_SHELL}" stroke-width="${s * 0.06}" stroke-dasharray="${(s * 0.16).toFixed(1)} ${(s * 0.12).toFixed(1)}"/>`;
      if (site >= 0) {
        const kind = sites[site]!.kind;
        const dash = site < filled ? '' : ` stroke-dasharray="${(s * 0.16).toFixed(1)} ${(s * 0.12).toFixed(1)}"`;
        const name = kind[0]!.toUpperCase() + kind.slice(1);
        const label = `<text x="${x}" y="${y - s * 0.08}" font-size="${s * 0.36}" text-anchor="middle" fill="${ON_SHELL}" font-weight="600">${site + 1}</text><text x="${x}" y="${y + s * 0.34}" font-size="${s * 0.27}" text-anchor="middle" fill="${ON_SHELL}">${name}</text>`;
        return `<polygon points="${hex(x, y, s * 0.97)}" fill="${fill}" stroke="${GROUND}" stroke-width="${s * 0.06}"/>${grain}<polygon points="${hex(x, y, s * 0.8)}" fill="none" stroke="${ON_SHELL}" stroke-width="${s * 0.08}"${dash}/>${label}`;
      }
      let mark = '';
      if (key === formation.hiveHeart) mark = `<polygon points="${hex(x, y, s * 0.62)}" fill="none" stroke="${INK}" stroke-width="${s * 0.09}"/><polygon points="${hex(x, y, s * 0.42)}" fill="none" stroke="${INK}" stroke-width="${s * 0.09}"/>`;
      else if (key === formation.shellHeart)
        mark = `<polygon points="${hex(x, y, s * 0.86)}" fill="none" stroke="${ON_SHELL}" stroke-width="${s * 0.12}"/><g transform="translate(${x},${y}) scale(${(s * 1.2) / 100})" fill="none" stroke="${ON_SHELL}" stroke-width="7" stroke-linecap="round">${sigil.map((d) => `<path d="${d}"/>`).join('')}</g>`;
      else if (formation.deposits?.[key]) mark = `<text x="${x}" y="${y + s * 0.18}" font-size="${s * 0.42}" text-anchor="middle" fill="${ON_SHELL}">×${formation.deposits[key]} · ${d}</text>`;
      else if (!classes) mark = `<text x="${x}" y="${y + s * 0.18}" font-size="${s * 0.5}" text-anchor="middle" fill="${d <= 1 ? INK : ON_SHELL}" opacity="0.9">${d}</text>`;
      return `<polygon points="${hex(x, y, s * 0.97)}" fill="${fill}" stroke="${GROUND}" stroke-width="${s * 0.06}"/>${grain}${mark}`;
    })
    .join('');
  const sigilMark = `<g transform="translate(${W - 30},${HEADER / 2}) scale(0.4)" fill="none" stroke="${hue}" stroke-width="5" stroke-linecap="round">${sigil.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const line = `${title} · ${formation.cells.length} cells · the shell’s heart at depth ${depths.get(formation.shellHeart)} · ${cellPxAtFit(formation).toFixed(0)} px a cell at fit`;
  const demons = sites.length === 0 ? '' : `<text x="16" y="50" font-size="13" fill="${INK}">${sites.length} demon sites in order: the first Aeon fills the ${filled} in solid rings${sites.length > filled ? `, the ${sites.length - filled} after them dashed` : ''}</text>`;
  return `<!doctype html><html><body style="margin:0;background:${GROUND}"><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + HEADER}" style="display:block;font-family:Jost,'Century Gothic',sans-serif"><style>${MARKS}</style>
<rect width="${W}" height="${H + HEADER}" fill="${GROUND}"/><text x="16" y="${sites.length === 0 ? 34 : 28}" font-size="20" fill="${INK}">${line}</text>${demons}${sigilMark}
<rect x="0.5" y="${HEADER + 0.5}" width="${W - 1}" height="${H - 1}" fill="none" stroke="${INK}"/>${cells}</svg></body></html>`;
}

/** One sigil drawn at `px` across on a shell's heart, the hex filled as its shallowest ground, as the map draws it there. */
function sigilAt(x: number, y: number, px: number, hue: string, sigil: readonly string[]): string {
  const s = px / SQRT3;
  const strokes = sigil.map((d) => `<path d="${d}"/>`).join('');
  return `<polygon points="${hex(x, y, s * 0.97)}" fill="${hue}" stroke="${GROUND}" stroke-width="${s * 0.06}"/><polygon points="${hex(x, y, s * 0.86)}" fill="none" stroke="${ON_SHELL}" stroke-width="${s * 0.12}"/><g transform="translate(${x},${y}) scale(${(s * 1.2) / 100})" fill="none" stroke="${ON_SHELL}" stroke-width="7" stroke-linecap="round">${strokes}</g>`;
}

/** Propylaia's sigil closer, beside Lilith's: each large, at its map's cell size and at the glance's floor (44 px), and its hue's swatch. */
function sigilPage(): string {
  const { width: W, height: H } = GLANCE.map;
  const [propylaia, lilith] = [lookOf({ id: 'propylaia' }), lookOf({ id: 'lilith' })];
  const column = (cx: number, name: string, look: typeof propylaia, mapPx: number): string =>
    `<text x="${cx}" y="${HEADER + 30}" font-size="20" text-anchor="middle" fill="${INK}">${name} · ${look.hue}</text>` +
    sigilAt(cx, HEADER + 230, 340, look.hue, look.sigil) +
    sigilAt(cx - 70, HEADER + 500, mapPx, look.hue, look.sigil) +
    sigilAt(cx + 90, HEADER + 500, GLANCE.cellPx, look.hue, look.sigil) +
    `<text x="${cx - 70}" y="${HEADER + 590}" font-size="13" text-anchor="middle" fill="${INK}">${mapPx.toFixed(0)} px, the shell’s map at fit</text><text x="${cx + 90}" y="${HEADER + 590}" font-size="13" text-anchor="middle" fill="${INK}">44 px</text>`;
  return `<!doctype html><html><body style="margin:0;background:${GROUND}"><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + HEADER}" style="display:block;font-family:Jost,'Century Gothic',sans-serif">
<rect width="${W}" height="${H + HEADER}" fill="${GROUND}"/><text x="16" y="34" font-size="20" fill="${INK}">Propylaia's sigil, the open door made a maw, beside Lilith's</text>
${column(W / 4, 'Propylaia', propylaia, cellPxAtFit(FORMATIONS.propylaia))}${column((3 * W) / 4, 'Lilith', lilith, cellPxAtFit(FORMATIONS.lilith))}</svg></body></html>`;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const out = args[0];
  if (!out) throw new Error('usage: formations-sheet.ts <out-dir> [--places 11] [--seeds 1,2,3,4]');
  const flag = (name: string, fallback: string) => (args.includes(name) ? args[args.indexOf(name) + 1]! : fallback);
  const places = flag('--places', '11').split(',').map(Number);
  const seeds = flag('--seeds', '1,2,3,4').split(',').map(Number);
  await mkdir(out, { recursive: true });
  const sheets: [string, string][] = [['sigil-propylaia', sigilPage()]];
  sheets.push(...SHELLS.map((shell, i) => [`${String(i).padStart(2, '0')}-${shell.id}`, page(shell.name, FORMATIONS[shell.id as keyof typeof FORMATIONS], lookOf(shell).hue, lookOf(shell).sigil)] as [string, string]));
  for (const place of places) {
    const look = lookOf(shellAt(place));
    for (const seed of seeds) sheets.push([`numbered-${place}-seed-${seed}`, page(`Shell ${place} · seed ${seed} · ${gapLines(place)} gap lines`, numberedFormation(seed, place), look.hue, look.sigil)]);
  }
  const browser = await chromium.launch(process.env.MEASURE_CHROMIUM ? { executablePath: process.env.MEASURE_CHROMIUM } : {});
  try {
    const view = await browser.newPage({ viewport: { width: GLANCE.map.width, height: GLANCE.map.height + HEADER } });
    for (const [name, html] of sheets) {
      await view.setContent(html);
      const path = join(out, `${name}.png`);
      await view.screenshot({ path });
      process.stdout.write(`${path}\n`);
    }
  } finally {
    await browser.close();
  }
}

await main();
