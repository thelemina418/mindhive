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
