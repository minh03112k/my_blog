import type { runtimeChapters } from './runtime'
import type { examples } from './runtime-examples'

type Choice = {
  readonly text: string
  /** Explains this choice after the reader picks it, right or wrong. */
  readonly why: string
}

/** A prediction with exactly one right choice. `answer` is its index. */
export type Question = {
  readonly prompt: string
  readonly choices: readonly [Choice, Choice, Choice]
  readonly answer: 0 | 1 | 2
}

/** The output depends on the machine, so `expected` describes it where timings vary. */
type Script = {
  readonly file: keyof typeof examples
  readonly commands: readonly string[]
  readonly question: Question
  readonly expected: string
}

type Stage = {
  readonly id: string
  readonly title: string
  /** Completes "You are ready to move on when you can…". */
  readonly outcome: string
  readonly lesson: (typeof runtimeChapters)[number]['slug']
  readonly script: Script
  /** All three must be right in one attempt to pass the stage. */
  readonly check: readonly [Question, Question, Question]
  readonly explain: { readonly prompt: string; readonly answer: string }
}

/** Stages in learning order. Runtime map cases refer to these ids. */
export const pathStages = [
  {
    id: 'event-loop',
    title: 'Event loop',
    outcome: 'explain why one slow calculation delays every request.',
    lesson: 'learn-nodejs-event-loop',
    script: {
      file: 'block.mjs',
      commands: ['node block.mjs'],
      question: {
        prompt:
          'The timer is set for 50 ms and the calculation takes 200 ms. When does the timer’s function run?',
        choices: [
          {
            text: 'At about 50 ms',
            why: 'The timer is due at 50 ms, but its function needs the main thread, and the calculation is still using it.',
          },
          {
            text: 'Just after 200 ms',
            why: 'The event loop can only run the timer’s function once the calculation ends.',
          },
          {
            text: 'At about 250 ms',
            why: 'The 50 ms started counting when setTimeout was called. By 200 ms the timer is already overdue.',
          },
        ],
        answer: 1,
      },
      expected: `calculation done at 200 ms
timer ran at 201 ms

Your numbers can differ by a few milliseconds.`,
    },
    check: [
      {
        prompt:
          'One request spends 2 seconds parsing a huge JSON string. What happens to other requests that arrive meanwhile?',
        choices: [
          {
            text: 'They wait until the parsing ends',
            why: 'JSON.parse runs on the main thread, so no other request handler can start until it returns.',
          },
          {
            text: 'The thread pool handles them',
            why: 'The pool does native jobs such as file reads. Request handlers always run on the main thread.',
          },
          {
            text: 'They fail immediately',
            why: 'The operating system accepts and holds the data. The clients wait, and may reach their own time limit.',
          },
        ],
        answer: 0,
      },
      {
        prompt: 'What does the event loop do while your function is running?',
        choices: [
          {
            text: 'It starts the next callback in parallel',
            why: 'The loop shares the main thread with your code, so callbacks take turns.',
          },
          {
            text: 'It pauses your function to check for new data',
            why: 'Node never interrupts a running function to run another one. Your function has to return or reach an await.',
          },
          {
            text: 'It waits for your function to return',
            why: 'The loop and your code share one thread. The loop moves on when your function gives the thread back.',
          },
        ],
        answer: 2,
      },
      {
        prompt:
          'A server waits for 1,000 database replies at once and still answers new requests quickly. Why?',
        choices: [
          {
            text: 'Node creates a thread for each query',
            why: 'Node creates no thread per query. It watches the network connections and reacts when one has data.',
          },
          {
            text: 'Waiting for a reply does not use the main thread',
            why: 'The database does the work. The main thread is only needed to send the query and handle the reply.',
          },
          {
            text: 'Database code is faster than JavaScript',
            why: 'Speed is not the reason. Even slow queries leave the main thread free while they run elsewhere.',
          },
        ],
        answer: 1,
      },
    ],
    explain: {
      prompt:
        'A teammate asks why the whole API froze when one person exported a large report. What do you tell them?',
      answer:
        'The export calculates on the main thread, which also runs every request handler. Until it returns, the event loop cannot start another handler, so everyone waits. Waiting for a database or a file would not do this, because that work happens elsewhere.',
    },
  },
  {
    id: 'promises',
    title: 'Promises',
    outcome: 'predict the order of log lines and where an error goes.',
    lesson: 'learn-nodejs-promises',
    script: {
      file: 'promise.mjs',
      commands: ['node promise.mjs 0', 'node promise.mjs 0 rethrow'],
      question: {
        prompt:
          'With 0 seats, the first then throws “sold out”. What does the first command print last?',
        choices: [
          {
            text: 'rejected sold out',
            why: 'That happens in the second command, where catch throws the error again.',
          },
          {
            text: 'finished',
            why: 'finally runs before the awaited promise delivers its result, so one more line follows.',
          },
          {
            text: 'waitlist',
            why: 'catch returns “waitlist”, which turns the failure into a successful result.',
          },
        ],
        answer: 2,
      },
      expected: `node promise.mjs 0
executor
subscribed
finished
waitlist

node promise.mjs 0 rethrow
executor
subscribed
finished
rejected sold out`,
    },
    check: [
      {
        prompt:
          "console.log('A'); Promise.resolve().then(() => console.log('B')); console.log('C'). What prints?",
        choices: [
          {
            text: 'A B C',
            why: 'The promise is already fulfilled, but then still queues its function. The current code finishes first.',
          },
          {
            text: 'A C B',
            why: 'B waits in the microtask queue until the current code ends.',
          },
          {
            text: 'The order changes between runs',
            why: 'Microtasks always run after the current code ends, so the order is fixed.',
          },
        ],
        answer: 1,
      },
      {
        prompt:
          'A catch handler logs the error and returns nothing. What does the next then receive?',
        choices: [
          {
            text: 'undefined, as a success',
            why: 'A catch that returns normally has handled the error. The chain continues with its return value.',
          },
          {
            text: 'The same error',
            why: 'Only if catch throws it again. Logging alone counts as handling it.',
          },
          {
            text: 'Nothing, because then is skipped',
            why: 'then is skipped while the promise is rejected. This catch made it fulfilled again.',
          },
        ],
        answer: 0,
      },
      {
        prompt:
          'One of three lookups may fail, and you want to show whichever ones succeed. Which do you use?',
        choices: [
          {
            text: 'Promise.all',
            why: 'It rejects as soon as one lookup fails, so you lose the results that worked.',
          },
          {
            text: 'Promise.race',
            why: 'It settles with the first lookup to finish and ignores the other two.',
          },
          {
            text: 'Promise.allSettled',
            why: 'It waits for all three and reports the value or error of each one.',
          },
        ],
        answer: 2,
      },
    ],
    explain: {
      prompt:
        'Why does a promise handler run before a setTimeout of 0, even when the timer was set first?',
      answer:
        'The handler goes into the microtask queue, which is emptied as soon as the current code ends. The timer’s function has to wait for the event loop to reach its timers phase, which comes later.',
    },
  },
  {
    id: 'async-await',
    title: 'async and await',
    outcome:
      'say what pauses at await, and run independent queries side by side.',
    lesson: 'learn-nodejs-async-await',
    script: {
      file: 'checkout.mjs',
      commands: ['node checkout.mjs'],
      question: {
        prompt:
          'The seat lookup takes 120 ms and the price lookup takes 80 ms. How long does the Promise.all version take?',
        choices: [
          {
            text: 'About 120 ms',
            why: 'Both lookups start together, so the total is the slower one.',
          },
          {
            text: 'About 200 ms',
            why: 'That is the first version, which starts the price lookup only after the seat lookup ends.',
          },
          {
            text: 'About 80 ms',
            why: 'Promise.all needs both results, so it waits for the slower lookup.',
          },
        ],
        answer: 0,
      },
      expected: `false [ 2, 35 ] 201 ms
true [ 2, 35 ] 121 ms

Your numbers can differ by a few milliseconds.`,
    },
    check: [
      {
        prompt: 'What pauses when an async function reaches await?',
        choices: [
          {
            text: 'The whole program',
            why: 'Other requests, timers and callbacks keep running while this function waits.',
          },
          {
            text: 'The main thread',
            why: 'The main thread becomes free. That is why the server can answer someone else.',
          },
          {
            text: 'Only that call of the function',
            why: 'Its variables are saved and it leaves the call stack. Its caller and everything else can continue.',
          },
        ],
        answer: 2,
      },
      {
        prompt:
          'You mark a slow calculation as async. Does the server stay responsive while it runs?',
        choices: [
          {
            text: 'Yes, async moves it to another thread',
            why: 'async changes how a result is delivered. The code still runs on the main thread.',
          },
          {
            text: 'No, it still blocks the main thread',
            why: 'Nothing in the calculation waits, so the function keeps the thread until it ends.',
          },
          {
            text: 'Yes, as long as the caller uses await',
            why: 'await makes the caller wait for the result. The calculation still uses the same thread.',
          },
        ],
        answer: 1,
      },
      {
        prompt:
          'try { save() } catch (e) { log(e) }. save is async and it fails. What happens?',
        choices: [
          {
            text: 'catch does not see the error, because await is missing',
            why: 'save() returns a promise and the try block ends. The promise rejects later with nobody handling it, which stops the process by default.',
          },
          {
            text: 'catch logs the error',
            why: 'That needs await save(). Without it, the try block ends before the promise rejects.',
          },
          {
            text: 'Node ignores the error',
            why: 'An unhandled rejection ends the Node.js process by default.',
          },
        ],
        answer: 0,
      },
    ],
    explain: {
      prompt:
        'A page awaits the user, then the orders, then the ads. Which awaits would you combine, and what do you need to know first?',
      answer:
        'I need to know which lookups use the result of another. If orders need the user’s ID, that one has to wait. The ads are independent, so I can start them at the same time and await both with Promise.all. The page then takes as long as the slowest chain.',
    },
  },
  {
    id: 'streams',
    title: 'Streams',
    outcome: 'explain why memory grows when a program ignores write().',
    lesson: 'learn-nodejs-streams',
    script: {
      file: 'slow-writer.mjs',
      commands: ['node slow-writer.mjs', 'node slow-writer.mjs wait'],
      question: {
        prompt:
          'The program writes 20 rows, and the stream asks it to stop at 4. Without “wait”, how many rows pile up in memory?',
        choices: [
          {
            text: '4, because the stream refuses more',
            why: 'The limit is only a signal. The stream keeps accepting rows after write() returns false.',
          },
          {
            text: '20',
            why: 'The loop never pauses, so every row is in memory before the slow writer finishes the first.',
          },
          {
            text: '1, because rows are written one at a time',
            why: 'The destination does handle one row at a time, and the other rows wait in memory.',
          },
        ],
        answer: 1,
      },
      expected: `node slow-writer.mjs
ignored the signal · most rows in memory: 20

node slow-writer.mjs wait
waited for drain · most rows in memory: 4`,
    },
    check: [
      {
        prompt:
          'An export uses file.pipe(response). The client disconnects halfway. What can go wrong?',
        choices: [
          {
            text: 'The rest of the file goes to the next client',
            why: 'Each response belongs to one request, so its data cannot reach another client.',
          },
          {
            text: 'The file stream can stay open',
            why: 'pipe() does not close the source when the destination closes early. pipeline() does.',
          },
          {
            text: 'Nothing, because pipe() closes both streams',
            why: 'pipe() leaves that cleanup to you. pipeline() closes every stream when one fails.',
          },
        ],
        answer: 1,
      },
      {
        prompt:
          'Why use pipeline() for a large export when readFile() and writeFile() also work?',
        choices: [
          {
            text: 'It moves small chunks, waits for the slow side and reports errors',
            why: 'Memory use stays small whatever the file size, and one failure closes every stream.',
          },
          {
            text: 'It runs the export on another thread',
            why: 'pipeline connects streams. It does not create a thread for your JavaScript.',
          },
          {
            text: 'It makes the disk faster',
            why: 'The disk works at the same speed. The gain is in memory use and in when the first bytes leave.',
          },
        ],
        answer: 0,
      },
      {
        prompt:
          'A source makes 10 MB per second and the client reads 2 MB per second. Nobody waits for drain. What is buffered after 10 seconds?',
        choices: [
          {
            text: 'About 20 MB',
            why: 'That is how much the client has read. The buffer holds the difference.',
          },
          {
            text: 'Almost nothing',
            why: 'That is what waiting for drain would give you.',
          },
          {
            text: 'About 80 MB',
            why: 'The source made 100 MB and the client read 20 MB. The remaining 80 MB waits in memory and keeps growing.',
          },
        ],
        answer: 2,
      },
    ],
    explain: {
      prompt:
        'An export works for small customers and crashes for the largest one. What would you look for in the code?',
      answer:
        'I would look for code that reads the whole export into memory, or that keeps calling write() after it returns false. Either way memory grows with the size of the export. pipeline(), or waiting for drain, keeps it at a few chunks.',
    },
  },
  {
    id: 'worker-threads',
    title: 'Worker threads',
    outcome: 'choose between async I/O, a stream and a worker for a job.',
    lesson: 'learn-nodejs-worker-threads',
    script: {
      file: 'offload.mjs',
      commands: ['node offload.mjs'],
      question: {
        prompt:
          'This is the calculation from stage 1, moved to a worker. When does the 50 ms timer run now?',
        choices: [
          {
            text: 'Just after 200 ms, as before',
            why: 'The calculation now keeps the worker’s thread busy. The main thread is free.',
          },
          {
            text: 'Only after the worker sends its message',
            why: 'The message is one more event for the main thread. The timer does not depend on it.',
          },
          {
            text: 'At about 50 ms',
            why: 'The main thread is free, so the event loop can run the timer on time.',
          },
        ],
        answer: 2,
      },
      expected: `timer ran at 51 ms
worker finished at 225 ms

Your numbers can differ. The timer should run long before the worker finishes.`,
    },
    check: [
      {
        prompt:
          'An endpoint is slow because it waits for a database query. Would a worker help?',
        choices: [
          {
            text: 'No, the main thread is already free while it waits',
            why: 'The time is spent in the database. Improve the query, or run independent queries together.',
          },
          {
            text: 'Yes, the query would run on another CPU core',
            why: 'The query runs inside the database either way. A worker would only wait on a different thread.',
          },
          {
            text: 'Yes, workers make any slow code faster',
            why: 'Workers help when JavaScript itself is using the CPU.',
          },
        ],
        answer: 0,
      },
      {
        prompt: 'Which job is the best fit for a worker?',
        choices: [
          {
            text: 'Reading a 2 GB log file line by line',
            why: 'This mostly waits for the disk and should use little memory, so a stream fits better.',
          },
          {
            text: 'Resizing images in JavaScript on every upload',
            why: 'This uses the CPU for a long time, and on the main thread it would delay every other request.',
          },
          {
            text: 'Calling three other services',
            why: 'This is waiting on the network. Start the calls together with Promise.all.',
          },
        ],
        answer: 1,
      },
      {
        prompt: 'Why not start a new worker for every request?',
        choices: [
          {
            text: 'Workers cannot return results',
            why: 'They can, by posting a message to the main thread.',
          },
          {
            text: 'Node allows only four workers',
            why: 'Four is the default size of libuv’s thread pool, which is separate from worker threads.',
          },
          {
            text: 'Each one costs memory and startup time, and CPU cores are limited',
            why: 'Under load you would run more workers than you have cores. Reuse a small pool of them.',
          },
        ],
        answer: 2,
      },
    ],
    explain: {
      prompt:
        'You have a slow query, a 5 GB export and a heavy price calculation. How would you handle each one?',
      answer:
        'The query is waiting, so I keep it as async I/O and improve the query itself. The export moves a lot of data, so I stream it in chunks. The calculation uses the CPU, so I move it to a small pool of workers.',
    },
  },
] as const satisfies readonly Stage[]

/** Identifies a stage in links, map cases and saved progress. */
export type StageId = (typeof pathStages)[number]['id']
