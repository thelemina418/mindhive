/** PROTOTYPE entry (spec 15, ticket #129). Throwaway; never merged. */
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { DayViewPrototype, VARIANTS, type Variant } from './DayViewPrototype';
import '../fonts.css';
import '../style.css';
import '../views.css';
import './dayview-prototype.css';

const fromUrl = (): Variant => (new URLSearchParams(location.search).get('variant') === 'b' ? 'b' : 'a');

function Switcher({ current, go }: { current: Variant; go: (v: Variant) => void }) {
  const i = VARIANTS.findIndex((v) => v.key === current);
  const step = (d: number) => go(VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length]!.key);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });
  return (
    <div class="pdv-switcher" role="toolbar" aria-label="Prototype variant">
      <button type="button" aria-label="Previous variant" onClick={() => step(-1)}>←</button>
      <span>{`(${current}) ${VARIANTS[i]!.name}`}</span>
      <button type="button" aria-label="Next variant" onClick={() => step(1)}>→</button>
    </div>
  );
}

function Root() {
  const [variant, setVariant] = useState<Variant>(fromUrl);
  const go = (v: Variant) => {
    const url = new URL(location.href);
    url.searchParams.set('variant', v);
    history.replaceState(null, '', url);
    setVariant(v);
  };
  return (
    <>
      <DayViewPrototype variant={variant} />
      <Switcher current={variant} go={go} />
    </>
  );
}

render(<Root />, document.getElementById('app')!);
