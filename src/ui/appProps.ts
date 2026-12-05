import type { ReadonlySignal, Signal } from '@preact/signals';
import type { Action, Concept, GameState, Hex, LocalDay, PathName } from '../engine/engine';
import type { BeginDraft } from './BeginFocusDialog';
import type { Pointer } from './HeldGlyph';
import type { Inspected } from './Inspector';
import type { Picked } from './hold';
import type { SaveControlsProps } from './SaveControls';
import type { Viewport } from './viewport';
import type { Readout } from './highlight';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, used only to stamp the actions the player sends. */
  now: () => number;
  /** What the player has picked up to place: UI state, never saved. */
  picked: Signal<Picked | null>;
  /** What the player is dragging, from press to release: UI state, never saved. */
  drag: Signal<Picked | null>;
  /** The cell, element level, sign, Queen item, path or planet shown in the Inspector, set by any click on one: UI state, never saved. */
  inspected: Signal<Inspected | null>;
  /** The Begin focus dialog's choices while it is open, else null: UI state, never saved. */
  begin: Signal<BeginDraft | null>;
  /**
   * The view on screen: the hive, or the Almanac or Grimoire once disclosed.
   * UI state, never saved. Optional so a hive-only render needs no view.
   */
  view?: Signal<View>;
  /** The Grimoire entry opened: UI state, never saved. Optional, like `view`. */
  entry?: Signal<Concept | null>;
  /** Whether the swarm confirmation is open: UI state, never saved. Optional, like `view`. */
  swarming?: Signal<boolean>;
  /** Whether the player asks for reduced motion: the qi then holds still. UI state, never saved. Optional, like `view`. */
  still?: ReadonlySignal<boolean>;
  /** The map's pan and zoom: UI state, never saved. Optional, like `view`; without it the map is fitted and fixed. */
  viewport?: Signal<Viewport>;
  /** Export and import of the save, shown in the Almanac. */
  saves?: SaveControlsProps;
  /** The local day of a wall-clock time, for the Almanac. Defaults to the browser's calendar day. */
  localDay?: LocalDay;
  /** Where a mouse or pen pointer is, which a held glyph follows: UI state, never saved. Optional, like `view`; touch never sets it, and a touch clears it. */
  pointer?: Signal<Pointer | null>;
  /** The cell a mouse or pen pointer is over, which a held glyph previews, cleared as the pointer leaves it: UI state, never saved. Optional, like `view`. */
  hovered?: Signal<Hex | null>;
  /** The path whose letter in the paths strip a mouse or pen is over, highlighting it (spec 13): UI state, never saved. Optional, like `view`. */
  hoveredPath?: Signal<PathName | null>;
  /** The Dignity or element readout a mouse or pen is over, highlighting what it acts on (spec 18): UI state, never saved. Optional, like `view`. */
  hoveredReadout?: Signal<Readout | null>;
  /**
   * The element level, sign or Queen item hovered or focused, previewed in the Inspector
   * only while nothing is clicked (spec 15): UI state, never saved. Optional, like
   * `view`; without it a hover previews nothing.
   */
  glance?: Signal<Inspected | null>;
  /**
   * The held glyph's per-cell preview (#204), bumped each frame while it is
   * still routing: given, the map routes a frame's budget of cells at a time;
   * without it (tests), every cell at once. UI state, never saved.
   */
  gainsTick?: Signal<number>;
}

/** The views the screen can show. */
export type View = 'hive' | 'almanac' | 'grimoire';

export type { Picked };
