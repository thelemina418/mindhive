// @vitest-environment happy-dom
/** The profile (spec 10, The profile card; #690): what the card says, and the sheet that changes it, drawn through the App. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type Signal } from '@preact/signals';
import { apply, GROUNDS, HERO_IDS, NO_PROFILE, SKINS, STORIES, type Action, type GameState, type HistoryEntry, type NamedShellId } from '../engine/engine';
import { saved } from '../engine/saved.test-helper';
import { App, type View } from './App';
import { cardSays, cardWords, WEEKS } from './cardSays';
import { drawCard, picturesOf } from './drawCard';
import { localDayKey } from './host';
import { groundOf } from './youGrounds';

const WEEK = 7 * 24 * 3_600_000;
const NOW = Date.UTC(2026, 11, 30, 12);

const session = (weeksAgo: number, planet: string, hours: number): HistoryEntry =>
  ({ kind: 'session', at: NOW - weeksAgo * WEEK, start: NOW - weeksAgo * WEEK - hours * 3_600_000, habit: null, planet, credited: hours * 3600 }) as HistoryEntry;

/** A game with `history` behind it and `shells` freed. */
function played(history: HistoryEntry[], ...shells: NamedShellId[]): GameState {
  const s = saved(50);
  const credited = history.reduce((sum, e) => sum + (e.kind === 'session' ? e.credited : 0), 0);
  return { ...s, openingSeen: true, told: STORIES, heroes: { ...s.heroes, picked: HERO_IDS }, clock: NOW, credited, history, ladder: { ...s.ladder, defeats: shells.map((shell) => ({ shell, vow: 0, credited: 0 })) } };
}

describe('what the card says (#690)', () => {
  const s = played([session(20, 'Moon', 1), session(3, 'Mercury', 2), session(0, 'Moon', 1)], 'propylaia', 'lilith');

  it('says the hours, the hollows freed, the sessions and since when, a game run again on one hollow counted once', () => {
    const again = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, s.ladder.defeats[1]!] } };
    const says = cardSays(again, localDayKey);
    expect(cardWords(says)).toBe('Little one, keeper of the hive since August 2026: 4 hours of focus, 2 of 12 hollows freed, 3 sessions');
    expect(says.hollows.map((h) => h.freed)).toEqual([true, true, ...Array(10).fill(false)]);
  });

  it('shares the time out among the planets, and the weeks against the fullest', () => {
    const says = cardSays(s, localDayKey);
    expect(says.planets).toEqual([{ planet: 'Mercury', share: 0.5 }, { planet: 'Moon', share: 0.5 }]);
    expect(says.weeks).toHaveLength(WEEKS);
    expect([says.weeks!.at(-21), says.weeks!.at(-4), says.weeks!.at(-1), says.weeks!.at(-2)]).toEqual([0.5, 1, 0.5, 0]);
  });

  it('keeps every count of time back where the player keeps it back', () => {
    const says = cardSays({ ...s, profile: { ...NO_PROFILE, name: ' Mira ', hours: false } }, localDayKey);
    expect(cardWords(says)).toBe('Mira, keeper of the hive since August 2026: 2 of 12 hollows freed');
    expect(says.weeks).toBeNull();
  });

  it('never names a habit', () => {
    const habited = saved(50);
    expect(habited.habits.length).toBeGreaterThan(0);
    const said = JSON.stringify(cardSays(habited, localDayKey));
    for (const { name } of habited.habits) expect(said).not.toContain(name);
  });
});

describe('what is behind the snake', () => {
  const light = (hex: string) => [1, 3, 5].reduce((sum, i, n) => sum + (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * [0.2126, 0.7152, 0.0722][n]!, 0);
  const apart = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

  it('is a shape of its own for each, in two tones that stand off the snake’s skin', () => {
    const skins = { ink: '#1b1916', white: '#efe6d0', gold: '#e8a316' } as const;
    expect(new Set(GROUNDS.map((ground) => groundOf({ ground, skin: 'ink' }).shape)).size).toBe(GROUNDS.length);
    for (const ground of GROUNDS)
      for (const skin of SKINS) {
        const { flat, tone } = groundOf({ ground, skin });
        // The gold snake has an ink line round it as well.
        for (const colour of [flat, tone]) expect(apart(colour, skins[skin]), `${skin} on ${ground}`).toBeGreaterThan(skin === 'gold' ? 1.9 : 3);
      }
  });
});

describe('the card’s picture', () => {
  it('draws nothing it has not gathered, whatever is behind the snake and however far up the Oak it is', () => {
    vi.stubGlobal('Path2D', class { lineTo() {} closePath() {} });
    for (const ground of GROUNDS)
      for (const climbed of [0, 3, 12]) {
        const profile = { ...NO_PROFILE, ground };
        const gathered = new Map(picturesOf(profile, climbed).map((href) => [href, { href } as unknown as HTMLImageElement]));
        const drawn: unknown[] = [];
        const context = new Proxy({} as Record<string, unknown>, {
          get: (own, name: string) => own[name] ?? (name === 'drawImage' ? (image: unknown) => drawn.push(image) : name === 'measureText' ? () => ({ width: 10 }) : () => {}),
        });
        const canvas = { width: 1200, height: 630, getContext: () => context } as unknown as HTMLCanvasElement;
        drawCard(canvas, profile, cardSays(played([session(0, 'Moon', 1)], 'propylaia'), localDayKey), climbed, gathered);
        expect(drawn, ground).not.toContain(undefined);
        expect(new Set(drawn).size, `${ground}, ${climbed} up`).toBe(gathered.size);
      }
    vi.unstubAllGlobals();
  });
});

describe('the profile’s sheet (#690)', () => {
  async function opened(start: GameState) {
    const state: Signal<GameState> = signal(start);
    const dispatch = (a: Action) => void (state.value = apply(state.value, a));
    const root = document.createElement('div');
    document.body.append(root);
    const settle = () => new Promise((done) => setTimeout(done, 0));
    render(<App state={state} dispatch={dispatch} now={() => state.value.clock ?? 0} view={signal<View>('hive')} selected={signal(null)} saves={{ exportText: () => '', importText: () => true }} />, root);
    const click = async (el: Element | null | undefined) => {
      if (!el) throw new Error('no such control');
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await settle();
    };
    const sheet = () => document.querySelector('[role="dialog"][aria-label="Profile"]');
    const look = (name: string) => [...sheet()!.querySelectorAll('.look')].find((b) => b.getAttribute('aria-label') === name);
    await settle();
    await click(root.querySelector('.top [aria-label="Profile"]'));
    return { state, click, sheet, look, settle };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('puts on a look that is had, and says which hollow gives another', async () => {
    const app = await opened(played([session(0, 'Moon', 1)], 'propylaia'));
    await app.click(app.look('A bee'));
    expect(app.state.value.profile.wears).toBe('bee');
    expect(app.look('A bee')!.getAttribute('aria-pressed')).toBe('true');
    const moon = app.look('A moon · free Galleria')!;
    expect(moon.getAttribute('aria-disabled')).toBe('true');
    await app.click(moon);
    expect(app.state.value.profile.wears).toBe('bee');
  });

  it('names no hollow not met yet, and shows no ground of one', async () => {
    const app = await opened(played([session(0, 'Moon', 1)]));
    const names = [...app.sheet()!.querySelectorAll('.look')].map((b) => b.getAttribute('aria-label')!);
    expect(names).toContain('Gold · further up the Oak');
    expect(names.filter((n) => n === 'A hollow’s ground · further up the Oak').length).toBeGreaterThan(4);
    for (const name of ['Mellivora', 'Philanthus', 'Aethina']) expect(names.join()).not.toContain(name);
    expect(app.sheet()!.innerHTML).not.toContain(groundOf({ ground: 'ghagsheblah', skin: 'ink' }).shape);
  });

  it('takes a name and the hours’ switch, and the card reads them', async () => {
    const app = await opened(played([session(0, 'Moon', 2)]));
    const input = app.sheet()!.querySelector('input')!;
    input.value = 'Mira';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await app.click([...app.sheet()!.querySelectorAll('.choice button')].find((b) => b.textContent === 'off'));
    expect(app.state.value.profile).toMatchObject({ name: 'Mira', hours: false });
    expect(app.sheet()!.querySelector('.profile-card')!.getAttribute('aria-label')).toBe('Mira, keeper of the hive since December 2026: 0 of 12 hollows freed');
  });
});
