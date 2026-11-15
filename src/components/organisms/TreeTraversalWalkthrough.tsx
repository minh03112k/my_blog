import { useEffect, useState } from 'react'
import './BSTInsertionWalkthrough.css'
import './TreeTraversalWalkthrough.css'

const nodes = [
  { val: 5, x: 230, y: 35, parent: undefined },
  { val: 3, x: 115, y: 115, parent: 5 },
  { val: 2, x: 55, y: 195, parent: 3 },
  { val: 8, x: 340, y: 115, parent: 5 },
  { val: 7, x: 275, y: 195, parent: 8 },
  { val: 10, x: 415, y: 195, parent: 8 },
  { val: 9, x: 360, y: 275, parent: 10 },
  { val: 12, x: 475, y: 275, parent: 10 },
] as const
type TraversalNode = (typeof nodes)[number]
type TraversalOrder = 'preorder' | 'inorder' | 'postorder'
type TraversalEvent = {
  readonly node: TraversalNode
  readonly phase: 'enter' | 'append'
}

function buildTraversalEvents(
  order: TraversalOrder,
): readonly TraversalEvent[] {
  const events: TraversalEvent[] = []
  function traverse(node: TraversalNode) {
    events.push({ node, phase: order === 'preorder' ? 'append' : 'enter' })
    const left = nodes.find(
      (candidate) => candidate.parent === node.val && candidate.val < node.val,
    )
    const right = nodes.find(
      (candidate) => candidate.parent === node.val && candidate.val > node.val,
    )
    if (left) traverse(left)
    if (order === 'inorder') events.push({ node, phase: 'append' })
    if (right) traverse(right)
    if (order === 'postorder') events.push({ node, phase: 'append' })
  }
  traverse(nodes[0])
  return events
}

const traversals = {
  inorder: {
    title: 'Inorder',
    start: 'Start at the root, but visit the left subtree before appending.',
    summary: 'Inorder is left subtree, current, right subtree.',
    events: buildTraversalEvents('inorder'),
  },
  preorder: {
    title: 'Preorder',
    start: 'Start at the root and append each node before its children.',
    summary: 'Preorder is current, left subtree, right subtree.',
    events: buildTraversalEvents('preorder'),
  },
  postorder: {
    title: 'Postorder',
    start: 'Start at the root, but wait to append until children are done.',
    summary: 'Postorder is left subtree, right subtree, current.',
    events: buildTraversalEvents('postorder'),
  },
}

/** Replays recursive traversal, distinguishing entering a node from appending its value. */
export function TreeTraversalWalkthrough({
  order,
}: {
  readonly order: TraversalOrder
}) {
  const traversal = traversals[order]
  const lastStep = traversal.events.length + 1
  const [playback, setPlayback] = useState({ step: 0, playing: false })
  const [speed, setSpeed] = useState(1)
  const { step, playing } = playback
  const visited = traversal.events
    .slice(0, step)
    .filter((event) => event.phase === 'append')
    .map((event) => event.node)
  const currentEvent = step > 0 ? traversal.events[step - 1] : undefined
  const current = currentEvent?.node
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setPlayback((previous) => {
        const nextStep = Math.min(lastStep, previous.step + 1)
        return { step: nextStep, playing: nextStep < lastStep }
      })
    }, 1000 / speed)
    return () => window.clearTimeout(timer)
  }, [playing, step, speed, lastStep])

  return (
    <section
      className="bst-walkthrough traversal-walkthrough"
      id={`${order}-traversal-walkthrough`}
      aria-label={`${traversal.title} traversal walkthrough`}
    >
      <p>
        Watch a recursive traversal visit each node and build the output list.
      </p>
      <svg
        viewBox="0 0 530 315"
        aria-label={`${traversal.title} traversal tree. Visited: ${visited.map((node) => node.val).join(', ') || 'none'}. Current node: ${current?.val ?? 'none'}.`}
      >
        {nodes.map((node) => {
          const parent = nodes.find(
            (candidate) => candidate.val === node.parent,
          )
          return parent ? (
            <line
              key={`edge-${node.val}`}
              x1={parent.x}
              y1={parent.y}
              x2={node.x}
              y2={node.y}
              stroke="var(--muted)"
              strokeWidth="2"
            />
          ) : null
        })}
        {nodes.map((node) => {
          const isCurrent = current?.val === node.val
          const wasVisited = visited.some(
            (candidate) => candidate.val === node.val,
          )
          return (
            <g key={node.val}>
              <circle
                cx={node.x}
                cy={node.y}
                r="24"
                fill={
                  isCurrent
                    ? 'var(--violet)'
                    : wasVisited
                      ? 'var(--soft)'
                      : 'var(--surface)'
                }
                stroke={wasVisited ? 'var(--violet)' : 'var(--muted)'}
                strokeWidth={isCurrent ? 4 : 2}
              />
              <text
                x={node.x}
                y={node.y}
                dy=".35em"
                textAnchor="middle"
                fill={isCurrent ? '#181820' : 'var(--text)'}
                fontSize="17"
                fontWeight="600"
              >
                {node.val}
              </text>
            </g>
          )
        })}
      </svg>
      <div aria-live="polite" aria-atomic="true">
        <p>
          <strong>Visited</strong>
        </p>
        <output className="traversal-output">
          [{visited.map((node) => node.val).join(', ')}]
        </output>
        <p className="bst-step">Current step</p>
        <p>
          {step === 0
            ? traversal.start
            : current
              ? order !== 'preorder'
                ? currentEvent?.phase === 'enter'
                  ? `${current.val} is current. ${order === 'inorder' ? 'Visit its left subtree before appending it.' : 'Visit its children before appending it.'}`
                  : `Append ${current.val} after ${order === 'inorder' ? 'its left subtree is' : 'its children are'} done.`
                : `Append ${current.val}.`
              : 'Traversal complete.'}
        </p>
        <p className="bst-legend">
          {step + 1} / {lastStep + 1}
        </p>
      </div>
      <p>{traversal.summary}</p>
      <div className="bst-controls traversal-controls">
        <button
          type="button"
          disabled={step === 0}
          onClick={() =>
            setPlayback({ step: Math.max(0, step - 1), playing: false })
          }
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() =>
            setPlayback({
              step: step === lastStep ? 0 : step,
              playing: !playing,
            })
          }
        >
          {playing ? 'Pause' : step === lastStep ? 'Replay' : 'Play'}
        </button>
        <button
          type="button"
          disabled={step === lastStep}
          onClick={() =>
            setPlayback({ step: Math.min(lastStep, step + 1), playing: false })
          }
        >
          Next
        </button>
        <button
          type="button"
          aria-label={`Playback speed ${speed}x`}
          onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}
        >
          {speed}x
        </button>
      </div>
    </section>
  )
}
