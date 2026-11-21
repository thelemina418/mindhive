import type { ReadonlySignal } from '@preact/signals';
import { fmt, type Num } from '../num/num';

export function App({ honey }: { honey: ReadonlySignal<Num> }) {
  return (
    <main class="hive">
      <p class="readout">Honey · {fmt(honey.value)}</p>
    </main>
  );
}
