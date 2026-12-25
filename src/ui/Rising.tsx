/**
 * A number that rises is seen to rise (spec 09, The panel; #477): in tending,
 * where a number moves only by what the player does, one that has gone up is
 * written up into its place, once (`rising`, buildings.css). In a session
 * every number moves with the play, and none is marked. Under reduced motion
 * it changes at once.
 */
import { useRef } from 'preact/hooks';

export function Rising({ of, live, children }: { of: number; live: boolean; children: preact.ComponentChildren }) {
  const last = useRef({ of, rises: 0 });
  const was = last.current;
  if (of !== was.of) last.current = { of, rises: live && of > was.of ? was.rises + 1 : was.rises };
  const { rises } = last.current;
  // A new key draws the number afresh, so its one motion plays again.
  return (
    <b key={rises} class={rises > 0 ? 'rising' : undefined}>
      {children}
    </b>
  );
}
