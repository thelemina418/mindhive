/**
 * The sheet's colours (ADR 0024; DESIGN.md, the sheet; #366):
 * every pair of text and the ground it is set on meets WCAG AA (4.5:1) on the
 * light sheet and on the dark one, each mark that is not text stands 3:1 off
 * its ground, and the shell's ground stands off the sheet at every depth. Read from
 * style.css's tokens and sigils.ts's hues, as the page draws them.
 */
import { BLACK, HONEY, PAPER } from '../../scripts/story/line';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast, deltaE, sheetTokens, type DrawnOn } from './colour.test-helper';
import { groundOn, HEART_GROUND, heartOn, LOOKS, shellDark, shellFill, wokenFill } from './sigils';

const css = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');
const tokens = sheetTokens(css('style.css'));
const SHEETS: readonly DrawnOn[] = ['light', 'dark'];
const AA = 4.5;
const MARK = 3;

/** A token's colour on `sheet`. */
const on = (name: string, sheet: DrawnOn): string => {
  const token = tokens.get(name);
  expect(token, name).toBeDefined();
  return token![sheet];
};

/** A shell's ground on `sheet`, shallowest to deepest, then its heart. */
const shades = (hue: string, sheet: DrawnOn): string[] => [...[0, 0.25, 0.5, 0.75, 1].map((d) => groundOn(hue, d, sheet)), heartOn(hue, sheet)];

/** The planets whose hues the Almanac draws flat (#411, #412). */
const PLANET_HUES = [['saturn'], ['jupiter'], ['mars'], ['sun'], ['venus'], ['mercury'], ['moon']] as const;

/** `a` mixed with `b`, `share` of it `a`, as CSS `color-mix(in srgb, …)` mixes. */
const mix = (a: string, b: string, share: number): string =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;

/** The castes off the map (#497, mark-rows.css): each caste's name, its map mark's, its fill (its planet's hue, the workers honey) and the ink of the words on it. */
const CASTES = [
  ['workers', 'worker', 'honey', 'on-honey'],
  ['nurses', 'nurse', 'planet-venus', 'on-honey'],
  ['builders', 'builder', 'planet-jupiter', 'on-honey'],
  ['soldiers', 'soldier', 'planet-mars', 'on-shell'],
  ['chandlers', 'chandler', 'planet-saturn', 'on-shell'],
  ['melissae', 'melissa', 'planet-moon', 'on-honey'],
  ['scouts', 'scout', 'planet-mercury', 'on-honey'],
] as const;

describe('the sheet’s colours (ADR 0024; #366)', () => {
  it('declares the dance floor’s roles, each for the light sheet and the dark, and no other colour', () => {
    expect([...tokens.keys()].sort()).toEqual(['ground', 'honey', 'ink', 'on-shell', 'on-honey', 'paint', 'hero-warrior', 'hero-matriarch', 'wood-black', 'wood-paper', ...PLANET_HUES.map(([p]) => `planet-${p}`), 'soft'].sort());
    expect(tokens.get('ground')).toEqual({ light: '#f4efe2', dark: '#1c1a16' });
    expect(tokens.get('ink')).toEqual({ light: '#22201c', dark: '#efe8d6' });
    // Honey, and the marks on honey and on the shell's ground, are the same on both sheets.
    // The woodcuts' two are the ones they are cut in (#534).
    expect([tokens.get('wood-black')!.light, tokens.get('wood-paper')!.light, tokens.get('honey')!.light]).toEqual([BLACK, PAPER, HONEY]);
    // So are the planets' hues, in the Almanac and on the castes.
    for (const [p] of PLANET_HUES) expect(tokens.get(`planet-${p}`)!.light, p).toBe(tokens.get(`planet-${p}`)!.dark);
    for (const same of ['honey', 'on-honey', 'on-shell', 'hero-warrior', 'hero-matriarch', 'wood-black', 'wood-paper']) expect(tokens.get(same)!.light, same).toBe(tokens.get(same)!.dark);
  });

  it('fills each caste’s bar, mix segment and mark with its planet’s hue, the workers’ with honey, no texture (#497)', () => {
    const rows = css('mark-rows.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const marks = css('panels.css').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [caste, mark, fill, words] of CASTES) expect(rows, caste).toContain(`:is([data-caste='${caste}'], [data-tone='${caste}'], [data-caste='${mark}']) {\n  --caste: var(--${fill});\n  --on-caste: var(--${words});\n}`);
    expect(rows.match(/--caste: /g)).toHaveLength(CASTES.length);
    expect(rows).toMatch(/\.mark-row \.bar \.fill,\s*\.mix-seg \{\s*background-color: var\(--caste, var\(--ink\)\);\s*\}/);
    expect(rows).toMatch(/\.mix-count \{[^}]*color: var\(--on-caste\);/);
    expect(marks).toMatch(/\.caste-mark \{[^}]*fill: var\(--caste\);/);
    expect(rows).not.toMatch(/gradient\(/);
  });

  it('draws no planet’s hue on the map but on the bees, each its caste’s as in the panel: a hue there means a side (#497)', () => {
    for (const file of ['map.css', 'map-motion.css', 'beeline.css']) expect(css(file), file).not.toMatch(/--planet-|--caste/);
    const hued = [...css('map-bees.css').matchAll(/([^{}]+)\{[^{}]*?--planet-(\w+)/g)].map(([, on, planet]) => [on!.match(/\.bee(?:\.(\w+))?\s*$/)?.[1] ?? 'worker', planet]);
    expect(Object.fromEntries(hued)).toEqual({ worker: 'sun', nurse: 'venus', builder: 'jupiter', soldier: 'mars', chandler: 'saturn', melissa: 'moon', scout: 'mercury' });
  });

  it.each(SHEETS)('reads a planet’s level on its cell in the Almanac’s comb, and a day’s number on its fill, on the %s sheet (#659)', (sheet) => {
    const share = sheet === 'light' ? 0.62 : 0.42;
    const place = css('almanac-place.css');
    for (const hue of ['--planet', '--planet, var(--honey)']) expect(place).toContain(`light-dark(color-mix(in srgb, var(${hue}) 62%, var(--ground)), color-mix(in srgb, var(${hue}) 42%, var(--ground)))`);
    for (const name of ['honey', ...PLANET_HUES.map(([p]) => `planet-${p}`)]) expect(contrast(on('ink', sheet), mix(on(name, sheet), on('ground', sheet), share)), name).toBeGreaterThanOrEqual(AA);
  });

  it('follows the system’s setting unless a sheet is picked', () => {
    const sheet = css('style.css');
    expect(sheet).toMatch(/:root\s*\{\s*color-scheme: light dark;/);
    expect(sheet).toMatch(/:root\[data-sheet='light'\]\s*\{\s*color-scheme: light;/);
    expect(sheet).toMatch(/:root\[data-sheet='dark'\]\s*\{\s*color-scheme: dark;/);
  });

  describe.each(SHEETS)('on the %s sheet', (sheet) => {
    it.each([
      ['ink', 'ground', 'text on the sheet'],
      ['soft', 'ground', 'captions, effects and what is unavailable'],
      ['ground', 'ink', 'a control that is on: the sheet’s ground on ink'],
      ['ground', 'soft', 'a control that is on and waits: the ground on soft ink'],
      ['on-honey', 'honey', 'marks and words on honey: the session’s control, the hive’s cells, selected text'],
    ])('%s on %s meets AA (%s)', (text, ground) => {
      expect(contrast(on(text, sheet), on(ground, sheet))).toBeGreaterThanOrEqual(AA);
    });

    // The planets are drawn flat (#412): no pattern stands on the hue, the symbol beside it names the planet, so the hue need only be told from the sheet.
    it('each planet’s flat hue is told from the sheet (ΔE00 ≥ 25), and its paler shade for older days (≥ 12)', () => {
      const ground = on('ground', sheet);
      for (const [p] of PLANET_HUES) {
        const hue = on(`planet-${p}`, sheet);
        expect(deltaE(hue, ground), p).toBeGreaterThanOrEqual(25);
        expect(deltaE(mix(hue, ground, 0.48), ground), `${p} paler`).toBeGreaterThanOrEqual(12);
      }
    });

    it('the marks on every shell’s ground meet AA at every depth and on its heart', () => {
      for (const [id, look] of LOOKS) for (const ground of shades(look.hue, sheet)) expect(contrast(on('on-shell', sheet), ground), `${id} ${ground}`).toBeGreaterThanOrEqual(AA);
    });

    it('the shell’s words on the honey (a wall that won’t stand, its husk) meet AA, in its hue at its darkest', () => {
      for (const [id, look] of LOOKS) expect(contrast(shellDark(look.hue), on('honey', sheet)), id).toBeGreaterThanOrEqual(AA);
    });

    it('the paint and its ink outline stand off what they are drawn on (3:1): paint off the sheet, ink off the paint and off the honey', () => {
      expect(contrast(on('paint', sheet), on('ground', sheet))).toBeGreaterThanOrEqual(MARK);
      expect(contrast(on('on-honey', sheet), on('paint', sheet))).toBeGreaterThanOrEqual(MARK);
      expect(contrast(on('on-honey', sheet), on('honey', sheet))).toBeGreaterThanOrEqual(MARK);
    });

    it('the castes’ fills take the dark mark (3:1): the mix bar’s ink border, a caste mark’s outline on the light sheet', () => {
      for (const [caste, , fill] of CASTES) expect(contrast(on('on-honey', sheet), on(fill, sheet)), caste).toBeGreaterThanOrEqual(MARK);
    });

    it('the symbol and the count written on a caste’s fill in the mix bar meet AA', () => {
      for (const [caste, , fill, words] of CASTES) expect(contrast(on(words, sheet), on(fill, sheet)), caste).toBeGreaterThanOrEqual(AA);
    });

    // The Moon's silver is a light fill, as honey is: the ink round it tells it from the sheet.
    it('the planets’ hues the castes wear, but the Moon’s silver, stand off the sheet (3:1)', () => {
      for (const [caste, , fill] of CASTES) if (fill !== 'honey' && fill !== 'planet-moon') expect(contrast(on(fill, sheet), on('ground', sheet)), caste).toBeGreaterThanOrEqual(MARK);
    });

    it('a tick on a caste’s bar, ink cased in the ground, stands 3:1 off its fill', () => {
      for (const [caste, , fill] of CASTES) expect(Math.max(contrast(on('ink', sheet), on(fill, sheet)), contrast(on('ground', sheet), on(fill, sheet))), caste).toBeGreaterThanOrEqual(MARK);
    });

    it('the shell’s classes’ grain stands off its ground at every depth (2:1), and every mark in full stands off the grain (1.5:1): it lies under them (#482)', () => {
      const opacity = Number(/\.grain path \{[^}]*stroke-opacity: ([\d.]+);/.exec(css('map-classes.css'))![1]);
      for (const [id, look] of LOOKS)
        for (const ground of shades(look.hue, sheet)) {
          const grain = mix(on('on-shell', sheet), ground, opacity);
          expect(contrast(grain, ground), `${id} ${ground}`).toBeGreaterThanOrEqual(2);
          expect(contrast(on('on-shell', sheet), grain), `${id} ${ground}`).toBeGreaterThanOrEqual(1.5);
        }
    });

    it('a deposit out of the hive’s reach is a tone of the shell’s hue that stands off its ground at every depth (2:1), and off woken ground (3:1) (#547)', () => {
      const white = Number(/\.shell \.corner \{[^}]*var\(--shell\), white (\d+)%/.exec(css('map.css'))![1]) / 100;
      for (const [id, look] of LOOKS) {
        const tone = mix('#ffffff', look.hue, white);
        for (const ground of shades(look.hue, sheet)) expect(contrast(tone, ground), `${id} ${ground}`).toBeGreaterThanOrEqual(2);
        for (const near of [0, 0.5, 1]) expect(contrast(tone, wokenFill(look.hue, near)), id).toBeGreaterThanOrEqual(MARK);
      }
    });

    it('every shell’s hue stands off the sheet (3:1), and its ground darkens with depth to its heart', () => {
      for (const [id, look] of LOOKS) {
        expect(contrast(look.hue, on('ground', sheet)), id).toBeGreaterThanOrEqual(MARK);
        const [first, ...deeper] = shades(look.hue, sheet).map((c) => contrast(c, '#000000'));
        let last = first!;
        for (const next of deeper) {
          expect(next, id).toBeLessThan(last);
          last = next;
        }
      }
    });
  });

  it('on the dark sheet the shell’s deepest ground and its darkest hue still stand off the sheet (2.5:1 and 2:1): its hue sinks less there', () => {
    for (const [id, look] of LOOKS) {
      expect(contrast(groundOn(look.hue, 1, 'dark'), on('ground', 'dark')), id).toBeGreaterThanOrEqual(2.5);
      expect(contrast(heartOn(look.hue, 'dark'), on('ground', 'dark')), id).toBeGreaterThanOrEqual(2);
    }
  });

  it('gives the map each sheet’s colour in one value, so the sheet drawn follows the setting', () => {
    expect(shellFill('#5063ca', 0)).toBe('light-dark(#5063ca, #5063ca)');
    expect(shellFill('#5063ca', 1)).toBe(`light-dark(${groundOn('#5063ca', 1, 'light')}, ${groundOn('#5063ca', 1, 'dark')})`);
  });

  it('reads every mark on woken ground and on the black heart, whose sigil is lit in the shell’s hue, and inks a woken cell’s seams so it stands off the dark sheet (#545)', () => {
    for (const [id, look] of LOOKS) {
      // The sigil's colour is mixed in map-heart.css, as here.
      expect(contrast(mix('#ffffff', look.hue, 0.62), HEART_GROUND), id).toBeGreaterThanOrEqual(7);
      for (const near of [0, 0.5, 1]) expect(contrast(on('on-shell', 'light'), wokenFill(look.hue, near)), id).toBeGreaterThanOrEqual(7);
      expect(contrast(wokenFill(look.hue, 1), HEART_GROUND)).toBeLessThan(contrast(wokenFill(look.hue, 0), HEART_GROUND));
      expect(contrast(look.hue, on('ground', 'dark')), id).toBeGreaterThanOrEqual(2.5);
    }
  });
});

describe('the page never scrolls past the hive screen (#591)', () => {
  // What scrolls holds words kept for a screen reader, placed absolutely: placed in it, they are cut with it; in the page, they lengthen it.
  it.each([
    ['frame.css', '.screen[data-frame]'],
    ['tree.css', '.crossroads-page'],
  ])('%s: %s places what is out of the flow within itself', (file, selector) => {
    const sheet = css(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = sheet.slice(sheet.indexOf(`${selector} {`)).split('}')[0];
    expect(rule).toMatch(/position: relative;/);
  });
});

describe('no colour or face of the old look is left (ADR 0024; #366)', () => {
  const sheets = ['style.css', 'controls.css', 'fonts.css', 'layout.css', 'strip.css', 'frame.css', 'inspector.css', 'inspector-groups.css', 'map.css', 'beeline.css', 'map-classes.css', 'map-heart.css', 'map-bees.css', 'map-motion.css', 'panels.css', 'mark-rows.css', 'mark-ticks.css', 'training-queue.css', 'session-view.css', 'buildings.css', 'honey.css', 'goods.css', 'abilities.css', 'oak.css', 'tree.css', 'tree-plan.css', 'swarm-sheet.css', 'tree-queen.css', 'tree-next.css', 'tree-foot.css', 'second-hive.css', 'crossroads.css', 'oak-sheet.css', 'crossroads-card.css', 'tree-fit.css', 'session.css', 'begin.css', 'planner.css', 'session-strip.css', 'planet-levels.css', 'report.css', 'replay.css', 'research.css', 'keys.css', 'settings.css', 'patch-notes.css', 'save.css', 'profile.css', 'story.css', 'passage.css', 'first-hive.css', 'works.css', 'heroes.css', 'hero-page.css', 'joined.css', 'hero-art.css', 'almanac.css', 'almanac-place.css', 'almanac-marks.css', 'habits.css', 'dayview.css', 'grimoire.css', 'grimoire-hollows.css', 'phone.css', 'phone-session.css', 'phone-begin.css', 'phone-touch.css', 'phone-sideways.css', 'phone-sideways-narrow.css', 'phone-sideways-sheets.css'];

  it('every stylesheet the page loads is one of these', () => {
    const loaded = [...readFileSync(join(import.meta.dirname, '../main.tsx'), 'utf8').matchAll(/^import '\.\/ui\/([\w-]+\.css)';$/gm)].map((m) => m[1]!);
    expect(loaded.sort()).toEqual([...sheets].sort());
  });

  it.each(sheets)('%s names no colour outside the tokens, and neither the gold nor the serif', (file) => {
    const sheet = css(file).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(sheet).not.toMatch(/--(gold|hive|wax|brood)\b/);
    expect(sheet).not.toMatch(/Garamond|(?<!sans-)serif|small-caps/);
    // Every colour is a token: no hex or rgb() outside style.css's `:root` (a mask's or an arrow's drawn shape holds none either).
    const body = file === 'style.css' ? sheet.replace(/:root\s*\{[^}]*\}/, '') : sheet;
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });

  it('bundles Jost with its licence, and no EB Garamond; loads no face from elsewhere', () => {
    const fonts = css('fonts.css');
    expect(fonts).toContain("font-family: 'Jost'");
    expect(fonts).toContain("url('./fonts/Jost-subset.woff2')");
    expect(fonts.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/https?:/);
    expect(readFileSync(join(import.meta.dirname, 'fonts/OFL-Jost.txt'), 'utf8')).toContain('SIL Open Font License, Version 1.1');
    expect(readFileSync(join(import.meta.dirname, '../../index.html'), 'utf8')).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });

  it('sets every figure tabular and lining, in Jost, the symbol faces before it', () => {
    const body = css('style.css').match(/\nbody\s*\{([^}]*)\}/)![1]!;
    expect(body).toContain("font-family: 'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Jost'");
    expect(body).toContain('font-variant-numeric: tabular-nums lining-nums');
  });
});
