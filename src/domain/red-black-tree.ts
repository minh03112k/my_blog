import { z } from 'zod'

/** Integer keys kept short enough to read in the diagram. */
export const redBlackKeySchema = z
  .number()
  .int()
  .min(-999)
  .max(999)
  .brand<'RedBlackKey'>()
/** A key parsed at the input boundary. */
export type RedBlackKey = z.infer<typeof redBlackKeySchema>
/** Immutable tree snapshot; null represents a black NIL leaf. */
export type RedBlackNode = {
  readonly key: RedBlackKey
  readonly color: 'red' | 'black'
  readonly left: RedBlackNode | null
  readonly right: RedBlackNode | null
}
/** The example uses set semantics: duplicate keys are not inserted. */
export type RedBlackOperation = {
  readonly kind: 'insert' | 'delete' | 'search'
  readonly key: RedBlackKey
}
/** A reversible teaching frame, including temporary violations during repair. */
export type RedBlackStep = {
  readonly tree: RedBlackNode | null
  readonly title: string
  readonly explanation: string
  readonly event: string
  readonly operation: string
  readonly focus: readonly number[]
  readonly extraBlackPath: string | null
}
/** Counts include the root and the terminating black NIL. */
export type RedBlackPath = {
  readonly id: string
  readonly keys: readonly number[]
  readonly blackCount: number
}
/** Inspection always reflects the displayed frame, including temporary violations. */
export type RedBlackInspection = {
  readonly keys: readonly number[]
  readonly height: number
  readonly paths: readonly RedBlackPath[]
  readonly rootBlack: boolean
  readonly noRedRed: boolean
  readonly equalBlackHeight: boolean
  readonly bstOrdered: boolean
  readonly valid: boolean
}

/** Inspect every root-to-NIL path, color invariant, and BST ordering. */
export function inspectRedBlackTree(
  tree: RedBlackNode | null,
): RedBlackInspection {
  const keys: number[] = []
  const paths: RedBlackPath[] = []
  let height = 0
  let noRedRed = true
  let bstOrdered = true
  function visit(
    node: RedBlackNode | null,
    path: string,
    ancestors: readonly number[],
    blackCount: number,
    low: number,
    high: number,
  ) {
    if (!node) {
      paths.push({ id: path, keys: ancestors, blackCount: blackCount + 1 })
      height = Math.max(height, ancestors.length)
      return
    }
    if (node.key <= low || node.key >= high) bstOrdered = false
    if (
      node.color === 'red' &&
      (node.left?.color === 'red' || node.right?.color === 'red')
    )
      noRedRed = false
    const nextCount = blackCount + (node.color === 'black' ? 1 : 0)
    const nextAncestors = [...ancestors, node.key]
    visit(node.left, `${path}L`, nextAncestors, nextCount, low, node.key)
    keys.push(node.key)
    visit(node.right, `${path}R`, nextAncestors, nextCount, node.key, high)
  }
  visit(tree, 'r', [], 0, -Infinity, Infinity)
  const rootBlack = !tree || tree.color === 'black'
  const equalBlackHeight =
    new Set(paths.map((path) => path.blackCount)).size === 1
  return {
    keys,
    height,
    paths,
    rootBlack,
    noRedRed,
    equalBlackHeight,
    bstOrdered,
    valid: rootBlack && noRedRed && equalBlackHeight && bstOrdered,
  }
}

// Mutation belongs to a fresh builder per operation. The shared NIL stays black;
// its parent tracks the position that needs repair after deletion.
class MutableNode {
  left: MutableNode = this
  right: MutableNode = this
  parent: MutableNode = this
  readonly key: RedBlackKey | null
  color: 'red' | 'black'
  constructor(key: RedBlackKey | null, color: 'red' | 'black' = 'black') {
    this.key = key
    this.color = color
  }
}

class RedBlackBuilder {
  readonly nil = new MutableNode(null)
  root = this.nil
  readonly steps: RedBlackStep[] = []
  readonly operation: string

  constructor(tree: RedBlackNode | null, operation: RedBlackOperation) {
    this.operation = `${operation.kind === 'insert' ? 'Insert' : operation.kind === 'delete' ? 'Delete' : 'Search'} ${operation.key}`
    const restore = (
      snapshot: RedBlackNode | null,
      parent: MutableNode,
    ): MutableNode => {
      if (!snapshot) return this.nil
      const node = new MutableNode(snapshot.key, snapshot.color)
      node.parent = parent
      node.left = restore(snapshot.left, node)
      node.right = restore(snapshot.right, node)
      return node
    }
    this.root = restore(tree, this.nil)
    this.record(
      'start',
      this.operation,
      'Start with a valid red-black tree. Follow the comparisons, then the repair steps.',
    )
  }

  snapshot(node: MutableNode = this.root): RedBlackNode | null {
    if (node.key === null) return null
    return {
      key: node.key,
      color: node.color,
      left: this.snapshot(node.left),
      right: this.snapshot(node.right),
    }
  }

  pathOf(node: MutableNode): string {
    if (node === this.root) return 'r'
    return `${this.pathOf(node.parent)}${node === node.parent.left ? 'L' : 'R'}`
  }

  record(
    event: string,
    title: string,
    explanation: string,
    focus: readonly MutableNode[] = [],
    extraBlack: MutableNode | null = null,
  ) {
    this.steps.push({
      tree: this.snapshot(),
      event,
      title,
      explanation,
      operation: this.operation,
      focus: focus.flatMap((node) => (node.key === null ? [] : [node.key])),
      extraBlackPath: extraBlack ? this.pathOf(extraBlack) : null,
    })
  }

  rotate(pivot: MutableNode, direction: 'left' | 'right') {
    const child = direction === 'left' ? pivot.right : pivot.left
    if (child === this.nil)
      throw new Error('Red-black rotation requires a real child')
    if (direction === 'left') {
      pivot.right = child.left
      if (child.left !== this.nil) child.left.parent = pivot
    } else {
      pivot.left = child.right
      if (child.right !== this.nil) child.right.parent = pivot
    }
    child.parent = pivot.parent
    if (pivot.parent === this.nil) this.root = child
    else if (pivot === pivot.parent.left) pivot.parent.left = child
    else pivot.parent.right = child
    if (direction === 'left') child.left = pivot
    else child.right = pivot
    pivot.parent = child
  }

  find(key: RedBlackKey): MutableNode {
    let current = this.root
    while (current.key !== null) {
      this.record(
        'compare',
        `Compare with ${current.key}`,
        key === current.key
          ? `${key} matches this node.`
          : `${key} is ${key < current.key ? 'smaller' : 'larger'} than ${current.key}; follow the ${key < current.key ? 'left' : 'right'} child.`,
        [current],
      )
      if (key === current.key) return current
      current = key < current.key ? current.left : current.right
    }
    return this.nil
  }

  insert(key: RedBlackKey) {
    let parent = this.nil
    let current = this.root
    while (current.key !== null) {
      parent = current
      if (key === current.key) {
        this.record(
          'duplicate',
          'Duplicate key',
          `${key} already exists. This example stores each key once, so the tree is unchanged.`,
          [current],
        )
        return
      }
      this.record(
        'compare',
        `Compare with ${current.key}`,
        `${key} is ${key < current.key ? 'smaller' : 'larger'} than ${current.key}; go ${key < current.key ? 'left' : 'right'}.`,
        [current],
      )
      current = key < current.key ? current.left : current.right
    }
    if (inspectRedBlackTree(this.snapshot()).keys.length >= 24) {
      this.record(
        'limit',
        'Diagram is full',
        'This teaching diagram holds 24 keys. Delete a key or start an empty tree before inserting more.',
      )
      return
    }
    let node = new MutableNode(key, 'red')
    const inserted = node
    node.left = this.nil
    node.right = this.nil
    node.parent = parent
    if (parent.key === null) this.root = node
    else if (key < parent.key) parent.left = node
    else parent.right = node
    this.record(
      'insert-red',
      `Insert ${key} as red`,
      'A red node adds no black nodes to existing paths. Only a red root or a red parent can need repair.',
      [node],
    )
    if (parent !== this.nil && parent.color === 'black')
      this.record(
        'insert-parent-black',
        'The parent is black',
        'There is no red-red edge, and all black counts are unchanged. No repair is needed.',
        [node, parent],
      )
    while (node.parent.color === 'red') {
      const isLeft = node.parent === node.parent.parent.left
      const side = isLeft ? 'left' : 'right'
      const uncle = isLeft ? node.parent.parent.right : node.parent.parent.left
      if (uncle.color === 'red') {
        const grandparent = node.parent.parent
        this.record(
          `insert-uncle-red-${side}`,
          'I1 · Red uncle: recolor',
          'Parent and uncle are red. Paint both black and the grandparent red, then check again from the grandparent.',
          [node, node.parent, uncle, grandparent],
        )
        node.parent.color = 'black'
        uncle.color = 'black'
        grandparent.color = 'red'
        node = grandparent
        this.record(
          'recolor',
          'Move the check upward',
          'Paths through this subtree keep the same black count. A red-red edge may now exist higher up.',
          [node, node.left, node.right],
        )
      } else {
        const inner = isLeft
          ? node === node.parent.right
          : node === node.parent.left
        if (inner) {
          const pivot = node.parent
          this.record(
            `insert-inner-${side}`,
            'I2 · Inner child: straighten',
            `The uncle is black (NIL counts as black). This is a ${isLeft ? 'left-right' : 'right-left'} triangle. Rotate ${isLeft ? 'left' : 'right'} at ${pivot.key} to make an outer line.`,
            [node, pivot, pivot.parent],
          )
          node = pivot
          this.rotate(node, isLeft ? 'left' : 'right')
          this.record(
            'rotate',
            'Triangle becomes a line',
            'The same keys remain in BST order. Now apply the outer-child case.',
            [node, node.parent, node.parent.parent],
          )
        }
        const grandparent = node.parent.parent
        this.record(
          `insert-outer-${side}`,
          'I3 · Outer child: rotate and recolor',
          `Paint the parent black and grandparent red, then rotate ${isLeft ? 'right' : 'left'} at ${grandparent.key}. The parent becomes this subtree’s root.`,
          [node, node.parent, grandparent],
        )
        node.parent.color = 'black'
        grandparent.color = 'red'
        this.rotate(grandparent, isLeft ? 'right' : 'left')
        this.record(
          'rotate',
          'Red-red edge repaired',
          'Rotation preserves inorder order; recoloring restores equal black counts.',
          [node, node.parent, grandparent],
        )
      }
    }
    if (this.root.color === 'red') {
      this.root.color = 'black'
      this.record(
        'root-black',
        'Paint the root black',
        'Every root-to-NIL path gains one black node equally. The root rule is restored.',
        [this.root],
      )
    }
    this.record(
      'complete',
      'Insertion complete',
      'All five red-black rules and BST ordering hold.',
      [inserted],
    )
  }

  transplant(old: MutableNode, replacement: MutableNode) {
    if (old.parent === this.nil) this.root = replacement
    else if (old === old.parent.left) old.parent.left = replacement
    else old.parent.right = replacement
    replacement.parent = old.parent
  }

  delete(key: RedBlackKey) {
    const target = this.find(key)
    if (target === this.nil) {
      this.record(
        'missing',
        'Key not found',
        `Reached NIL. ${key} is not in the tree; nothing changes.`,
      )
      return
    }
    let removed = target
    let removedColor = removed.color
    let replacement: MutableNode
    if (target.left === this.nil) {
      replacement = target.right
      this.transplant(target, target.right)
    } else if (target.right === this.nil) {
      replacement = target.left
      this.transplant(target, target.left)
    } else {
      removed = target.right
      this.record(
        'successor',
        'Find the inorder successor',
        'This node has two children. Find the smallest key in its right subtree; it can replace the target without breaking BST order.',
        [target, removed],
      )
      while (removed.left !== this.nil) {
        removed = removed.left
        this.record(
          'successor-walk',
          `Follow left to ${removed.key}`,
          'Keep going left to find the minimum key in the right subtree.',
          [removed, target],
        )
      }
      removedColor = removed.color
      replacement = removed.right
      if (removed.parent === target) replacement.parent = removed
      else {
        this.transplant(removed, removed.right)
        removed.right = target.right
        removed.right.parent = removed
      }
      this.transplant(target, removed)
      removed.left = target.left
      removed.left.parent = removed
      removed.color = target.color
    }
    this.record(
      'remove',
      `Remove ${key}`,
      target.left !== this.nil && target.right !== this.nil
        ? `The successor takes ${key}’s position and color. Repair depends on its original color (${removedColor}), the color removed from its old position.`
        : `Splice the node out and connect its ${replacement === this.nil ? 'NIL' : 'only'} child to its parent. The removed color was ${removedColor}.`,
      [replacement],
      removedColor === 'black' ? replacement : null,
    )
    if (removedColor === 'red')
      this.record(
        'delete-red',
        'A red node was removed',
        'No path lost a black node, so no balancing is needed.',
      )
    else this.repairDeletion(replacement)
    this.record(
      'complete',
      'Deletion complete',
      this.root === this.nil
        ? 'The tree is empty. Its single NIL root is black, and every rule holds.'
        : 'The extra black is gone. All five rules and BST ordering hold.',
    )
  }

  repairDeletion(start: MutableNode) {
    let node = start
    while (node !== this.root && node.color === 'black') {
      const isLeft = node === node.parent.left
      const side = isLeft ? 'left' : 'right'
      let sibling = isLeft ? node.parent.right : node.parent.left
      this.record(
        'double-black',
        'Track the missing black',
        'This position is one black short. The gold ring marks an “extra black” bookkeeping token, not a third stored color. Near and far nephews are relative to this position.',
        [node, node.parent, sibling],
        node,
      )
      if (sibling.color === 'red') {
        this.record(
          `delete-sibling-red-${side}`,
          'D1 · Red sibling',
          `Paint the sibling black and parent red; rotate ${isLeft ? 'left' : 'right'} at the parent. This gives the deficient position a black sibling.`,
          [node.parent, sibling],
          node,
        )
        sibling.color = 'black'
        node.parent.color = 'red'
        this.rotate(node.parent, isLeft ? 'left' : 'right')
        sibling = isLeft ? node.parent.right : node.parent.left
        this.record(
          'rotate',
          'Now the sibling is black',
          'The deficit remains at the same position. Continue with D2, D3, or D4.',
          [node.parent, sibling],
          node,
        )
      }
      if (sibling.left.color === 'black' && sibling.right.color === 'black') {
        this.record(
          `delete-nephews-black-${side}`,
          'D2 · Both nephews black',
          'Paint the sibling red. Both child paths now lack one black, so move the extra black to the parent. A red parent absorbs it; a black parent may propagate it.',
          [node.parent, sibling],
          node,
        )
        if (sibling !== this.nil) sibling.color = 'red'
        node = node.parent
        this.record(
          'propagate',
          'Move the extra black upward',
          'Continue at the parent, or finish if it is red or has reached the root.',
          [node],
          node,
        )
      } else {
        const far = isLeft ? sibling.right : sibling.left
        if (far.color === 'black') {
          const near = isLeft ? sibling.left : sibling.right
          this.record(
            `delete-near-red-${side}`,
            'D3 · Near nephew red, far nephew black',
            `Paint the near nephew black and sibling red, then rotate ${isLeft ? 'right' : 'left'} at the sibling. This creates a red far nephew.`,
            [sibling, near],
            node,
          )
          near.color = 'black'
          sibling.color = 'red'
          this.rotate(sibling, isLeft ? 'right' : 'left')
          sibling = isLeft ? node.parent.right : node.parent.left
          this.record(
            'rotate',
            'Ready for the far-nephew case',
            'The new sibling is black and its far child is red. Apply D4.',
            [sibling, node.parent],
            node,
          )
        }
        const farNephew = isLeft ? sibling.right : sibling.left
        const parent = node.parent
        this.record(
          `delete-far-red-${side}`,
          'D4 · Far nephew red',
          `Give the sibling the parent’s color, paint the parent and far nephew black, and rotate ${isLeft ? 'left' : 'right'} at the parent. This restores the missing black and ends repair.`,
          [parent, sibling, farNephew],
          node,
        )
        sibling.color = parent.color
        parent.color = 'black'
        farNephew.color = 'black'
        this.rotate(parent, isLeft ? 'left' : 'right')
        this.record(
          'rotate',
          'Black counts restored',
          'The rotation and recoloring discharge the extra black. All affected paths now agree.',
          [parent, sibling, farNephew],
        )
        return
      }
    }
    if (node.color === 'red') {
      node.color = 'black'
      this.record(
        'delete-absorb',
        'A red node absorbs the extra black',
        'Paint this red node black. It supplies exactly the missing black on these paths.',
        [node],
      )
    } else
      this.record(
        'delete-root',
        'Discard the extra black at the root',
        'An extra black at the root affects every path equally, so it can be discarded.',
        [node],
      )
  }
}

/** Replay a conventional bottom-up operation without mutating the supplied tree. */
export function runRedBlackOperation(
  tree: RedBlackNode | null,
  operation: RedBlackOperation,
): readonly RedBlackStep[] {
  const builder = new RedBlackBuilder(tree, operation)
  switch (operation.kind) {
    case 'insert':
      builder.insert(operation.key)
      break
    case 'delete':
      builder.delete(operation.key)
      break
    case 'search': {
      const found = builder.find(operation.key)
      builder.record(
        found.key === null ? 'missing' : 'found',
        found.key === null ? 'Key not found' : 'Key found',
        found.key === null
          ? 'Reached NIL: this key is absent. Search changes no links or colors.'
          : 'Search follows BST comparisons. Colors guide balancing, not search direction.',
        [found],
      )
      break
    }
  }
  return builder.steps
}
