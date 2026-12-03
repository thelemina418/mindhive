import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { advance, apply, goal, initialState, type GameState } from '../engine/engine';
import { breathing, focusing, hasClass, played, ui } from './session-bar.test-helper';

describe('the ledger', () => {
  const ledger = (s: GameState) => render(ui(s).only(hasClass('ledger')));

  it('reads Honey first, as name · number', () => expect(ledger({ ...initialState(), honey: D(377) })).toMatch(/Honey[^<]*<\/span>[^<]*<span class="number steady"[^>]*><span><span class="value">377/));

  it('shows the Goal in tending, as name · number like the other entries', () => {
    const h = ledger(initialState());
    expect(h).toContain(goal(initialState()));
    expect(h).toMatch(new RegExp(`Goal</span> · <span[^>]*>${goal(initialState())}<`));
  });

  it('lies beneath the bar, never in it', () => {
    const v = ui({ ...initialState(), honey: D(377) });
    expect(v.barHtml()).not.toContain('Honey');
    const html = v.html();
    expect(html.indexOf('session-bar')).toBeLessThan(html.indexOf('class="ledger'));
  });
});

describe('the one-screen layout', () => {
  it('docks the Inspector in the side column, showing the Heart with nothing selected', () => {
    const v = ui(initialState());
    const side = v.only(hasClass('side'));
    expect(render(side)).toMatch(/class="inspector"[^>]*>\s*<p>Heart · Honey /);
  });

  it('puts the tending panel beneath the Inspector', () => {
    const side = render(ui(initialState()).only(hasClass('side')));
    expect(side.indexOf('class="inspector"')).toBeLessThan(side.indexOf('class="panel tending-panel'));
  });

  it('puts the focus readouts in the side column in focus', () => {
    expect(render(ui(focusing()).only(hasClass('side')))).toContain('class="panel focus-panel"');
  });

  describe('says what breather a session banks only in the Begin focus sheet (spec 13)', () => {
    const side = (s: GameState) => render(ui(s).only(hasClass('side')));
    const untimedFor = (seconds: number) => advance(apply(played(), { type: 'beginFocus', habit: 'h1', minutes: null, at: 120_000 }), seconds, 'focus');

    it('so not in the Focus panel, timed or untimed', () => {
      expect(side(focusing())).not.toContain('Banks a breather');
      expect(side(untimedFor(236))).not.toContain('Banks a breather');
      expect(side(untimedFor(50 * 60))).not.toContain('Banks a breather');
    });

    it('and not in tending’s side column', () => {
      expect(side(played())).not.toContain('Banks a breather');
    });
  });

  it('puts the calm line in the side column in a breather', () => {
    expect(render(ui(breathing()).only(hasClass('side')))).toContain('Step away. The hive is working.');
  });

  it('lifts the 36rem cap on the map', () => {
    const map = cssRules().filter((r) => r.sel.trim() === '.hive-map');
    expect(map.map((r) => r.body).join(';')).not.toContain('36rem');
  });

  it('never scrolls the page from 768×600 up: the side column scrolls inside itself', () => {
    const css = cssRules();
    const desktop = css.filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
    expect(desktop.find((r) => r.sel === '.screen')?.body).toMatch(/height:\s*100dvh/);
    expect(desktop.find((r) => r.sel === '.screen')?.body).toMatch(/overflow:\s*hidden/);
    expect(desktop.find((r) => r.sel === '.side')?.body).toMatch(/overflow-y:\s*auto/);
  });

  it('lets the side column shrink with the screen, from 18rem to 32rem', () => {
    const desktop = cssRules().filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
    const hive = desktop.find((r) => r.sel === '.screen > .hive')?.body;
    expect(hive).toMatch(/--side-width:\s*clamp\(18rem,\s*40vw,\s*32rem\)/);
    expect(hive).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)\s*var\(--side-width\)/);
  });

  describe('the see-through side column (#91)', () => {
    const desktop = () => cssRules().filter((r) => r.media === '@media (min-width: 48rem) and (min-height: 37.5rem)');
    const all = (sel: string) =>
      cssRules()
        .filter((r) => r.sel.split(',').map((x) => x.trim()).includes(sel))
        .map((r) => r.body)
        .join(';');

    it('has no solid background of its own', () => {
      expect(all('.side')).not.toMatch(/background/);
    });

    it('lays the map across the full width, beneath the column', () => {
      const d = desktop();
      expect(d.find((r) => r.sel === '.map')?.body).toMatch(/grid-column:\s*1\s*\/\s*-1/);
      expect(d.find((r) => r.sel === '.side')?.body).toMatch(/grid-column:\s*2/);
      expect(d.find((r) => r.sel === '.side')?.body).toMatch(/z-index:\s*\d/);
    });

    it('frames the hive left of the column at fit, and lets it pan under the column', () => {
      const d = desktop();
      // The svg, and so the pan clamp, stops at the column; the hive draws on past it, under the column.
      expect(d.find((r) => r.sel === '.map')?.body).toMatch(/padding-right:\s*calc\(var\(--side-width\)\s*\+\s*1\.5rem\)/);
      expect(d.find((r) => r.sel === '.map')?.body).toMatch(/overflow:\s*hidden/);
      expect(d.find((r) => r.sel === '.map .hive-map')?.body).toMatch(/overflow:\s*visible/);
    });

    it('lets presses between the panels through to the map', () => {
      const d = desktop();
      expect(d.find((r) => r.sel === '.side')?.body).toMatch(/pointer-events:\s*none/);
      expect(d.find((r) => r.sel === '.side > *')?.body).toMatch(/pointer-events:\s*auto/);
    });

    it('gives each panel a plain ground backing behind its text only: no blur, glow or gradient', () => {
      // The boxes the map shows through: the column, each panel's box, its padding and the table's empty cells.
      for (const box of ['.side > *', '.side > .panel', '.panel', '.side .panel', '.zodiac-tab', '.zodiac', '.queen', '.zodiac td']) {
        expect(all(box), box).not.toMatch(/background/);
      }
      // The text and controls carry the backing: the Inspector, the panel's lines and cards, the table's cells and the Queen row's items.
      for (const text of ['.side .inspector', '.side .panel > :not(.zodiac-tab)', '.side .zodiac th', '.side .zodiac td:not(:empty)', '.side .queen li']) {
        expect(all(text), text).toMatch(/background:\s*var\(--ground\)/);
        expect(all(text), text).not.toMatch(/blur|shadow|gradient|glow/);
      }
    });
  });

  it('keeps the sign buttons still whatever the Inspector holds: the Inspector has a fixed height and scrolls inside itself', () => {
    const body = cssRules()
      .filter((r) => r.sel === '.inspector' && !r.media)
      .map((r) => r.body)
      .join(';');
    expect(body).toMatch(/(^|[;\s])height:\s*6\.5rem/);
    expect(body).not.toMatch(/min-height/);
    expect(body).toMatch(/overflow-y:\s*auto/);
    expect(body).toMatch(/flex:\s*none/);
  });
});
