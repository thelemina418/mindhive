/** The prototype's legend (this page only): each channel drawn by the same code as the map, so its legibility can be judged. */
import type { ComponentChildren } from 'preact';
import type { BuildingKind } from '../../src/engine/engine';
import { R } from '../../src/ui/geometry';
import { BeeMark, Detail, Ground, type Look } from './art';
import type { Direction } from './directions';
import type { Caste, Tier } from './marks';

const base: Look = { side: 'hive', depth: 0, yield: 1, heart: null, fallen: false, contest: null, building: null, site: null };

function Cell({ dir, look, label }: { dir: Direction; look: Partial<Look>; label: string }) {
  const l = { ...base, ...look };
  return (
    <figure>
      <svg viewBox={`${-R * 1.05} ${-R * 1.05} ${R * 2.1} ${R * 2.1}`} class={`map dir-${dir.id}`}>
        <Ground dir={dir} look={l} />
        <Detail dir={dir} look={l} />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function Row({ name, children }: { name: string; children: ComponentChildren }) {
  return (
    <div class="lg-row">
      <span class="lg-name">{name}</span>
      <div class="lg-items">{children}</div>
    </div>
  );
}

const KINDS: readonly BuildingKind[] = ['comb', 'fort', 'spur', 'nectary'];
const CASTES: readonly Caste[] = ['worker', 'soldier', 'nurse'];
const TIERS: readonly Tier[] = [1, 10, 100];

export function Legend({ dir }: { dir: Direction }) {
  return (
    <aside class="legend">
      <Row name="Side · held ground">
        <Cell dir={dir} look={{}} label="hive" />
        <Cell dir={dir} look={{ side: 'shell', depth: 0 }} label="Lilith, shallow" />
        <Cell dir={dir} look={{ side: 'shell', depth: 1 }} label="deep" />
      </Row>
      <Row name="Deposit · yield">
        <Cell dir={dir} look={{ yield: 4 }} label="×4" />
        <Cell dir={dir} look={{ yield: 8 }} label="×8" />
        <Cell dir={dir} look={{ side: 'shell', depth: 0.4, yield: 8 }} label="×8, hers" />
      </Row>
      <Row name="Contest · hold vs strike">
        <Cell dir={dir} look={{ side: 'shell', depth: 0.1, contest: { share: 0.85, count: 1, faces: [3] } }} label="holds" />
        <Cell dir={dir} look={{ side: 'shell', depth: 0.1, contest: { share: 0.35, count: 3, faces: [3, 4] } }} label="falling" />
        <Cell dir={dir} look={{ contest: { share: 0.7, count: 2, faces: [0] } }} label="hive, pushed" />
      </Row>
      <Row name="Building · site">
        {KINDS.map((k) => (
          <Cell key={k} dir={dir} look={{ building: k }} label={k} />
        ))}
        <Cell dir={dir} look={{ site: 'comb' }} label="site" />
        <Cell dir={dir} look={{ side: 'shell', depth: 0.2, site: 'fort' }} label="site, hers" />
      </Row>
      <Row name="Bees · 1 · 10 · 100">
        {CASTES.map((c) => (
          <figure key={c}>
            <svg viewBox={`${-R * 1.05} ${-R * 1.05} ${R * 2.1} ${R * 2.1}`} class={`map dir-${dir.id}`}>
              <Ground dir={dir} look={base} />
              {TIERS.map((t, i) => (
                <BeeMark key={t} caste={c} tier={t} x={-5.2 + i * 4.8} y={0} />
              ))}
            </svg>
            <figcaption>{c}</figcaption>
          </figure>
        ))}
        <Cell dir={dir} look={{ side: 'shell', depth: 1, heart: 'shell' }} label="her heart" />
        <Cell dir={dir} look={{ side: 'hive', heart: 'shell', fallen: true }} label="fallen" />
      </Row>
    </aside>
  );
}
