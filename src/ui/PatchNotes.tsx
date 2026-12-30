/** The patch notes (#697): what each release brought (`patchNotes.ts`), newest first, on a sheet opened from the Settings' version. */
import type { Signal } from '@preact/signals';
import { Modal } from './Modal';
import { RELEASES } from './patchNotes';

/** A line's text, its `**` words strong. */
const says = (text: string) => text.split('**').map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));

export function PatchNotes({ open }: { open: Signal<boolean> }) {
  if (!open.value) return null;
  const close = () => (open.value = false);
  return (
    <Modal class="report-modal" card="report settings patch-notes" label="Patch notes" kind="patch-notes" onDismiss={close} opensOn=".settings-close">
      <h2>Patch notes</h2>
      {RELEASES.map(({ version, name, when, opening, parts }) => (
        <article key={version}>
          <h3>
            <span>{`${version} · ${name}`}</span>
            <span class="when">{when}</span>
          </h3>
          {opening.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {parts.map(({ title, points }) => (
            <section key={title}>
              <h4>{title}</h4>
              {points.length === 1 ? (
                <p>{says(points[0]!)}</p>
              ) : (
                <ul>
                  {points.map((p) => (
                    <li key={p}>{says(p)}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>
      ))}
      <div class="settings-foot">
        <button type="button" class="settings-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}
