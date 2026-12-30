/**
 * The rewrite's words (philosophy.md, Words; spec 01, Acceptance): no source
 * file keeps a word of a system the rewrite cut, and no UI copy uses a word
 * the philosophy bans.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

/** Every source file under `dir`, as a path from the repo root. */
function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true, recursive: true })
    .filter((f) => f.isFile() && /\.(ts|tsx|css|html)$/.test(f.name))
    .map((f) => relative(ROOT, join(f.parentPath, f.name)));
}

/**
 * Files that read the game as built's save, so name its fields by its own
 * words: the import and its tests. The fixture is JSON, never scanned.
 */
const READS_BUILT = new Set(['src/save/built-import.ts', 'src/save/built-import.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before ADR 0020 renamed the threshold shell
 * Propylaia, so name it by its old id: the migration and its test.
 */
const READS_OLD_THRESHOLD = new Set(['src/save/propylaia-migration.ts', 'src/save/propylaia-save.test.ts']);

/**
 * Files that read a save from before #442 renamed the allowance propolis, so
 * name its old Grimoire entry: the migrations and the test of that save.
 */
const READS_OLD_ALLOWANCE = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/combs-migration.ts', 'src/save/combs-save.test.ts']);

/**
 * Files that read a save from before #443 retired the bivouac and tribute,
 * so name them: the migrations, the tests of those saves, and this test.
 */
const READS_OLD_PAUSE = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/scout-migration.ts', 'src/save/scout-save.test.ts', 'src/save/propylaia-save.test.ts', 'src/save/tended-hive-save.test.ts', 'src/ui/began-again.test.tsx', 'src/words.test.ts']);

/**
 * Files that read a save from before #444 retired Unwalled for Vigil, so
 * name it: the migrations, the test of that save, and this test.
 */
const READS_OLD_VIGIL = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/vigil-migration.ts', 'src/save/vigil-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #454 renamed elites demons, so name the
 * Grimoire's old entry: the migration, the test of that save, and this test.
 */
const READS_OLD_ELITE = new Set(['src/save/demons-migration.ts', 'src/save/demons-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #455 replaced the rally marker with the
 * beeline, so name it: the migrations, the tests of those saves, and this test.
 */
const READS_OLD_RALLY = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/aim-migration.ts', 'src/save/beeline-migration.ts', 'src/save/beeline-save.test.ts', 'src/save/aim-save.test.ts', 'src/save/kinds-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #474 took out the layers the deeper hive
 * cuts, so name them: the migrations, the tests of those saves, and this test.
 */
const READS_OLD_LAYERS = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/cut-migration.ts', 'src/save/cut-save.test.ts', 'src/save/kinds-save.test.ts', 'src/save/tended-hive-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #475 made the buildings levers, so name
 * what they replaced: the migrations, the tests of those saves, and this test.
 */
const READS_OLD_BUYS = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/combs-migration.ts', 'src/save/cut-migration.ts', 'src/save/lever-migration.ts', 'src/save/combs-save.test.ts', 'src/save/kinds-save.test.ts', 'src/save/lever-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #476 gave cells endless levels, so name
 * the page it renamed: the migrations, the test of those saves, and this test.
 */
const READS_OLD_WARMTH = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/cells-migration.ts', 'src/save/cells-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #479 replaced scaffolds with the wax
 * chandlers lay, so name them: the migrations, the tests of those saves, and
 * this test.
 */
const READS_OLD_SCAFFOLDS = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/wax-migration.ts', 'src/save/wax-save.test.ts', 'src/save/cells-save.test.ts', 'src/words.test.ts']);

/**
 * Files that read a save from before #480 gave each lever a Queen power, so
 * name the three it had: the migrations, the tests of those saves, the pace
 * pins that wait to be re-recorded, and this test.
 */
const READS_OLD_POWERS = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/queen-migration.ts', 'src/save/queen-save.test.ts', 'src/save/cut-save.test.ts', 'src/save/lever-save.test.ts', 'src/save/tended-hive-save.test.ts', 'src/pace/run.pace.test.ts', 'src/words.test.ts']);

/** The Queen powers #480 took out (spec 09, What lasts), whole words in any case. */
const OLD_POWERS = /^(fecund|viaticum|quickening)$/i;

/** Files that name the Lodge's ability Scaffolding (spec 09, Pollen and abilities; #486), and only by that word. */
const NAMES_SCAFFOLDING = new Set(['src/engine/ability-state.ts', 'src/engine/ability-rules.ts', 'src/engine/abilities.test.ts', 'src/ui/abilityWords.ts']);

/** Scaffolds, which #479 took out (spec 09, Push back), whole words in any case. */
const OLD_SCAFFOLDS = /^(scaffolds?|scaffolded|scaffolding)$/i;

/** Warmth, which #476 took out (spec 09, Cells), whole words in any case. A warm hue is a plain word, so `warm` is not cut. */
const OLD_WARMTH = /^(warmth|warmths|warmest|chills?|chilled)$/i;

/** Words #475 took out (spec 09), whole words in any case: propolis, deployment, and the strength kinds whose names are no plain word (Craft, Brood and Strength are). */
const OLD_BUYS = /^(propolis|deploy|deploys|deployed|deploying|deployments?|foragers?|stingers?)$/i;

/**
 * Words of the built glossary the rewrite's does not define, whole words in
 * any case, each with its plurals and derived forms. `Sigil` is the
 * rewrite's again (GLOSSARY.md: a shell's own mark), so it is no longer cut.
 * `Naamah` is the threshold shell's old name (ADR 0020: Propylaia),
 * `allowance` propolis's (#406, built by #442), and the bivouac and tribute
 * the pause between attempts and its jelly over time (ADR 0027, built by #443),
 * Unwalled the vow Vigil replaced (#419, built by #444), and the elite and
 * its kinds stout and mending, now demons, Malphas and Buer (#424, built by
 * #454), and the rally marker the beeline replaced (#452, built by #455).
 * The last are the layers spec 09 cuts (built by #474; what #475 took out has
 * a guard of its own, `OLD_BUYS`): talismans, the
 * nectary, champions and harrying, blessings, Temenos, every virtue but
 * Regnum, and the letters of the paths. A path, an option and a kit have
 * plain uses in code, so those words are not cut; nor are the letters that
 * are also names or words of their own.
 */
const CUT = /^(glyphs?|qi|routes?|routing|tints?|tinted|zodiacs?|zodiacal|decans?|dignity|dignities|arcs?|sanctums?|stones?|naamah|allowances?|bivouacs?|tributes?|unwalled|elites?|stout|mending|rally|rallies|rallied|talismans?|nectary|nectaries|champions?|championed|harry|harries|harried|harriers?|harrying|blessings?|blessed|blesses|temenos|somnium|silentium|ubertas|claritas|fortitudo|largitas|constantia|sapientia|qoph|tzaddi|samekh|lamed|kaph|cheth|daleth|gimel)$/i;

/**
 * The deed spec 01 names: what the built save had made, kept for chunk 08's
 * achievements. Its one cut word is the built system it records. And the
 * letters of a quintillion (#616), as `num.ts` and its test write them.
 */
const ALLOWED = ['stonesMade', "'Qi'", '12.5Qi'];

/**
 * Files that name the shell's class Stone (GLOSSARY.md, Class; spec 09, The two arms;
 * #482). The word was cut with the built game's deed, and stays cut
 * everywhere else; these may write it in the singular alone.
 */
const NAMES_STONE = new Set([
  'src/ui/grimoireWords.ts',
  'src/ui/hollowWords.ts',
  'src/engine/classes.ts',
  'src/engine/formation.ts',
  'src/engine/formation.test.ts',
  'src/engine/formations.ts',
  'src/engine/magic.test.ts',
  'src/engine/tuning.ts',
  'src/ui/arms.test.tsx',
  'src/ui/classArt.tsx',
  'src/ui/classWords.ts',
  'src/ui/grimoireEntries.ts',
  'src/ui/GrimoireMarks.tsx',
]);

/** The words of `text`: split at anything not a letter, and at each camelCase or CAPS boundary. */
const words = (text: string): string[] =>
  text
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z]+/)
    .filter(Boolean);

/** The cut words in `text`, and `Hour` as a planet: the capitalised word, never the span of time. */
function cutWords(text: string): string[] {
  const kept = ALLOWED.reduce((t, w) => t.replaceAll(w, ' '), text);
  const found = words(kept).filter((w) => CUT.test(w));
  const hours = kept.match(/\bHours?\b(?!\s+(?:to|of)\b)|\bhour\s*:|\w*[Pp]lanetaryHours?\b/g) ?? [];
  return [...found, ...hours];
}

/**
 * Files that read a save from before #342 retired the fort and the spur
 * (ADR 0023), so name them: the migrations and the tests of old saves.
 */
const READS_RETIRED_KINDS = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/kinds-save.test.ts', 'src/save/sites-save.test.ts', 'src/save/vow-save.test.ts', 'src/save/tended-hive-save.test.ts', 'src/words.test.ts']);

/** The kinds #342 retired, whole words in any case, with their plurals. */
const RETIRED = /^(forts?|spurs?)$/i;

describe('no retired building kind (#342: the fort and the spur)', () => {
  it('in any source file, string, identifier or comment', () => {
    const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_RETIRED_KINDS.has(f));
    const offending = files.flatMap((f) => words(readFileSync(join(ROOT, f), 'utf8')).filter((w) => RETIRED.test(w)).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });

  it('finds them, split from camelCase', () => {
    expect(words('fortCovers(spurStrike); SPURS · effort').filter((w) => RETIRED.test(w))).toEqual(['fort', 'spur', 'SPURS']);
  });
});

describe('no word of a scaffold (#479: chandlers lay the wax itself)', () => {
  it('in any source file, string, identifier or comment', () => {
    const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_OLD_SCAFFOLDS.has(f));
    const offending = files.flatMap((f) => words(readFileSync(join(ROOT, f), 'utf8')).filter((w) => OLD_SCAFFOLDS.test(w) && !(NAMES_SCAFFOLDING.has(f) && /^scaffolding$/i.test(w))).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });

  it('finds it, split from camelCase', () => {
    expect(words('scaffoldPrice(husks); a SCAFFOLD; walls').filter((w) => OLD_SCAFFOLDS.test(w))).toEqual(['scaffold', 'SCAFFOLD']);
  });
});

describe('no word of warmth (#476: a cell’s level took its place)', () => {
  it('in any source file, string, identifier or comment', () => {
    const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_OLD_WARMTH.has(f));
    const offending = files.flatMap((f) => words(readFileSync(join(ROOT, f), 'utf8')).filter((w) => OLD_WARMTH.test(w)).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });

  it('finds it, split from camelCase', () => {
    expect(words('cellWarmth(state); CHILL · a warm hue').filter((w) => OLD_WARMTH.test(w))).toEqual(['Warmth', 'CHILL']);
  });
});

describe('no word of what the levers replaced (#475: propolis, deployment, the strength kinds)', () => {
  it('in any source file, string, identifier or comment', () => {
    const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_OLD_BUYS.has(f));
    const offending = files.flatMap((f) => words(readFileSync(join(ROOT, f), 'utf8')).filter((w) => OLD_BUYS.test(w)).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });

  it('finds them, split from camelCase', () => {
    expect(words("propolisLeft(state); hive.deployed; 'Foragers'; stingerRate; crafted; employed").filter((w) => OLD_BUYS.test(w))).toEqual(['propolis', 'deployed', 'Foragers', 'stinger']);
  });
});

describe('no word of the Queen powers a lever each replaced (#480: Fecund, Viaticum, Quickening)', () => {
  it('in any source file, string, identifier or comment', () => {
    const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_OLD_POWERS.has(f));
    const offending = files.flatMap((f) => words(readFileSync(join(ROOT, f), 'utf8')).filter((w) => OLD_POWERS.test(w)).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });

  it('finds them, split from camelCase', () => {
    expect(words("queen.fecund; 'Viaticum'; quickeningRate; quicken").filter((w) => OLD_POWERS.test(w))).toEqual(['fecund', 'Viaticum', 'quickening']);
  });
});

/**
 * Files that read a save from before #532 renamed a shell's alarm and raids,
 * so name them: the migrations that wrote them, the tests of those saves, and
 * this test.
 */
const READS_OLD_SHELL_WORDS = (f: string): boolean => /^src\/save\/(migrations|early-migrations|.*-migration|.*-save\.test)\.ts$/.test(f) || f === 'src/words.test.ts';

/** What gave a shell a mind, which ADR 0038 took out, whole words in any case: its unrest was an alarm, a surge a raid. */
const OLD_SHELL_WORDS = /^(alarms?|alarmed|raids?|raided|raiding|raiders?)$/i;

/** A shell is "it" (ADR 0038). */
const SHE = /^(she|hers?|herself)$/i;

/** Files that tell a goddess's myth, write a person's name for her, or draw her: Venus, the Moon and Hekate are "she". */
const TELLS_A_MYTH = new Set(['src/ui/planetLines.ts', 'src/ui/begin-sheet.test.tsx', 'src/ui/heroWords.ts', 'src/ui/storyWords.ts', 'scripts/story/figures.ts', 'scripts/story/plates.ts', 'scripts/story/meetings.ts', 'scripts/story/hollows.ts', 'scripts/story/seal.ts']);

describe('a shell is “it”, and has no mind (#532: unrest and surges for the alarm and the raids)', () => {
  const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_OLD_SHELL_WORDS(f));
  const found = (cut: RegExp, among: readonly string[]) => among.flatMap((f) => words(readFileSync(join(ROOT, f), 'utf8')).filter((w) => cut.test(w)).map((w) => `${f}: ${w}`));

  it('names no alarm and no raid in any source file, string, identifier or comment', () => {
    expect(found(OLD_SHELL_WORDS, files)).toEqual([]);
  });

  it('calls none “she”, but for the goddesses of the planets’ myths', () => {
    expect(found(SHE, files.filter((f) => !TELLS_A_MYTH.has(f)))).toEqual([]);
  });

  it('finds them, split from camelCase', () => {
    expect(words("alarmReadout(s); 'Her raids'; onHer; heroes; where; shed").filter((w) => OLD_SHELL_WORDS.test(w) || SHE.test(w))).toEqual(['alarm', 'Her', 'raids', 'Her']);
  });
});

describe('no word of a cut system', () => {
  const files = [...sources('src'), ...sources('scripts'), 'index.html'].filter((f) => !READS_BUILT.has(f) && !READS_OLD_THRESHOLD.has(f) && !READS_OLD_ALLOWANCE.has(f) && !READS_OLD_PAUSE.has(f) && !READS_OLD_VIGIL.has(f) && !READS_OLD_ELITE.has(f) && !READS_OLD_RALLY.has(f) && !READS_OLD_LAYERS.has(f));

  it('in any file name', () => {
    expect(files.filter((f) => cutWords(f).length)).toEqual([]);
  });

  it('in any source file, string, identifier or comment', () => {
    const offending = files.flatMap((f) => cutWords(readFileSync(join(ROOT, f), 'utf8')).filter((w) => !(NAMES_STONE.has(f) && /^stone$/i.test(w))).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });

  it('finds them, split from camelCase, and passes the span of an hour', () => {
    expect(cutWords('const glyphTint = routeOf(planetaryHour); hour: "Moon"')).toEqual(['glyph', 'Tint', 'route', 'planetaryHour', 'hour:']);
    expect(cutWords("NAAMAH_PLACE; naamahFalls; 'Take Naamah’s heart'")).toEqual(['NAAMAH', 'naamah', 'Naamah']);
    expect(cutWords("TUNING.allowance; allowanceTotal(state); 'Allowance point'")).toEqual(['allowance', 'allowance', 'Allowance']);
    expect(cutWords("inBivouac(state); TUNING.tribute; 'attribute' distributed")).toEqual(['Bivouac', 'tribute']);
    expect(cutWords("isUnwalled(vows); 'Take Unwalled'; walled")).toEqual(['Unwalled', 'Unwalled']);
    expect(cutWords("elitesOf(shell); 'Stout elite'; mendingOf; stoutly")).toEqual(['elites', 'Stout', 'elite', 'mending']);
    expect(cutWords("setRally(state); 'Rally marker'; orders.rally; generally")).toEqual(['Rally', 'Rally', 'rally']);
    expect(cutWords("placeTalisman(state); 'Nectaries'; hive.champions; harriedBy; pickBlessing; somnium")).toEqual(['Talisman', 'Nectaries', 'champions', 'harried', 'Blessing', 'somnium']);
    expect(cutWords('one hour longer; 24-hour strip; endHours; MILESTONES; milestone; stonesMade; searching; arcane')).toEqual([]);
    expect(cutWords("'The Stone'; stones")).toEqual(['Stone', 'stones']);
  });
});

/** Banned in UI copy (philosophy.md, Words 4), as whole words in any case. */
const BANNED = /\b(unlock\w*|boost\w*|enhanc\w*|powerful|synerg\w*|seamless\w*|journey\w*|unleash\w*|harness\w*|empower\w*|optimi[sz]\w*|level(?:s|led|ing)? up|amazing)\b/i;

/**
 * The copy in a component: its string literals and JSX text, comments
 * dropped. A plain lexer, enough for a guard: it reads quoted strings on one
 * line and the text between a tag's `>` and the next `<` or `{`.
 */
function copyOf(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const strings = [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? '');
  const text = [...code.matchAll(/>([^<>{}]+)[<{]/g)].map((m) => m[1]!.trim()).filter((t) => /[A-Za-z]/.test(t) && !/[=;()]/.test(t));
  return [...strings, ...text];
}

describe('UI copy', () => {
  const components = sources('src').filter((f) => f.endsWith('.tsx'));

  it('uses no banned word and no exclamation mark', () => {
    const offending = components.flatMap((f) =>
      copyOf(readFileSync(join(ROOT, f), 'utf8'))
        .filter((c) => BANNED.test(c) || /[A-Za-z]!(\s|$)/.test(c))
        .map((c) => `${f}: ${c}`),
    );
    expect(offending).toEqual([]);
  });

  it('finds them in strings and JSX text, and not in code', () => {
    expect(copyOf(`<p>Unlock the hive</p>; const a = 'Well done!'; // boost\nif (!x) y();`)).toEqual(['Well done!', 'Unlock the hive']);
  });
});

/** What the screen calls a hollow, the Oak (#652) and an acorn (#655), by the names the code keeps: between words, never in a class or an identifier. */
const OFF_SCREEN = /(?<![-\w./])(?:shells?|spheres?|regnum)(?![-\w])|\bthe tree\b/i;

describe('on screen a shell is a hollow, and the Tree the Oak (#652; GLOSSARY.md)', () => {
  /** A template's own code left out, and what is one word alone: a side, a kind, a class. */
  const said = (source: string): string[] => copyOf(source.replace(/\$\{[^{}]*\}/g, '…')).filter((c) => /[ ’]/.test(c) && !/[=;()]/.test(c));
  /** What no player reads: an error for whoever draws a formation, and the ids of the Grimoire's pages. The story's one shell is the ruined world itself, by the author's own line. */
  const unseen = (f: string, c: string): boolean => f === 'src/engine/formation.ts' || c === 'Numbered shells' || c.startsWith('no shell ') || c.startsWith('cell shell') || c.includes('the shell of a world gone to ruin');

  it('in every component, readout and page of the Grimoire', () => {
    const files = sources('src').filter((f) => /^src\/(ui|engine)\/.*\.tsx?$/.test(f) && !/\.test(-helper)?\.tsx?$/.test(f));
    const offending = files.flatMap((f) => said(readFileSync(join(ROOT, f), 'utf8')).filter((c) => OFF_SCREEN.test(c) && !unseen(f, c)).map((c) => `${f}: ${c}`));
    expect(offending).toEqual([]);
  });

  it('finds them, and passes a class and what the code calls them', () => {
    expect(["'The shell’s heart'", "'Shells left'", "'Sphere power'", "'Regnum gives'", '<b>The Tree</b>', '`Shell ${place}`'].every((c) => said(`x ${c} y`).some((t) => OFF_SCREEN.test(t)))).toBe(true);
    expect(["'tree-group crossroads-shell'", "'shell'", "'the next hollow'", "'./shells'"].some((c) => said(`x ${c} y`).some((t) => OFF_SCREEN.test(t)))).toBe(false);
  });
});

/**
 * Files that read a save from before ADR 0025 named the order the aim, so
 * name its field by its old word: the migration and this file.
 */
const READS_OLD_AIM = new Set(['src/save/migrations.ts', 'src/save/early-migrations.ts', 'src/save/aim-migration.ts', 'src/words.test.ts']);

/** The order's old name, as a word of copy: `Push`, `push`, `pushes`. The shell's push back and the front's `Pushed back` are other words, and stay. */
const OLD_AIM = /\bpush(?:es)?\b(?!\s+back)/i;

describe('the order is the aim (ADR 0025; GLOSSARY.md, Aim)', () => {
  it('is never written as the push: no copy of the game names it so, in a component, a readout or the Grimoire', () => {
    const files = sources('src').filter((f) => !/\.test(-helper)?\.tsx?$/.test(f) && !READS_OLD_AIM.has(f));
    const offending = files.flatMap((f) =>
      copyOf(readFileSync(join(ROOT, f), 'utf8'))
        .filter((c) => OLD_AIM.test(c))
        .map((c) => `${f}: ${c}`),
    );
    expect(offending).toEqual([]);
  });

  it('finds the old name, and passes the shell’s push back and the front’s word', () => {
    expect(['Push', 'Push · wide · striking depth 2', 'on top of the push', 'a row of pushes'].every((c) => OLD_AIM.test(c))).toBe(true);
    expect(['The shell’s push back: a husk', 'Pushed back', 'spec 02, Push back', 'pushBack.base'].some((c) => OLD_AIM.test(c))).toBe(false);
  });

  it('is no field, action or identifier of the engine or the UI either', () => {
    const files = sources('src').filter((f) => !/\.test(-helper)?\.tsx?$/.test(f) && !READS_OLD_AIM.has(f));
    const offending = files.flatMap((f) => (readFileSync(join(ROOT, f), 'utf8').match(/\b(?:setPush|mayPush|PUSHES|orders\.push|pushKey)\b/g) ?? []).map((w) => `${f}: ${w}`));
    expect(offending).toEqual([]);
  });
});
