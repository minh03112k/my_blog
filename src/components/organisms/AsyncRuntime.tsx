import { useEffect, useId, useRef, useState, type ReactElement } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import './AsyncRuntime.css'

const routes = {
  start: ['v8', ''],
  api: ['api', 'M163 64 H235'],
  submit: ['loop', 'M309 88 Q309 141 282 141'],
  send: ['socket', 'M150 166 C150 199 76 175 76 216'],
  query: ['postgres', 'M76 264 V304'],
  reply: ['socket', 'M112 304 V264'],
  readable: ['loop', 'M112 216 C112 196 183 205 183 166'],
  enqueue: ['pool', 'M217 166 C217 205 288 196 288 216'],
  read: ['files', 'M288 264 V304'],
  bytes: ['pool', 'M324 304 V264'],
  complete: ['loop', 'M324 216 C324 175 250 199 250 166'],
  callback: ['v8', 'M118 141 Q91 141 91 88'],
  schedule: ['jobs', 'M163 53 H235'],
  microtask: ['v8', 'M237 75 H165'],
} as const

type Route = keyof typeof routes
type Frame = readonly [
  route: Route,
  main: string,
  title: string,
  detail: string,
]
type Example = {
  readonly label: string
  readonly code: string
  readonly frames: readonly [Frame, ...Frame[]]
}

const seat: Example = {
  label: 'Seat query',
  code: 'db.query(sql, sendSeat)',
  frames: [
    [
      'start',
      'Running A',
      'V8 runs the booking code',
      'Browser A asks about seat A7. V8 executes the JavaScript that calls a PostgreSQL driver. The driver remembers sendSeat for the reply.',
    ],
    [
      'api',
      'Running A',
      'The driver writes to a socket',
      'The driver turns the query into bytes and uses Node’s networking API. A socket is the endpoint of an open connection to the database.',
    ],
    [
      'submit',
      'Starting I/O',
      'Node calls libuv',
      'Node’s native code asks libuv to write the bytes and watch the socket for a reply. The JavaScript call returns without a seat result.',
    ],
    [
      'send',
      'Available',
      'The OS handles the connection',
      'The operating system sends the bytes over the network. The loop can monitor many sockets this way. No pool thread has to sit and wait for A.',
    ],
    [
      'query',
      'Running B',
      'PostgreSQL checks A7',
      'The database server executes the query. Meanwhile V8 runs a second request, B, for a seating chart already in memory.',
    ],
    [
      'reply',
      'Running B',
      'The reply arrives while B runs',
      'The OS receives the database bytes. A’s result can be ready on the socket even though B still has the JavaScript thread.',
    ],
    [
      'readable',
      'Handling I/O',
      'The event loop gets control back',
      'B returns. The loop checks the OS for activity. On this Linux server the socket is readable, so libuv reads the available bytes and passes them to Node.',
    ],
    [
      'callback',
      'Running A',
      'V8 runs the result handler',
      'Node delivers the bytes to the driver. Once it has the complete result, the driver calls sendSeat on the main thread. Browser A gets its answer.',
    ],
  ],
}

const file: Example = {
  label: 'File read',
  code: "fs.readFile('map.svg', sendMap)",
  frames: [
    [
      'start',
      'Running A',
      'V8 runs the file request',
      'Browser A asks for a seating chart that is stored in a file. V8 runs the request handler, which calls fs.readFile.',
    ],
    [
      'api',
      'Running A',
      'Node records the callback',
      'The file API keeps sendMap so it can deliver the bytes or an error later. The calling JavaScript can return before the file is ready.',
    ],
    [
      'submit',
      'Starting I/O',
      'Node submits file work to libuv',
      'A regular file read can keep its calling thread waiting. Node uses libuv to put that work on a different thread.',
    ],
    [
      'enqueue',
      'Available',
      'A pool worker takes the job',
      'The pool is a limited set of native threads. An available worker takes the file operation. If all are busy, this job waits for one to become free.',
    ],
    [
      'read',
      'Running B',
      'The worker calls the OS',
      'The worker asks the operating system for file data. It can wait for storage while V8 serves B on the main thread. The OS may already have the bytes in memory.',
    ],
    [
      'bytes',
      'Running B',
      'The OS returns bytes to the worker',
      'A worker finishes the file operation and reports completion to the loop. The worker can take another job even if B is still running.',
    ],
    [
      'complete',
      'Handling I/O',
      'The loop processes completion',
      'B returns. The loop can now deliver completed work to Node. A full readFile may need several trips through the pool to open, read and close the file.',
    ],
    [
      'callback',
      'Running A',
      'V8 calls sendMap',
      'After the final operation, Node invokes sendMap on the main thread. Your JavaScript sends the chart to A. The file worker never runs sendMap.',
    ],
  ],
}

const price: Example = {
  label: 'Promise',
  code: 'cartPromise.then(priceCart)',
  frames: [
    [
      'start',
      'Running A',
      'V8 already has the cart',
      'A asks for a price. The ticket data is in memory. This promise already has its value, so there is no network or file operation to start.',
    ],
    [
      'schedule',
      'Running A',
      'V8 queues the calculation',
      'Calling then schedules priceCart as a microtask, a JavaScript job that runs after the current code finishes. Nothing has been sent to the thread pool.',
    ],
    [
      'microtask',
      'Pricing A',
      'The calculation still uses V8',
      'When the current code returns, V8 runs priceCart. Suppose it takes 100 ms. Browser B can send a request, but its JavaScript must wait.',
    ],
    [
      'start',
      'Available',
      'The main thread is free again',
      'Once the calculation and other pending microtasks finish, Node can handle B. A promise changes when a function runs. It gives that function no extra thread.',
    ],
  ],
}

const examples = [seat, file, price]

const stations = [
  ['v8', 91, 64, 144, 'V8', 'JavaScript'],
  ['jobs', 309, 64, 144, 'V8 queue', 'Microtasks'],
  ['api', 309, 64, 144, 'Node APIs', 'Native code'],
  ['loop', 200, 141, 164, 'libuv', 'Event loop'],
  ['socket', 94, 240, 160, 'OS network', 'TCP socket'],
  ['postgres', 94, 328, 160, 'PostgreSQL', 'Database server'],
  ['pool', 306, 240, 160, 'Thread pool', 'libuv workers'],
  ['files', 306, 328, 160, 'OS file system', 'Cache or disk'],
] as const

function RuntimeMap({
  example,
  frame,
}: {
  readonly example: Example
  readonly frame: Frame
}): ReactElement {
  const marker = useId()
  const [active] = routes[frame[0]]
  const servingB = frame[1] === 'Running B'
  return (
    <svg viewBox="0 0 400 365" className="async-map" aria-hidden="true">
      <defs>
        <marker
          id={marker}
          markerWidth="6"
          markerHeight="6"
          orient="auto"
          refX="5"
          refY="3"
        >
          <path d="M0 0L6 3L0 6Z" fill="context-stroke" />
        </marker>
      </defs>
      <rect
        className="async-main"
        x="5"
        y="4"
        width="390"
        height="176"
        rx="14"
      />
      <text x="18" y="28">
        Main thread
      </text>
      <text
        x="381"
        y="28"
        textAnchor="end"
        className="async-status"
        data-serving={servingB}
      >
        {frame[1]}
      </text>
      {example.frames.map(([key]) => {
        const [, d] = routes[key]
        if (!d) return null
        const selected = key === frame[0]
        return (
          <g key={key} className="async-wire" data-active={selected}>
            <path d={d} markerEnd={'url(#' + marker + ')'} />
            {selected && (
              <g key={frame[2]} className="async-packet">
                <path d={d} pathLength={1} />
                <path d={d} pathLength={1} />
              </g>
            )}
          </g>
        )
      })}
      {stations.map(([key, x, y, w, name, job]) => {
        if (
          (key === 'jobs' && example !== price) ||
          (key === 'api' && example === price)
        )
          return null
        const otherRequest = key === 'v8' && servingB
        const used = example.frames.some(([route]) => routes[route][0] === key)
        return (
          <g
            key={key}
            transform={'translate(' + x + ' ' + y + ')'}
            textAnchor="middle"
            className="async-station"
            data-active={active === key}
            data-used={used}
            data-serving={otherRequest}
          >
            <rect x={-w / 2} y={-24} width={w} height="48" rx="9" />
            {(otherRequest ||
              (active === 'v8' &&
                key === 'v8' &&
                frame[1] !== 'Available')) && (
              <rect
                className="async-pulse"
                x={-w / 2 - 3}
                y={-27}
                width={w + 6}
                height="54"
                rx="11"
                pathLength="1"
              />
            )}
            <text y="-3">{name}</text>
            <text y="16">{otherRequest ? 'Serving B' : job}</text>
          </g>
        )
      })}
      <text className="async-branch" x="200" y="289" textAnchor="middle">
        {example === seat
          ? 'Pool unused'
          : example === file
            ? 'Native file I/O'
            : 'No I/O needed'}
      </text>
    </svg>
  )
}

const frameMs = 6000

/** Trace one operation from JavaScript to its executor and back. */
export function AsyncRuntime(): ReactElement {
  const [example, setExample] = useState(seat)
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'manual' | 'playing' | 'paused'>('manual')
  const frame = example.frames[step] ?? example.frames[0]
  const last = step === example.frames.length - 1
  const playing = mode === 'playing'
  const remaining = useRef(frameMs)
  useEffect(() => {
    remaining.current = frameMs
  }, [example, step])
  useEffect(() => {
    if (!playing) return
    const started = performance.now()
    const timer = window.setTimeout(() => {
      if (step === example.frames.length - 2) setMode('manual')
      setStep(step + 1)
    }, remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - started),
      )
    }
  }, [example, playing, step])
  function seek(next: number) {
    setMode('manual')
    setStep(next)
  }
  return (
    <figure className="loop-figure async-trace" data-mode={mode}>
      <figcaption>Who does the work?</figcaption>
      <fieldset aria-label="Choose an operation">
        {examples.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={example === item}
            onClick={() => {
              setExample(item)
              seek(0)
            }}
          >
            {item.label}
          </button>
        ))}
      </fieldset>
      <div className="async-code">
        <code>{example.code}</code>
      </div>
      <RuntimeMap example={example} frame={frame} />
      <div className="async-controls">
        <button
          type="button"
          onClick={() => {
            if (last) setStep(0)
            if (mode === 'manual') remaining.current = frameMs
            setMode(playing ? 'paused' : 'playing')
          }}
        >
          {last ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          {last ? 'Replay' : playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          aria-label="Previous handoff"
          disabled={step === 0}
          onClick={() => seek(step - 1)}
        >
          <ChevronLeft />
        </button>
        <span>
          {step + 1} / {example.frames.length}
        </span>
        <button type="button" disabled={last} onClick={() => seek(step + 1)}>
          Next
          <ChevronRight />
        </button>
      </div>
      <div className="async-progress" aria-hidden="true">
        {example.frames.map(([, , title], i) => (
          <span key={title} data-past={i < step} data-now={i === step}>
            {i === step && mode !== 'manual' && (
              <i style={{ animationDuration: frameMs + 'ms' }} />
            )}
          </span>
        ))}
      </div>
      <div className="async-caption" aria-live="polite" aria-atomic="true">
        <strong>{frame[2]}</strong>
        {frame[3]}
      </div>
    </figure>
  )
}
