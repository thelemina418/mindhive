import type { VNode } from 'preact';

/**
 * Test helper: the first button labelled `label` in a component's own output,
 * found by walking the VNode tree (no DOM needed).
 */
export function findButton(tree: VNode | null, label: string): VNode<{ onClick: () => void }> | undefined {
  if (!tree) return undefined;
  const props = tree.props as { children?: unknown };
  if (tree.type === 'button' && props.children === label) return tree as VNode<{ onClick: () => void }>;
  for (const k of ([] as unknown[]).concat(props.children ?? [])) {
    if (k && typeof k === 'object' && 'props' in k) {
      const hit = findButton(k as VNode, label);
      if (hit) return hit;
    }
  }
  return undefined;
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
