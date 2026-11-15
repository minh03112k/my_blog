import { redBlackKeySchema, runRedBlackOperation } from './red-black-tree'
import type { RedBlackNode, RedBlackStep } from './red-black-tree'

/** Each example is constructed by real insertions, never hand-colored fixtures. */
export type RedBlackLesson = {
  readonly id: string
  readonly title: string
  readonly group: 'Overview' | 'Insertion' | 'Deletion' | 'Edge cases'
  readonly summary: string
  readonly setup: readonly number[]
  readonly operations: readonly {
    readonly kind: 'insert' | 'delete' | 'search'
    readonly key: number
  }[]
}

/** Covers the conventional bottom-up insertion and deletion cases and mirrors. */
export const redBlackLessons: readonly RedBlackLesson[] = [
  {
    id: 'explore',
    title: 'Start here: inspect and repair',
    group: 'Overview',
    summary:
      'Inspect a complete tree, find a key, insert two new keys, and delete a node with two children. Choose another guided example to explore every repair and its mirror.',
    setup: [20, 10, 30, 5, 15, 25, 35],
    operations: [
      { kind: 'search', key: 25 },
      { kind: 'insert', key: 1 },
      { kind: 'insert', key: 2 },
      { kind: 'delete', key: 20 },
    ],
  },
  {
    id: 'tour',
    title: 'Full lifecycle: grow, find, and delete',
    group: 'Overview',
    summary:
      'Build a tree from scratch, repair it, search, and remove every key. Then use the case library to explore every repair and its mirror.',
    setup: [],
    operations: [
      { kind: 'insert', key: 41 },
      { kind: 'insert', key: 38 },
      { kind: 'insert', key: 31 },
      { kind: 'insert', key: 12 },
      { kind: 'insert', key: 19 },
      { kind: 'insert', key: 8 },
      { kind: 'search', key: 19 },
      { kind: 'search', key: 99 },
      { kind: 'delete', key: 8 },
      { kind: 'delete', key: 12 },
      { kind: 'delete', key: 19 },
      { kind: 'delete', key: 31 },
      { kind: 'delete', key: 38 },
      { kind: 'delete', key: 41 },
    ],
  },
  {
    id: 'parent-black',
    title: 'Black parent: no repair',
    group: 'Insertion',
    summary: 'Adding a red child below a black parent preserves all rules.',
    setup: [20],
    operations: [{ kind: 'insert', key: 10 }],
  },
  {
    id: 'uncle-left',
    title: 'I1: red uncle (parent on left)',
    group: 'Insertion',
    summary: 'Recolor the parent, uncle, and grandparent; check upward.',
    setup: [20, 10, 30],
    operations: [{ kind: 'insert', key: 5 }],
  },
  {
    id: 'uncle-right',
    title: 'I1: red uncle (parent on right)',
    group: 'Insertion',
    summary: 'The same recoloring rule with left and right exchanged.',
    setup: [20, 10, 30],
    operations: [{ kind: 'insert', key: 35 }],
  },
  {
    id: 'll',
    title: 'I3: left-left line',
    group: 'Insertion',
    summary:
      'A black uncle and an outer child need one right rotation plus recoloring.',
    setup: [30, 20],
    operations: [{ kind: 'insert', key: 10 }],
  },
  {
    id: 'rr',
    title: 'I3: right-right line',
    group: 'Insertion',
    summary: 'The mirror uses one left rotation plus recoloring.',
    setup: [10, 20],
    operations: [{ kind: 'insert', key: 30 }],
  },
  {
    id: 'lr',
    title: 'I2 → I3: left-right triangle',
    group: 'Insertion',
    summary:
      'Straighten the triangle with a left rotation, then repair the line with a right rotation.',
    setup: [30, 10],
    operations: [{ kind: 'insert', key: 20 }],
  },
  {
    id: 'rl',
    title: 'I2 → I3: right-left triangle',
    group: 'Insertion',
    summary: 'The mirror first rotates right, then left.',
    setup: [10, 30],
    operations: [{ kind: 'insert', key: 20 }],
  },
  {
    id: 'cascade',
    title: 'Recoloring can travel upward',
    group: 'Insertion',
    summary: 'A red uncle near the bottom triggers another repair higher up.',
    setup: [11, 2, 14, 1, 7, 15, 5, 8],
    operations: [{ kind: 'insert', key: 4 }],
  },
  {
    id: 'red-leaf',
    title: 'Remove a red leaf',
    group: 'Deletion',
    summary: 'Removing a red leaf leaves every black count unchanged.',
    setup: [20, 10, 30],
    operations: [{ kind: 'delete', key: 10 }],
  },
  {
    id: 'one-child',
    title: 'Black node with one red child',
    group: 'Deletion',
    summary: 'The red replacement becomes black to absorb the missing black.',
    setup: [20, 10],
    operations: [{ kind: 'delete', key: 20 }],
  },
  {
    id: 'successor',
    title: 'Two children: successor replacement',
    group: 'Deletion',
    summary:
      'Find the minimum in the right subtree. Repair uses the color removed at the successor’s old position.',
    setup: [20, 10, 30, 5, 15, 25, 35, 27],
    operations: [{ kind: 'delete', key: 20 }],
  },
  {
    id: 'successor-direct',
    title: 'Successor is the immediate right child',
    group: 'Deletion',
    summary:
      'The immediate right child can also be the successor. Its right child replaces its old position.',
    setup: [20, 10, 30],
    operations: [{ kind: 'delete', key: 20 }],
  },
  {
    id: 'delete-cascade',
    title: 'Double black travels multiple levels',
    group: 'Deletion',
    summary:
      'Delete 5 and 10 first, then delete 35. The last deletion moves the extra black upward twice before reaching the root.',
    setup: [5, 15, 10, 45, 50, 40, 20, 25, 35, 30],
    operations: [
      { kind: 'delete', key: 5 },
      { kind: 'delete', key: 10 },
      { kind: 'delete', key: 35 },
    ],
  },
  {
    id: 'd1-left',
    title: 'D1: red sibling (deficit on left)',
    group: 'Deletion',
    summary:
      'Rotate a red sibling into a black-sibling situation before continuing.',
    setup: [20, 10, 40, 30, 50, 60],
    operations: [{ kind: 'delete', key: 10 }],
  },
  {
    id: 'd1-right',
    title: 'D1: red sibling (deficit on right)',
    group: 'Deletion',
    summary: 'The mirror rotates right at the parent.',
    setup: [50, 70, 30, 40, 20, 10],
    operations: [{ kind: 'delete', key: 70 }],
  },
  {
    id: 'd2-left',
    title: 'D2: black nephews (deficit on left)',
    group: 'Deletion',
    summary:
      'Remove the red leaf first, then see the extra black move up to the root.',
    setup: [20, 10, 30, 5],
    operations: [
      { kind: 'delete', key: 5 },
      { kind: 'delete', key: 10 },
    ],
  },
  {
    id: 'd2-right',
    title: 'D2: black nephews (deficit on right)',
    group: 'Deletion',
    summary:
      'The mirror also recolors the sibling and moves the extra black upward.',
    setup: [20, 30, 10, 35],
    operations: [
      { kind: 'delete', key: 35 },
      { kind: 'delete', key: 30 },
    ],
  },
  {
    id: 'd3-left',
    title: 'D3 → D4: near red (deficit on left)',
    group: 'Deletion',
    summary:
      'Rotate at the sibling so a red near nephew becomes a red far nephew.',
    setup: [20, 10, 40, 30],
    operations: [{ kind: 'delete', key: 10 }],
  },
  {
    id: 'd3-right',
    title: 'D3 → D4: near red (deficit on right)',
    group: 'Deletion',
    summary: 'The mirrored near-nephew conversion rotates left at the sibling.',
    setup: [40, 20, 50, 30],
    operations: [{ kind: 'delete', key: 50 }],
  },
  {
    id: 'd4-left',
    title: 'D4: far red (deficit on left)',
    group: 'Deletion',
    summary: 'A final rotation and recoloring restore the missing black.',
    setup: [20, 10, 30, 40],
    operations: [{ kind: 'delete', key: 10 }],
  },
  {
    id: 'd4-right',
    title: 'D4: far red (deficit on right)',
    group: 'Deletion',
    summary: 'The mirrored final repair rotates right at the parent.',
    setup: [30, 20, 40, 10],
    operations: [{ kind: 'delete', key: 40 }],
  },
  {
    id: 'root',
    title: 'Empty tree, first insert, last delete',
    group: 'Edge cases',
    summary:
      'An empty tree has one black NIL. The first key becomes black; deleting it returns to NIL.',
    setup: [],
    operations: [
      { kind: 'insert', key: 0 },
      { kind: 'delete', key: 0 },
      { kind: 'search', key: 0 },
      { kind: 'delete', key: 0 },
    ],
  },
  {
    id: 'duplicates',
    title: 'Duplicates and missing keys',
    group: 'Edge cases',
    summary:
      'Keys are unique here. Duplicates, failed searches, and missing deletions leave the tree unchanged.',
    setup: [20, 10, 30],
    operations: [
      { kind: 'insert', key: 20 },
      { kind: 'search', key: 25 },
      { kind: 'delete', key: 25 },
    ],
  },
  {
    id: 'sorted',
    title: 'Sorted input stays balanced',
    group: 'Overview',
    summary:
      'Insert 1 through 10 in order. A plain BST becomes a chain; this tree repairs itself as it grows.',
    setup: [],
    operations: Array.from({ length: 10 }, (_, index) => ({
      kind: 'insert',
      key: index + 1,
    })),
  },
]

/** Build the initial tree and concatenate independent, reversible operation frames. */
export function buildRedBlackLesson(
  lesson: RedBlackLesson,
): readonly RedBlackStep[] {
  let tree: RedBlackNode | null = null
  for (const key of lesson.setup) {
    const frames = runRedBlackOperation(tree, {
      kind: 'insert',
      key: redBlackKeySchema.parse(key),
    })
    tree = frames.at(-1)?.tree ?? null
  }
  const steps: RedBlackStep[] = [
    {
      tree,
      title: lesson.title,
      explanation: lesson.summary,
      event: 'ready',
      operation: 'Ready',
      focus: [],
      extraBlackPath: null,
    },
  ]
  for (const operation of lesson.operations) {
    const frames = runRedBlackOperation(tree, {
      kind: operation.kind,
      key: redBlackKeySchema.parse(operation.key),
    })
    steps.push(...frames)
    tree = frames.at(-1)?.tree ?? null
  }
  return steps
}
