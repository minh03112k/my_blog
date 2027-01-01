import { useEffect, useId, useRef, useState, type ReactElement } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { QueryComparison } from './QueryComparison'
import { queryTrace, type Strategy } from './queryTrace'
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
  callDriver: ['driver', 'M74 88 V118'],
  write: ['api', 'M74 168 V198'],
  watch: ['loop', 'M164 235 H235'],
  suspend: ['promise', 'M163 75 C184 75 173 155 236 155'],
  outbound: ['socket', 'M291 248 V304'],
  lookup: ['postgres', 'M237 316 H165'],
  response: ['socket', 'M163 340 H235'],
  wake: ['loop', 'M326 304 V248'],
  deliver: ['api', 'M237 211 H165'],
  parse: ['driver', 'M109 199 V169'],
  resolve: ['jobs', 'M163 130 C222 130 200 75 236 75'],
  queue: ['jobs', 'M309 119 V89'],
  schedule: ['jobs', 'M163 53 H235'],
  microtask: ['v8', 'M237 75 H165'],
} as const

type Route = keyof typeof routes
type Frame = readonly [
  route: Route,
  main: string,
  title: string,
  detail: string,
  queryState?: 'Pending' | 'Fulfilled',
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

const awaited: Example = {
  label: 'Await query',
  code: 'const result = await db.query(sql)',
  frames: [
    [
      'start',
      'Running A',
      'V8 calls lookup()',
      'Browser A wants seat A7. V8 starts the async function. It must evaluate db.query(sql) before it can await the result.',
    ],
    [
      'callDriver',
      'Running A',
      'The driver creates a promise',
      'db is a connected node-postgres client. Its JavaScript driver creates a promise and keeps the functions that can resolve it with a result or reject it with an error.',
      'Pending',
    ],
    [
      'write',
      'Running A',
      'Node writes the query',
      'The driver passes the SQL bytes to Node’s networking API. The connection to PostgreSQL is already open.',
      'Pending',
    ],
    [
      'watch',
      'Starting I/O',
      'libuv watches the socket',
      'Node uses libuv to send the bytes and listen for activity on the socket. The driver returns a pending promise to lookup().',
      'Pending',
    ],
    [
      'suspend',
      'Pausing A',
      'V8 saves where to resume',
      'At await, V8 saves the local variables and the place to continue. It attaches success and error handlers to the promise. Only lookup() pauses. There is no resume job in the queue yet.',
      'Pending',
    ],
    [
      'outbound',
      'Available',
      'The request handler returns',
      'The caller can continue. Once it returns, the main thread is free. The OS handles network traffic without a libuv worker waiting for a response.',
      'Pending',
    ],
    [
      'lookup',
      'Running B',
      'PostgreSQL checks A7',
      'The database executes the SQL while V8 handles visitor B. The saved handlers stay on the promise. V8 has no need to keep checking it.',
      'Pending',
    ],
    [
      'response',
      'Running B',
      'Bytes arrive while B runs',
      'The OS has received the reply. The driver still needs the main thread to read the result. A’s promise is still pending.',
      'Pending',
    ],
    [
      'wake',
      'Handling I/O',
      'The event loop sees the reply',
      'B returns. The event loop polls the OS and learns the socket is readable. libuv reads the available bytes.',
      'Pending',
    ],
    [
      'deliver',
      'Handling I/O',
      'Node delivers the bytes',
      'Node passes the incoming data to the driver’s JavaScript listener. This example shows the last piece of the reply.',
      'Pending',
    ],
    [
      'parse',
      'Driver callback',
      'The driver decodes the rows',
      'V8 runs the driver’s callback. It turns the database messages into a JavaScript result with a rows array. The first row contains A7.',
      'Pending',
    ],
    [
      'resolve',
      'Driver callback',
      'The driver calls resolve(result)',
      'This fulfills the driver’s internal promise. V8 queues a job to pass the result through the driver’s error-handling chain. The promise returned to lookup() is still pending.',
      'Pending',
    ],
    [
      'queue',
      'Microtasks',
      'V8 queues the saved continuation',
      'The callback has returned. Node lets V8 drain microtasks. A job forwards the result, fulfilling the query promise. V8 queues the saved success handler. lookup() is still paused.',
      'Fulfilled',
    ],
    [
      'microtask',
      'Resuming A',
      'V8 runs the next line',
      'When that job reaches the front of the queue, V8 restores lookup(). The await expression produces the result. Returning its first row fulfills the separate promise that lookup() gave its caller.',
      'Fulfilled',
    ],
  ],
}

const examples = [awaited, seat, file, price]

const terms = {
  v8: ['V8', 'Executes JavaScript and restores paused functions.'],
  jobs: [
    'Microtask queue',
    'Holds jobs ready to run, including the code after await.',
  ],
  api: [
    'Node APIs',
    'Connect JavaScript to native operations such as socket reads.',
  ],
  driver: [
    'Database driver',
    'Turns SQL into messages and replies into JavaScript values.',
  ],
  promise: ['Query promise', 'Holds the outcome and remembers who needs it.'],
  loop: ['libuv event loop', 'Checks for I/O and delivers ready work to Node.'],
  socket: ['TCP socket', 'Carries bytes between Node and the database.'],
  postgres: ['PostgreSQL', 'Runs SQL on the database server.'],
  pool: [
    'Thread pool',
    'Runs native jobs that could keep the main thread waiting.',
  ],
  files: ['File system', 'Provides file data from memory or storage.'],
} as const

type Term = keyof typeof terms
type Station = readonly [Term, number, number, number, string, string]

const queryStations: readonly Station[] = [
  ['v8', 91, 64, 144, 'V8', 'JavaScript'],
  ['jobs', 309, 64, 144, 'V8 queue', 'Microtasks'],
  ['driver', 91, 143, 144, 'pg driver', 'JavaScript'],
  ['promise', 309, 143, 144, 'Query promise', 'Awaited value'],
  ['api', 91, 223, 144, 'Node APIs', 'Native code'],
  ['loop', 309, 223, 144, 'libuv', 'Event loop'],
  ['postgres', 91, 328, 144, 'PostgreSQL', 'Database server'],
  ['socket', 309, 328, 144, 'OS network', 'TCP socket'],
]

const stations: readonly Station[] = [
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
  explain,
}: {
  readonly example: Example
  readonly frame: Frame
  readonly explain: (term: Term, role: string) => void
}): ReactElement {
  const marker = useId()
  const [preview, setPreview] = useState<Term | null>(null)
  const query = example === awaited
  const visible = query ? queryStations : stations
  const [active] = routes[frame[0]]
  const term = preview ?? active
  const servingB = frame[1] === 'Running B'
  return (
    <div
      className="async-explorer"
      onPointerLeave={(event) => {
        if (!event.currentTarget.contains(document.activeElement))
          setPreview(null)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null)
      }}
    >
      <svg
        viewBox="0 0 400 365"
        className="async-map"
        aria-label="Runtime components"
      >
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
          height={query ? 264 : 176}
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
        {visible.map(([key, x, y, w, name, job]) => {
          if (
            (key === 'jobs' && !query && example !== price) ||
            (key === 'api' && example === price)
          )
            return null
          const otherRequest = key === 'v8' && servingB
          let subtitle = job
          if (otherRequest) subtitle = 'Serving B'
          if (key === 'promise') subtitle = frame[4] ?? 'Not created'
          if (key === 'jobs' && query) {
            subtitle = 'Empty'
            if (frame[0] === 'resolve') subtitle = 'Forward result'
            if (frame[0] === 'queue') subtitle = 'Resume lookup'
          }
          const used = example.frames.some(
            ([route]) => routes[route][0] === key,
          )
          return (
            <g
              key={key}
              transform={'translate(' + x + ' ' + y + ')'}
              textAnchor="middle"
              className="async-station"
              data-preview={key === preview}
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
              <text y="16">{subtitle}</text>
              <foreignObject x={-w / 2} y={-24} width={w} height="48">
                <button
                  type="button"
                  aria-label={terms[key][0] + ' definition'}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') setPreview(key)
                  }}
                  onFocus={() => setPreview(key)}
                  onClick={() => {
                    setPreview(null)
                    const action = example.frames.find(
                      ([route]) => routes[route][0] === key,
                    )
                    explain(
                      key,
                      key === active
                        ? frame[3]
                        : (action?.[3] ??
                            'This example does not use this component.'),
                    )
                  }}
                />
              </foreignObject>
            </g>
          )
        })}
        <text
          className="async-branch"
          x={query ? 145 : 200}
          y="289"
          textAnchor="middle"
        >
          {query
            ? 'Network connection'
            : example === seat
              ? 'Pool unused'
              : example === file
                ? 'Native file I/O'
                : 'No I/O needed'}
        </text>
      </svg>
      <div className="async-definition">
        <span aria-live="polite">
          <strong>{terms[term][0]}</strong> · {terms[term][1]}
        </span>
      </div>
    </div>
  )
}

const frameMs = 6000

/** Trace one operation from JavaScript to its executor and back. */
export function AsyncRuntime(): ReactElement {
  const [example, setExample] = useState<Example | undefined>()
  const [strategy, setStrategy] = useState<Strategy>('Promise.all')
  const [fastSeat, setFastSeat] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [expanded, setExpanded] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const expandButton = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'manual' | 'playing' | 'paused'>('manual')
  const frame = example && (example.frames[step] ?? example.frames[0])
  const trace = queryTrace(strategy, fastSeat)
  const count = example?.frames.length ?? trace.frames.length
  const last = step === count - 1
  const playing = mode === 'playing'
  const remaining = useRef(frameMs)
  useEffect(() => {
    remaining.current = frameMs
  }, [example, step])
  useEffect(() => {
    if (!playing) return
    const started = performance.now()
    const timer = window.setTimeout(() => {
      if (step === count - 2) setMode('manual')
      setStep(step + 1)
    }, remaining.current / speed)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - started) * speed,
      )
    }
  }, [count, playing, speed, step])
  function seek(next: number) {
    setMode('manual')
    setStep(next)
  }
  function pause() {
    if (playing) setMode('paused')
  }
  function explain(key: Term, role: string) {
    pause()
    if (expanded) {
      setExpanded(false)
      dialog.current?.close()
    }
    void navigate('?section=runtime-' + key, { state: { runtimeRole: role } })
  }
  function toggleView() {
    setExpanded(!expanded)
  }
  useEffect(() => {
    if (expanded) {
      dialog.current?.showModal()
      expandButton.current?.focus()
    } else if (dialog.current?.open) {
      dialog.current.close()
      expandButton.current?.focus()
    }
  }, [expanded])
  const player = (
    <div className="async-player" data-mode={mode}>
      <div className="async-header">
        <strong>
          {example ? 'Who does the work?' : 'What appears first?'}
        </strong>
        <select
          aria-label="Runtime example"
          value={example?.label ?? ''}
          onChange={(event) => {
            setExample(
              examples.find((item) => item.label === event.target.value),
            )
            seek(0)
          }}
        >
          <option value="">Two queries</option>
          {examples.map((item) => (
            <option key={item.label}>{item.label}</option>
          ))}
        </select>
        <button
          type="button"
          ref={expandButton}
          aria-label={expanded ? 'Exit focus mode' : 'Focus mode'}
          onClick={toggleView}
        >
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      {!example || !frame ? (
        <QueryComparison
          step={step}
          strategy={strategy}
          trace={trace}
          onStrategy={(item) => {
            if (item === strategy) return
            const next = queryTrace(item, fastSeat)
            // Keep equivalent reply milestones aligned when comparing strategies.
            const target = last
              ? next.frames.length - 1
              : step < trace.waiting
                ? 0
                : step === trace.secondReply - 1
                  ? next.secondReply - 1
                  : step < trace.secondReply
                    ? Math.min(
                        next.secondReply - 1,
                        next.waiting + step - trace.waiting,
                      )
                    : Math.min(
                        next.frames.length - 1,
                        next.secondReply + step - trace.secondReply,
                      )
            seek(target)
            setStrategy(item)
          }}
          onSwap={() => {
            pause()
            setFastSeat(!fastSeat)
          }}
          explain={explain}
        />
      ) : (
        <>
          <div className="async-code">
            {example === awaited ? (
              <code>
                <span>async function lookup() {'{'}</span>
                <span data-line={frame[0] !== 'microtask'}>
                  {' '}
                  {example.code}
                </span>
                <span data-line={frame[0] === 'microtask'}>
                  {' '}
                  return result.rows[0]
                </span>
                <span>{'}'}</span>
              </code>
            ) : (
              <code>{example.code}</code>
            )}
          </div>
          <RuntimeMap
            key={example.label}
            example={example}
            frame={frame}
            explain={explain}
          />
          <div className="async-caption" aria-live="polite" aria-atomic="true">
            <strong>{frame[2]}</strong>
            {frame[3]}
          </div>
        </>
      )}
      <div className="async-seek">
        <input
          type="range"
          aria-label="Walkthrough step"
          min={1}
          max={count}
          value={step + 1}
          onChange={(event) => seek(event.target.valueAsNumber - 1)}
        />
        <span>
          {step + 1} / {count}
        </span>
      </div>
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
        <button type="button" disabled={last} onClick={() => seek(step + 1)}>
          Next
          <ChevronRight />
        </button>
        <button
          type="button"
          aria-label="Reset walkthrough"
          onClick={() => seek(0)}
        >
          <RotateCcw />
        </button>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(event) => setSpeed(Number(event.target.value))}
        >
          {[0.5, 1, 1.5, 2].map((rate) => (
            <option value={rate} key={rate}>
              {rate}×
            </option>
          ))}
        </select>
      </div>
    </div>
  )
  return (
    <figure
      id="async-map"
      aria-label="Who does the work?"
      className="loop-figure async-trace"
    >
      {!expanded && player}
      <dialog
        ref={dialog}
        aria-label="Runtime focus mode"
        onCancel={(event) => {
          event.preventDefault()
          setExpanded(false)
        }}
      >
        {expanded && player}
      </dialog>
    </figure>
  )
}
