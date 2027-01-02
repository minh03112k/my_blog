import type { RuntimeTerm } from '../../content/backend-foundations/runtime-glossary'
import { listings, queryTrace, type Strategy } from './queryTrace'

/** Row order is fixed across scenarios. Each station has a glossary entry. */
export const stations = [
  'heap',
  'stack',
  'promise',
  'jobs',
  'driver',
  'api',
  'tick',
  'timer',
  'socket',
  'loop',
  'pool',
  'files',
  'postgres',
  'http',
  'worker',
  'buffer',
] as const satisfies readonly RuntimeTerm[]

/** A station on the shared diagram, including resources outside Node. */
export type Station = (typeof stations)[number]
type State = Readonly<Partial<Record<Station, string>>>
type Flow = readonly [Station, ...Station[]]

/** A snapshot of the relevant state. The last station in the flow receives control or data. */
export type RuntimeStep = {
  readonly flow: Flow
  readonly title: string
  readonly detail: string
  /** Zero-based line in a multiline listing, or undefined when no line is active. */
  readonly line: number | undefined
  readonly state: State
}

function step(
  flow: Flow,
  title: string,
  detail: string,
  state: State,
  line?: number,
): RuntimeStep {
  return { flow, title, detail, state, line }
}

const request = step(
  ['http', 'socket', 'loop', 'api', 'stack'],
  'A asks about seat A7',
  'The OS reports incoming bytes. Through libuv, Node reads the HTTP request and calls the handler on the main thread.',
  {
    http: 'Request A',
    socket: 'Readable',
    loop: 'Poll',
    api: 'HTTP',
    stack: 'lookup()',
  },
)

const send = step(
  ['stack', 'api', 'loop', 'socket', 'http'],
  'A gets the answer',
  'The handler ends the HTTP response. Node hands the bytes to the operating system for delivery to the browser.',
  { stack: 'res.end()', api: 'HTTP', socket: 'Write', http: 'A7 available' },
)

const query = [
  request,
  step(
    ['stack', 'driver', 'api', 'loop', 'socket'],
    'The driver sends SQL',
    'The pg driver writes the query over an open TCP connection. It gives lookup() a pending promise for the rows.',
    {
      stack: 'lookup()',
      driver: 'db.query()',
      api: 'TCP write',
      socket: 'SQL sent',
      promise: 'Pending',
      loop: 'Watch socket',
    },
  ),
  step(
    ['stack', 'heap'],
    'await suspends lookup()',
    'V8 keeps the resume point and the values lookup() needs. Its promise reaction can reach that saved state. There is no job to resume yet.',
    {
      stack: 'Empty',
      heap: 'Saved A',
      promise: 'Pending',
      jobs: 'Empty',
      loop: 'Polling',
      http: 'A waiting',
    },
  ),
  step(
    ['socket', 'postgres'],
    'PostgreSQL checks A7',
    'The database executes the query. The main thread can handle other requests while libuv watches the socket. No pool worker waits for SQL.',
    {
      stack: 'Available',
      heap: 'Saved A',
      promise: 'Pending',
      postgres: 'Checking A7',
      http: 'A waiting',
      loop: 'Polling',
      pool: 'Unused',
    },
  ),
  step(
    ['http', 'socket', 'loop', 'api', 'stack'],
    'B asks for the chart',
    'Node runs a second handler while A waits. The chart is already in memory, so B can get a response immediately.',
    {
      http: 'Request B',
      stack: 'chart()',
      heap: 'Saved A',
      promise: 'Pending',
      postgres: 'Checking A7',
      loop: 'Poll',
    },
  ),
  step(
    send.flow,
    'B receives the chart first',
    'The chart handler writes its response to B’s socket. A is still waiting for PostgreSQL on a different connection.',
    {
      stack: 'res.end()',
      api: 'HTTP',
      socket: 'Write B',
      http: 'B gets chart',
      heap: 'Saved A',
      promise: 'Pending',
      postgres: 'Checking A7',
    },
  ),
  step(
    ['postgres', 'socket'],
    'The reply reaches the OS',
    'B is still on the stack. The kernel can receive bytes now, but the driver needs the JavaScript thread to decode them.',
    {
      socket: 'Readable',
      stack: 'chart()',
      http: 'A waiting',
      heap: 'Saved A',
      promise: 'Pending',
      jobs: 'Empty',
    },
  ),
  step(
    ['socket', 'loop', 'api', 'driver'],
    'The driver decodes the rows',
    'B returns. The loop delivers the reply through Node to the driver. The driver now has the complete result for A.',
    {
      loop: 'Poll',
      driver: 'Rows ready',
      stack: 'pg callback',
      heap: 'Saved A',
      promise: 'Pending',
    },
  ),
  step(
    ['driver', 'promise', 'jobs'],
    'The result schedules a reaction',
    'After the driver forwards the result through its promise chain, the query promise fulfills. V8 queues the job that will resume lookup().',
    { promise: 'Fulfilled', jobs: 'Resume A', heap: 'Saved A', stack: 'Empty' },
  ),
  step(
    ['jobs', 'heap', 'stack'],
    'A resumes after await',
    'V8 restores the saved call. The await expression produces the rows, and lookup() can prepare the HTTP response.',
    {
      stack: 'lookup()',
      jobs: 'Empty',
      heap: 'A restored',
      promise: 'Fulfilled',
    },
  ),
  send,
]

const fileOperations = [
  step(
    ['loop', 'pool', 'files'],
    'A pool worker reads the file',
    'A native worker asks the OS for bytes. A whole file can take several trips through the pool to open, read and close.',
    { pool: 'Reading', files: 'map.svg', stack: 'Available', loop: 'Polling' },
  ),
  step(
    ['files', 'pool', 'loop'],
    'Completion reaches the loop',
    'The worker notifies the event loop on the main thread. The worker can take another job even if the main thread is still running JavaScript.',
    { pool: 'Available', files: 'Read complete', loop: 'Read ready' },
  ),
]

const readFile = [
  step(
    ['stack', 'api', 'loop'],
    'Request the seating chart',
    'fs.readFile saves sendMap as a callback. Node submits native file operations to libuv and the caller can return.',
    { stack: 'getChart()', api: 'fs.readFile', loop: 'Submit read' },
  ),
  ...fileOperations,
  step(
    ['loop', 'api', 'stack'],
    'sendMap runs in V8',
    'Node invokes the callback on the original loop thread. The callback receives an error or the file contents.',
    { stack: 'sendMap()', api: 'Callback', pool: 'Available' },
  ),
  step(
    ['stack', 'api', 'socket', 'http'],
    'Send the chart',
    'The handler sends the file bytes over the client connection. The browser can now display the chart.',
    { stack: 'res.end()', socket: 'Write', http: 'Chart visible' },
  ),
]

const queues = [
  step(
    ['stack', 'api', 'loop'],
    'Schedule a file read',
    'Node saves onRead as the completion callback for fs.readFile and submits the work to libuv.',
    { stack: 'read()', api: 'fs.readFile', loop: 'Submit read' },
  ),
  ...fileOperations,
  step(
    ['loop', 'api', 'stack'],
    'Enter the I/O callback',
    'The file callback schedules a timeout, an immediate, a promise handler and a nextTick callback. The callback keeps running until it returns.',
    { loop: 'Poll', stack: 'onRead()' },
  ),
  step(
    ['stack', 'timer'],
    'Arm two callbacks',
    'setTimeout starts a minimum delay. setImmediate asks Node to run a callback in the check phase after poll.',
    { stack: 'onRead()', timer: '1 ms', loop: 'Check queued' },
  ),
  step(
    ['stack', 'promise', 'jobs'],
    'Queue the promise handler',
    'The promise is already fulfilled. Calling then queues audit in V8. Its turn comes after this callback returns.',
    {
      stack: 'onRead()',
      jobs: 'audit',
      promise: 'Fulfilled',
      timer: 'Armed',
      loop: 'Check queued',
    },
  ),
  step(
    ['stack', 'tick'],
    'Schedule nextTick last',
    'Node puts tick in its own queue. The file callback now returns to Node.',
    {
      stack: 'Empty',
      tick: 'tick',
      jobs: 'audit',
      timer: 'Armed',
      loop: 'Check queued',
    },
  ),
  step(
    ['tick', 'stack'],
    '1. Run tick',
    'At this callback boundary Node drains the nextTick queue before letting V8 drain microtasks.',
    {
      tick: 'Empty',
      stack: 'tick()',
      jobs: 'audit',
      timer: 'Armed',
      loop: 'Check queued',
    },
  ),
  step(
    ['jobs', 'stack'],
    '2. Run audit',
    'V8 drains the microtask queue. Any microtasks that audit adds would run in this same checkpoint.',
    {
      stack: 'audit()',
      tick: 'Empty',
      jobs: 'Empty',
      timer: 'Armed',
      loop: 'Check queued',
    },
  ),
  step(
    ['loop', 'stack'],
    '3. Run the immediate',
    'Because the code scheduled both callbacks inside I/O, check runs before the new timer. Startup code can have a different order.',
    { stack: 'immediate()', loop: 'Check', timer: 'Armed' },
  ),
  step(
    ['timer', 'loop', 'stack'],
    '4. Run the timer',
    'Once the delay has elapsed and Node reaches timers, the timeout callback runs. The output is tick, audit, immediate, timeout.',
    { stack: 'timeout()', loop: 'Timers', timer: 'Due' },
  ),
]

const healthCheck = step(
  ['http', 'socket', 'loop', 'api', 'stack'],
  'The health check starts at 20 ms',
  'The main thread is available when the request arrives. It spends 10 ms on the check while the worker calculates the report.',
  { worker: 'Calculating', stack: 'health()', http: 'Checking', loop: 'Poll' },
)

const blocking = [
  step(
    ['stack', 'promise', 'jobs'],
    'Schedule the calculation',
    'The cart is already in memory. Calling then on a fulfilled promise queues the report as a microtask.',
    { stack: 'request()', promise: 'Fulfilled', jobs: 'report' },
  ),
  step(
    ['jobs', 'stack'],
    'The calculation takes 100 ms',
    'V8 starts the JavaScript calculation on the main thread. Neither a promise nor an async function sends that calculation to another thread.',
    {
      stack: 'report()',
      jobs: 'Empty',
      loop: 'Busy',
      worker: 'Unused',
      pool: 'Unused',
    },
  ),
  step(
    ['http', 'socket'],
    'A health check arrives at 20 ms',
    'The OS receives the request. The event loop cannot call its handler until the calculation returns.',
    { http: 'Waiting', socket: 'Readable', stack: 'report()', loop: 'Busy' },
  ),
  step(
    ['socket', 'loop', 'api', 'stack'],
    'The health check starts at 100 ms',
    'The report finishes. The check waited 80 ms before its 10 ms handler could start.',
    { http: 'Checking', stack: 'health()', loop: 'Poll' },
  ),
  step(
    ['stack', 'api', 'socket', 'http'],
    'The reply leaves at 110 ms',
    'The health check took 90 ms from arrival to response. Switch to Worker thread to see what changes when the CPU work moves.',
    { http: '90 ms total', socket: 'Write', stack: 'res.end()' },
  ),
]

const offload = [
  step(
    ['stack', 'api', 'worker'],
    'Start a JavaScript worker',
    'Node starts a Worker with its own V8 isolate and event loop. This example assumes a free CPU core and 15 ms of startup time.',
    {
      stack: 'request()',
      api: 'new Worker',
      worker: 'Starting',
      pool: 'Unused',
    },
  ),
  step(
    ['worker'],
    'The worker starts at 15 ms',
    'The report needs 100 ms of CPU time. The main thread can now handle other requests in parallel.',
    { stack: 'Available', worker: 'Calculating', loop: 'Polling' },
  ),
  healthCheck,
  step(
    ['stack', 'api', 'socket', 'http'],
    'The check finishes at 30 ms',
    'The client waited just 10 ms. The separate worker is still calculating the report.',
    {
      http: '10 ms total',
      worker: 'Calculating',
      socket: 'Write',
      stack: 'res.end()',
    },
  ),
  step(
    ['worker', 'loop', 'api', 'stack'],
    'The report arrives at 115 ms',
    'The worker posts a message. Node invokes the message listener on the main thread. Startup added 15 ms to the report but freed the server to answer the check.',
    { worker: 'Done', loop: 'Message', stack: 'onMessage()' },
  ),
]

const stream = [
  step(
    ['stack', 'buffer'],
    'An export writes two chunks',
    'Each turn the producer can write two chunks and the destination finishes one from the previous turn. This writable signals pressure at four chunks.',
    { stack: 'export()', buffer: '2 queued' },
  ),
  step(
    ['buffer', 'api', 'socket'],
    'One chunk leaves the buffer',
    'The connection accepts a chunk. The producer adds two more in turn two, leaving three in flight.',
    { buffer: '3 queued', socket: 'Sending', stack: 'export()' },
  ),
  step(
    ['buffer', 'stack', 'heap'],
    'write() returns false',
    'Turn three reaches the high water mark. The stream accepted the last chunk. The producer stops writing and registers a drain listener.',
    { stack: 'Available', buffer: '4 queued', heap: 'Listener' },
  ),
  step(
    ['buffer', 'api', 'socket', 'http'],
    'The consumer catches up',
    'As the browser reads data, the OS can accept more writes. The producer waits. Ignoring the signal to slow down would let the buffer grow.',
    {
      http: 'Receiving',
      buffer: '1 left',
      socket: 'Sending',
      stack: 'Available',
      heap: 'Listener',
    },
  ),
  step(
    ['socket', 'loop', 'api', 'buffer'],
    'The last write completes',
    'The OS accepts the last bytes for delivery. The event loop passes the completion to Node, and the writable has no outstanding data. The browser may still be receiving it.',
    {
      socket: 'Sent to OS',
      loop: 'Write ready',
      buffer: 'Empty',
      heap: 'Listener',
    },
  ),
  step(
    ['api', 'stack', 'buffer'],
    'drain resumes the producer',
    'The stream emits drain. The listener can write the next batch without resending the chunk already accepted.',
    { stack: 'onDrain()', buffer: '2 queued' },
  ),
]

const timeout = [
  step(
    ['stack', 'api', 'loop', 'socket'],
    'Start an outbound fetch',
    'The remote service needs 800 ms. The caller passes an AbortSignal to fetch and sets a 300 ms timeout.',
    {
      stack: 'fetch()',
      socket: 'Request sent',
      promise: 'Pending',
      timer: '300 ms',
    },
  ),
  step(
    ['stack', 'heap'],
    'The caller waits at await',
    'The request is still in flight. V8 saves the caller and Node can process other work.',
    {
      stack: 'Empty',
      heap: 'Saved call',
      socket: 'Waiting',
      timer: 'Armed',
      promise: 'Pending',
    },
  ),
  step(
    ['timer', 'loop', 'stack'],
    'The deadline arrives',
    'Assume the loop is free at 300 ms. The timeout callback calls controller.abort().',
    {
      timer: 'Due',
      stack: 'abort()',
      loop: 'Timers',
      socket: 'Waiting',
      promise: 'Pending',
    },
  ),
  step(
    ['stack', 'api', 'socket'],
    'Cancel the local request',
    'Fetch stops waiting for this response. The remote service can still finish its work. Racing a timer alone would leave the local request running too.',
    { socket: 'Cancelled', heap: 'Saved call', api: 'AbortSignal' },
  ),
  step(
    ['api', 'promise', 'jobs'],
    'Fetch rejects',
    'The rejected promise schedules the error branch of the paused function.',
    { promise: 'Rejected', jobs: 'Resume catch', heap: 'Saved call' },
  ),
  step(
    ['jobs', 'heap', 'stack'],
    'Handle the failure',
    'V8 resumes the caller by throwing at await. The catch block can send a timeout response and clear the timer.',
    { stack: 'catch', jobs: 'Empty', promise: 'Rejected' },
  ),
]

const listeners = [
  step(
    ['http', 'socket', 'loop', 'stack'],
    'A client connects',
    'The request handler subscribes to updates on a long-lived event emitter.',
    { stack: 'connect()', http: 'Connected', loop: 'Poll' },
  ),
  step(
    ['stack', 'heap'],
    'A listener captures the session',
    'The emitter keeps a reference to the listener. The listener closes over the session, so V8 can still reach it.',
    { heap: 'Session held', stack: 'bus.on()' },
  ),
  step(
    ['socket', 'loop', 'stack'],
    'The client disconnects',
    'Node calls the close handler. Leaving the listener registered would keep the session alive even though the socket closed.',
    {
      stack: 'onClose()',
      heap: 'Session held',
      http: 'Disconnected',
      socket: 'Closed',
    },
  ),
  step(
    ['stack', 'heap'],
    'Remove the listener',
    'bus.off removes the reference. With no other path to the session, V8 can reclaim its memory during a later garbage collection.',
    { stack: 'bus.off()', heap: 'Collectible', http: 'Disconnected' },
  ),
]

const motionPaths = {
  send: ['stack', 'driver', 'api', 'loop', 'socket', 'postgres'],
  save: ['stack', 'heap'],
  reply: ['postgres', 'socket', 'loop'],
  resolve: ['loop', 'api', 'driver', 'promise', 'jobs'],
  queue: ['jobs'],
  resume: ['jobs', 'heap', 'stack'],
} as const satisfies Record<string, Flow>

type QueryFrame = ReturnType<typeof queryTrace>['frames'][number]

function queryPath(frame: QueryFrame): Flow {
  // A Promise.all input handler stores its value before the combined promise can resume load().
  if (frame.motion === 'resume' && frame.active === 'jobs')
    return frame.job ? ['stack', 'promise', 'jobs'] : ['jobs', 'stack']
  if (frame.motion) return motionPaths[frame.motion]
  return frame.active === 'postgres' ? ['postgres'] : ['stack']
}

function promiseStatus(frame: QueryFrame, strategy: Strategy): string {
  const ready = Object.values(frame.states).filter(
    (state) => state === 'Fulfilled',
  ).length
  if (strategy !== 'Promise.all') return ready + ' of 2 ready'
  if (ready < 2) return ready + ' of 2 inputs'
  const storesLast = frame.motion === 'resume' && frame.active === 'jobs'
  return storesLast || !frame.saved.length ? 'Pair fulfilled' : 'Pair pending'
}

function heapStatus(frame: QueryFrame, strategy: Strategy): string {
  const paused = frame.saved.map((call) => call.promise).join(' + ')
  if (frame.motion !== 'resume' || frame.active !== 'v8')
    return paused ? paused + ' paused' : 'None paused'
  const restored = strategy === 'Promise.all' ? 'Both' : frame.current
  return restored + ' resumed' + (paused ? ' · ' + paused + ' paused' : '')
}

function queries(strategy: Strategy): RuntimeStep[] {
  return queryTrace(strategy, false).frames.map((frame) => {
    const running = Object.values(frame.states).filter(
      (state) => state === 'Running',
    ).length
    return step(
      queryPath(frame),
      frame.time + ' ms · ' + frame.title,
      frame.detail,
      {
        stack: frame.stack.at(-1) ?? 'Empty',
        heap: heapStatus(frame, strategy),
        jobs: frame.job ?? 'Empty',
        postgres: running + ' running',
        promise: promiseStatus(frame, strategy),
        socket:
          frame.motion === 'reply'
            ? frame.current + ' reply'
            : running
              ? 'Watching'
              : 'Idle',
      },
      frame.line,
    )
  })
}

// SAFETY: listings is a fixed object literal keyed by Strategy. Object.keys loses the literal keys.
const strategies = Object.keys(listings) as Strategy[]

/** Each use case runs on the same diagram. The three query strategies share the existing lab clock. */
export const runtimeScenarios: readonly {
  readonly name: string
  readonly code: string | readonly string[]
  readonly steps: readonly RuntimeStep[]
}[] = [
  { name: 'Seat lookup', code: 'await db.query(sql)', steps: query },
  {
    name: 'File read',
    code: "fs.readFile('map.svg', sendMap)",
    steps: readFile,
  },
  {
    name: 'Callback order',
    code: 'onRead() · nextTick, promises, immediate, timer',
    steps: queues,
  },
  {
    name: 'CPU on main thread',
    code: 'cartPromise.then(report)',
    steps: blocking,
  },
  { name: 'Worker thread', code: "new Worker('./report.js')", steps: offload },
  { name: 'Stream backpressure', code: 'output.write(chunk)', steps: stream },
  { name: 'Fetch timeout', code: 'fetch(url, { signal })', steps: timeout },
  {
    name: 'Listener cleanup',
    code: "bus.off('update', onUpdate)",
    steps: listeners,
  },
  ...strategies.map((strategy) => ({
    name: 'Queries · ' + strategy,
    code: listings[strategy],
    steps: queries(strategy),
  })),
]
