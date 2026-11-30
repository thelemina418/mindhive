import type { VNode } from 'preact';

/**
 * Test helper: the first button named `label` (its aria-label, else its text) in a component's output,
 * found by walking the VNode tree (no DOM needed), rendering child function
 * components along the way as `findAll` does.
 */
export function findButton(tree: VNode | null, label: string): VNode<{ onClick: () => void }> | undefined {
  return findAll(tree, (n) => n.type === 'button' && (n.props['aria-label'] ?? n.props.children) === label)[0] as VNode<{ onClick: () => void }> | undefined;
}

type Props = Record<string, unknown> & { children?: unknown };

/**
 * Test helper: every element in `tree` that `match` accepts, rendering child
 * function components along the way (they must use no hooks).
 */
export function findAll(tree: unknown, match: (node: VNode<Props>) => boolean): VNode<Props>[] {
  if (Array.isArray(tree)) return tree.flatMap((t) => findAll(t, match));
  if (!tree || typeof tree !== 'object' || !('props' in tree)) return [];
  const node = tree as VNode<Props>;
  if (typeof node.type === 'function') return findAll((node.type as (p: Props) => unknown)(node.props), match);
  return [...(match(node) ? [node] : []), ...findAll(node.props.children, match)];
}

/** Test helper: the text in `tree`, as a browser would show it, rendering child function components along the way. */
export function textContent(tree: unknown): string {
  if (Array.isArray(tree)) return tree.map(textContent).join('');
  if (typeof tree === 'string' || typeof tree === 'number') return String(tree);
  if (!tree || typeof tree !== 'object' || !('props' in tree)) return '';
  const node = tree as VNode<Props>;
  if (typeof node.type === 'function') return textContent((node.type as (p: Props) => unknown)(node.props));
  return textContent(node.props.children);
}
