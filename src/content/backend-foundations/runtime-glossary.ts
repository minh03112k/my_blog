/** The keys also identify selectable components in the runtime map. */
export const runtimeGlossary = {
  runtime: [
    'Node.js runtime',
    'The software that runs JavaScript outside the browser. Node combines V8, built-in APIs and native libraries such as libuv so a program can listen for requests, read files and schedule work.',
  ],
  process: [
    'Process',
    'A running instance of a program. The operating system gives it memory and resources such as open files. One Node process can contain several threads.',
  ],
  thread: [
    'Main thread',
    'The thread that runs the main JavaScript program and its event loop. While a handler runs here, another handler on this thread must wait.',
  ],
  v8: [
    'V8',
    'The engine that compiles and executes JavaScript. It manages objects in memory, tracks active calls and runs promise jobs when Node gives it a chance.',
  ],
  stack: [
    'Call stack',
    'The active function calls on one thread. A call adds a frame with the information needed to return to its caller. Returning removes that frame. The top frame runs now.',
  ],
  heap: [
    'Heap',
    'Memory where V8 stores objects. A suspended async function can keep its local values and resume point here even after its frame leaves the stack.',
  ],
  event: [
    'Event',
    'Something the program can respond to, such as bytes arriving on a connection. Node translates incoming HTTP data into a request event for the server.',
  ],
  http: [
    'HTTP request',
    'A message from a client to a server with a method, a target and headers, and sometimes a body. The server replies with a status code, headers and an optional body.',
  ],
  handler: [
    'Request handler',
    'The function Node calls for an incoming request. Its request object describes what the client sent. Its response object lets the function send a reply to that client.',
  ],
  callback: [
    'Callback',
    'A function you give to other code to call. A callback can run during the current call, like notify(), or later, like the function passed to fs.readFile().',
  ],
  sync: [
    'Synchronous code',
    'The caller waits for the current operation to finish before moving to its next instruction. A long calculation here delays every other callback on this thread.',
  ],
  async: [
    'Asynchronous work',
    'The caller can continue before the result is ready. The operation might use a socket, a native thread or just a queued JavaScript job.',
  ],
  io: [
    'Input and output (I/O)',
    'Moving data between the program and resources such as files or network connections. While a request waits for I/O, the main thread can run other callbacks.',
  ],
  api: [
    'Node APIs',
    'Functions and objects that Node provides to JavaScript. For example, fs.readFile coordinates native file operations and delivers the result to your callback.',
  ],
  native: [
    'Native bindings',
    'Code that connects JavaScript calls to compiled functions in Node and its libraries. A socket write can cross this boundary on the same thread.',
  ],
  os: [
    'Operating system (OS)',
    'The software that manages threads, memory, files and network connections. Its kernel can receive bytes while JavaScript is busy.',
  ],
  socket: [
    'TCP socket',
    'One endpoint of a connection carrying an ordered stream of bytes. On Linux, libuv can watch many sockets for readiness. A readable socket may contain only part of a reply.',
  ],
  driver: [
    'Database driver',
    'A library such as pg that encodes a query, writes it to a database connection and decodes the reply. The driver can call a callback or settle a promise.',
  ],
  postgres: [
    'PostgreSQL',
    'The database server that executes the SQL query. It has its own processes and resources. Node can handle other requests while it waits for rows.',
  ],
  pool: [
    'Thread pool',
    'libuv shares a set of native worker threads across the process for operations such as regular file reads and some DNS lookups. When every worker is busy, new jobs wait. Node runs the JavaScript callback on the loop thread.',
  ],
  files: [
    'File system',
    'The operating system organizes files by path and handles access to their contents. A read can use cached bytes in memory or wait for storage.',
  ],
  promise: [
    'Promise',
    'An object representing an eventual outcome. It starts pending, then settles once, either fulfilled with a value or rejected with a reason. A pending promise can remember handlers before any job is ready.',
  ],
  reaction: [
    'Promise reaction',
    'A record of how to handle fulfillment or rejection. Calling then registers reactions. Once the outcome is known, V8 queues a job for the matching reaction.',
  ],
  await: [
    'async and await',
    'An async function returns a promise. At await it suspends after evaluating the expression. A microtask resumes it with the fulfillment value or throws the rejection reason at the await.',
  ],
  continuation: [
    'Continuation',
    'The remaining work in a paused function, including where to resume and the values it still needs. Two calls to the same function have separate saved state.',
  ],
  all: [
    'Promise.all',
    'Combines inputs into a promise that fulfills with results in input order when all succeed. The first rejection rejects the combined promise. Other operations can continue. In checkout, the seat and price calls start the queries before Promise.all receives their promises.',
  ],
  jobs: [
    'Microtask queue',
    'V8 runs jobs such as promise handlers and queueMicrotask callbacks in the order queued. At a checkpoint it keeps going until the queue is empty, including newly added jobs. Endless jobs can delay I/O.',
  ],
  loop: [
    'libuv event loop',
    'The loop that checks for ready I/O, timers and other work, then lets Node run the corresponding callbacks. It can sleep while waiting for activity. A running JavaScript callback must give control back before the loop advances.',
  ],
  phase: [
    'Event loop phase',
    'A stage of the loop with a particular job. Pending callbacks handle some deferred I/O errors. Idle and prepare support internal work. Poll handles I/O, check runs immediates, and close handles certain cleanup callbacks. Timers run once eligible and the loop reaches them.',
  ],
  poll: [
    'Poll',
    'The part of the loop that checks for I/O and can wait for activity. Node can deliver available socket data to the driver here.',
  ],
  immediate: [
    'setImmediate',
    'Schedules a callback for the check phase after poll. Inside an I/O callback an immediate runs before a new zero-delay timer. At program startup their relative order can vary.',
  ],
  tick: [
    'process.nextTick',
    'Schedules a callback on a Node queue. After an ordinary timer or I/O callback returns to Node, it drains this queue before V8 microtasks. A tick scheduled inside a microtask waits for the current microtask drain to finish.',
  ],
  timer: [
    'Timer',
    'setTimeout sets a minimum delay before a callback becomes eligible. Node treats a delay of zero as one millisecond. A busy thread can make the callback run much later.',
  ],
  delay: [
    'Event loop delay',
    'How late the loop gets to work that is already due. If a timer is due at 10 ms and starts at 35 ms, the observed delay is 25 ms.',
  ],
  blocking: [
    'Blocking',
    'An operation keeps its thread occupied while other work waits. A large JSON parse or a synchronous file read can block the main thread even inside an async function.',
  ],
  worker: [
    'Worker thread',
    'A Worker from node:worker_threads runs JavaScript in another V8 isolate with its own event loop. It can calculate prices in parallel and send a message back. Creating workers and moving data cost time.',
  ],
  concurrency: [
    'Concurrency',
    'How many operations are in progress at the same time, including those waiting for I/O. A limit of three allows a fourth request to start when one of the first three finishes.',
  ],
  parallel: [
    'Parallelism',
    'Two operations execute at the same instant. PostgreSQL can execute SQL while V8 runs another handler. Two JavaScript callbacks on the same main thread take turns.',
  ],
  deadline: [
    'Deadline',
    'The point at which the caller stops waiting. Promise.race can choose a timeout result while the original operation continues to use a connection.',
  ],
  abort: [
    'AbortSignal',
    'A cancellation signal that an operation can observe. Pass the signal to fetch and call abort() on its controller to stop the local request. The remote service may still finish.',
  ],
  chain: [
    'Promise chain',
    'Each then or catch returns a new promise. A handler can return a fallback to recover, throw to reject the next promise, or return another promise whose outcome the next one adopts.',
  ],
  stream: [
    'Stream',
    'A way to process data in chunks as it arrives. A readable stream supplies chunks. A writable stream accepts them and can buffer data while a destination catches up.',
  ],
  buffer: [
    'Writable buffer',
    'The data a writable stream has accepted but has yet to finish writing. Its highWaterMark sets a threshold for slowing the producer. A producer that ignores the signal can keep adding data.',
  ],
  pressure: [
    'Backpressure',
    'A way for a slow consumer to slow down its producer. When write() returns false on a healthy stream, the chunk is already accepted. Pause further writes and wait for the drain event.',
  ],
  listener: [
    'Event listener',
    'A callback registered for an event. EventEmitter calls listeners synchronously when code emits that event. A long-lived emitter keeps its listeners reachable until they are removed.',
  ],
  closure: [
    'Closure',
    'A function together with access to its surrounding variables. A listener that reads a session keeps a reference to that session even after the request ends.',
  ],
  gc: [
    'Garbage collection',
    'V8 can reclaim memory for objects it can no longer reach. Removing a listener can break the last reference to a session. Collection can happen later.',
  ],
} as const

/** Only a defined term can be attached to an example. */
export type RuntimeTerm = keyof typeof runtimeGlossary

/** Short descriptions fit beneath the diagram while a reader previews a component. */
export const runtimePreviews = {
  v8: 'Executes JavaScript and restores paused functions.',
  jobs: 'Holds jobs ready to run, including the code after await.',
  api: 'Connect JavaScript to native operations such as socket reads.',
  driver: 'Turns SQL into messages and replies into JavaScript values.',
  promise: 'Holds the outcome and remembers who needs it.',
  loop: 'Checks for I/O and delivers ready work to Node.',
  socket: 'Carries bytes between Node and the database.',
  postgres: 'Runs SQL on the database server.',
  pool: 'Runs native jobs that could keep the main thread waiting.',
  files: 'Provides file data from memory or storage.',
} as const satisfies Partial<Record<RuntimeTerm, string>>

/** The guide and article both use these names for the two I/O paths. */
export const runtimeExampleLabels = {
  seat: 'Seat query',
  file: 'File read',
} as const
