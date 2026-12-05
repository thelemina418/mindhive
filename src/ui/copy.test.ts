import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOGUE, DECANS, GOALS, PATHS, SIGNS, SWARM } from '../engine/engine';
import { entryFor } from './Grimoire';

// philosophy.md, Words rule 4: banned in UI copy, along with exclamation marks.
const BANNED = [
  'unlock', 'boost', 'enhance', 'powerful', 'synergy', 'seamless', 'journey',
  'unleash', 'harness', 'empower', 'optimize', 'level up', 'amazing',
];

/**
 * The UI copy in a component source: JSX text between tags, string literals
 * (labels, attributes) and the fixed text of template literals. Comments and
 * import paths are left out.
 */
function copyIn(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // A statement's `;` after a closing tag (`return <X />;`) starts code, not text.
  const text = [...code.matchAll(/>([^<>{}]+)[<{]/g)].map((m) => m[1]!.trim()).filter((t) => !t.startsWith(';'));
  const literals = [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)].map((m) => m[1] ?? m[2]!);
  const templates = [...code.matchAll(/`([^`]*)`/g)].flatMap((m) => m[1]!.split(/\$\{[^}]*\}/).map((t) => t.trim()));
  const imports = new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]));
  return [...text, ...literals, ...templates].filter((s) => s && !imports.has(s));
}

const offending = (copy: string[]) =>
  copy.filter((s) => s.includes('!') || BANNED.some((w) => s.toLowerCase().includes(w)));

const UI = import.meta.dirname;
/** The plain modules that write copy for the components: the zodiac's readouts, the Queen row's, the Inspector's and the shared formatters. */
const READOUTS = ['zodiacReadout.ts', 'queenReadout.ts', 'inspectReadouts.ts', 'standingModifiers.ts', 'format.ts'];
/** The component sources, and the plain modules that write copy for them. */
const components = readdirSync(UI).filter((f) => (f.endsWith('.tsx') && !f.endsWith('.test.tsx')) || READOUTS.includes(f));
/** The Inspector's copy: its cell readouts, and its readouts for paths, signs, decans, Queen items and planets. */
const inspectorCopy = () => ['Inspector.tsx', 'inspectReadouts.ts', 'GroupedReadouts.tsx'].flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));

describe('UI copy', () => {
  it('is collected from the component sources', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(
      expect.arrayContaining(['Begin focus', 'Not working', 'Open in another tab ·', 'Heart', 'Qliphah', 'Unmapped']),
    );
  });

  it('includes the Begin focus dialog', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Begin focus', '+ New habit', 'Habit', 'Length', 'custom', 'Begin', 'Close']));
  });

  it('names the session the focus session, with its plan and untimed length (spec 10)', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Begin focus', 'In focus', 'Change plan', '▾', 'untimed']));
  });

  it('keeps flow for qi alone: no copy calls the session flow', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    // The one bare 'flow' is the map's class for qi in motion, not copy the player reads.
    expect(all.filter((s) => /\bflow\b/i.test(s) && s !== 'flow')).toEqual([]);
  });

  it('includes the end-of-session summary', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['honey ·', 'Breather banked ·']));
  });

  it('includes the summary’s conquest segment', () => {
    const all = copyIn(readFileSync(join(UI, 'SessionSummary.tsx'), 'utf8'));
    expect(all).toEqual(expect.arrayContaining(['· Conquest +', ' · Qliphah conquered', 'unsealed']));
  });

  it('includes the breather', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(
      expect.arrayContaining(['Take breather ·', 'Step away. The hive is working.', 'Return early', 'Breather complete · +', 'honey · Tide released']),
    );
  });

  it('includes the ledger’s Conquest entry', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Conquest', '▕', '▏', 'left']));
  });

  it('includes the Almanac', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['in all ·', 'min today', 'Intention', 'min a day', 'Planet', 'Breather', 'honey']));
  });

  it('includes the Almanac’s archive, stats, chart and Clear save (spec 11)', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(
      expect.arrayContaining(['Archive', 'Archived', 'Restore', 'All time', 'Sessions', 'Longest', 'Last 30 days', 'today', 'Clear save', 'Export first', 'Clear the save and start a new game? This cannot be undone.']),
    );
  });

  it('includes the qliphah readouts', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Resistance', 'Accepts', 'only']));
  });

  it('includes the fixed text of template literals, such as the allowance readout', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['left']));
  });

  it('includes the drain on a glyph’s conquest line', () => {
    const all = inspectorCopy();
    expect(all).toEqual(expect.arrayContaining(['Drain']));
  });

  it('includes the sanctum and planet Grimoire entries, Mars, Ares, Jupiter, Zeus, Saturn, Kronos, Shabbathai and Shemesh among them', () => {
    const all = copyIn(readFileSync(join(UI, 'Grimoire.tsx'), 'utf8'));
    expect(all).toEqual(expect.arrayContaining(['Sanctum', '☿ Mercury', '♀ Venus', '♂ Mars', '♂ Ares', '♃ Jupiter', '♃ Zeus', '♄ Saturn', '♄ Kronos']));
    // A later variety's title is built from the catalogue (#162).
    expect((['Shabbathai', 'Shemesh', 'Levanah', 'Kokab', 'Nogah'] as const).map((v) => entryFor(v).title)).toEqual(['♄ Shabbathai', '☉ Shemesh', '☽ Levanah', '☿ Kokab', '♀ Nogah']);
  });

  it('includes targeting and diversion', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Target', 'Diverting', 'Conquest']));
    expect(all).not.toContain('Clear target');
  });

  it('is flagged for a banned word or an exclamation mark', () => {
    expect(offending(copyIn('<p>Boost honey</p><b>Done!</b><i>Hive</i>'))).toEqual(['Boost honey', 'Done!']);
    expect(offending(copyIn('const a = `${n} unlocked`;'))).toEqual(['unlocked']);
  });

  it('in the Goal lines has no banned word and no exclamation mark', () => {
    const goals = Object.values(GOALS).flatMap((list) => list.map((g) => g.text));
    expect(goals).toContain('Place Sol where its qi reaches the Heart');
    expect(offending(goals)).toEqual([]);
  });

  it('includes the swarm: its button, confirmation and the royal jelly readout', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Swarm ·', 'jelly', 'Resets', 'Keeps', 'royal jelly', 'Royal jelly', 'Swarm', 'Cancel']));
  });

  it('in the swarm’s Resets and Keeps lists uses the progression map’s words, with no banned word', () => {
    const map = readFileSync(join(UI, '../../docs/design/progression-map.md'), 'utf8').toLowerCase();
    const labels = [...SWARM.resets, ...SWARM.keeps].map((i) => i.label);
    // Each label's first words are the map's (Swarm: Resets, Keeps).
    for (const label of labels) {
      const head = label.toLowerCase().split(',')[0]!;
      expect(map.includes(head), label).toBe(true);
    }
    // ☿'s Conduit is kept for good (spec 13), so no sigil allowance is listed as reset.
    expect(labels.some((l) => /sigil/i.test(l))).toBe(false);
    expect(offending(labels)).toEqual([]);
  });

  it('in the zodiac row’s sign names has no banned word and no exclamation mark', () => {
    const names = SIGNS.map((s) => s.name);
    expect(names).toEqual(
      expect.arrayContaining(['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']),
    );
    expect(offending(names)).toEqual([]);
  });

  it('includes the Zodiac tab', () => {
    const all = ['ZodiacTab.tsx', 'zodiacReadout.ts'].flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Zodiac', '·']));
  });

  it('includes a path in the Inspector', () => {
    const all = inspectorCopy();
    expect(all).toEqual(expect.arrayContaining(['Active ·', 'Not active']));
  });

  it('in the paths’ names, trumps and effect sentences has no banned word and no exclamation mark', () => {
    const copy = Object.entries(PATHS).flatMap(([name, p]) => [name, p.trump, p.effect]);
    expect(copy).toEqual(expect.arrayContaining(['Teth', 'Wheel of Fortune', 'Locked qliphoth take other qi at 25%', 'Zain', 'Lovers', 'Cheth', 'Chariot', 'Beth', 'Magician', 'Gimel', 'High Priestess', 'Aleph', 'Fool', 'Daleth', 'Empress', 'Heh', 'Emperor', 'Vav', 'Hierophant', 'Tav', 'Universe', 'Shin', 'Judgement', 'Qoph', 'Moon']));
    expect(offending(copy)).toEqual([]);
  });

  it('in the varieties’ effect sentences has no banned word and no exclamation mark', () => {
    const copy = Object.values(CATALOGUE).map((v) => v.effect);
    expect(copy).toContain('Passes qi on without loss');
    expect(offending(copy)).toEqual([]);
  });

  it('in the decans’ effect lines has no banned word and no exclamation mark, each one line', () => {
    const lines = DECANS.map((d) => d.line);
    expect(lines).toContain('Routes through three ♂ in a line: ♂ qi +20% a level');
    expect(offending(lines)).toEqual([]);
    for (const line of lines) expect(line).not.toMatch(/\n/);
  });

  it('includes the decan columns and a decan in the Inspector', () => {
    expect(copyIn(readFileSync(join(UI, 'ZodiacTab.tsx'), 'utf8'))).toEqual(expect.arrayContaining(['I', 'II', 'III']));
    expect(inspectorCopy()).toEqual(expect.arrayContaining(['Shape met', 'Shape not met']));
  });

  it('includes a sign in the Inspector: sealed, or opening in Albedo (#207)', () => {
    const all = inspectorCopy();
    expect(all).toEqual(expect.arrayContaining(['· ruled by', 'sealed', 'opens in Albedo', 'Ruled by']));
  });

  it('in the finale is exactly one line, The Stone is made. (#53)', () => {
    // Words, not attribute values (class names, the viewBox): copy with letters and a space.
    const words = copyIn(readFileSync(join(UI, 'Finale.tsx'), 'utf8')).filter((s) => /[a-z]{2}/i.test(s) && /\s/.test(s));
    expect(words).toEqual(['The Stone is made.']);
    expect(offending(words)).toEqual([]);
  });

  it('in the Opening is exactly the spec’s words, with no banned word and no exclamation mark (#85)', () => {
    // Words, not attribute values (class names, the label): copy with letters and a space.
    const words = copyIn(readFileSync(join(UI, 'Opening.tsx'), 'utf8')).filter((s) => /[a-z]{2}/i.test(s) && /\s/.test(s));
    expect(words).toEqual([
      'Work on something real. While you focus, your hive works too:',
      'qi flows from your glyphs to the Heart and becomes honey.',
      'Between sessions, tend it. Spend honey, place glyphs,',
      'push back the shells that seal the hive.',
      "Rest when a breather is banked. The hive works harder while you're away.",
    ]);
    expect(copyIn(readFileSync(join(UI, 'Opening.tsx'), 'utf8'))).toEqual(expect.arrayContaining(['Mindhive', 'Begin']));
    expect(offending(words)).toEqual([]);
  });

  for (const file of components) {
    it(`in ${file} has no banned word and no exclamation mark`, () => {
      expect(offending(copyIn(readFileSync(join(UI, file), 'utf8')))).toEqual([]);
    });
  }

  it('reads an element level in plain words: what a level adds and the routes that bring its qi, not `once per route` (spec 12, spec 19)', () => {
    const copy = inspectorCopy();
    expect(copy).toEqual(expect.arrayContaining(['Each level +', 'makes at the Heart', 'no route', 'honey/s']));
    expect(copy.filter((s) => s.includes('once per route'))).toEqual([]);
  });

  it('groups the honey breakdown under its heads, with how many routes each factor reaches (spec 12, spec 16)', () => {
    const copy = inspectorCopy();
    expect(copy).toEqual(expect.arrayContaining(['How honey is made', 'Sources', 'Routes', 'Along', 'Lost', 'At Heart', 'Paths', 'on the longest route', 'Drain', 'Diverted', '· no route']));
  });
});
