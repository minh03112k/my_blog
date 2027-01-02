import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ArrowRight,
  Braces,
  Cable,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  Cpu,
  Database,
  FileText,
  Globe,
  HardDrive,
  Layers,
  LayoutGrid,
  ListOrdered,
  MemoryStick,
  Network,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Timer,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import {
  caseGroups,
  runtimeScenarios,
  requestIds,
  stations,
  type RuntimeStep,
  type Station,
} from './runtimeScenarios'
import { RuntimeQuestion } from '../molecules/RuntimeQuestion'
import type { Question } from '../../content/backend-foundations/runtime-path'
import { RuntimeSource } from './RuntimeSource'
import './RuntimeDiagram.css'

/** One box on the map. `idle` shows until a step gives the part a value. */
type Part = {
  readonly label: string
  readonly icon: LucideIcon
  readonly idle: string
  readonly owner: string
  /** Shown once, at the first step of the course that uses the part. */
  readonly meaning: string
  readonly column: 0 | 1 | 2 | 3
  readonly row: 0 | 1 | 2 | 3 | 4
}

// Column 0 is outside Node, 1 and 2 are the main thread and 3 holds the helpers.
const parts: Record<Station, Part> = {
  http: {
    label: 'Browser',
    icon: Globe,
    idle: 'Client',
    owner: 'External client',
    meaning: 'the program that asks your server for something.',
    column: 0,
    row: 0,
  },
  socket: {
    label: 'TCP sockets',
    icon: Cable,
    idle: 'Connections',
    owner: 'OS kernel',
    meaning: 'network connections that carry bytes in and out.',
    column: 0,
    row: 1,
  },
  postgres: {
    label: 'PostgreSQL',
    icon: Database,
    idle: 'Database',
    owner: 'External server',
    meaning: 'a database that runs as a separate program.',
    column: 0,
    row: 2,
  },
  files: {
    label: 'File system',
    icon: HardDrive,
    idle: 'Files on disk',
    owner: 'OS kernel',
    meaning: 'the files your operating system looks after.',
    column: 0,
    row: 4,
  },
  api: {
    label: 'Node APIs',
    icon: Braces,
    idle: 'Built-in tools',
    owner: 'Main · bindings',
    meaning: 'built-in tools such as http and fs that your code calls.',
    column: 1,
    row: 0,
  },
  loop: {
    label: 'Event loop',
    icon: RefreshCw,
    idle: 'Picks next work',
    owner: 'Main · libuv',
    meaning: 'waits until something is ready, then starts the code for it.',
    column: 1,
    row: 1,
  },
  driver: {
    label: 'DB driver',
    icon: Database,
    idle: 'pg library',
    owner: 'Main thread',
    meaning: 'a library that talks to the database for you.',
    column: 1,
    row: 2,
  },
  timer: {
    label: 'Timers',
    icon: Clock3,
    idle: 'setTimeout',
    owner: 'Main thread',
    meaning: 'functions that wait for a delay to pass.',
    column: 1,
    row: 3,
  },
  buffer: {
    label: 'Stream',
    icon: FileText,
    idle: 'Write buffer',
    owner: 'Main thread',
    meaning: 'sends data in chunks and holds the ones still waiting to go.',
    column: 1,
    row: 4,
  },
  stack: {
    label: 'Call stack',
    icon: Layers,
    idle: 'Running code',
    owner: 'Main thread · V8',
    meaning: 'the functions running right now.',
    column: 2,
    row: 0,
  },
  heap: {
    label: 'V8 heap',
    icon: MemoryStick,
    idle: 'Saved values',
    owner: 'Main V8 isolate',
    meaning: 'the memory that keeps your objects and paused functions.',
    column: 2,
    row: 1,
  },
  promise: {
    label: 'Promises',
    icon: Workflow,
    idle: 'Later results',
    owner: 'Main V8 isolate',
    meaning: 'objects that stand for results that will arrive later.',
    column: 2,
    row: 2,
  },
  jobs: {
    label: 'Microtasks',
    icon: ListOrdered,
    idle: 'Ready to run',
    owner: 'Main thread · V8',
    meaning: 'a queue of promise work that runs when the current code ends.',
    column: 2,
    row: 3,
  },
  tick: {
    label: 'nextTick',
    icon: Timer,
    idle: 'Node queue',
    owner: 'Main thread',
    meaning: 'a separate queue for process.nextTick functions.',
    column: 2,
    row: 4,
  },
  worker: {
    label: 'JS worker',
    icon: Network,
    idle: 'Worker thread',
    owner: 'Separate V8 isolate',
    meaning: 'a second thread that runs JavaScript you give it.',
    column: 3,
    row: 0,
  },
  pool: {
    label: 'Thread pool',
    icon: Cpu,
    idle: 'Native threads',
    owner: 'Native workers',
    meaning: 'helper threads that Node uses for jobs such as file reads.',
    column: 3,
    row: 2,
  },
}

const zones = [
  ['Outside Node', 'Other programs and the OS'],
  ['Node’s main thread', 'Runs your code, one call at a time'],
  ['Helpers', 'Other threads'],
] as const

const columns = 4
const rows = 5
const cellWidth = 200
const cellHeight = 100
const halfWidth = 80
const halfHeight = 36
const grid = {
  gridTemplateColumns: 'repeat(' + columns + ',minmax(0,1fr))',
  gridTemplateRows: 'repeat(' + rows + ',minmax(0,1fr))',
}
const cardSize = {
  width: ((2 * halfWidth) / cellWidth) * 100 + '%',
  height: ((2 * halfHeight) / cellHeight) * 100 + '%',
}

// Route longer wires through the gaps between cards.
function wire(from: Station, to: Station): string {
  const source = parts[from]
  const target = parts[to]
  const x = cellWidth / 2 + source.column * cellWidth
  const y = cellHeight / 2 + source.row * cellHeight
  const u = cellWidth / 2 + target.column * cellWidth
  const v = cellHeight / 2 + target.row * cellHeight
  const dx = Math.sign(u - x)
  const dy = Math.sign(v - y)
  if (x === u && Math.abs(v - y) === cellHeight)
    return `M${x} ${y + dy * halfHeight}V${v - dy * halfHeight}`
  if (y === v && Math.abs(u - x) === cellWidth)
    return `M${x + dx * halfWidth} ${y}H${u - dx * halfWidth}`
  if (Math.abs(v - y) === cellHeight || y === v) {
    const side = dy || -1
    const mid = y + side * (dy ? cellHeight / 2 : cellHeight / 2 - 8)
    return `M${x} ${y + side * halfHeight} Q${x} ${mid} ${x + dx * 16} ${mid} H${u - dx * 16} Q${u} ${mid} ${u} ${v + (dy ? -dy : side) * halfHeight}`
  }
  if (Math.abs(u - x) <= cellWidth) {
    const side = dx || 1
    const mid = x + (side * cellWidth) / 2
    return `M${x + side * halfWidth} ${y} Q${mid} ${y} ${mid} ${y + dy * 16} V${v - dy * 16} Q${mid} ${v} ${u + (dx ? -dx : side) * halfWidth} ${v}`
  }
  return `M${x + dx * halfWidth} ${y}H${x + (dx * cellWidth) / 2}V${v - (dy * cellHeight) / 2}H${u}V${v - dy * halfHeight}`
}

function wires({ flow }: RuntimeStep): string[] {
  return flow.slice(1).map((to, i) => wire(flow[i] ?? flow[0], to))
}

/** Every part that a step uses, including those that only hold a value or a request. */
function present({ flow, state, requests }: RuntimeStep): Set<Station> {
  return new Set(
    stations.filter(
      (key) =>
        flow.includes(key) ||
        state[key] !== undefined ||
        requestIds.some((id) => requests[id]?.[0] === key),
    ),
  )
}

const introduced = new Set<Station>()
const tracks = runtimeScenarios.map((scenario) => ({
  ...scenario,
  code: scenario.code.join('\n'),
  route: new Set(scenario.steps.flatMap((step) => step.flow)),
  lines: [...new Set(scenario.steps.flatMap(wires))],
  // Each step adds its parts to those already on the map. `fresh` are new to the whole course.
  reveals: scenario.steps.map((step, i) => {
    const shown = scenario.steps.slice(0, i + 1)
    const fresh = [...present(step)].filter((key) => !introduced.has(key))
    for (const key of fresh) introduced.add(key)
    return {
      parts: new Set(shown.flatMap((entry) => [...present(entry)])),
      lines: [...new Set(shown.flatMap(wires))],
      fresh,
    }
  }),
}))

const allLines = [...new Set(tracks.flatMap((track) => track.lines))]

function SourcePanel({
  code,
  frame,
}: {
  readonly code: string
  readonly frame: RuntimeStep
}) {
  const pending = frame.phase === 'Runtime' || frame.phase === 'Waiting'
  return (
    <div className="map-source" data-phase={frame.phase}>
      <div className="map-source-title">
        <Code2 size={17} /> JavaScript <span>Node.js 22 · Simulation</span>
      </div>
      <div className="map-running">
        <strong>
          {frame.phase} · {pending ? 'origin ' : ''}L{frame.line}
        </strong>
        {frame.workerLine && <b>Worker · L{frame.workerLine}</b>}
        {pending && !frame.workerLine && <span>Source paused</span>}
      </div>
      <RuntimeSource
        source={code}
        line={frame.line}
        workerLine={frame.workerLine}
      />
    </div>
  )
}

function ActivityPanel({
  track,
  position,
  seek,
}: {
  readonly track: (typeof tracks)[number]
  readonly position: number
  readonly seek: (step: number) => void
}) {
  const timeline = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = timeline.current
    const current = box?.querySelector<HTMLElement>('[aria-current]')
    if (!box || !current) return
    if (
      current.offsetLeft < box.scrollLeft ||
      current.offsetLeft + current.offsetWidth >
        box.scrollLeft + box.clientWidth
    )
      box.scrollLeft = current.offsetLeft - box.clientWidth / 2
  }, [position, track])
  const frame = track.steps[position]
  if (!frame) throw new RangeError('Invalid request timeline position')
  const previous = track.steps[position - 1]
  if (!track.lanes) {
    const changed = stations.filter(
      (key) => previous?.state[key] !== frame.state[key],
    )
    return (
      <div className="map-changes">
        <h2>Component changes</h2>
        {changed.map((key) => (
          <span key={key}>
            <strong>{parts[key].label}</strong>{' '}
            {previous?.state[key] && (
              <>
                {previous.state[key]} <ArrowRight size={12} />
              </>
            )}
            {frame.state[key] ?? parts[key].idle}
          </span>
        ))}
        {!changed.length && <span>State unchanged</span>}
      </div>
    )
  }
  const lanes = requestIds.filter((id) => track.lanes?.[id])
  return (
    <div className="map-activity">
      <div className="map-activity-title">
        <h2>Request activity</h2>
        <span>Click a column to jump</span>
      </div>
      <div className="map-lanes">
        <div className="map-lane-labels">
          {lanes.map((id) => (
            <div key={id} data-request={id}>
              <b>{id}</b>
              {track.lanes?.[id]}
            </div>
          ))}
        </div>
        <div className="map-columns" ref={timeline}>
          {track.steps.map((item, i) => (
            <button
              key={i}
              aria-label={'Step ' + (i + 1) + ' · ' + item.title}
              aria-current={i === position ? 'step' : undefined}
              onClick={() => seek(i)}
              title={item.title}
            >
              {lanes.map((id) => (
                <span
                  key={id}
                  data-request={id}
                  data-active={!!item.requests[id]}
                  data-done={
                    item.requests[id]?.[0] === 'http' ||
                    item.requests[id]?.[0] === 'promise'
                  }
                />
              ))}
            </button>
          ))}
        </div>
        <div className="map-lane-status">
          {lanes.map((id) => (
            <div key={id} data-request={id}>
              {frame.requests[id]?.[1] ?? 'Not started'}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function MapPrediction({ question }: { readonly question: Question }) {
  const [picked, setPicked] = useState<number>()
  return (
    <div className="map-prediction">
      <RuntimeQuestion question={question} picked={picked} onPick={setPicked} />
    </div>
  )
}

/** The graph stays mounted. One frame drives its paths, station values and narration together. */
export function RuntimeDiagram({
  inspect,
}: {
  readonly inspect: (
    term: Station,
    role: string,
    label: string,
    jump: () => void,
  ) => void
}): ReactElement {
  const marker = useId()
  const playButton = useRef<HTMLButtonElement>(null)
  const [params, setParams] = useSearchParams()
  const index = Math.max(
    0,
    tracks.findIndex(({ id }) => id === params.get('case')),
  )
  const [showOwners, setShowOwners] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [speed, setSpeed] = useState(1)
  const track = tracks[index]
  const caseId = track?.id ?? ''
  // The link selects the case. Steps are kept per case because the link changes a moment later.
  const [steps, setSteps] = useState<Readonly<Record<string, number>>>({})
  const position = steps[caseId] ?? 0
  // Opening another case through a link stops playback.
  const [playingCase, setPlayingCase] = useState<string>()
  const playing = playingCase === caseId
  const frame = track?.steps[position]
  const reveal = track?.reveals[position]
  const count = track?.steps.length ?? 0
  const upcoming = track?.steps[position + 1]
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => {
      setSteps((saved) => ({ ...saved, [caseId]: position + 1 }))
      // Give the reader time to answer a prediction.
      if (position + 2 === count || upcoming?.question)
        setPlayingCase(undefined)
    }, 4000 / speed)
    return () => window.clearTimeout(id)
  }, [playing, position, count, speed, caseId, upcoming])

  if (!track || !frame || !reveal)
    throw new RangeError('Invalid runtime map position')
  const last = position === count - 1
  const following = last ? tracks[index + 1] : undefined
  const finishedStage =
    last && following?.stage !== track.stage
      ? caseGroups.find(({ id }) => id === track.stage && id !== 'extra')
      : undefined
  function open(id: string, step: number) {
    setPlayingCase(undefined)
    setSteps({ ...steps, [id]: step })
    if (id !== caseId) setParams({ case: id }, { replace: true })
  }
  function seek(step: number) {
    open(caseId, step)
  }
  function changeCase(next: number) {
    const chosen = tracks.at(next % tracks.length)
    if (chosen) open(chosen.id, 0)
  }
  function continueCourse() {
    changeCase(index + 1)
    // The button that had focus disappears with the finished case.
    playButton.current?.focus()
  }
  const target = frame.flow.at(-1)
  const openDefinition = (key: Station) => {
    setPlayingCase(undefined)
    const example = track.route.has(key)
      ? track
      : tracks.find((entry) => entry.route.has(key))
    if (!example) throw new RangeError('Missing example for ' + key)
    const activity = requestIds
      .filter((id) => frame.requests[id]?.[0] === key)
      .map((id) => 'Request ' + id + ' · ' + frame.requests[id]?.[1])
      .join(' · ')
    const step =
      frame.flow.includes(key) || activity
        ? position
        : example.steps.findIndex((entry) => entry.flow.includes(key))
    const detail = example.steps[step]?.detail
    if (!detail) throw new RangeError('Missing step for ' + key)
    const active = example === track
    inspect(
      key,
      active
        ? activity && !frame.flow.includes(key)
          ? activity
          : detail
        : 'This case skips this component. ' +
            example.name +
            ' uses it at step ' +
            (step + 1) +
            '.',
      active ? 'Go to step ' + (step + 1) : 'See it in ' + example.name,
      () => {
        open(example.id, step)
      },
    )
  }
  return (
    <div className="runtime-diagram">
      <div className="map-toolbar">
        <div className="map-cases">
          <button
            aria-label="Previous use case"
            onClick={() => changeCase(index - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <select
            aria-label="Use case"
            value={index}
            onChange={(event) => changeCase(Number(event.currentTarget.value))}
          >
            {caseGroups.map((group) => (
              <optgroup key={group.id} label={group.title}>
                {tracks.map(
                  (item, i) =>
                    item.stage === group.id && (
                      <option key={item.id} value={i}>
                        {item.name}
                      </option>
                    ),
                )}
              </optgroup>
            ))}
          </select>
          <button
            aria-label="Next use case"
            onClick={() => changeCase(index + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="map-progress">
          <input
            type="range"
            aria-label="Map step"
            min="1"
            max={count}
            value={position + 1}
            onChange={(e) => seek(e.currentTarget.valueAsNumber - 1)}
          />
          <span>
            {position + 1} / {count}
          </span>
        </div>
        <div className="map-player">
          <button aria-label="Restart use case" onClick={() => seek(0)}>
            <RotateCcw size={16} />
          </button>
          <button
            aria-label="Previous step"
            disabled={!position}
            onClick={() => seek(position - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="map-play"
            ref={playButton}
            onClick={() => {
              if (last) seek(0)
              setPlayingCase(playing ? undefined : caseId)
            }}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? 'Pause' : last ? 'Replay' : 'Play'}
          </button>
          <button disabled={last} onClick={() => seek(position + 1)}>
            Next <ChevronRight size={16} />
          </button>
          <select
            aria-label="Map speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.currentTarget.value))}
          >
            {[0.5, 1, 1.5, 2].map((rate) => (
              <option value={rate} key={rate}>
                {rate}×
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="map-grid">
        <div
          className="map-caption"
          key={track.id + position}
          aria-live="polite"
        >
          <div className="map-path">
            {frame.flow.map((key, i) => (
              <span key={key}>
                {i > 0 && <ArrowRight size={14} />}
                {parts[key].label}
              </span>
            ))}
          </div>
          <h2>{frame.title}</h2>
          <p>{frame.detail}</p>
          {reveal.fresh.length > 0 && (
            <dl className="map-new">
              {reveal.fresh.map((key) => (
                <div key={key}>
                  <dt>{parts[key].label}</dt>
                  <dd>{parts[key].meaning}</dd>
                </div>
              ))}
            </dl>
          )}
          {frame.question && <MapPrediction question={frame.question} />}
          {finishedStage && (
            <Link
              className="map-following"
              to={'/nodejs-runtime/path?stage=' + finishedStage.id}
            >
              Continue the {finishedStage.title} stage <ArrowRight size={15} />
            </Link>
          )}
          {following && (
            <button className="map-following" onClick={continueCourse}>
              Next case · {following.name} <ArrowRight size={15} />
            </button>
          )}
          {showOwners && (
            <p className="map-owners">
              The Node.js process contains the main thread, the libuv pool and
              any JS workers. The main thread runs V8 and the event loop. Native
              bindings connect Node APIs to compiled code. The OS manages
              sockets and files. The browser and database run outside Node.
            </p>
          )}
        </div>
        <div className="map-board">
          <div className="map-stage">
            <div className="map-zones">
              {zones.map(([name, note]) => (
                <div key={name}>
                  <strong>{name}</strong>
                  <span>{note}</span>
                </div>
              ))}
            </div>
            <fieldset
              className="map-canvas"
              style={grid}
              data-playing={playing}
              aria-label="Node.js runtime components"
            >
              <svg
                viewBox={`0 0 ${columns * cellWidth} ${rows * cellHeight}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id={marker}
                    viewBox="0 0 10 10"
                    markerWidth="9"
                    markerHeight="9"
                    refX="9"
                    refY="5"
                    orient="auto"
                    markerUnits="userSpaceOnUse"
                  >
                    <path d="M0 0L10 5L0 10Z" fill="currentColor" />
                  </marker>
                </defs>
                {showAll &&
                  allLines.map((d) => (
                    <path key={d} d={d} className="map-wire" />
                  ))}
                {(showAll ? track : reveal).lines.map((d) => (
                  <path key={d} d={d} className="map-wire map-route" />
                ))}
                {wires(frame).map((d) => (
                  <g key={d}>
                    <path
                      d={d}
                      className="map-wire map-current"
                      markerEnd={'url(#' + marker + ')'}
                    />
                    <path d={d} className="map-wire map-pulse" />
                  </g>
                ))}
              </svg>
              {stations.map((key) => {
                if (!showAll && !reveal.parts.has(key)) return null
                const {
                  label,
                  icon: Icon,
                  idle,
                  owner,
                  column,
                  row,
                } = parts[key]
                const order = frame.flow.indexOf(key)
                const value = frame.state[key]
                const here = requestIds.filter(
                  (id) => frame.requests[id]?.[0] === key,
                )
                return (
                  <button
                    key={key}
                    className="map-station"
                    style={{
                      ...cardSize,
                      gridColumn: column + 1,
                      gridRow: row + 1,
                    }}
                    aria-haspopup="dialog"
                    aria-current={key === target ? 'step' : undefined}
                    data-used={track.route.has(key) || reveal.parts.has(key)}
                    data-live={showOwners || value !== undefined}
                    data-current={order >= 0}
                    onClick={() => openDefinition(key)}
                  >
                    <strong>
                      <Icon size={17} />
                      {label}
                    </strong>
                    <span>{showOwners ? owner : (value ?? idle)}</span>
                    {here.length > 0 && (
                      <span className="map-badges">
                        {here.map((id) => (
                          <b
                            key={id}
                            data-request={id}
                            aria-label={
                              'Request ' + id + ' · ' + frame.requests[id]?.[1]
                            }
                          >
                            {id}
                          </b>
                        ))}
                      </span>
                    )}
                    {order >= 0 && (
                      <i aria-label={'Handoff ' + (order + 1)}>{order + 1}</i>
                    )}
                  </button>
                )
              })}
            </fieldset>
          </div>
          <div className="map-key">
            <span data-key="current">Current step</span>
            <span data-key="used">
              {showAll ? 'Used in this case' : 'Seen so far'}
            </span>
            {showAll && <span data-key="other">Other components</span>}
            <button
              aria-pressed={showOwners}
              onClick={() => setShowOwners(!showOwners)}
            >
              <Layers size={15} />
              Where it runs
            </button>
            <button aria-pressed={showAll} onClick={() => setShowAll(!showAll)}>
              <LayoutGrid size={15} />
              Show all parts
            </button>
          </div>
        </div>
        <SourcePanel code={track.code} frame={frame} />
        <ActivityPanel track={track} position={position} seek={seek} />
      </div>
    </div>
  )
}
