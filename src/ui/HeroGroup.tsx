/**
 * This hive, at the head of the tending panel (spec 09, Heroes; #537, #555,
 * #579), from the first shell banished: the Hero who leads it set against the
 * shell it attempts, each in a cell of its side's colour with the cells it
 * holds, and between them one bar shared as the ground is. The Hero's opens
 * the Heroes' page (`HeroSheet.tsx`). Under them, on a row of their own, the
 * Hero's slots, cells that share their edges, each ability by
 * its icon. It has no heading. A slot not had yet
 * is on the page alone. A cell that pressing sets off is filled with honey;
 * one ready that is aimed and waits for a cell has a line of honey inside its
 * edge. An aimed one goes to the cell selected on the map, so a click on the
 * map alone never spends it. Acting, it is filled with ink and counts down. Cooling
 * down it is soft, and fills from its foot as the focus brings it. Beside
 * the cells, in room always kept, stand the name, how it
 * stands and what it does, of the one pointed at or focused, else what the
 * Hero always gives. A touch reads a cell first and sets it off at the second. While
 * a session runs the same cells are read, not pressed. Pointing at one
 * rings the cells it acts on.
 */
import { useRef, useState } from 'preact/hooks';
import { cooldownOf, fallen, heroesWon, isAimed, itemsOwed, leadsOther, permits, picksHero, secondsAhead, showsHeroes, shellOf, slotReadouts, slotsOf, type Action, type GameState, type HeroAbilityId, type HeroId, type Intent, type SlotReadout } from '../engine/engine';
import { inSession } from './MarkRow';
import { AbilityMark, Face } from './abilityArt';
import { CellEmblem } from './CellEmblem';
import { lookOf } from './sigils';
import { useRows } from './PanelRows';
import { sender } from './send';
import { abilityLine, ABILITY_NAMES, asksFor, HERO_NAMES, PASSIVE_LINES, slotWords, waitWords } from './heroWords';
import { timer, wholeMinutes } from './format';

export interface HeroGroupProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The cell selected on the map, or null: where one that is aimed goes. */
  cell: string | null;
  /** Opens the Heroes' page. */
  onHero?: ((hero: HeroId) => void) | undefined;
}

/** What the words beside the cells are of: a Hero ability, a slot with none, or what the Hero always gives. */
type Read = HeroAbilityId | 'empty' | null;

export function HeroGroup({ state: s, dispatch, now, cell, onHero }: HeroGroupProps) {
  const [read, setRead] = useState<Read>(null);
  if (!showsHeroes(s)) return null;
  const { hero } = s;
  if (hero === null)
    return (
      <section class="group hero" aria-label="This hive">
        <Versus state={s}>
          <button type="button" class="hero-pick" aria-haspopup="dialog" disabled={inSession(s) || !picksHero(s)} onClick={() => onHero?.(heroesWon(s).find((id) => !leadsOther(s, id)) ?? heroesWon(s)[0] ?? 'warrior')}>
            {heroesWon(s).length === 0 ? 'Pick an item' : 'Choose a Hero'}
          </button>
        </Versus>
      </section>
    );
  const slots = slotReadouts(s);
  const slot = slots.find((t) => t.ability === read);
  const places = slotsOf(s.heroes.trees[hero.id]);
  const reads = (of: Read) => ({ onPointerEnter: (e: PointerEvent) => e.pointerType !== 'touch' && setRead(of), onFocus: () => setRead(of) });
  const [name, stands, does] =
    slot !== undefined
      ? [ABILITY_NAMES[slot.ability], standsAs(s, slot, cell).words, `${abilityLine(slot.ability, slot.form)}.`]
      : read === 'empty'
        ? ['Empty slot', 'fill it', 'Holds one Hero ability more, in this hive too.']
        : ['Always', '', `${PASSIVE_LINES[hero.id]}.`];
  return (
    <section class="group hero" aria-label="This hive">
      <Versus state={s}>
        <button type="button" class="hero-name" aria-haspopup="dialog" aria-label={HERO_NAMES[hero.id]} data-unseen={itemsOwed(s) > 0 || undefined} onClick={() => onHero?.(hero.id)}>
          <CellEmblem mark={{ side: 'hive', hero: hero.id }} />
        </button>
        <b>{HERO_NAMES[hero.id]}</b>
      </Versus>
      <div class="hero-strip" onPointerLeave={(e) => e.pointerType !== 'touch' && setRead(null)} onFocusOut={() => setRead(null)}>
        <div class="hero-slots">
          {slots.map((t) => (
            <Slot key={t.ability} state={s} slot={t} cell={cell} send={sender(s, dispatch, now)} read={read === t.ability} reads={reads(t.ability)} />
          ))}
          {Array.from({ length: places - slots.length }, (_, i) => (
            <button key={i} type="button" class="hex-cell hero-slot" data-state="empty" aria-haspopup="dialog" aria-label="Empty slot, fill it" onClick={() => onHero?.(hero.id)} {...reads('empty')}>
              <Face />
            </button>
          ))}
        </div>
        <p class="hero-reads">
          <b>{name}</b> <span class="hero-stands">{stands}</span>
          <span class="hero-does">{does}</span>
        </p>
      </div>
    </section>
  );
}

/** The hive and the shell, one against the other: `children`, who leads the hive, at the left, the shell at the right, the cells each holds under its name and the ground shared between them on one bar. */
function Versus({ state: s, children }: { state: GameState; children: preact.ComponentChildren }) {
  const shell = shellOf(s);
  const look = lookOf(shell);
  const cells = Object.values(s.map.cells);
  const held = cells.filter((c) => c.side === 'hive').length;
  const left = cells.length - held;
  return (
    <div class="versus" style={{ '--shell': look.hue }}>
      {children}
      <span class="holds">{held === 1 ? '1 cell' : `${held} cells`}</span>
      <CellEmblem mark={{ side: 'shell', sigil: look.sigil }} />
      <b class="against">{shell.name}</b>
      <span class="holds against">{fallen(s) ? 'banished' : `${left} left`}</span>
      <span class="ground" aria-hidden="true">
        <i style={{ width: `${((held / cells.length) * 100).toFixed(2)}%` }} />
      </span>
    </div>
  );
}

/** How a slot stands, in a few words, and whether it may be set off now. */
function standsAs(s: GameState, { ability, acts, wait, ready, more }: SlotReadout, cell: string | null): { readonly words: string; readonly may: boolean; readonly intent: Intent } {
  const aimed = isAimed(ability);
  const intent: Intent = { type: 'setOff', ability, cell: aimed ? cell : null };
  const may = permits(s, intent) === true;
  const words = acts > 0 && !(more && may) ? `acts ${timer(secondsAhead(s, acts))}` : !ready && !more ? waitWords(wait) : inSession(s) ? 'ready' : may ? (aimed ? 'set off here' : 'set off') : asksFor(s, ability, cell);
  return { words, may, intent };
}

/** One Hero ability's cell: its icon, and what is left of it while it acts or cools down. */
function Slot({ state: s, slot, cell, send, read, reads }: { state: GameState; slot: SlotReadout; cell: string | null; send: (intent: Intent) => void; read: boolean; reads: { onPointerEnter: (e: PointerEvent) => void; onFocus: () => void } }) {
  const ring = useRows();
  const touched = useRef(false);
  const { ability, form, acts, wait, ready } = slot;
  const { may, intent } = standsAs(s, slot, cell);
  const ahead = (seconds: number) => secondsAhead(s, seconds);
  const left = acts > 0 ? timer(ahead(acts)) : ready ? null : `${Math.max(1, wholeMinutes(wait))}m`;
  const inner = (
    <Face id={`rise-${ability}`} rise={acts > 0 || ready ? null : Math.max(0, 1 - wait / cooldownOf(ability, form))}>
      <g transform={left === null ? 'scale(.92)' : 'translate(0 -9) scale(.72)'}>
        <AbilityMark ability={ability} />
      </g>
      {left !== null && (
        <text class="left" y="34">
          {left}
        </text>
      )}
    </Face>
  );
  const says = `${ABILITY_NAMES[ability]} · ${slotWords(slot, ahead)}`;
  const look = { class: 'hex-cell hero-slot', 'data-ability': ability, 'data-state': acts > 0 ? 'acting' : ready ? 'ready' : 'waiting', ...ring(`ability:${ability}`), ...reads };
  if (inSession(s))
    return (
      <span role="group" aria-label={says} {...look}>
        {inner}
      </span>
    );
  return (
    // Read by the mouse, the keyboard and a first touch even while it can't be set off, so it is never `disabled`.
    <button
      type="button"
      aria-label={`${may ? `Set off ${ABILITY_NAMES[ability]}${isAimed(ability) ? ' here' : ''}` : says} · ${abilityLine(ability, form)}`}
      aria-disabled={!may}
      onPointerDown={(e) => (touched.current = e.pointerType === 'touch' && !read)}
      onClick={() => {
        if (touched.current) touched.current = false;
        else if (may) send(intent);
      }}
      {...look}
    >
      {inner}
    </button>
  );
}
