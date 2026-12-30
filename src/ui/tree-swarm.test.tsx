// @vitest-environment happy-dom
/** The foot of the Tree and who leads on it (#577, #579): the next hive, following what is marked and who is chosen. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { CrossroadsPage } from './Crossroads';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HERO_ABILITIES, renownFrom, type GameState, type HeroId } from '../engine/engine';

const MIN = 60_000;
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

/** The Tree drawn for `state` and drawn again after each action it sends; `click` presses the button of that text or name in `at`. */
function opened(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const page = { root, state, click, heroes: [] as HeroId[] };
  const draw = () => render(<CrossroadsPage state={page.state} dispatch={(a) => ((page.state = acted(page.state, a)), draw())} now={() => page.state.clock ?? 0} onHero={(id) => page.heroes.push(id)} />, root);
  async function click(name: string, at: string) {
    const button = [...root.querySelectorAll<HTMLElement>(`${at} button, ${at} .tree-cell`)].find((b) => text(b) === name || b.getAttribute('aria-label') === name);
    if (!button) throw new Error(`no ${name}`);
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise((done) => setTimeout(done));
  }
  draw();
  return page;
}

/** Tending on Gamaliel, Lilith fallen in the session before. */
const onGamaliel = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, 10 * MIN), { type: 'endFocus', at: 10 * MIN }, { type: 'dismiss', at: 10 * MIN }, { type: 'swarm', at: 10 * MIN });
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the foot of the Tree (#579)', () => {
  it('follows the mark, and swarms where its sheet says', async () => {
    const page = opened(onGamaliel());
    const next = () => text(page.root.querySelector('.next-hive .shell b'));
    expect(next()).toBe('Acherontia');
    await page.click('The Oak choose the next hollow', '.crossroads-shell');
    await page.click('Galleria', '.tree');
    await page.click('Mark Galleria', '.tree-readout');
    expect(next()).toBe('Galleria');
    await page.click('Close', '.the-tree');
    await page.click('Swarm', '.foot-row');
    await page.click('Stay', '.swarm-sheet');
    expect(page.state.ladder.shell).toBe('gamaliel');
    await page.click('Swarm', '.foot-row');
    await page.click('Swarm to Galleria', '.swarm-sheet');
    expect(page.state.ladder.shell).toBe('lilith');
    // The one shell shown is the one the hive is on now (#648).
    expect(text(page.root.querySelector('.road-name'))).toBe('Galleria');
  });
});

describe('who leads, on the Tree (#577)', () => {
  /** On Gamaliel, played, led by the Warrior with Breach and Charge, the Architect won too. */
  const led = (): GameState => {
    const s = onGamaliel();
    const trees = { ...s.heroes.trees, warrior: { ...s.heroes.trees.warrior, abilities: HERO_ABILITIES.warrior } };
    return { ...s, hive: { ...s.hive, played: 60 }, hero: { id: 'warrior', slots: [{ ability: 'breach', form: 'plain' }, { ability: 'charge', form: 'plain' }], uses: {} }, heroes: { ...s.heroes, picked: ['warrior', 'architect'], trees } };
  };
  const chosen = (root: Element) => [...root.querySelectorAll('.hero-cells [aria-pressed="true"]')].map((b) => b.getAttribute('aria-label'));
  const next = (root: Element) => text(root.querySelector('.next-hive .led b'));
  const shown = (root: Element) => [text(root.querySelector('.hero-who')), text(root.querySelector('.hero-stand'))];
  const renown = (root: Element) => [text(root.querySelector('.next-hive .renown b')), root.querySelector('.renown-mark')?.getAttribute('data-hero')];

  it('says at its foot the renown the next hive would earn who leads it, and none it has had (#653)', async () => {
    const s = led();
    expect(renown(opened(s).root)).toEqual([`${renownFrom(s, 'warrior', 'samael')} renown`, 'warrior']);
    // The Warrior has banished it before, and a shell gives a Hero its renown once.
    const had = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell: 'samael' as const, vow: 0, credited: 0, hero: 'warrior' as const }] }, mark: 'samael' as const };
    expect(renown(opened(had).root)[0]).toBe('0 renown');
  });


  it('shows the Hero chosen, and pressing another plans it for the next hive, this one led as it was', async () => {
    const page = opened(led());
    expect(chosen(page.root)).toEqual(['Warrior']);
    expect(text(page.root.querySelector('.hero-who'))).toBe('Warrior');
    await page.click('Architect', '.hero-cells');
    expect(chosen(page.root)).toEqual(['Architect']);
    expect(shown(page.root)).toEqual(['Architect', undefined]);
    expect(page.root.querySelector('.hero-pair .portrait')).not.toBeNull();
    expect(next(page.root)).toBe('Architect');
    expect(page.state.hero?.id).toBe('warrior');
    // Back to the first, with the slots it had.
    await page.click('Warrior', '.hero-cells');
    expect(page.state.heroes.next).toMatchObject({ id: 'warrior', slots: [{ ability: 'breach' }, { ability: 'charge' }] });
  });

  it('shows one not met, choosing nothing, and opens the page of the one shown', async () => {
    const page = opened(led());
    await page.click('Matriarch, not met yet', '.hero-cells');
    expect(shown(page.root)).toEqual(['Matriarch', 'Not met yet: somewhere further up the Oak']);
    expect(chosen(page.root)).toEqual(['Warrior']);
    await page.click('Abilities', '.hero-chose');
    expect(page.heroes).toEqual(['matriarch']);
    expect(page.state.heroes.next).toBeNull();
  });

  it('says what each ability of the one shown does, and how long it takes to come back (#584)', async () => {
    const page = opened(led());
    const rows = () => [...page.root.querySelectorAll('.hero-abilities > li')].map((li) => [text(li.querySelector('b')), text(li.querySelector('.does')), text(li.querySelector('.back'))]);
    expect(rows().map((r) => r[0])).toEqual(['Breach', 'Charge']);
    expect(rows()[1]![1]).toBe('Soldiers crowding work in full for 10 minutes.');
    for (const [, , back] of rows()) expect(back).toMatch(/^back in \d+ min$/);
    await page.click('Matriarch, not met yet', '.hero-cells');
    expect(rows().map((r) => r[0])).toEqual(['High summer', 'Call to arms']);
  });

  it('chooses who leads this hive while it has played nothing', async () => {
    const s = led();
    const page = opened(acted(s, { type: 'swarm', at: s.clock! }));
    expect(text(page.root.querySelector('.hero-chosen .tree-head'))).toBe('Herofor this hive');
    await page.click('Architect', '.hero-cells');
    expect(page.state.hero?.id).toBe('architect');
    expect(shown(page.root)).toEqual(['Architect', undefined]);
  });

  it('plans the next hive’s in a session too, this one led as it was (#589)', async () => {
    const s = led();
    const page = opened(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: s.clock! }));
    await page.click('Architect', '.hero-cells');
    expect(shown(page.root)).toEqual(['Architect', undefined]);
    expect(chosen(page.root)).toEqual(['Architect']);
    expect(page.state.hero?.id).toBe('warrior');
    expect(page.state.session.mode).toBe('focus');
  });
});
