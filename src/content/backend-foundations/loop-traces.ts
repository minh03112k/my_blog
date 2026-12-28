type Work = {
  stage: string
  stack: string[]
  host: string[]
  seat?: 'Pending' | 'Fulfilled · A7'
  reactions: string[]
  ticks: string[]
  microtasks: string[]
  check: string[]
}

/** Each step shows user code after the highlighted operation. Line 0 belongs to Node. */
export type LoopFrame = Work & {
  line: number
  title: string
  why: string
  output: string[]
}

/** Carry unchanged lanes forward so stepping backwards restores the entire diagram. */
function recorder() {
  let work: Work = {
    stage: 'Script',
    stack: [],
    host: [],
    reactions: [],
    ticks: [],
    microtasks: [],
    check: [],
  }
  let output: string[] = []
  const frames: LoopFrame[] = []
  function step(
    line: number,
    title: string,
    why: string,
    changes: Partial<Work> & { log?: string } = {},
  ) {
    const { log, ...lanes } = changes
    work = { ...work, ...lanes }
    if (log) output = [...output, log]
    frames.push({ ...work, line, title, why, output })
  }
  return { step, frames }
}

function booking() {
  const source = `const log = console.log
function book() {
  setTimeout(() => log('email'), 0)
  Promise.resolve().then(() => log('audit'))
  log('booked')
}
book()
log('end')`
  const { step, frames } = recorder()
  step(
    1,
    'Predict the first message',
    'The script calls console.log by its short name, log. Will email, audit or booked print first?',
    { stack: ['script'] },
  )
  step(
    7,
    'Call book()',
    'Defining book saved its instructions. Calling it adds a frame above the script. The caller waits underneath.',
    { stack: ['book()', 'script'] },
  )
  step(
    3,
    'Arm a timer',
    'Node records the email callback. A zero delay becomes a minimum of 1 ms in Node. JavaScript keeps running.',
    { host: ['email'] },
  )
  step(
    4,
    'Queue a microtask',
    'This promise is already fulfilled. Calling then puts audit in the microtask queue right away. It must still wait for the stack to clear.',
    { microtasks: ['audit'] },
  )
  step(
    5,
    'Print inside book()',
    'This ordinary call runs immediately. Even a timer whose delay has elapsed cannot interrupt book().',
    { log: 'booked' },
  )
  step(
    6,
    'Return to the caller',
    'Only the top frame leaves. The script still has one more instruction, so audit stays queued.',
    { stack: ['script'] },
  )
  step(
    8,
    'Finish the script',
    'The caller prints end. The email timer and audit callback are both still waiting.',
    { log: 'end' },
  )
  step(
    0,
    'Check the queues',
    'The script has returned. Node has no nextTick callbacks here, so V8 can run microtasks before Node handles timers.',
    { stage: 'Microtasks', stack: [] },
  )
  step(
    4,
    'Run the promise handler',
    'The audit callback leaves the queue and runs on the same thread as book(). This time we execute the arrow function.',
    { microtasks: [], stack: ['audit'], log: 'audit' },
  )
  step(
    0,
    'Wait if necessary',
    'The microtask queue is empty. If the delay has yet to elapse, the loop can wait for the timer.',
    { stage: 'Timer', stack: [] },
  )
  step(
    3,
    'Run the timer',
    'Node can now call the email function. The timer started first, but its callback prints last.',
    { host: [], stack: ['email'], log: 'email' },
  )
  step(
    0,
    'Done',
    'Try the next example. What changes if the promise is still pending when you attach a handler?',
    { stage: 'Done', stack: [] },
  )
  return { label: 'Timer vs promise', file: 'book.cjs', source, frames }
}

function delayedSeat() {
  const source = `const log = console.log
const seat = new Promise(resolve => {
  setTimeout(() => {
    resolve('A7')
    log('sent')
  }, 10)
})
seat.then(() => log('audit'))
async function show() {
  const id = await seat
  log(id)
}
show()
log('end')`
  const { step, frames } = recorder()
  step(
    1,
    'Predict the order',
    'A timer stands in for a seat lookup. Once resolve runs, will the seat number appear before or after sent?',
    { stack: ['script'] },
  )
  step(
    2,
    'Create the promise',
    'The Promise constructor calls its executor immediately. The executor receives a function that can fulfill the promise.',
    { seat: 'Pending', stack: ['executor', 'script'] },
  )
  step(
    3,
    'Start the lookup',
    'The executor sets a timer for 10 ms. The timer will call resolve later.',
    { host: ['timer'] },
  )
  step(
    8,
    'Save a reaction',
    'The executor returned. The seat promise is pending, so then stores the audit handler on the promise. The microtask queue is still empty.',
    { stack: ['script'], reactions: ['audit'] },
  )
  step(
    13,
    'Enter show()',
    'An async function starts like any other call. It runs immediately up to its first await.',
    { stack: ['show()', 'script'] },
  )
  step(
    10,
    'Suspend at await',
    'The promise stores where show should resume. Its frame leaves the stack, and the caller receives a promise.',
    { stage: 'Suspend', stack: ['script'], reactions: ['audit', 'resume'] },
  )
  step(
    14,
    'Continue the caller',
    'The script can print end while both reactions wait for the seat.',
    { log: 'end' },
  )
  step(
    0,
    'Nothing runnable yet',
    'The script has returned. The active timer keeps Node alive. A pending promise alone would let the process exit.',
    { stack: [] },
  )
  step(
    3,
    'Enter the timer callback',
    'Once the timer is due, Node invokes its callback. The seat is still pending.',
    { stage: 'Timer', stack: ['timer'], host: [] },
  )
  step(
    4,
    'Fulfill with A7',
    'Resolving with a string fulfills seat immediately. Both reactions become microtasks in registration order. Which line runs next?',
    { seat: 'Fulfilled · A7', reactions: [], microtasks: ['audit', 'resume'] },
  )
  step(
    5,
    'Finish synchronous work',
    'The timer still owns the stack. It prints sent before either microtask can run.',
    { log: 'sent' },
  )
  step(
    0,
    'Return to Node',
    'The callback returned. Node has no nextTick work, so V8 starts draining the microtask queue.',
    { stage: 'Microtasks', stack: [] },
  )
  step(
    8,
    'Run the first reaction',
    'The then handler was registered before show reached await. It prints audit and returns.',
    { stack: ['audit'], microtasks: ['resume'], log: 'audit' },
  )
  step(
    10,
    'Resume show()',
    'The audit handler has returned. The second microtask restores show at await and assigns A7 to id.',
    { stack: ['resume'], microtasks: [] },
  )
  step(
    11,
    'Use the result',
    'The rest of show runs synchronously until it returns or suspends again.',
    { log: 'A7' },
  )
  step(
    0,
    'Done',
    'Moving the call to show above seat.then would reverse the last two messages. Both would still run after the timer prints sent.',
    { stage: 'Done', stack: [] },
  )
  return { label: 'Pending & await', file: 'seat.cjs', source, frames }
}

function fileRead(swap: boolean) {
  const then = "Promise.resolve().then(() => log('then'))"
  const micro = "queueMicrotask(() => log('micro'))"
  const source = `const fs = require('node:fs')
const log = console.log
log('start')
fs.readFile(__filename, err => {
  if (err) throw err
  log('read')
  setTimeout(() => log('timer'), 0)
  setImmediate(() => log('immediate'))
  ${swap ? micro : then}
  ${swap ? then : micro}
  process.nextTick(() => log('tick'))
})`
  const [first, second] = swap
    ? (['micro', 'then'] as const)
    : (['then', 'micro'] as const)
  const { step, frames } = recorder()
  step(
    1,
    'Predict what follows read',
    'This CommonJS script reads its own file. Assume the read succeeds. Which of the five callbacks inside it runs first?',
    { stack: ['script'] },
  )
  step(
    3,
    'Print start',
    'The script loads the file system API and uses log as a shortcut for console.log.',
    { log: 'start' },
  )
  step(
    4,
    'Request a file',
    'Node starts the asynchronous read using the libuv worker pool. The JavaScript callback waits for completion.',
    { host: ['read'] },
  )
  step(
    0,
    'Poll for I/O',
    'The script has finished. The loop can wait for I/O or handle other requests while the file is being read.',
    { stage: 'Poll', stack: [] },
  )
  step(
    4,
    'Enter the I/O callback',
    'The read has completed. Node calls the JavaScript function on the main thread.',
    { stack: ['read'], host: [] },
  )
  step(
    6,
    'Print read',
    'The error check passed. We are still inside the file callback. All five scheduling calls will run before it returns.',
    { log: 'read' },
  )
  step(
    7,
    'Arm a timer',
    'Node tracks the delay. Even if it expires during this callback, JavaScript keeps running.',
    { host: ['timer'] },
  )
  step(
    8,
    'Schedule an immediate',
    'Node will run this callback in the check phase after poll. The file callback keeps running until it returns.',
    { check: ['immediate'] },
  )
  step(
    9,
    'Queue ' + first,
    swap
      ? 'queueMicrotask adds a callback to the empty microtask queue.'
      : 'The promise is already fulfilled, so then adds a reaction to the empty microtask queue.',
    { microtasks: [first] },
  )
  step(
    10,
    'Queue ' + second,
    'Both APIs use the same queue. The second callback joins behind the first.',
    { microtasks: [first, second] },
  )
  step(
    11,
    'Queue tick',
    'Node keeps nextTick callbacks in a separate queue. Registration order across different queues cannot tell us what runs next.',
    { ticks: ['tick'] },
  )
  step(
    12,
    'Leave the file callback',
    'The stack is empty. At this boundary Node checks nextTick before V8 processes microtasks.',
    { stage: 'nextTick', stack: [] },
  )
  step(
    11,
    'Drain nextTick',
    'The last callback registered is the first one to print. Both microtasks keep their places.',
    { stack: ['tick'], ticks: [], log: 'tick' },
  )
  step(
    9,
    'Run ' + first,
    'The tick callback returned. V8 takes the first microtask from the front of the queue.',
    { stage: 'Microtasks', stack: [first], microtasks: [second], log: first },
  )
  step(
    10,
    'Run ' + second,
    'V8 continues until the microtask queue is empty, including any new microtasks added while draining it.',
    { stack: [second], microtasks: [], log: second },
  )
  step(
    0,
    'Advance to check',
    'Both queues have drained. We scheduled the immediate during I/O, so check comes before this timer.',
    { stage: 'Check', stack: [] },
  )
  step(
    8,
    'Run the immediate',
    'Node invokes the check callback. At the top level of a script the relative order of an immediate and a zero delay timer can vary.',
    { stack: ['immediate'], check: [], log: 'immediate' },
  )
  step(
    7,
    'Run the timer',
    'After the immediate returns and the timer is due, Node invokes the timer callback.',
    { stage: 'Timer', stack: ['timer'], host: [], log: 'timer' },
  )
  step(
    0,
    'Done',
    'Swap lines 9 and 10 and replay. Predict which two outputs change places and which three callbacks keep their positions.',
    { stage: 'Done', stack: [] },
  )
  return { label: 'Node I/O', file: 'order.cjs', source, frames }
}

/** Fixed examples keep the code, narrated steps and alternate order together. */
export const loopTraces = [booking(), delayedSeat(), fileRead(false)] as const

/** Schedule queueMicrotask before Promise.then in the file callback. */
export const swappedTrace = fileRead(true)
