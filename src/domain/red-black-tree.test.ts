import { describe, expect, it } from 'vite-plus/test'
import { buildRedBlackLesson, redBlackLessons } from './red-black-lessons'
import {
  inspectRedBlackTree,
  redBlackKeySchema,
  runRedBlackOperation,
} from './red-black-tree'
import type { RedBlackNode, RedBlackOperation } from './red-black-tree'

function verifyTree(tree: RedBlackNode | null, expected: ReadonlySet<number>) {
  const inorder: number[] = []
  function visit(node: RedBlackNode | null, low: number, high: number): number {
    if (!node) return 1
    expect(node.key).toBeGreaterThan(low)
    expect(node.key).toBeLessThan(high)
    if (node.color === 'red') {
      expect(node.left?.color ?? 'black').toBe('black')
      expect(node.right?.color ?? 'black').toBe('black')
    }
    const leftBlack = visit(node.left, low, node.key)
    inorder.push(node.key)
    const rightBlack = visit(node.right, node.key, high)
    expect(leftBlack).toBe(rightBlack)
    return leftBlack + (node.color === 'black' ? 1 : 0)
  }
  expect(tree?.color ?? 'black').toBe('black')
  visit(tree, -Infinity, Infinity)
  expect(inorder).toEqual([...expected].sort((a, b) => a - b))
  expect(inspectRedBlackTree(tree).valid).toBe(true)
  expect(inspectRedBlackTree(tree).height).toBeLessThanOrEqual(
    2 * Math.log2(expected.size + 1),
  )
}

function apply(
  tree: RedBlackNode | null,
  kind: RedBlackOperation['kind'],
  key: number,
) {
  const before = JSON.stringify(tree)
  const steps = runRedBlackOperation(tree, {
    kind,
    key: redBlackKeySchema.parse(key),
  })
  expect(JSON.stringify(tree)).toBe(before)
  const rotations = steps.filter((step) => step.event === 'rotate')
  expect(rotations.length).toBeLessThanOrEqual(
    kind === 'insert' ? 2 : kind === 'delete' ? 3 : 0,
  )
  for (const [index, step] of steps.entries()) {
    expect(inspectRedBlackTree(step.tree).bstOrdered).toBe(true)
    const previous = steps[index - 1]
    if (step.event === 'rotate' && previous)
      expect(inspectRedBlackTree(step.tree).keys).toEqual(
        inspectRedBlackTree(previous.tree).keys,
      )
  }
  const last = steps.at(-1)
  if (!last) throw new Error('Operation must produce a teaching frame')
  return last.tree
}

describe('red-black tree operations', () => {
  it('preserves invariants and set contents through deterministic mixed operations', () => {
    // A local reproducible generator exercises both sides without ambient randomness.
    let seed = 14823
    function random(limit: number) {
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      return (seed >>> 0) % limit
    }
    for (let trial = 0; trial < 50; trial++) {
      let tree: RedBlackNode | null = null
      const expected = new Set<number>()
      for (let index = 0; index < 100; index++) {
        const key = random(20) - 10
        const choice = random(3)
        const kind =
          choice === 0 ? 'insert' : choice === 1 ? 'delete' : 'search'
        tree = apply(tree, kind, key)
        if (kind === 'insert') expected.add(key)
        if (kind === 'delete') expected.delete(key)
        verifyTree(tree, expected)
      }
      for (const key of expected) {
        tree = apply(tree, 'delete', key)
        expected.delete(key)
        verifyTree(tree, expected)
      }
      expect(tree).toBeNull()
    }
  })

  it('covers every repair and mirror in the visible case library', () => {
    const events = new Set<string>()
    for (const lesson of redBlackLessons) {
      const steps = buildRedBlackLesson(lesson)
      const expected = new Set(lesson.setup)
      for (const operation of lesson.operations) {
        if (operation.kind === 'insert') expected.add(operation.key)
        if (operation.kind === 'delete') expected.delete(operation.key)
      }
      for (const step of steps) {
        events.add(step.event)
        if (step.event === 'complete')
          verifyTree(step.tree, new Set(inspectRedBlackTree(step.tree).keys))
        if (step.extraBlackPath)
          expect(
            inspectRedBlackTree(step.tree).paths.some((path) =>
              path.id.startsWith(step.extraBlackPath ?? ''),
            ),
          ).toBe(true)
      }
      if (lesson.id === 'delete-cascade')
        expect(
          steps.filter(
            (step) =>
              step.operation === 'Delete 35' && step.event === 'propagate',
          ),
        ).toHaveLength(2)
      if (lesson.id === 'cascade')
        expect(
          steps.filter(
            (step) =>
              step.event.startsWith('insert-uncle-red') ||
              step.event.startsWith('insert-outer'),
          ).length,
        ).toBeGreaterThanOrEqual(2)
      verifyTree(steps.at(-1)?.tree ?? null, expected)
    }
    for (const side of ['left', 'right'])
      for (const name of [
        'insert-uncle-red',
        'insert-inner',
        'insert-outer',
        'delete-sibling-red',
        'delete-nephews-black',
        'delete-near-red',
        'delete-far-red',
      ])
        expect(events.has(`${name}-${side}`), `${name}-${side}`).toBe(true)
    for (const event of [
      'root-black',
      'insert-parent-black',
      'delete-red',
      'delete-absorb',
      'delete-root',
      'successor',
      'successor-walk',
      'found',
      'missing',
      'duplicate',
      'propagate',
    ])
      expect(events.has(event), event).toBe(true)
  })

  it('distinguishes temporary rule violations from finished repairs', () => {
    const frames = runRedBlackOperation(null, {
      kind: 'insert',
      key: redBlackKeySchema.parse(0),
    })
    const redRoot = frames.find((step) => step.event === 'insert-red')
    expect(redRoot).toBeDefined()
    expect(inspectRedBlackTree(redRoot?.tree ?? null).rootBlack).toBe(false)
    expect(inspectRedBlackTree(frames.at(-1)?.tree ?? null).valid).toBe(true)
    const deletion = redBlackLessons.find((lesson) => lesson.id === 'd4-left')
    if (!deletion) throw new Error('Missing guided deletion lesson')
    const deficit = buildRedBlackLesson(deletion).find(
      (step) => step.event === 'double-black',
    )
    expect(deficit?.extraBlackPath).toBeTruthy()
    expect(inspectRedBlackTree(deficit?.tree ?? null).equalBlackHeight).toBe(
      false,
    )
  })

  it('handles an empty tree, zero, negative keys, duplicate insertion, and missing deletion', () => {
    let tree: RedBlackNode | null = null
    expect(inspectRedBlackTree(null).paths).toEqual([
      { id: 'r', keys: [], blackCount: 1 },
    ])
    for (const key of [0, -999, 999]) tree = apply(tree, 'insert', key)
    const before = tree
    expect(apply(tree, 'insert', 0)).toEqual(before)
    expect(apply(tree, 'delete', 50)).toEqual(before)
    expect(apply(tree, 'search', 0)).toEqual(before)
    for (const key of [0, 999, -999]) tree = apply(tree, 'delete', key)
    expect(tree).toBeNull()
    expect(apply(tree, 'delete', 0)).toBeNull()
  })

  it('rejects keys outside the input contract and caps diagram size', () => {
    for (const key of [NaN, Infinity, -1000, 1000, 1.5, '10', null])
      expect(redBlackKeySchema.safeParse(key).success).toBe(false)
    let tree: RedBlackNode | null = null
    for (let key = 0; key < 24; key++) tree = apply(tree, 'insert', key)
    const frames = runRedBlackOperation(tree, {
      kind: 'insert',
      key: redBlackKeySchema.parse(24),
    })
    expect(frames.at(-1)?.event).toBe('limit')
    expect(frames.at(-1)?.tree).toEqual(tree)
    verifyTree(tree, new Set(Array.from({ length: 24 }, (_, index) => index)))
  })
})
