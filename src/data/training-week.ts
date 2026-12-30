type Scenario = {
  readonly label: string
  /** The exact ES module shown in the lesson and saved by the download link. */
  readonly source: string
  readonly output: string
  readonly reason: string
}

type Exercise = {
  readonly title: string
  readonly task: string
  readonly check: string
}

/** Each pair changes one part of a standalone Node.js ES module. */
export type TrainingDay = {
  readonly title: string
  readonly goal: string
  readonly concept: string
  readonly scenarios: readonly [Scenario, Scenario]
  /** A plausible output that neither case produces. */
  readonly distractor: string
  readonly api: Exercise
  readonly migration: Exercise
}

function creditExample(operator: '??' | '||') {
  return `const rows = [{ id: '007', credit: 0, note: 'VIP' }]
const customers = rows.map(({ id, credit }) => ({
  id,
  credit: credit ${operator} 50
}))
const json = JSON.stringify(customers)
console.log(json)`
}

function limitExample(value: 'undefined' | "''") {
  return `// Stand-in for process.env.BATCH_SIZE
const raw = ${value}
const size = Number(raw ?? '10')
const valid = Number.isInteger(size) && size > 0
console.log(valid ? size : 'invalid')`
}

function callbackExample(schedule: 'send()' | 'setTimeout(send, 0)') {
  return `console.log('start')
const send = () => console.log('send')
${schedule}
Promise.resolve().then(() => console.log('audit'))
console.log('end')`
}

function promiseExample(method: 'all' | 'allSettled') {
  return `const jobs = [
  Promise.resolve('007'),
  Promise.reject(new Error('missing'))
]
try {
  const results = await Promise.${method}(jobs)
  ${method === 'all' ? "console.log(results.join(' '))" : "const states = results.map(r => r.status)\n  console.log(states.join(' '))"}
} catch (error) {
  console.log(error.message)
}`
}

function concurrencyExample(limit: '1' | '2') {
  return `const ids = ['007', '008', '009', '010']
const limit = ${limit}
let active = 0
let peak = 0
async function load(id) {
  active += 1
  peak = Math.max(peak, active)
  await Promise.resolve(id)
  active -= 1
}
for (let i = 0; i < ids.length; i += limit) {
  const batch = ids.slice(i, i + limit)
  await Promise.all(batch.map(load))
}
console.log(peak)`
}

function streamExample(
  decode: '// Decode each buffer separately' | "stream.setEncoding('utf8')",
) {
  return `import { Readable } from 'node:stream'

const bytes = Buffer.from('Zoë')
const chunks = [bytes.subarray(0, 3), bytes.subarray(3)]
const stream = Readable.from(chunks)
${decode}
let name = ''
for await (const chunk of stream) {
  name += chunk.toString()
}
console.log(name)`
}

function replayExample(id: "' 007 '" | "'   '") {
  return `class InvalidId extends Error {}
const customers = new Map()
function save(raw) {
  const id = raw.trim()
  if (!id) throw new InvalidId()
  customers.set(id, { id })
}
try {
  save(${id})
  save(${id})
} catch (error) {
  if (!(error instanceof InvalidId)) throw error
  console.log('invalid')
} finally {
  console.log(customers.size)
}`
}

/** Array order defines the seven public day numbers under /training. */
export const trainingWeek: readonly TrainingDay[] = [
  {
    title: 'Objects, arrays and functions',
    goal: 'Turn a customer record into a public response without losing a zero balance.',
    concept:
      'Use const for a binding you keep and let for one you reassign. A const object can still change. Destructure the fields you need and return a fresh object from each map callback. The ?? operator supplies a default only for null or undefined. The || operator also replaces zero, false and empty strings.',
    scenarios: [
      {
        label: 'Nullish default',
        source: creditExample('??'),
        output: '[{"id":"007","credit":0}]',
        reason:
          'The customer has exactly zero credit. Destructuring picks two fields, so the private note stays in the source.',
      },
      {
        label: 'Logical OR',
        source: creditExample('||'),
        output: '[{"id":"007","credit":50}]',
        reason:
          'Zero is falsy. Using || grants 50 credits to a customer who already has a recorded balance.',
      },
    ],
    distractor: '[{"id":7,"credit":0}]',
    api: {
      title: 'Shape a customer response',
      task: 'Write publicCustomer(row). Keep only id and credit. Default missing credit to 50. Call it with the sample row, a row with null credit and a row with no credit field.',
      check:
        'The balances are 0, 50 and 50. The first ID is still "007". The original row still contains note and the response omits it.',
    },
    migration: {
      title: 'Clean a legacy export',
      task: 'Map the IDs [" 007 ", "", "008", "007"] through trim(). Use filter() and a Set to keep the first occurrence of each nonempty ID. Count blanks and duplicates separately.',
      check:
        'The import contains "007" and "008" in that order. Report one blank and one duplicate. Print the input to confirm it kept its spaces.',
    },
  },
  {
    title: 'Modules and configuration',
    goal: 'Share a batch limit between a request handler and an import script.',
    concept:
      'Node.js treats .mjs as an ES module and .cjs as CommonJS. Use export and import in ES modules. CommonJS exposes values through module.exports and reads them with require(). Environment variables arrive as strings or undefined. Read settings once at startup and pass validated values to your functions. Keep credentials out of source files and logs.',
    scenarios: [
      {
        label: 'Missing setting',
        source: limitExample('undefined'),
        output: '10',
        reason:
          'The fallback supplies the string "10". Number converts that string before the integer check.',
      },
      {
        label: 'Empty setting',
        source: limitExample("''"),
        output: 'invalid',
        reason:
          'An empty string is present, so ?? keeps it. Number converts it to zero, which fails the positive limit check.',
      },
    ],
    distractor: '0',
    api: {
      title: 'Validate a page limit',
      task: 'Export parseLimit(raw) from config.mjs. Import it in api.mjs and read process.env.PAGE_SIZE. Accept integer values from 1 to 100, default to 10 when absent and stop on invalid input. Try PAGE_SIZE=101 node api.mjs.',
      check:
        'An unset limit prints 10. A value of 25 prints 25. Values of 101 and 2.5 stop the script with a nonzero exit code.',
    },
    migration: {
      title: 'Reuse a CommonJS batch helper',
      task: 'In batches.cjs, assign a function to module.exports that slices an array into groups of a validated size. Use a default import in import.mjs. Reuse parseLimit with BATCH_SIZE before calling the helper.',
      check:
        'Five IDs at size 2 yield groups of 2, 2 and 1. Size 0 stops before the loop. No ID disappears or appears twice.',
    },
  },
  {
    title: 'The event loop',
    goal: 'Predict when a callback will run relative to a promise and a timer.',
    concept:
      'Synchronous calls run on the current stack. A fulfilled promise schedules its then callback as a microtask. Once this script finishes, queued microtasks run before the timer callback. A timer delay sets a minimum wait. A long synchronous calculation can keep every other callback waiting.',
    scenarios: [
      {
        label: 'Direct call',
        source: callbackExample('send()'),
        output: 'start\nsend\nend\naudit',
        reason:
          'send runs immediately. The promise callback waits for the last synchronous log.',
      },
      {
        label: 'Timer',
        source: callbackExample('setTimeout(send, 0)'),
        output: 'start\nend\naudit\nsend',
        reason:
          'The timer schedules send for a later turn. The audit microtask runs first, even though the timer was registered earlier.',
      },
    ],
    distractor: 'start\nend\nsend\naudit',
    api: {
      title: 'Trace two requests',
      task: 'Simulate request A with a timer that prints "A loaded". Call a second handler that prints "B ready" immediately. Add a promise callback that prints "audit" after you schedule A.',
      check:
        'B ready prints before audit, then A loaded. Replace the timer with a direct call and explain why A now prints first.',
    },
    migration: {
      title: 'Give progress reports a turn',
      task: 'Log three batch numbers in a synchronous loop. Before the loop, schedule a single setImmediate callback that prints "progress". Then import setImmediate as yieldTurn from node:timers/promises and await yieldTurn() after each batch.',
      check:
        'The synchronous version reports progress after batch 3. The yielding version reports it between batches 1 and 2.',
    },
  },
  {
    title: 'Promises and async/await',
    goal: 'Choose what to return when one of two customer lookups fails.',
    concept:
      'An async function returns a promise. Await pauses that function until the promise settles. A rejection at await enters the nearest catch block. Promise.all rejects when an input rejects, while the other operations can keep running. Promise.allSettled waits for every outcome and keeps the original input order.',
    scenarios: [
      {
        label: 'All',
        source: promiseExample('all'),
        output: 'missing',
        reason:
          'The second job rejects. The catch block receives its error and the success log is skipped.',
      },
      {
        label: 'All settled',
        source: promiseExample('allSettled'),
        output: 'fulfilled rejected',
        reason:
          'The result includes a status for each job. Read value for a success and reason for a failure.',
      },
    ],
    distractor: '007 missing',
    api: {
      title: 'Assemble an account response',
      task: 'Write async functions that return a customer ID and a plan name. Await both with Promise.all and build one response. Make the plan lookup reject with a simulated outage, then return status 503 from the handler.',
      check:
        'Success returns status 200 with "007" and "basic". An outage returns 503 with no partial account data.',
    },
    migration: {
      title: 'Keep the successful rows',
      task: 'Write an async lookup for ["007", "bad", "008"]. Reject "bad" and use Promise.allSettled to separate successful IDs from rejected rows. Preserve the source position for each failure.',
      check:
        'Two IDs succeed in source order. The rejection report points to row 2. The script finishes without an unhandled rejection.',
    },
  },
  {
    title: 'Concurrency and parallelism',
    goal: 'Limit the number of requests in flight while a batch is running.',
    concept:
      'Concurrent operations can overlap while they wait for I/O. Calling an async function starts it. Promise.all waits for the promises you give it and sets no concurrency limit. Start only one group at a time to cap active work. Parallel CPU work needs separate execution resources, such as Node.js worker threads.',
    scenarios: [
      {
        label: 'One at a time',
        source: concurrencyExample('1'),
        output: '1',
        reason:
          'Each group contains one ID. The next lookup starts only after the previous one finishes.',
      },
      {
        label: 'Two at a time',
        source: concurrencyExample('2'),
        output: '2',
        reason:
          'Both calls reach await before either resumes. The outer await keeps the next pair from starting early.',
      },
    ],
    distractor: '4',
    api: {
      title: 'Limit downstream lookups',
      task: 'Use five IDs. Replace the resolved promise with a timer to simulate a slow service. Return each ID from load and collect the results. Compare limits of 1, 2 and 5.',
      check:
        'The peaks are 1, 2 and 5. All runs return the same five IDs in order. Explain why a slow call delays the next group.',
    },
    migration: {
      title: 'Isolate a failed batch item',
      task: 'Process seven records in groups of three. Reject record 2, decrement active in finally and use allSettled within each group. Record failures for later inspection.',
      check:
        'Peak activity is 3, the final active count is 0 and six records succeed. Only record 2 appears in the failure report.',
    },
  },
  {
    title: 'Buffers and streams',
    goal: 'Read customer names correctly when a chunk ends halfway through a character.',
    concept:
      'A Buffer holds bytes. UTF-8 can use several bytes for one character, and streams can split those bytes across chunks. A streaming decoder keeps incomplete characters until the next chunk. A line reader can then group text into records. With for await...of, you can wait for a write before requesting the next item.',
    scenarios: [
      {
        label: 'Per chunk',
        source: streamExample('// Decode each buffer separately'),
        output: 'Zo��',
        reason:
          'The two bytes of ë land in different buffers. Decoding them separately produces two replacement characters.',
      },
      {
        label: 'Stream decoder',
        source: streamExample("stream.setEncoding('utf8')"),
        output: 'Zoë',
        reason:
          'The decoder saves the incomplete byte sequence until the next chunk arrives. The loop receives decoded text.',
      },
    ],
    distractor: 'Zo',
    api: {
      title: 'Stream a JSON response',
      task: 'Encode a JSON object containing the name Zoë and split it inside ë. Use Readable.from and setEncoding to collect the text. Parse the complete JSON once. Repeat with a different split point.',
      check:
        'Both splits produce exactly Zoë. Truncating the closing brace triggers a JSON parse error you can report to the caller.',
    },
    migration: {
      title: 'Read a file one record at a time',
      task: 'Create customers.ndjson with one JSON object per line for Zoë and Lin. Add a blank line between them. Pass createReadStream from node:fs to createInterface from node:readline. Iterate with for await, skipping blank lines and counting parsed names.',
      check:
        'The script reads two names in order, including ë, without loading the entire file into an array.',
    },
  },
  {
    title: 'Error handling and recovery',
    goal: 'Reject a bad customer row and safely replay a small import.',
    concept:
      'Handle expected errors where you know what to do with them. A validation failure can become an HTTP response or a rejected row. Rethrow unexpected errors so they stay visible. Use finally for cleanup. A stable customer ID lets an upsert update an existing record when the same batch runs again.',
    scenarios: [
      {
        label: 'Repeated ID',
        source: replayExample("' 007 '"),
        output: '1',
        reason:
          'Both calls use the same trimmed key. The second set replaces the first entry. This Map lasts only for the current process.',
      },
      {
        label: 'Blank ID',
        source: replayExample("'   '"),
        output: 'invalid\n0',
        reason:
          'The first call throws before writing. The catch block reports the validation problem and finally prints the unchanged count.',
      },
    ],
    distractor: '2',
    api: {
      title: 'Build a customer upsert handler',
      task: 'Adapt save to a PUT handler for a customer ID. Check for a string before trimming. Return 201 for a new ID, 200 for an existing ID and 400 for an invalid ID. Let unexpected errors reach an outer handler that returns a generic 500 response.',
      check:
        'Send "007", " 007 ", null and a blank string. Expect 201, 200, 400 and 400. One customer remains. Make save throw a plain Error before writing. Expect 500 with no stack trace in the response.',
    },
    migration: {
      title: 'Replay the customer import',
      task: 'Stream ["007", " ", "008", "007"] with Readable.from. Catch InvalidId inside the loop and record the row number. Run the batch twice against the same Map and give each run its own rejection report.',
      check:
        'Both runs end with two unique customers. Each report flags only row 2. Explain what would need to persist to survive a process restart.',
    },
  },
]
