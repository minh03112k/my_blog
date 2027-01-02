import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react'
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
  runtimeScenarios,
  requestIds,
  stations,
  type RuntimeStep,
  type Station,
} from './runtimeScenarios'
import { RuntimeSource } from './RuntimeSource'
import './RuntimeDiagram.css'

const labels: Record<Station, readonly [string, LucideIcon, string]> = {
  heap: ['V8 heap', MemoryStick, 'Objects'],
  stack: ['Call stack', Layers, 'V8'],
  promise: ['Promises', Workflow, 'V8'],
  jobs: ['Microtasks', ListOrdered, 'V8 queue'],
  driver: ['DB driver', Database, 'pg'],
  api: ['Node APIs', Braces, 'Bindings'],
  tick: ['nextTick', Timer, 'Node queue'],
  timer: ['Timers', Clock3, 'Timeouts'],
  socket: ['TCP sockets', Cable, 'OS network'],
  loop: ['Event loop', RefreshCw, 'libuv'],
  pool: ['Thread pool', Cpu, 'libuv'],
  files: ['File system', HardDrive, 'OS'],
  postgres: ['PostgreSQL', Database, 'Database'],
  http: ['Browser', Globe, 'HTTP client'],
  worker: ['JS worker', Network, 'Worker thread'],
  buffer: ['Stream', FileText, 'Write buffer'],
}

const owners: Record<Station, string> = {
  heap: 'Main V8 isolate',
  stack: 'Main thread · V8',
  promise: 'Main V8 isolate',
  jobs: 'Main thread · V8',
  driver: 'Main thread',
  api: 'Main · bindings',
  tick: 'Main thread',
  timer: 'Main thread',
  socket: 'OS kernel',
  loop: 'Main · libuv',
  pool: 'Native workers',
  files: 'OS kernel',
  postgres: 'External server',
  http: 'External client',
  worker: 'Separate V8 isolate',
  buffer: 'Main thread',
}

const columns = 4
const rows = Math.ceil(stations.length / columns)
const cellWidth = 200
const cellHeight = 120
const halfWidth = 80
const halfHeight = 39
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
  const source = stations.indexOf(from)
  const target = stations.indexOf(to)
  const x = cellWidth / 2 + (source % columns) * cellWidth
  const y = cellHeight / 2 + Math.floor(source / columns) * cellHeight
  const u = cellWidth / 2 + (target % columns) * cellWidth
  const v = cellHeight / 2 + Math.floor(target / columns) * cellHeight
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

const tracks = runtimeScenarios.map((scenario) => {
  const route = new Set(scenario.steps.flatMap((step) => step.flow))
  const lines = new Set(scenario.steps.flatMap(wires))
  return {
    ...scenario,
    code: scenario.code.join('\n'),
    route,
    lines: [...lines],
  }
})
// Prefer the shortest dedicated example when the selected case skips a component.
const byLength = [...tracks].sort((a, b) => a.steps.length - b.steps.length)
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
            <strong>{labels[key][0]}</strong>{' '}
            {previous?.state[key] && (
              <>
                {previous.state[key]} <ArrowRight size={12} />
              </>
            )}
            {frame.state[key] ?? labels[key][2]}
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
  const [index, setIndex] = useState(0)
  const [position, setPosition] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [showOwners, setShowOwners] = useState(false)
  const [speed, setSpeed] = useState(1)
  const track = tracks[index]
  const frame = track?.steps[position]
  const count = track?.steps.length ?? 0
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => {
      setPosition(position + 1)
      if (position + 2 === count) setPlaying(false)
    }, 4000 / speed)
    return () => window.clearTimeout(id)
  }, [playing, position, count, speed])

  if (!track || !frame) throw new RangeError('Invalid runtime map position')
  const last = position === count - 1
  function seek(next: number) {
    setPlaying(false)
    setPosition(next)
  }
  function changeCase(next: number) {
    seek(0)
    setIndex((next + tracks.length) % tracks.length)
  }
  const target = frame.flow.at(-1)
  const openDefinition = (key: Station) => {
    setPlaying(false)
    const example = track.route.has(key)
      ? track
      : byLength.find((entry) => entry.route.has(key))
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
        setIndex(tracks.indexOf(example))
        seek(step)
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
            onChange={(event) => changeCase(event.currentTarget.selectedIndex)}
          >
            {tracks.map((item, i) => (
              <option key={item.name} value={i}>
                {item.name}
              </option>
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
          <button
            aria-pressed={showOwners}
            onClick={() => setShowOwners(!showOwners)}
          >
            <Layers size={15} />
            Where it runs
          </button>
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
            onClick={() => {
              if (last) setPosition(0)
              setPlaying(!playing)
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
        <div className="map-board">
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
              {allLines.map((d) => (
                <path key={d} d={d} className="map-wire" />
              ))}
              {track.lines.map((d) => (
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
              const [label, Icon, sub] = labels[key]
              const order = frame.flow.indexOf(key)
              const value = frame.state[key]
              const here = requestIds.filter(
                (id) => frame.requests[id]?.[0] === key,
              )
              return (
                <button
                  key={key}
                  className="map-station"
                  style={cardSize}
                  aria-haspopup="dialog"
                  aria-current={key === target ? 'step' : undefined}
                  data-used={track.route.has(key)}
                  data-live={showOwners || value !== undefined}
                  data-current={order >= 0}
                  onClick={() => openDefinition(key)}
                >
                  <strong>
                    <Icon size={17} />
                    {label}
                  </strong>
                  <span>{showOwners ? owners[key] : (value ?? sub)}</span>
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
          <div className="map-key">
            <span>Current step</span>
            <span>Used in this case</span>
            <span>Other components</span>
            <span>Click a component for details</span>
          </div>
        </div>
        <SourcePanel code={track.code} frame={frame} />
        <ActivityPanel track={track} position={position} seek={seek} />
        <div className="map-caption" key={frame.title} aria-live="polite">
          <div className="map-path">
            {frame.flow.map((key, i) => (
              <span key={key}>
                {i > 0 && <ArrowRight size={14} />}
                {labels[key][0]}
              </span>
            ))}
          </div>
          <h2>{frame.title}</h2>
          <p>{frame.detail}</p>
          {showOwners && (
            <p className="map-owners">
              The Node.js process contains the main thread, the libuv pool and
              any JS workers. The main thread runs V8 and the event loop. Native
              bindings connect Node APIs to compiled code. The OS manages
              sockets and files. The browser and database run outside Node.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
