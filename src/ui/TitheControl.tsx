import { TITHES, type Tithe } from '../engine/engine';

/**
 * The tithe control (spec 12, #99), `Light · Even · Heavy`, beside the
 * ledger's Conquest bar: the share of its qi each glyph bordering the target
 * diverts. The current tithe is pressed. In focus, a breather or with a
 * report owed it is drawn disabled and sends nothing, as the engine would
 * refuse it.
 */
export function TitheControl({ tithe, disabled, onTithe }: { tithe: Tithe; disabled: boolean; onTithe: (tithe: Tithe) => void }) {
  return (
    <span class="tithe" role="group" aria-label="Tithe">
      {TITHES.map((t) => (
        <button type="button" aria-pressed={t === tithe} aria-disabled={disabled ? true : undefined} onClick={() => !disabled && t !== tithe && onTithe(t)}>
          {t}
        </button>
      ))}
    </span>
  );
}
