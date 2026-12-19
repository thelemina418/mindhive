import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, initialState, returnReport, sessionRun, sessionTally, type GameState } from './engine';

const MIN = 60_000;
const ALL = { buildings: true, wax: true };

const seen = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
/** A session of `minutes` planned (null: untimed), begun at 0 and `played` minutes in. */
const inFocus = (minutes: number | null, played: number): GameState => advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes, at: 0 }), played * MIN);

describe('what a session has gained, built and lost (#370)', () => {
  it('reads every row at 0 as the session begins, the ground as it stands', () => {
    const t = sessionTally(inFocus(25, 0), ALL);
    expect(t.gained).toEqual([
      { name: 'Cells', value: '0', effect: 'ground 4 → 4' },
      { name: 'Honey', value: '0', effect: 'made' },
      { name: 'Bees', value: '0', effect: 'hatched' },
    ]);
    expect(t.built).toEqual([
      { name: 'Cell levels', value: '0', effect: null },
      { name: 'Buildings', value: '0', effect: null },
      { name: 'Building levels', value: '0', effect: null },
      { name: 'Wax', value: '0', effect: 'laid' },
    ]);
    expect(t.lost).toEqual([
      { name: 'Cells', value: '0', effect: '0 to her husks' },
      { name: 'Buildings', value: '0', effect: null },
      { name: 'Walls', value: '0', effect: 'emptied by her husks' },
    ]);
  });

  it('leaves out the rows of what the page has not disclosed, and keeps the rest in their places', () => {
    const t = sessionTally(inFocus(25, 0), { buildings: false, wax: false });
    expect(t.gained.map((r) => r.name)).toEqual(['Cells', 'Honey', 'Bees']);
    expect(t.built.map((r) => r.name)).toEqual(['Cell levels']);
    expect(t.lost).toEqual([{ name: 'Cells', value: '0', effect: null }]);
  });

  it('counts as the return report will: the cells taken, the honey made, the bees hatched and the levels built up', () => {
    const playing = inFocus(null, 30);
    const t = sessionTally(playing, ALL);
    const report = returnReport(acted(playing, { type: 'endFocus', at: 30 * MIN }));
    const line = (kind: string) => report.find((l) => l.kind === kind);
    const taken = Number(t.gained[0]!.value);
    expect(taken).toBeGreaterThan(0);
    // `Ground · 4 → 6 · +2 taken`, `Honey · +2 055 · made`, `Bees · +5 · …`, `Levels · +9 · cells built up`.
    expect(line('ground')).toMatchObject({ value: t.gained[0]!.effect!.replace('ground ', ''), detail: `+${taken} taken` });
    expect(line('honey')?.value).toBe(`+${t.gained[1]!.value}`);
    expect(line('bees')?.value).toBe(`+${t.gained[2]!.value}`);
    expect(line('levels')?.value).toBe(`+${t.built[0]!.value}`);
  });

  it('counts a breather from when it was taken, not from the session before it', () => {
    const ended = acted(inFocus(null, 30), { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    const breathing = acted(ended, { type: 'takeBreather', at: 30 * MIN });
    expect(sessionTally(breathing, ALL).gained.map((r) => r.value)).toEqual(['0', '0', '0']);
    const later = advanceTo(breathing, 32 * MIN);
    expect(later.session.mode).toBe('breather');
    expect(sessionTally(later, ALL).gained[1]!.value).not.toBe('0');
  });

  it('reads 0 in tending, where no session runs', () => {
    expect(sessionTally(seen(), ALL).gained.map((r) => r.value)).toEqual(['0', '0', '0']);
  });
});

describe('how far a session has run of its length (#370)', () => {
  it('runs from 0 to 1 over a planned session, and stays full in overrun', () => {
    expect(sessionRun(inFocus(25, 0))).toBe(0);
    expect(sessionRun(inFocus(25, 10))).toBeCloseTo(0.4, 5);
    const over = inFocus(25, 28);
    expect(over.session.mode).toBe('focus');
    expect(sessionRun(over)).toBe(1);
  });

  it('has no length to run in an untimed session, nor in tending', () => {
    expect(sessionRun(inFocus(null, 10))).toBeNull();
    expect(sessionRun(seen())).toBeNull();
  });

  it('runs over a breather’s length', () => {
    const ended = acted(inFocus(null, 30), { type: 'endFocus', at: 30 * MIN }, { type: 'dismiss', at: 30 * MIN });
    const breathing = acted(ended, { type: 'takeBreather', at: 30 * MIN });
    expect(sessionRun(breathing)).toBe(0);
    const half = advanceTo(breathing, 30 * MIN + (breathing.breather!.length / 2) * 1000);
    expect(sessionRun(half)).toBeCloseTo(0.5, 5);
  });
});
