/**
 * The strip's ledger (`App.tsx`): the honey with its rate, the bees with their
 * hatching and their mix, and the royal jelly once there is any. Fixed slots (The No-Shift Rule): each keeps its width as its number grows. They lead the strip, so the screens, disclosed after the first session, arrive at its end and move neither.
 */
import type { GameState } from '../engine/engine';
import type { Num } from '../engine/num';
import { BeeMark, HoneyMark } from './goodsArt';
import { ledgerLines } from './inspect';
import { Jelly } from './Jelly';
import { MixStrip } from './MixBar';

/** `honey` is the honey between the hive's steps, while it plays; the state's when not given. */
export function Ledgers({ state, honey }: { state: GameState; honey: Num | undefined }) {
  const ledger = ledgerLines(state, honey);
  return (
    <div class="ledgers">
      <p class="ledger" data-slot="honey">
        <span class="visually-hidden">Honey</span>
        <span class="sep"> · </span>
        <span class="value">
          <span class="figure">{ledger.honey}</span>
          <HoneyMark /> · <span class="rate">{ledger.rate}</span>
        </span>
      </p>
      <p class="ledger" data-slot="bees" data-long={ledger.long || undefined}>
        <span class="visually-hidden">Bees</span>
        <span class="sep"> · </span>
        <span class="value">
          <span class="figure">{ledger.bees}</span>
          <BeeMark />
          {/* The hatching rate, as the honey's rate beside its figure (#407); its place kept while none hatches. */}
          {ledger.hatching !== null && (
            <>
              {' · '}
              <span class="rate">{ledger.hatching}</span>
            </>
          )}
          {/* The mix of castes, under the count. */}
          <MixStrip state={state} />
        </span>
      </p>
      <Jelly state={state} />
    </div>
  );
}
