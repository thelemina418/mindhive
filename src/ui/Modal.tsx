/**
 * A modal over the whole screen: a dimming scrim and one card on it, a real
 * dialog. Focus moves into the card as it opens, Tab stays in it, and focus
 * goes back where it was once it closes. Esc or a click on the scrim
 * dismisses it, when it may be dismissed. The return and honesty reports
 * (`ReturnReport.tsx`; #324) and the Begin focus sheet (`BeginFocusDialog.tsx`;
 * #387) are both this.
 */
import { useEffect, useRef } from 'preact/hooks';

/** What may take focus inside the card. */
const FOCUSABLE = 'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps focus inside `card` while the modal is open: Tab past its last
 * control comes back to its first, Shift+Tab past its first to its last.
 */
function trapTab(e: KeyboardEvent, card: HTMLElement) {
  const inside = [...card.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = inside[0];
  const last = inside[inside.length - 1];
  if (!first || !last) {
    e.preventDefault();
    return;
  }
  const at = document.activeElement;
  if (e.shiftKey && (at === first || !card.contains(at))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (at === last || !card.contains(at))) {
    e.preventDefault();
    first.focus();
  }
}

export interface ModalProps {
  /** The scrim's class, and the card's. */
  class: string;
  card: string;
  /** The dialog's name. */
  label: string;
  /** What the card holds: focus moves into the card each time this changes. */
  kind: string;
  /** Closes it on Esc or a click on the scrim; null when neither may (the honesty report). */
  onDismiss: (() => void) | null;
  /** The control focus opens on, a selector in the card; else, or when it matches none, the card's first control. */
  opensOn?: string;
  /** A key pressed in the card. */
  onKeyDown?: (e: KeyboardEvent) => void;
  /** Data attributes for the scrim. */
  data?: Record<`data-${string}`, string>;
  children: preact.ComponentChildren;
}

/** The scrim and the card on it: a modal dialog that holds focus while open and gives it back when closed. */
export function Modal({ class: cls, card: cardClass, label, kind, onDismiss, opensOn, onKeyDown, data, children }: ModalProps) {
  const card = useRef<HTMLElement>(null);
  // Where focus was when the modal opened, given back when it closes.
  useEffect(() => {
    const was = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (was?.isConnected) return was.focus();
      // What had it is gone, as `End` is once its report is read (#641): to the screen's own part, so Tab goes on from there and not from the top.
      const main = document.querySelector<HTMLElement>('main');
      if (main === null || document.activeElement !== document.body) return;
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    };
  }, []);
  // Focus the control it opens on, or the card's first, as each kind opens: a card taller than the screen still opens at its top.
  useEffect(() => {
    const el = card.current;
    ((opensOn ? el?.querySelector<HTMLElement>(opensOn) : null) ?? el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)?.focus({ preventScroll: true });
  }, [kind]);
  // Keys go through the document while the modal is open, wherever focus is: Esc dismisses (when it may) and goes no further, Tab stays in the card.
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dismiss.current?.();
      } else if (e.key === 'Tab' && card.current) trapTab(e, card.current);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
  return (
    <div
      class={cls}
      {...data}
      // A press on the scrim keeps focus in the card.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss?.();
      }}
    >
      <section ref={card} class={cardClass} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={onKeyDown}>
        {children}
      </section>
    </div>
  );
}
