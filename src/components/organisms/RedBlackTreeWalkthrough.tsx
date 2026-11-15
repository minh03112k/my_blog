import { useEffect, useId, useState } from 'react'
import { z } from 'zod'
import {
  buildRedBlackLesson,
  redBlackLessons,
} from '../../domain/red-black-lessons'
import {
  inspectRedBlackTree,
  redBlackKeySchema,
  runRedBlackOperation,
} from '../../domain/red-black-tree'
import type { RedBlackNode, RedBlackStep } from '../../domain/red-black-tree'
import './RedBlackTreeWalkthrough.css'

const speedSchema = z.enum(['0.5', '1', '2'])
const groups = ['Overview', 'Insertion', 'Deletion', 'Edge cases'] as const
const initialLesson = redBlackLessons[0]
const emptyStep: RedBlackStep = {
  tree: null,
  title: 'Empty tree',
  explanation: 'Insert a key to begin. NIL is black.',
  event: 'ready',
  operation: 'Ready',
  focus: [],
  extraBlackPath: null,
}

type DiagramNode = {
  readonly node: RedBlackNode | null
  readonly parent: RedBlackNode | null
  readonly path: string
  readonly x: number
  readonly y: number
  readonly parentX: number | null
  readonly parentY: number | null
}

function layoutTree(tree: RedBlackNode | null) {
  const count = inspectRedBlackTree(tree).keys.length + 1
  const width = Math.max(560, count * 56 + 32)
  const positions: DiagramNode[] = []
  let leaf = 0
  let maxY = 48
  function visit(
    node: RedBlackNode | null,
    parent: RedBlackNode | null,
    path: string,
    depth: number,
  ): { x: number; y: number } {
    const y = depth * 82 + 48
    maxY = Math.max(maxY, y)
    if (!node) {
      const x =
        count === 1 ? width / 2 : 32 + (leaf * (width - 64)) / (count - 1)
      leaf++
      positions.push({ node, parent, path, x, y, parentX: null, parentY: null })
      return { x, y }
    }
    const left = visit(node.left, node, `${path}L`, depth + 1)
    const right = visit(node.right, node, `${path}R`, depth + 1)
    const x = (left.x + right.x) / 2
    for (const childPath of [`${path}L`, `${path}R`]) {
      const index = positions.findIndex((entry) => entry.path === childPath)
      const child = positions[index]
      if (child) positions[index] = { ...child, parentX: x, parentY: y }
    }
    positions.push({ node, parent, path, x, y, parentX: null, parentY: null })
    return { x, y }
  }
  visit(tree, null, 'r', 0)
  return { positions, width, height: maxY + 40 }
}

/** Interactive bottom-up red-black tree lessons, live rule checks, and a sandbox. */
export function RedBlackTreeWalkthrough() {
  const id = useId()
  const [lessonId, setLessonId] = useState(initialLesson?.id ?? '')
  const [playback, setPlayback] = useState(() => ({
    steps: initialLesson ? buildRedBlackLesson(initialLesson) : [emptyStep],
    index: 0,
    playing: false,
  }))
  const [speed, setSpeed] = useState(1)
  const [keyInput, setKeyInput] = useState('26')
  const [inputError, setInputError] = useState('')
  const [showNil, setShowNil] = useState(true)
  const [selectedKey, setSelectedKey] = useState<number | null>(null)
  const [selectedPath, setSelectedPath] = useState('')
  const [mode, setMode] = useState<'lesson' | 'sandbox'>('lesson')
  const { steps, index, playing } = playback
  const step = steps[index] ?? emptyStep
  const inspection = inspectRedBlackTree(step.tree)
  const diagram = layoutTree(step.tree)
  const lesson = redBlackLessons.find((entry) => entry.id === lessonId)
  const highlightedPath = inspection.paths.find(
    (path) => path.id === selectedPath,
  )
  const selected =
    diagram.positions.find(
      (entry) => entry.node && entry.node.key === selectedKey,
    ) ??
    diagram.positions.find(
      (entry) => entry.node && entry.node.key === step.focus[0],
    ) ??
    diagram.positions.find((entry) => entry.path === 'r')
  const selectedNode = selected?.node
  const lastIndex = steps.length - 1
  const finished = index === lastIndex
  const stable = inspection.valid && step.extraBlackPath === null
  const selectedInspection = inspectRedBlackTree(selectedNode ?? null)
  const blackHeights = [
    ...new Set(
      selectedInspection.paths.map(
        (path) => path.blackCount - (selectedNode?.color === 'black' ? 1 : 0),
      ),
    ),
  ].sort((a, b) => a - b)
  const grandparent = selected?.parent
    ? diagram.positions.find(
        (entry) => entry.node?.key === selected.parent?.key,
      )?.parent
    : null
  const uncle = grandparent
    ? grandparent.left?.key === selected?.parent?.key
      ? grandparent.right
      : grandparent.left
    : null

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setPlayback((previous) => {
        const next = Math.min(previous.steps.length - 1, previous.index + 1)
        return {
          ...previous,
          index: next,
          playing: next < previous.steps.length - 1,
        }
      })
    }, 1800 / speed)
    return () => window.clearTimeout(timer)
  }, [playing, index, speed])

  function seek(next: number) {
    setPlayback((previous) => ({
      ...previous,
      index: Math.max(0, Math.min(lastIndex, next)),
      playing: false,
    }))
    setSelectedPath('')
  }

  function loadLesson(nextId: string) {
    const next = redBlackLessons.find((entry) => entry.id === nextId)
    if (!next) return
    setLessonId(next.id)
    setPlayback({ steps: buildRedBlackLesson(next), index: 0, playing: false })
    setSelectedKey(null)
    setSelectedPath('')
    setInputError('')
    setMode('lesson')
  }

  function startSandbox(source: 'empty' | 'completed') {
    // A partially repaired frame cannot become the input of a new operation.
    // Continue from the completed lesson's final tree, or start at NIL.
    const empty = source === 'empty'
    const tree = empty ? null : (steps.at(-1)?.tree ?? null)
    setPlayback({
      steps: [
        {
          ...emptyStep,
          tree,
          title: empty ? 'Empty tree' : 'Your tree',
          explanation: empty
            ? 'Insert the first key. NIL is black.'
            : 'Continue from the completed example. Insert, delete, or search a key below.',
        },
      ],
      index: 0,
      playing: false,
    })
    setMode('sandbox')
    setInputError('')
    setSelectedPath('')
    setSelectedKey(null)
  }

  function operate(kind: 'insert' | 'delete' | 'search') {
    const parsed = redBlackKeySchema.safeParse(
      /^-?\d+$/.test(keyInput.trim()) ? Number(keyInput) : NaN,
    )
    if (!parsed.success) {
      setInputError('Enter a whole number from −999 to 999.')
      return
    }
    if (!finished || !stable) return
    setPlayback({
      steps: runRedBlackOperation(step.tree, { kind, key: parsed.data }),
      index: 0,
      playing: false,
    })
    setInputError('')
    setSelectedPath('')
    setSelectedKey(null)
  }

  const rules = [
    {
      label: 'Every node is red or black',
      pass: true,
      detail: 'R and B labels show the stored color.',
    },
    {
      label: 'The root is black',
      pass: inspection.rootBlack,
      detail: inspection.rootBlack
        ? 'The root (or empty NIL) is black.'
        : 'A red root will be painted black.',
    },
    {
      label: 'Every NIL leaf is black',
      pass: true,
      detail: `${inspection.paths.length} NIL leaves, including both missing children of a real leaf.`,
    },
    {
      label: 'Red nodes have black children',
      pass: inspection.noRedRed,
      detail: inspection.noRedRed
        ? 'No red-red parent-child edge.'
        : 'A red-red edge is waiting for repair.',
    },
    {
      label: 'Equal black height on every path',
      pass: inspection.equalBlackHeight,
      detail: inspection.equalBlackHeight
        ? 'All paths have the same black count.'
        : 'Actual black counts differ while the missing black is repaired.',
    },
    {
      label: 'BST ordering is preserved',
      pass: inspection.bstOrdered,
      detail:
        'All left descendants are smaller; all right descendants are larger.',
    },
  ]

  return (
    <section
      className="rb-walkthrough"
      aria-label="Interactive red-black tree"
      id="red-black-tree-walkthrough"
    >
      <div className="rb-heading">
        <div>
          <h4>Red-black tree lab</h4>
          <p>Follow the repairs. Inspect the rules. Try your own keys.</p>
        </div>
        <span
          className={`rb-state ${stable ? 'rb-state-valid' : 'rb-state-repair'}`}
        >
          {stable ? 'Rules hold' : 'Repair in progress'}
        </span>
      </div>
      <label className="rb-lesson-picker" htmlFor={`${id}-lesson`}>
        Guided example
        <select
          id={`${id}-lesson`}
          value={lessonId}
          onChange={(event) => loadLesson(event.target.value)}
        >
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {redBlackLessons
                .filter((entry) => entry.group === group)
                .map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <p className="rb-setup">
        {mode === 'lesson'
          ? lesson?.setup.length
            ? `Setup inserted in order: ${lesson.setup.join(', ')}.`
            : 'Setup: empty tree.'
          : 'Sandbox: your operations run on the completed tree.'}{' '}
        {mode === 'lesson' ? lesson?.summary : null}
      </p>

      <section
        className="rb-diagram-scroll"
        aria-label="Tree diagram; scroll horizontally for larger trees"
      >
        <svg
          className="rb-diagram"
          viewBox={`0 0 ${diagram.width} ${diagram.height}`}
          style={{ minWidth: diagram.width > 680 ? diagram.width : 440 }}
          aria-labelledby={`${id}-diagram-title`}
        >
          <title id={`${id}-diagram-title`}>
            {step.operation}. {step.title}. Inorder keys:{' '}
            {inspection.keys.join(', ') || 'empty'}. Select a node to inspect
            it.
          </title>
          {diagram.positions
            .filter(
              (entry) =>
                entry.parentX !== null &&
                (entry.node || showNil || step.extraBlackPath === entry.path),
            )
            .map((entry) => (
              <line
                key={`edge-${entry.path}`}
                x1={entry.parentX ?? entry.x}
                y1={entry.parentY ?? entry.y}
                x2={entry.x}
                y2={entry.y}
                className={
                  highlightedPath?.id.startsWith(entry.path)
                    ? 'rb-edge rb-path-edge'
                    : 'rb-edge'
                }
              />
            ))}
          {diagram.positions.map((entry) => {
            const node = entry.node
            const extraBlack = step.extraBlackPath === entry.path
            if (!node && !showNil && !extraBlack && step.tree) return null
            return (
              <g key={node?.key ?? entry.path}>
                {extraBlack ? (
                  <>
                    <circle
                      cx={entry.x}
                      cy={entry.y}
                      r={node ? 34 : 25}
                      className="rb-extra-black"
                    />
                    <text
                      x={entry.x}
                      y={entry.y - 39}
                      className="rb-extra-label"
                    >
                      +1 black
                    </text>
                  </>
                ) : null}
                {node ? (
                  <>
                    {step.focus.includes(node.key) ? (
                      <circle
                        cx={entry.x}
                        cy={entry.y}
                        r="29"
                        className="rb-focus-ring"
                      />
                    ) : null}
                    <circle
                      cx={entry.x}
                      cy={entry.y}
                      r="23"
                      className={`${node.color === 'red' ? 'rb-node-red' : 'rb-node-black'}${selectedNode?.key === node.key ? ' rb-selected-node' : ''}`}
                      strokeWidth={selectedNode?.key === node.key ? 3 : 1.5}
                    />
                    <text x={entry.x} y={entry.y - 1} className="rb-node-key">
                      {node.key}
                    </text>
                    <text
                      x={entry.x}
                      y={entry.y + 14}
                      className="rb-node-color"
                    >
                      {node.color === 'red' ? 'R' : 'B'}
                    </text>
                    <foreignObject
                      x={entry.x - 23}
                      y={entry.y - 23}
                      width="46"
                      height="46"
                    >
                      <button
                        type="button"
                        className="rb-node"
                        aria-label={`Inspect ${node.key}, ${node.color}${entry.parent ? `, parent ${entry.parent.key}` : ', root'}`}
                        aria-pressed={selectedNode?.key === node.key}
                        onClick={() => setSelectedKey(node.key)}
                      />
                    </foreignObject>
                  </>
                ) : (
                  <>
                    <rect
                      x={entry.x - 17}
                      y={entry.y - 10}
                      width="34"
                      height="20"
                      rx="3"
                      className="rb-nil"
                    />
                    <text x={entry.x} y={entry.y + 4} className="rb-nil-label">
                      NIL
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>
      </section>
      <div className="rb-legend">
        <span>
          <i className="rb-red-dot" /> Red (R)
        </span>
        <span>
          <i className="rb-black-dot" /> Black (B)
        </span>
        <span>
          <i className="rb-focus-dot" /> Current repair / comparison
        </span>
        <label>
          <input
            type="checkbox"
            checked={showNil}
            onChange={(event) => setShowNil(event.target.checked)}
          />{' '}
          Show NIL leaves
        </label>
      </div>

      <div className="rb-narration" aria-live="polite" aria-atomic="true">
        <p className="rb-operation">
          {step.operation} · Step {index + 1} of {steps.length}
        </p>
        <h5>{step.title}</h5>
        <p>{step.explanation}</p>
        {step.extraBlackPath ? (
          <p className="rb-deficit-note">
            Gold ring: extra black. Path counts below show actual stored colors,
            without this temporary token.
          </p>
        ) : null}
      </div>
      <div className="rb-playback">
        <button type="button" onClick={() => seek(0)} disabled={index === 0}>
          Restart
        </button>
        <button
          type="button"
          onClick={() => seek(index - 1)}
          disabled={index === 0}
        >
          Previous
        </button>
        <button
          type="button"
          className="rb-primary"
          disabled={lastIndex === 0}
          onClick={() =>
            setPlayback((previous) => ({
              ...previous,
              index: finished ? 0 : previous.index,
              playing: !previous.playing,
            }))
          }
        >
          {playing ? 'Pause' : finished ? 'Replay' : 'Play'}
        </button>
        <button
          type="button"
          onClick={() => seek(index + 1)}
          disabled={finished}
        >
          Next
        </button>
        <button
          type="button"
          onClick={() => seek(lastIndex)}
          disabled={finished}
        >
          Finish
        </button>
        <label>
          Speed{' '}
          <select
            value={speed}
            onChange={(event) => {
              const parsed = speedSchema.safeParse(event.target.value)
              if (parsed.success) setSpeed(Number(parsed.data))
            }}
          >
            <option value="0.5">0.5×</option>
            <option value="1">1×</option>
            <option value="2">2×</option>
          </select>
        </label>
      </div>
      <label className="rb-timeline">
        Step {index + 1} / {steps.length}
        <input
          type="range"
          min="0"
          max={lastIndex}
          value={index}
          onChange={(event) => seek(Number(event.target.value))}
          aria-label="Walkthrough step"
        />
      </label>

      <div className="rb-analysis">
        <div className="rb-rules">
          <h5>Rules at this step</h5>
          <ul>
            {rules.map((rule) => (
              <li key={rule.label} title={rule.detail}>
                <span className={rule.pass ? 'rb-pass' : 'rb-pending'}>
                  {rule.pass ? '✓' : '!'}
                </span>
                <span>
                  {rule.label}
                  <small>{rule.detail}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rb-inspector">
          <h5>Inspect a node</h5>
          <p>Select a circle with your mouse, or Tab to it and press Enter.</p>
          {selectedNode ? (
            <>
              <p>
                <strong>{selectedNode.key}</strong> is {selectedNode.color}
                {selected?.parent
                  ? ` · parent ${selected.parent.key}`
                  : ' · root'}
                .
              </p>
              <dl>
                <div>
                  <dt>Left child</dt>
                  <dd>{selectedNode.left?.key ?? 'NIL (black)'}</dd>
                </div>
                <div>
                  <dt>Right child</dt>
                  <dd>{selectedNode.right?.key ?? 'NIL (black)'}</dd>
                </div>
                <div>
                  <dt>Grandparent / uncle</dt>
                  <dd>
                    {grandparent?.key ?? 'none'} /{' '}
                    {grandparent ? (uncle?.key ?? 'NIL') : 'none'}
                  </dd>
                </div>
                <div>
                  <dt>Black height</dt>
                  <dd>
                    {blackHeights.join(' or ')}
                    {blackHeights.length > 1 ? ' (unequal)' : ''}
                  </dd>
                </div>
              </dl>
              <p className="rb-small">
                Black height excludes this node and includes the ending NIL.
              </p>
            </>
          ) : (
            <p>The tree is empty: its NIL root is black.</p>
          )}
        </div>
      </div>

      <details className="rb-paths">
        <summary>Compare all {inspection.paths.length} paths to NIL</summary>
        <p>
          Each count here includes the root and the ending NIL. Select a path to
          highlight its edges. Equal root-to-NIL counts imply equal black height
          within every subtree.
        </p>
        <div className="rb-path-list">
          {inspection.paths.map((path) => (
            <button
              type="button"
              key={path.id}
              aria-pressed={selectedPath === path.id}
              onClick={() => {
                setSelectedPath(selectedPath === path.id ? '' : path.id)
                setShowNil(true)
              }}
            >
              <span>
                {path.keys.join(' → ')}
                {path.keys.length ? ' → ' : ''}NIL{' '}
                <small>({path.id.slice(1) || 'root'})</small>
              </span>
              <strong>{path.blackCount} black</strong>
            </button>
          ))}
        </div>
      </details>
      <p className="rb-metrics">
        <strong>{inspection.keys.length}</strong> keys · Height{' '}
        <strong>{inspection.height}</strong> · Valid-tree height bound{' '}
        <strong>
          ≤ {Math.floor(2 * Math.log2(inspection.keys.length + 1))}
        </strong>
        <br />
        Height counts real-node levels, equivalently edges from root to NIL. The
        bound is 2 log₂(n + 1) and applies after repair.
      </p>
      <p className="rb-inorder">
        <strong>Inorder:</strong> [{inspection.keys.join(', ')}]
      </p>

      <div className="rb-sandbox">
        <h5>Try your own tree</h5>
        {mode === 'lesson' ? (
          <>
            <p>
              Finish this example’s repairs, then continue with your own
              operations, or start from an empty tree.
            </p>
            <div className="rb-buttons">
              <button type="button" onClick={() => startSandbox('completed')}>
                Use completed example
              </button>
              <button type="button" onClick={() => startSandbox('empty')}>
                Start empty
              </button>
            </div>
          </>
        ) : (
          <>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                operate('insert')
              }}
            >
              <label htmlFor={`${id}-key`}>
                Key{' '}
                <input
                  id={`${id}-key`}
                  type="text"
                  inputMode="numeric"
                  value={keyInput}
                  onChange={(event) => {
                    setKeyInput(event.target.value)
                    setInputError('')
                  }}
                  aria-invalid={Boolean(inputError)}
                  aria-describedby={`${id}-key-hint`}
                />
              </label>
              <button type="submit" disabled={!finished || !stable}>
                Insert
              </button>
              <button
                type="button"
                disabled={!finished || !stable}
                onClick={() => operate('delete')}
              >
                Delete
              </button>
              <button
                type="button"
                disabled={!finished || !stable}
                onClick={() => operate('search')}
              >
                Search
              </button>
              <button type="button" onClick={() => startSandbox('empty')}>
                Clear
              </button>
              <button type="button" onClick={() => loadLesson(lessonId)}>
                Back to example
              </button>
            </form>
            <p id={`${id}-key-hint`} aria-live="polite">
              {inputError ||
                (!finished
                  ? 'Use Next, Play, or Finish to complete the current operation before starting another.'
                  : 'Whole numbers −999 to 999; up to 24 unique keys. Duplicates leave the tree unchanged.')}
            </p>
          </>
        )}
      </div>
      <details className="rb-reference">
        <summary>Case guide and complexity</summary>
        <p>
          This lab uses a conventional bottom-up red-black tree. A tree may be
          balanced without being perfectly symmetric; other valid
          implementations can produce different shapes.
        </p>
        <ul>
          <li>
            <strong>I1:</strong> red uncle → recolor and check upward.
          </li>
          <li>
            <strong>I2:</strong> black uncle, inner child → rotate into an outer
            line.
          </li>
          <li>
            <strong>I3:</strong> black uncle, outer child → rotate and recolor.
          </li>
          <li>
            <strong>D1:</strong> red sibling → rotate to a black sibling.
          </li>
          <li>
            <strong>D2:</strong> black sibling and black nephews → recolor and
            move the extra black up.
          </li>
          <li>
            <strong>D3:</strong> red near nephew, black far nephew → rotate to
            D4.
          </li>
          <li>
            <strong>D4:</strong> red far nephew → rotate, recolor, and finish.
          </li>
        </ul>
        <p>
          “Near” means the sibling’s child closer to the deficient position;
          “far” means the other child. The case library includes both
          orientations of every case, plus root handling, successor replacement,
          red-leaf deletion, red-child replacement, and missing or duplicate
          keys.
        </p>
        <p>
          Search, insertion, and deletion take O(log n) time; storage takes
          O(n). A rotation takes O(1). Insertion needs at most two rotations,
          deletion at most three; recoloring can travel O(log n) levels. The
          lesson’s path checks and drawing visit the whole tree.
        </p>
        <p>
          Algorithm reference:{' '}
          <a
            href="https://ocw.mit.edu/courses/6-046j-introduction-to-algorithms-sma-5503-fall-2005/resources/lecture-10-red-black-trees-rotations-insertions-deletions/index.html"
            target="_blank"
            rel="noreferrer"
          >
            MIT’s red-black tree lecture
          </a>
          .
        </p>
      </details>
    </section>
  )
}
