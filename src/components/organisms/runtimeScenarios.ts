import type { RuntimeTerm } from '../../content/backend-foundations/runtime-glossary'
import { listings, queryTrace, type Query, type Strategy } from './queryTrace'

/** The parts of the shared diagram, grouped by zone. Each station has a glossary entry. */
export const stations = [
  'http',
  'socket',
  'postgres',
  'files',
  'api',
  'loop',
  'driver',
  'timer',
  'buffer',
  'stack',
  'heap',
  'promise',
  'jobs',
  'tick',
  'worker',
  'pool',
] as const satisfies readonly RuntimeTerm[]

/** A station on the shared diagram, including resources outside Node. */
export type Station = (typeof stations)[number]
type State = Readonly<Partial<Record<Station, string>>>
type Flow = readonly [Station, ...Station[]]

/** One-based source locations. A waiting line identifies the operation that yielded control. */
type SourceLocation = {
  readonly line: number
  readonly phase: 'Main thread' | 'Waiting' | 'Runtime' | 'Worker'
  /** A worker can execute a different line while the main thread is active. */
  readonly workerLine?: number
}

/** Stable identifiers tie request lanes to badges on the shared diagram. */
export const requestIds = ['A', 'B', 'C'] as const
type RequestId = (typeof requestIds)[number]
type Activity = readonly [at: Station, status: string]
type Requests = Readonly<Partial<Record<RequestId, Activity | undefined>>>

/** A snapshot of the relevant state. The last station in the flow receives control or data. */
export type RuntimeStep = SourceLocation & {
  readonly flow: Flow
  readonly title: string
  readonly detail: string
  readonly state: State
  readonly requests: Requests
}

function main(line: number, workerLine?: number): SourceLocation {
  return workerLine
    ? { line, phase: 'Main thread', workerLine }
    : { line, phase: 'Main thread' }
}
function waiting(line: number): SourceLocation {
  return { line, phase: 'Waiting' }
}
function runtime(line: number): SourceLocation {
  return { line, phase: 'Runtime' }
}
function worker(line: number): SourceLocation {
  return { line, phase: 'Worker' }
}

function step(
  flow: Flow,
  title: string,
  detail: string,
  state: State,
  source: SourceLocation,
  requests: Requests = {},
): RuntimeStep {
  return { flow, title, detail, state, ...source, requests }
}

const database: Activity = ['postgres', 'Checking seat']
const seatSent: Activity = ['http', 'Seat sent']
const chartSent: Activity = ['http', 'Chart sent']
const computing: Activity = ['worker', 'Calculating']
const healthSent: Activity = ['http', 'Health reply']
const reportDone: Activity = ['http', 'Report sent']

const waitForRequests = waiting(2)
const hello = [
  step(
    ['http'],
    'A browser asks for a page',
    'Your server is running and has nothing to do yet. Someone opens your page, and their browser sends a request.',
    { http: 'GET /' },
    waitForRequests,
  ),
  step(
    ['http', 'socket'],
    'The request reaches your server',
    'The request travels over the network as bytes. The operating system receives them and keeps them ready for Node.',
    { http: 'Waiting', socket: 'Bytes ready' },
    waitForRequests,
    { A: ['socket', 'Arrived'] },
  ),
  step(
    ['socket', 'loop'],
    'The event loop notices',
    'The event loop was waiting for something to do. It sees that this connection has data to read.',
    { http: 'Waiting', socket: 'Bytes ready', loop: 'Data to read' },
    waitForRequests,
    { A: ['loop', 'Noticed'] },
  ),
  step(
    ['loop', 'api'],
    'Node reads the request',
    'Node’s HTTP code turns the bytes into two objects for you. req describes the request, and res lets you reply.',
    { http: 'Waiting', loop: 'Busy', api: 'req and res' },
    runtime(1),
    { A: ['api', 'Reading'] },
  ),
  step(
    ['api', 'stack'],
    'Your function runs',
    'Node calls the onRequest function you gave it in line 1. Your code runs on the main thread, one function call at a time.',
    { http: 'Waiting', loop: 'Busy', stack: 'onRequest()' },
    main(3),
    { A: ['stack', 'Running'] },
  ),
  step(
    ['stack', 'api'],
    'You reply with Hello',
    'res.end gives the text to Node and says the reply is complete.',
    { http: 'Waiting', loop: 'Busy', stack: 'res.end()', api: 'Hello' },
    main(4),
    { A: ['api', 'Replying'] },
  ),
  step(
    ['api', 'socket'],
    'Node sends the bytes',
    'Node turns the reply back into bytes and hands them to the operating system, which delivers them.',
    { http: 'Waiting', loop: 'Busy', stack: 'res.end()', socket: 'Sending' },
    main(4),
    { A: ['socket', 'Sending'] },
  ),
  step(
    ['socket', 'http'],
    'The browser shows Hello',
    'Your function has returned, so the main thread is free. The event loop goes back to waiting for the next request.',
    { http: 'Hello', loop: 'Waiting', stack: 'Empty' },
    waitForRequests,
    { A: ['http', 'Hello sent'] },
  ),
]

const request = step(
  ['http', 'socket', 'loop', 'api', 'stack'],
  'A asks about seat A7',
  'The request takes the same path as your first one. This time the function needs an answer from a database before it can reply.',
  {
    http: 'Request A',
    socket: 'Readable',
    loop: 'Poll',
    api: 'HTTP',
    stack: 'lookup()',
  },
  main(1),
  { A: ['stack', 'Lookup'] },
)

const send = step(
  ['stack', 'api', 'loop', 'socket', 'http'],
  'A gets the answer',
  'The handler ends the HTTP response. Node hands the bytes to the operating system for delivery to the browser.',
  { stack: 'res.end()', api: 'HTTP', socket: 'Write', http: 'A7 available' },
  main(4),
  { A: seatSent, B: chartSent },
)

const query = [
  request,
  step(
    ['stack', 'driver', 'api', 'loop', 'socket'],
    'The driver sends SQL',
    'The driver sends your SQL to the database over a network connection. It gives lookup() a promise, which stands for the rows that will arrive later.',
    {
      stack: 'lookup()',
      driver: 'db.query()',
      api: 'TCP write',
      socket: 'SQL sent',
      promise: 'Pending',
      loop: 'Watch socket',
    },
    main(2),
    { A: ['socket', 'Sending SQL'] },
  ),
  step(
    ['stack', 'heap'],
    'await suspends lookup()',
    'lookup() pauses here and leaves the call stack. V8, the engine that runs your JavaScript, saves its variables and the line to continue from.',
    {
      stack: 'Empty',
      heap: 'Saved A',
      promise: 'Pending',
      loop: 'Polling',
      http: 'A waiting',
    },
    waiting(2),
    { A: ['heap', 'Suspended'] },
  ),
  step(
    ['socket', 'postgres'],
    'PostgreSQL checks A7',
    'The database works on the query in its own process. Node is free to answer someone else while it waits.',
    {
      stack: 'Available',
      heap: 'Saved A',
      promise: 'Pending',
      postgres: 'Checking A7',
      http: 'A waiting',
      loop: 'Polling',
    },
    waiting(2),
    { A: database },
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
    main(6),
    { A: database, B: ['stack', 'Reading chart'] },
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
    main(7),
    { A: database, B: chartSent },
  ),
  step(
    ['postgres', 'socket'],
    'The reply reaches the OS',
    'The rows arrive while B’s function is still finishing. The operating system holds them until the main thread is free to read them.',
    {
      socket: 'Readable',
      stack: 'chart()',
      http: 'A waiting',
      heap: 'Saved A',
      promise: 'Pending',
    },
    main(8),
    { A: ['socket', 'Reply ready'], B: chartSent },
  ),
  step(
    ['socket', 'loop', 'api', 'driver'],
    'The driver decodes the rows',
    'B’s function returns. The event loop sees the reply, and the driver turns its bytes into rows for A.',
    {
      loop: 'Poll',
      driver: 'Rows ready',
      stack: 'pg callback',
      heap: 'Saved A',
      promise: 'Pending',
    },
    runtime(2),
    { A: ['driver', 'Decoding'], B: chartSent },
  ),
  step(
    ['driver', 'promise', 'jobs'],
    'A is ready to continue',
    'The promise now has its rows, so it is fulfilled. V8 puts “resume lookup()” in the microtask queue, a line of work that is ready to run.',
    { promise: 'Fulfilled', jobs: 'Resume A', heap: 'Saved A', stack: 'Empty' },
    runtime(2),
    { A: ['jobs', 'Queued'], B: chartSent },
  ),
  step(
    ['jobs', 'heap', 'stack'],
    'A resumes after await',
    'V8 restores the saved variables and lookup() continues after await. It now has the rows.',
    {
      stack: 'lookup()',
      jobs: 'Empty',
      heap: 'A restored',
      promise: 'Fulfilled',
    },
    main(3),
    { A: ['stack', 'Resumed'], B: chartSent },
  ),
  send,
]

const fileOperations = [
  step(
    ['loop', 'pool', 'files'],
    'A pool worker reads the file',
    'Reading a file could hold up the main thread, so Node uses a helper thread. A whole file can take several trips through the pool to open, read and close.',
    { pool: 'Reading', files: 'map.svg', stack: 'Available', loop: 'Polling' },
    waiting(1),
  ),
  step(
    ['files', 'pool', 'loop'],
    'Completion reaches the loop',
    'The worker notifies the event loop on the main thread. The worker can take another job even if the main thread is still running JavaScript.',
    { pool: 'Available', files: 'Read complete', loop: 'Read ready' },
    runtime(1),
  ),
]

const readFile = [
  step(
    ['stack', 'api', 'loop'],
    'Request the seating chart',
    'fs.readFile saves sendMap as a callback. Node submits native file operations to libuv and the caller can return.',
    { stack: 'getChart()', api: 'fs.readFile', loop: 'Submit read' },
    main(1),
  ),
  ...fileOperations,
  step(
    ['loop', 'api', 'stack'],
    'sendMap runs in V8',
    'Node invokes the callback on the original loop thread. The callback receives an error or the file contents.',
    { stack: 'sendMap()', api: 'Callback', pool: 'Available' },
    main(2),
  ),
  step(
    ['stack', 'api', 'socket', 'http'],
    'Send the chart',
    'The handler sends the file bytes over the client connection. The browser can now display the chart.',
    { stack: 'res.end()', socket: 'Write', http: 'Chart visible' },
    main(4),
  ),
]

const queues = [
  step(
    ['stack', 'api', 'loop'],
    'Schedule a file read',
    'Node saves onRead as the completion callback for fs.readFile and submits the work to libuv.',
    { stack: 'read()', api: 'fs.readFile', loop: 'Submit read' },
    main(1),
  ),
  ...fileOperations,
  step(
    ['loop', 'api', 'stack'],
    'Enter the I/O callback',
    'The file callback schedules a timeout, an immediate, a promise handler and a nextTick callback. The callback keeps running until it returns.',
    { loop: 'Poll', stack: 'onRead()' },
    main(2),
  ),
  step(
    ['stack', 'timer'],
    'Arm the timer',
    'The timeout becomes eligible after at least one millisecond. The file callback is still running.',
    { stack: 'onRead()', timer: '1 ms', loop: 'Poll' },
    main(4),
  ),
  step(
    ['stack', 'api', 'loop'],
    'Schedule the immediate',
    'Node will run the immediate in the check phase after poll.',
    { stack: 'onRead()', timer: '1 ms', loop: 'Check queued' },
    main(5),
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
    main(6),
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
    main(7),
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
    main(9),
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
    main(10),
  ),
  step(
    ['loop', 'stack'],
    '3. Run the immediate',
    'Because the code scheduled both callbacks inside I/O, check runs before the new timer. Startup code can have a different order.',
    { stack: 'immediate()', loop: 'Check', timer: 'Armed' },
    main(11),
  ),
  step(
    ['timer', 'loop', 'stack'],
    '4. Run the timer',
    'Once the delay has elapsed and Node reaches timers, the timeout callback runs. The output is tick, audit, immediate, timeout.',
    { stack: 'timeout()', loop: 'Timers', timer: 'Due' },
    main(12),
  ),
]

const healthCheck = step(
  ['http', 'socket', 'loop', 'api', 'stack'],
  'The health check starts at 20 ms',
  'The main thread is available when the request arrives. It spends 10 ms on the check while the worker calculates the report.',
  { worker: 'Calculating', stack: 'health()', http: 'Checking', loop: 'Poll' },
  main(7, 12),
  { A: computing, B: ['stack', 'Checking'] },
)

const blocking = [
  step(
    ['stack', 'promise', 'jobs'],
    'Schedule the calculation',
    'The cart is already in memory. Calling then on a fulfilled promise queues the report as a microtask.',
    { stack: 'request()', promise: 'Fulfilled', jobs: 'report' },
    main(1),
    { A: ['jobs', 'Queued'] },
  ),
  step(
    ['jobs', 'stack'],
    'The calculation takes 100 ms',
    'V8 starts the JavaScript calculation on the main thread. Neither a promise nor an async function sends that calculation to another thread.',
    {
      stack: 'report()',
      jobs: 'Empty',
      loop: 'Busy',
    },
    main(3),
    { A: ['stack', 'Calculating'] },
  ),
  step(
    ['http', 'socket'],
    'A health check arrives at 20 ms',
    'The OS receives the request. The event loop cannot call its handler until the calculation returns.',
    { http: 'Waiting', socket: 'Readable', stack: 'report()', loop: 'Busy' },
    main(3),
    { A: ['stack', 'Calculating'], B: ['socket', 'Waiting'] },
  ),
  step(
    send.flow,
    'The report finishes at 100 ms',
    'The handler sends the report. The health check has been waiting on a different connection for 80 ms.',
    { stack: 'res.end()', socket: 'Write A', http: 'Report sent' },
    main(4),
    { A: reportDone, B: ['socket', 'Waiting'] },
  ),
  step(
    ['socket', 'loop', 'api', 'stack'],
    'The health check starts at 100 ms',
    'The report handler sends its response and returns. The check waited 80 ms before its 10 ms handler could start.',
    { http: 'Checking', stack: 'health()', loop: 'Poll' },
    main(7),
    { A: reportDone, B: ['stack', 'Checking'] },
  ),
  step(
    ['stack', 'api', 'socket', 'http'],
    'The reply leaves at 110 ms',
    'The health check took 90 ms from arrival to response. Switch to Worker thread to see what changes when the CPU work moves.',
    { http: '90 ms total', socket: 'Write', stack: 'res.end()' },
    main(8),
    { A: reportDone, B: healthSent },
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
    },
    main(1),
    { A: ['worker', 'Starting'] },
  ),
  step(
    ['worker'],
    'The worker starts at 15 ms',
    'The report needs 100 ms of CPU time. The main thread can now handle other requests in parallel.',
    { stack: 'Available', worker: 'Calculating', loop: 'Polling' },
    worker(12),
    { A: computing },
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
    main(8, 12),
    { A: computing, B: healthSent },
  ),
  step(
    ['worker', 'loop', 'api', 'stack', 'socket', 'http'],
    'The report arrives at 115 ms',
    'The worker posts a message. Node calls the listener on the main thread to send the report. The health check already finished at 30 ms.',
    { worker: 'Done', loop: 'Message', stack: 'onMessage()' },
    main(4),
    { A: reportDone, B: healthSent },
  ),
]

const stream = [
  step(
    ['stack', 'buffer'],
    'An export writes two chunks',
    'Each turn the producer can write two chunks and the destination finishes one from the previous turn. This writable signals pressure at four chunks.',
    { stack: 'export()', buffer: '2 queued' },
    main(3),
  ),
  step(
    ['buffer', 'api', 'socket'],
    'One chunk leaves the buffer',
    'The connection accepts a chunk. The producer adds two more in turn two, leaving three in flight.',
    { buffer: '3 queued', socket: 'Sending', stack: 'export()' },
    main(3),
  ),
  step(
    ['buffer', 'stack', 'heap'],
    'write() returns false',
    'Turn three reaches the high water mark. The stream accepted the last chunk. The producer stops writing and registers a drain listener.',
    { stack: 'Available', buffer: '4 queued', heap: 'Listener' },
    main(4),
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
    waiting(4),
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
    runtime(4),
  ),
  step(
    ['api', 'stack', 'buffer'],
    'drain resumes the producer',
    'The stream emits drain. The listener can write the next batch without resending the chunk already accepted.',
    { stack: 'onDrain()', buffer: '2 queued' },
    main(9),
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
    main(7),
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
    waiting(7),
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
    main(3),
  ),
  step(
    ['stack', 'api', 'socket'],
    'Cancel the local request',
    'Fetch stops waiting for this response. The remote service can still finish its work. Racing a timer alone would leave the local request running too.',
    { socket: 'Cancelled', heap: 'Saved call', api: 'AbortSignal' },
    runtime(3),
  ),
  step(
    ['api', 'promise', 'jobs'],
    'Fetch rejects',
    'The rejected promise schedules the error branch of the paused function.',
    { promise: 'Rejected', jobs: 'Resume catch', heap: 'Saved call' },
    runtime(7),
  ),
  step(
    ['jobs', 'heap', 'stack'],
    'Handle the failure',
    'V8 resumes the caller by throwing at await. The catch block handles the timeout error.',
    { stack: 'catch', jobs: 'Empty', promise: 'Rejected' },
    main(9),
  ),
  step(
    ['stack', 'timer'],
    'Clean up the timer',
    'The finally block clears the timer. It already fired on this path. The same cleanup cancels the timer after an early success.',
    { stack: 'clearTimeout()', timer: 'Cleared' },
    main(11),
  ),
]

const listeners = [
  step(
    ['http', 'socket', 'loop', 'stack'],
    'A client connects',
    'The request handler subscribes to updates on a long-lived event emitter.',
    { stack: 'connect()', http: 'Connected', loop: 'Poll' },
    main(1),
  ),
  step(
    ['stack', 'heap'],
    'A listener captures the session',
    'The emitter keeps a reference to the listener. The listener closes over the session, so V8 can still reach it.',
    { heap: 'Session held', stack: 'bus.on()' },
    main(3),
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
    main(4),
  ),
  step(
    ['stack', 'heap'],
    'Remove the listener',
    'bus.off removes the reference. With no other path to the session, V8 can reclaim its memory during a later garbage collection.',
    { stack: 'bus.off()', heap: 'Collectible', http: 'Disconnected' },
    main(5),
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

function querySource(
  frame: QueryFrame,
  frames: readonly QueryFrame[],
): SourceLocation {
  if (frame.line !== undefined) return main(frame.line + 1)
  // The socket belongs to an input query. A continuation belongs to its enclosing await.
  if (frame.motion === 'reply' || frame.motion === 'resolve') {
    const sent = frames.find(
      (entry) => entry.motion === 'send' && entry.current === frame.current,
    )
    if (sent?.line !== undefined) return runtime(sent.line + 1)
  }
  const suspended = frame.saved.find(
    (call) => call.promise === frame.current || call.promise === 'Both',
  )
  if (!suspended)
    throw new RangeError('Missing await location for ' + frame.title)
  return frame.active === 'postgres'
    ? waiting(suspended.line)
    : runtime(suspended.line)
}

const queryLabels = { A: 'Seat', B: 'Price' } as const

function queryActivity(frame: QueryFrame, query: Query): Activity | undefined {
  const status = frame.states[query]
  if (status === 'Waiting') return
  if (status === 'Running') return ['postgres', 'Running SQL']
  if (status === 'Reply') return ['socket', 'Reply ready']
  if (query === frame.current && frame.job) return ['jobs', 'Queued']
  return ['promise', 'Fulfilled']
}

function queries(strategy: Strategy): RuntimeStep[] {
  const { frames } = queryTrace(strategy, false)
  return frames.map((frame) => {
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
      querySource(frame, frames),
      {
        A: queryActivity(frame, queryLabels.A),
        B: queryActivity(frame, queryLabels.B),
      },
    )
  })
}

const reading: Activity = ['pool', 'Reading file']
const decoding: Activity = ['driver', 'Decoding rows']
const seatPending: State = {
  heap: 'Saved A',
  promise: 'Pending',
  postgres: 'Checking A7',
}
const overlapping = [
  step(
    request.flow,
    'A asks for a seat',
    'A enters the HTTP handler. The server starts one JavaScript call on its main thread.',
    request.state,
    main(1),
    { A: ['stack', 'Handling'] },
  ),
  step(
    ['stack', 'driver', 'api', 'loop', 'socket', 'postgres'],
    'A waits for PostgreSQL',
    'The driver sends SQL over TCP. At await, V8 saves the handler. PostgreSQL works outside the Node process.',
    {
      stack: 'Empty',
      ...seatPending,
      loop: 'Polling',
    },
    waiting(2),
    { A: database },
  ),
  step(
    ['http', 'socket', 'loop', 'api', 'stack'],
    'B asks for a file',
    'A is still pending. The main thread is free to enter B’s handler.',
    {
      ...seatPending,
      stack: 'chart()',
      http: 'Request B',
    },
    main(5),
    { A: database, B: ['stack', 'Handling'] },
  ),
  step(
    ['stack', 'api', 'loop', 'pool', 'files'],
    'Two I/O operations overlap',
    'A pool worker reads the file while PostgreSQL executes A’s query. The requests overlap and the main thread can take another request.',
    {
      ...seatPending,
      pool: 'Reading',
      files: 'map.svg',
      stack: 'Available',
    },
    waiting(6),
    { A: database, B: reading },
  ),
  step(
    ['http', 'socket', 'loop', 'api', 'stack', 'worker'],
    'C starts a worker',
    'The third handler starts a JavaScript worker. The new isolate can use another CPU core while the main thread stays responsive.',
    {
      ...seatPending,
      pool: 'Reading',
      stack: 'report()',
      worker: 'Starting',
    },
    main(11),
    { A: database, B: reading, C: ['worker', 'Starting'] },
  ),
  step(
    ['worker'],
    'Three requests in flight',
    'The database, a native file worker and a JS worker can make progress in parallel. The main thread waits for completions. Actual CPU parallelism depends on available cores.',
    {
      ...seatPending,
      pool: 'Reading',
      files: 'map.svg',
      worker: 'Calculating',
      loop: 'Polling',
      stack: 'Empty',
    },
    worker(15),
    { A: database, B: reading, C: computing },
  ),
  step(
    ['files', 'pool', 'loop', 'api', 'stack'],
    'B’s callback runs alongside C',
    'Node calls the file callback on the main thread. The JS worker is still calculating on another thread. A is waiting for its rows.',
    {
      ...seatPending,
      pool: 'Available',
      stack: 'onRead()',
      loop: 'Poll',
      worker: 'Calculating',
    },
    main(6, 15),
    { A: database, B: ['stack', 'File ready'], C: computing },
  ),
  step(
    send.flow,
    'B replies first',
    'B sends the chart. The same server can respond before the earlier query finishes.',
    {
      ...seatPending,
      worker: 'Calculating',
      stack: 'res.end()',
      socket: 'Write B',
      http: 'Chart sent',
    },
    main(7, 15),
    { A: database, B: chartSent, C: computing },
  ),
  step(
    ['postgres', 'socket', 'loop', 'api', 'driver'],
    'A’s database reply arrives',
    'The driver decodes the rows. A’s handler is still suspended. The worker continues on its own thread.',
    {
      driver: 'Rows ready',
      heap: 'Saved A',
      promise: 'Pending',
      worker: 'Calculating',
      stack: 'pg callback',
    },
    { ...runtime(2), workerLine: 15 },
    { A: decoding, B: chartSent, C: computing },
  ),
  step(
    ['driver', 'promise', 'jobs'],
    'A is ready to resume',
    'The query promise fulfills and V8 queues A’s continuation. A queued job still has to wait for the current callback to return.',
    {
      jobs: 'Resume A',
      promise: 'Fulfilled',
      heap: 'Saved A',
      worker: 'Calculating',
    },
    { ...runtime(2), workerLine: 15 },
    { A: ['jobs', 'Queued'], B: chartSent, C: computing },
  ),
  step(
    ['jobs', 'heap', 'stack'],
    'A resumes on the main thread',
    'The microtask restores A’s handler and the result becomes available. The two JavaScript highlights belong to separate threads.',
    {
      stack: 'lookup()',
      heap: 'A restored',
      worker: 'Calculating',
      jobs: 'Empty',
    },
    main(2, 15),
    { A: ['stack', 'Resumed'], B: chartSent, C: computing },
  ),
  step(
    send.flow,
    'A sends its result',
    'A returns the rows to its client. Only C is still waiting for a response.',
    { stack: 'res.end()', http: 'Seat sent', worker: 'Calculating' },
    main(3, 15),
    { A: seatSent, B: chartSent, C: computing },
  ),
  step(
    ['worker', 'loop', 'api', 'stack'],
    'C’s result reaches Node',
    'The worker posts its result. The main thread can now run the message listener.',
    { worker: 'Done', loop: 'Message', stack: 'onMessage()' },
    main(12),
    { A: seatSent, B: chartSent, C: ['stack', 'Result ready'] },
  ),
  step(
    send.flow,
    'All three clients have replies',
    'B finished first, then A, then C. Three requests overlapped, but the main thread ran only one JavaScript callback at a time.',
    { stack: 'res.end()', worker: 'Done', http: 'All sent' },
    main(12),
    { A: seatSent, B: chartSent, C: reportDone },
  ),
]

// SAFETY: listings is a fixed object literal keyed by Strategy. Object.keys loses the literal keys.
const strategies = Object.keys(listings) as Strategy[]

/** Sections of the use case menu, in reading order. */
export const courseParts = [
  'Basics',
  'Waiting and blocking',
  'Going deeper',
] as const

/** Use cases in reading order. Each one can rely on the parts that earlier cases introduced. */
export const runtimeScenarios: readonly {
  readonly name: string
  readonly part: (typeof courseParts)[number]
  readonly code: readonly string[]
  readonly lanes?: Readonly<Partial<Record<RequestId, string>>>
  readonly steps: readonly RuntimeStep[]
}[] = [
  {
    name: 'First request',
    part: 'Basics',
    lanes: { A: 'Hello' },
    steps: hello,
    code: [
      'const server = http.createServer(onRequest)',
      'server.listen(3000)',
      'function onRequest(req, res) {',
      "  res.end('Hello')",
      '}',
    ],
  },
  {
    name: 'Seat lookup',
    part: 'Basics',
    lanes: { A: 'Seat', B: 'Chart' },
    steps: query,
    code: [
      'async function lookup(res) {',
      '  const result = await db.query(sql)',
      '  const seat = result.rows[0]',
      '  res.end(JSON.stringify(seat))',
      '}',
      'function chart(res) {',
      '  res.end(cachedChart)',
      '}',
    ],
  },
  {
    name: 'File read',
    part: 'Basics',
    steps: readFile,
    code: [
      "fs.readFile('map.svg', sendMap)",
      'function sendMap(err, data) {',
      '  if (err) throw err',
      '  res.end(data)',
      '}',
    ],
  },
  {
    name: 'CPU on main thread',
    part: 'Waiting and blocking',
    steps: blocking,
    lanes: { A: 'Report', B: 'Health' },
    code: [
      'cartPromise.then(report)',
      'function report(cart) {',
      '  const result = calculate(cart)',
      '  res.end(result)',
      '}',
      'function health(reply) {',
      '  checkServices()',
      "  reply.end('OK')",
      '}',
    ],
  },
  {
    name: 'Worker thread',
    part: 'Waiting and blocking',
    steps: offload,
    lanes: { A: 'Report', B: 'Health' },
    code: [
      "const w = new Worker('./report.js')",
      "w.once('message', onMessage)",
      'function onMessage(result) {',
      '  res.end(result)',
      '}',
      'function health(reply) {',
      '  checkServices()',
      "  reply.end('OK')",
      '}',
      '',
      '// report.js · worker thread',
      'parentPort.postMessage(calculate())',
    ],
  },
  {
    name: 'Concurrent requests',
    part: 'Waiting and blocking',
    lanes: { A: 'Seat', B: 'Chart', C: 'Report' },
    steps: overlapping,
    code: [
      'async function lookup(res) {',
      '  const rows = await db.query(sql)',
      '  res.end(JSON.stringify(rows))',
      '}',
      'function chart(res) {',
      "  fs.readFile('map.svg', function onRead(err, data) {",
      '    res.end(err ? err.message : data)',
      '  })',
      '}',
      'function report(res) {',
      "  const w = new Worker('./report.js')",
      "  w.once('message', x => res.end(x))",
      '}',
      '// report.js · worker thread',
      'parentPort.postMessage(calculate())',
    ],
  },
  {
    name: 'Callback order',
    part: 'Going deeper',
    steps: queues,
    code: [
      "fs.readFile('map.svg', onRead)",
      'function onRead(err) {',
      '  if (err) throw err',
      '  setTimeout(timeout, 1)',
      '  setImmediate(immediate)',
      '  Promise.resolve().then(audit)',
      '  process.nextTick(tick)',
      '}',
      "function tick() { log('tick') }",
      "function audit() { log('audit') }",
      "function immediate() { log('immediate') }",
      "function timeout() { log('timeout') }",
    ],
  },
  ...strategies.map((strategy) => ({
    name: 'Queries · ' + strategy,
    part: 'Going deeper' as const,
    code: listings[strategy],
    lanes: queryLabels,
    steps: queries(strategy),
  })),
  {
    name: 'Stream backpressure',
    part: 'Going deeper',
    steps: stream,
    code: [
      'function writeBatch() {',
      '  for (const chunk of nextBatch()) {',
      '    if (!output.write(chunk)) {',
      "      output.once('drain', onDrain)",
      '      return',
      '    }',
      '  }',
      '}',
      'function onDrain() { writeBatch() }',
      'writeBatch()',
    ],
  },
  {
    name: 'Fetch timeout',
    part: 'Going deeper',
    steps: timeout,
    code: [
      'const controller = new AbortController()',
      'const timer = setTimeout(() => {',
      '  controller.abort()',
      '}, 300)',
      'const { signal } = controller',
      'try {',
      '  await fetch(url, { signal })',
      '} catch (err) {',
      '  handleError(err)',
      '} finally {',
      '  clearTimeout(timer)',
      '}',
    ],
  },
  {
    name: 'Listener cleanup',
    part: 'Going deeper',
    steps: listeners,
    code: [
      'function connect(session, socket) {',
      '  const onUpdate = () => send(session)',
      "  bus.on('update', onUpdate)",
      "  socket.once('close', function onClose() {",
      "    bus.off('update', onUpdate)",
      '  })',
      '}',
    ],
  },
]
