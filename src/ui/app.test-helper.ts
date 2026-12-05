/** The App's props for a test: `state` with nothing picked, dragged, inspected or begun, and `extra` over them. */
import { signal } from '@preact/signals';
import type { GameState } from '../engine/engine';
import type { AppProps } from './appProps';

export const appProps = (state: GameState, extra: Partial<AppProps> = {}): AppProps => ({
  state: signal(state),
  dispatch: () => {},
  now: () => 0,
  picked: signal(null),
  drag: signal(null),
  inspected: signal(null),
  begin: signal(null),
  ...extra,
});
