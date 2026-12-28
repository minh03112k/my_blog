import type { ReactElement } from 'react'
import { Link } from 'react-router'
import { EventLoopLab } from '../../components/organisms/EventLoopLab'
import { EventLoopWalkthrough } from '../../components/organisms/EventLoopWalkthrough'
import {
  PromiseChain,
  LookupTimeline,
  StreamBuffer,
  WorkerTimeline,
  ConfigExperiment,
} from '../../components/organisms/RuntimeExperiments'
import { examples } from './runtime-examples'
import type { runtimeChapters } from './runtime'

type Chapter = (typeof runtimeChapters)[number]
type Content = {
  [C in Chapter as C['slug']]: Record<C['sections'][number][0], ReactElement>
}

function Example({
  file,
}: {
  readonly file: keyof typeof examples
}): ReactElement {
  return (
    <figure className="my-6">
      <figcaption className="text-sm font-medium text-(--muted)">
        {file} · Node.js 22
      </figcaption>
      <pre>
        <code>{examples[file]}</code>
      </pre>
    </figure>
  )
}

function Recall({
  question,
  answer,
}: {
  readonly question: string
  readonly answer: string
}): ReactElement {
  return (
    <>
      <p>{question}</p>
      <details className="practice-answer">
        <summary>Show explanation</summary>
        <p>{answer}</p>
      </details>
    </>
  )
}

const content: Content = {
  'learn-nodejs-event-loop': {
    queues: (
      <>
        <p>
          A booking schedules an email with a zero delay, then registers an
          audit callback on a promise. Which runs first? Press{' '}
          <strong>Step</strong> until both jobs are waiting. Look at the top of
          the call stack. That function still gets to finish.
        </p>
        <EventLoopLab />
        <h3>Why the email comes last</h3>
        <p>
          Think of the <strong>call stack</strong> as a record of who called
          whom. When the script calls <code>book()</code>, JavaScript puts a
          frame on top of the script. A frame holds the information needed to
          continue that call. Returning removes the top frame and gives control
          back to the caller. That is why <code>end</code> still prints before
          either callback.
        </p>
        <p>
          Registering a callback means handing a function to something that can
          call it later. The timer goes to Node, which tracks its deadline. The
          promise is already fulfilled, so <code>then</code> queues its function
          as a <strong>microtask</strong>, a job that runs when JavaScript
          reaches a checkpoint. In this script that happens after the top level
          returns. Even if the timer is due by then, the microtask runs first.
        </p>
        <p>
          The event loop coordinates what happens between callbacks. It can wait
          for I/O when there is nothing to run. When a callback gets a turn,
          JavaScript executes it on the same stack. The diagram shows only the
          example's own frames and jobs. It skips Node internals and short calls
          like <code>console.log</code>. Each step marks a decision or an
          action. Use the slider to rewind or select a stage to jump ahead.
        </p>
        <h3>When does a promise handler enter the queue?</h3>
        <p>
          Choose <strong>Pending &amp; await</strong>. Stop at line 14. The seat
          promise holds two reactions, the actions to take once a result is
          available. One comes from <code>then</code>. The other remembers where
          to resume <code>show()</code>. Neither can run yet.
        </p>
        <p>
          Now step to <code>resolve('A7')</code>. Both reactions move into the
          microtask queue. The timer callback still has a line left, so it
          prints <code>sent</code>. After it returns, the queue drains from left
          to right. The audit runs first because it subscribed first. Then{' '}
          <code>show()</code> resumes with the seat number.
        </p>
        <h3>Which queue does Node check first?</h3>
        <p>
          Choose <strong>Node I/O</strong>. Save the listing as{' '}
          <code>order.cjs</code> and run <code>node order.cjs</code> to check
          your prediction. Pause when the file callback returns. The timer,
          immediate, tick and two microtasks are waiting. Use these rules at
          that point.
        </p>
        <ol>
          <li>
            Node drains <code>process.nextTick</code> first at this callback
            boundary. That is why <code>tick</code> appears just after{' '}
            <code>read</code>.
          </li>
          <li>
            V8 drains microtasks in the order they joined the queue. Swap lines
            9 and 10 and replay. Only <code>then</code> and <code>micro</code>{' '}
            trade places.
          </li>
          <li>
            Node continues through the event loop. The immediate runs in the
            check phase before the timer because both were scheduled inside this
            I/O callback.
          </li>
        </ol>
        <p>
          Context matters. If a microtask schedules a tick, V8 finishes draining
          the current microtasks before Node runs that tick. Top-level ES module
          code already runs during microtask processing, so its order can differ
          from a CommonJS script.
        </p>
        <blockquote>
          A queue can starve the loop. If every microtask adds another
          microtask, the queue may never empty. Repeatedly awaiting an already
          fulfilled promise can keep a socket waiting. For small batches, yield
          with <code>setImmediate</code> between batches. For sustained
          computation, consider a worker.
        </blockquote>
        <p>
          To compare this with a browser, step through{' '}
          <a href="https://www.jsv9000.app/">JavaScript Visualizer 9000</a> and
          watch{' '}
          <a href="https://www.youtube.com/watch?v=eiC58R16hb8&amp;t=382s">
            Lydia Hallie's microtask walkthrough at 6:22
          </a>
          . Both illustrate how queued work gets back onto the stack. In the
          video, browser Web APIs handle the network request. Here Node handles
          files and timers, and the extra nextTick queue belongs to Node.
        </p>
      </>
    ),
    concept: (
      <>
        <p>
          A report takes 100 ms. A health check arrives 20 ms after it starts
          and needs 10 ms of JavaScript. Sometimes the check finishes at 30 ms.
          Sometimes it finishes at 110 ms. To predict which, ask who owns the
          main thread during those first 100 ms.
        </p>
        <p>
          Node.js is a runtime. It combines an engine that executes JavaScript
          with APIs that can talk to files, networks and the operating system.
          Four parts matter for this request.
        </p>
        <ul>
          <li>
            <strong>V8</strong> executes JavaScript and manages memory. The call
            stack tracks the functions running on a thread. An ordinary callback
            runs until it returns or throws. An async function can also suspend
            at an await.
          </li>
          <li>
            <strong>Node's APIs</strong> connect JavaScript to native
            operations. A database driver uses the network API to send a query
            to PostgreSQL. The database server executes the SQL.
          </li>
          <li>
            <strong>libuv and the operating system</strong> monitor sockets and
            tell Node when work is ready. The event loop coordinates callbacks.
            One loop can watch many connections.
          </li>
          <li>
            <strong>The libuv worker pool</strong> handles work such as
            asynchronous file reads, some DNS lookups and compression. A typical
            socket query does not reserve a pool thread. Explicit JavaScript{' '}
            <Link to="/article/learn-nodejs-worker-threads">
              worker threads
            </Link>{' '}
            serve a different purpose.
          </li>
        </ul>
        <pre>
          <code>{`async function report(db, sql) {
  const result = await db.query(sql)
  return JSON.stringify(result.rows)
}`}</code>
        </pre>
        <p>
          First, JavaScript calls the driver. It returns a promise representing
          the eventual result. At <code>await</code>, the function suspends.
          Once the current stack clears, Node can handle another request while
          the database works.
        </p>
        <p>
          Later, the driver receives the reply and resolves the promise. V8
          schedules the continuation as a microtask. The function resumes on the
          same thread. Turning a large result into JSON occupies that thread
          again. The word <code>async</code> does not move the conversion
          elsewhere.
        </p>
      </>
    ),
    experiment: (
      <>
        <ol>
          <li>
            Play the database case. Pause at 20 ms or use the arrows. Find the
            green health check and the purple report.
          </li>
          <li>
            Choose Run JavaScript. Step to 20 ms again. Where is the health
            check waiting?
          </li>
          <li>
            Continue to 100 ms. Compare the arrival, start and reply times.
          </li>
        </ol>
        <EventLoopWalkthrough />
        <p>
          The two runs isolate the two parts of the handler. The first models a
          100 ms database wait. The second models 100 ms of uninterrupted
          computation. The check itself always takes 10 ms. In the second run it
          waits 80 ms, so its latency is 90 ms.
        </p>
      </>
    ),
    phases: (
      <>
        <p>
          When several operations become ready together, Node needs rules for
          choosing what runs next. A <strong>phase</strong> is a part of the
          loop that handles a category of work. Start the tour at poll because
          that is where the network reply matters.
        </p>
        <ol>
          <li>
            <strong>Poll.</strong> libuv checks for I/O events and can wait if
            nothing is ready. Node runs many I/O callbacks here. A long callback
            can delay everything behind it.
          </li>
          <li>
            <strong>Check.</strong> Callbacks registered with{' '}
            <code>setImmediate</code> get a turn after poll. This is useful when
            you want to let the loop process I/O between chunks of work.
          </li>
          <li>
            <strong>Close callbacks.</strong> Some handles, such as an abruptly
            destroyed socket, deliver close notifications here.
          </li>
          <li>
            <strong>Timers.</strong> Node runs eligible timeout and interval
            callbacks. The delay sets a threshold. A busy loop can deliver a
            callback much later.
          </li>
          <li>
            <strong>Pending callbacks and internal preparation.</strong> Some
            deferred system callbacks run on the next iteration. Internal idle
            and prepare hooks precede the next poll.
          </li>
        </ol>
        <p>
          This is a cycle. A phase can have no callbacks. On Node.js 22, libuv
          normally processes timers after poll in each iteration. At the top
          level of a script, never rely on a fixed order between{' '}
          <code>setTimeout(fn, 0)</code> and <code>setImmediate(fn)</code>. That
          is why the file example schedules both inside the same I/O callback.
        </p>
        <p>
          A pending promise alone will not keep a process alive. An open server,
          an active file request or a referenced timer can keep the loop
          running. That distinction matters when a script ends before a promise
          you expected to finish.
        </p>
      </>
    ),
    diagnosis: (
      <>
        <p>
          Suppose SQL takes 15 ms but clients wait 400 ms. Compare the query
          time, time spent waiting for a database connection, time spent
          formatting the response and delays seen by unrelated requests. The
          same slow endpoint can have different causes.
        </p>
        <ul>
          <li>
            <strong>All endpoints stall.</strong> Look for a busy main thread.
            Profile JSON parsing, serialization and expensive loops. Also check
            garbage collection and whether the host has enough CPU time.
          </li>
          <li>
            <strong>File reads stall while health checks stay fast.</strong>{' '}
            Inspect disk latency and work sharing the libuv pool. A burst of
            compression can compete with reads.
          </li>
          <li>
            <strong>Only database operations slow down.</strong> Inspect the
            driver pool and database. Four pending promises can share one
            connection that executes one query at a time.
          </li>
        </ul>
        <p>
          In a running service, <code>monitorEventLoopDelay</code> from{' '}
          <code>node:perf_hooks</code> measures scheduling delays. Sample under
          a representative workload. Divide the histogram's 99th percentile by
          one million to convert nanoseconds to milliseconds. Use a CPU profile
          to investigate what ran during spikes.
        </p>
        <p>
          Read more in the Node.js guides to{' '}
          <a href="https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick">
            loop phases
          </a>
          ,{' '}
          <a href="https://nodejs.org/api/process.html#when-to-use-queuemicrotask-vs-processnexttick">
            microtask ordering
          </a>{' '}
          and{' '}
          <a href="https://nodejs.org/api/perf_hooks.html#perf_hooksmonitoreventloopdelayoptions">
            measuring delay
          </a>
          .
        </p>
      </>
    ),
    recall: (
      <>
        <Recall
          question="A timer resolves a pending promise and then logs sent. Why does sent appear before the waiting async function resumes?"
          answer="Fulfilling the promise queues the continuation. The timer callback finishes its synchronous work first. The continuation runs when V8 drains the microtask queue."
        />
        <Recall
          question="A microtask queues another microtask while a timer is due. Which runs next if there is no other work?"
          answer="The new microtask runs first. V8 drains the queue until it is empty, including work added during the drain."
        />
        <Recall
          question="A request awaits a database for 80 ms and then runs JSON.stringify for 40 ms. A health check arrives at 90 ms. When can its JavaScript start, assuming no other work?"
          answer="At 120 ms. The 80 ms wait left the thread free, but the check arrived during conversion. It waits for the remaining 30 ms of synchronous work."
        />
        <Recall
          question="Why would increasing the libuv pool size fail to fix this delay?"
          answer="V8 is converting the result on the main thread. Extra file and compression workers cannot run that conversion for you. Reduce the result size, split the work or explicitly move independent computation to a JavaScript worker."
        />
        <Link to="/article/nodejs-event-loop">
          Try the event loop interview question
        </Link>
      </>
    ),
  },
  'learn-nodejs-promises': {
    concept: (
      <>
        <p>
          A ticket service needs an answer that arrives later. A promise
          represents that eventual outcome. It starts <strong>pending</strong>,
          then becomes <strong>fulfilled</strong> with a value or{' '}
          <strong>rejected</strong> with a reason. Both final states are called
          settled. A settled promise cannot change its result.
        </p>
        <p>
          The function you pass to <code>new Promise</code> is the executor.
          JavaScript calls it immediately. Calling <code>resolve</code> with a
          plain number fulfills the promise, but its handlers run later as
          microtasks. Resolving with another promise adopts its eventual
          outcome, which can still be pending.
        </p>
        <p>
          In real code, return the promise an API already gives you. This
          example deliberately uses the constructor to show when the executor
          runs. It simulates a seat count with a command-line argument.
        </p>
        <Example file="promise.mjs" />
        <p>
          Run <code>node promise.mjs 2</code>. The order is executor,
          subscribed, finished, reserved. The first two lines come from the
          current stack. The last two depend on the chain.
        </p>
      </>
    ),
    chain: (
      <>
        <p>
          Each call to <code>then</code>, <code>catch</code> or{' '}
          <code>finally</code> returns a new promise. Imagine drawing a separate
          box around each result. The same lookup can fulfill successfully with
          zero seats while the next box rejects because there is nothing to
          reserve.
        </p>
        <ul>
          <li>Return a plain value and the next promise fulfills with it.</li>
          <li>
            Return a promise and the next step waits for that result. Forgetting
            to return it can leave the next handler with <code>undefined</code>{' '}
            while the work continues separately.
          </li>
          <li>
            Throw inside a handler and its returned promise rejects. A later
            catch can recover by returning a value or propagate the error by
            throwing.
          </li>
          <li>
            Use finally for cleanup. It normally preserves the previous outcome.
            Throwing or returning a rejected promise from finally can replace
            it.
          </li>
        </ul>
      </>
    ),
    experiment: (
      <>
        <ol>
          <li>
            Choose 0 seats and Return fallback. Compare the lookup with the
            final result.
          </li>
          <li>Switch to Rethrow. Predict what the outer catch prints.</li>
          <li>
            Run <code>node promise.mjs 0</code> and{' '}
            <code>node promise.mjs 0 rethrow</code> to confirm.
          </li>
        </ol>
        <PromiseChain />
        <p>
          The fallback is safe in this toy example because the only expected
          failure is sold out. In a real booking flow, distinguish that outcome
          from a network failure. An unavailable database does not tell you
          whether seats remain.
        </p>
      </>
    ),
    groups: (
      <>
        <p>
          Calling the functions starts the lookups. These combinators observe
          the resulting promises. None automatically cancels the other requests.
        </p>
        <ul>
          <li>
            <code>Promise.all</code> fits a checkout that needs every result. It
            rejects on the first observed rejection and preserves input order on
            success.
          </li>
          <li>
            <code>Promise.allSettled</code> fits an export where every
            destination needs a status. Wait for all outcomes and inspect each
            one.
          </li>
          <li>
            <code>Promise.any</code> fits interchangeable mirrors. Take the
            first fulfillment. If all reject, inspect the AggregateError.
          </li>
          <li>
            <code>Promise.race</code> takes the first settlement, including
            failure. A timeout winning a race leaves the underlying request
            running unless you{' '}
            <Link to="/article/learn-nodejs-deadlines">
              signal cancellation
            </Link>
            .
          </li>
        </ul>
        <p>
          For hundreds of items, apply a{' '}
          <Link to="/article/learn-nodejs-concurrency">concurrency limit</Link>{' '}
          before starting requests. See{' '}
          <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise">
            MDN on promise states and chaining
          </a>
          .
        </p>
      </>
    ),
    recall: (
      <Recall
        question="A catch handler only logs the error. What does the next then receive?"
        answer="If logging succeeds and the handler returns nothing, the next promise fulfills with undefined. Rethrow if the caller needs to handle a failure."
      />
    ),
  },
  'learn-nodejs-async-await': {
    concept: (
      <>
        <p>
          Reading an async function from top to bottom shows the order of its
          own instructions. It hides the places where the caller gets control
          back. Find the first await before predicting what prints.
        </p>
        <Example file="pause.mjs" />
        <p>
          Run <code>node pause.mjs</code>. First comes before. Calling reserve
          runs the body immediately and prints inside. Even though the promise
          already holds 42, await suspends the function. The caller receives a
          promise and prints after call. A microtask resumes reserve and prints
          resumed 42.
        </p>
        <p>
          Returning a value from an async function fulfills its promise with
          that value. An uncaught throw rejects it. Every await is a point where
          another operation might change shared state. If two reservations read
          the same remaining seat before either writes, the single JavaScript
          thread cannot guarantee a single winner. Use an atomic conditional
          update in the database.
        </p>
      </>
    ),
    experiment: (
      <>
        <p>
          Checkout needs a seat count and a price. Both depend only on the event
          ID. If you await seats before calling price, the second request cannot
          start until the first finishes. Start both together when they are
          independent and the dependency can handle the load.
        </p>
        <LookupTimeline />
        <p>
          Move the price above 120 ms. It becomes the slower request. For ideal
          independent operations, sequential latency is the sum and concurrent
          latency is the larger duration. Real connection pools, network delays
          and CPU work can extend either time.
        </p>
        <Example file="checkout.mjs" />
        <p>
          Run <code>node checkout.mjs</code>. The two lines return the same
          values in input order. Expect about 200 ms and 120 ms. Exact timer
          wakeups vary. If the price requires the seat category returned by the
          first call, preserve the dependency and await it first.
        </p>
      </>
    ),
    errors: (
      <>
        <pre>
          <code>{`async function getPrice() {
  try {
    return await fetchPrice()
  } catch (error) {
    throw new Error('Price unavailable', { cause: error })
  }
}`}</code>
        </pre>
        <p>
          Awaiting the promise inside the try block lets this catch handle a
          later rejection. With <code>return fetchPrice()</code>, a synchronous
          throw from the call is caught, but a later rejection goes to the
          caller. The same distinction matters when a finally block releases a
          resource.
        </p>
        <p>
          Avoid starting two independent promises and then awaiting them one by
          one. The second might reject while the first is still pending and have
          no handler yet. Passing both straight to <code>Promise.all</code>{' '}
          attaches handlers to both. For a list, an async callback passed to{' '}
          <code>forEach</code> returns promises that forEach ignores. Use a loop
          with await for serial work or a bounded queue for larger batches.
        </p>
        <p>
          Read{' '}
          <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function">
            MDN on async functions
          </a>
          .
        </p>
      </>
    ),
    recall: (
      <Recall
        question="Does await JSON.parse(text) allow a health check to interrupt a large parse?"
        answer="No. JavaScript evaluates JSON.parse before await sees its result. The thread stays busy for the full parse. A later microtask resumes the function."
      />
    ),
  },
  'learn-nodejs-streams': {
    concept: (
      <>
        <p>
          You need to send a 5 GB attendance report from a small server. Reading
          the whole file into a buffer requires space for the file before the
          first byte can leave. A stream lets the next stage start as soon as a
          chunk arrives.
        </p>
        <p>
          A <strong>Readable</strong> supplies chunks. A{' '}
          <strong>Writable</strong> accepts them. A <strong>Duplex</strong> has
          both sides, like a network socket. A <strong>Transform</strong> is a
          duplex whose output depends on its input. Compression turns input
          bytes into compressed bytes.
        </p>
        <p>
          A chunk boundary is a transport detail. One CSV record can span two
          chunks. One chunk can also contain many records. Even a newline can
          appear inside a quoted field. For an import, use a streaming CSV
          parser that carries state between chunks. For a byte-for-byte export,
          compression needs no knowledge of rows.
        </p>
      </>
    ),
    pipeline: (
      <>
        <p>
          Put a small file named <code>report.csv</code> beside this script. Run{' '}
          <code>node compress.mjs</code> from that directory. Compare the
          decompressed bytes with the original file.
        </p>
        <Example file="compress.mjs" />
        <p>
          The read stream gets bytes from disk. The gzip transform feeds
          compressed chunks into the destination. Node's asynchronous file and
          compression operations can use the libuv pool. Your JavaScript
          callbacks still run on the event loop. A CPU-heavy JavaScript
          transform can block that loop even in a streaming pipeline.
        </p>
        <p>
          The promise returned by pipeline fulfills when the operation
          completes. The exclusive <code>wx</code> flag prevents overwriting a
          previous export. A second run with the same output name should report
          EEXIST.
        </p>
      </>
    ),
    experiment: (
      <>
        <p>
          A slow destination has a queue. When <code>write(chunk)</code> returns
          false on a healthy writable, it has accepted that chunk. Pause before
          sending the next one. Resume after the drain event. Resending the same
          chunk would duplicate data. The pipeline above manages this
          coordination for you.
        </p>
        <p>
          In this model each turn drains one chunk if possible, then the
          producer offers up to two. All chunks are equal in size. The threshold
          is four chunks. Move the slider to turn three and compare the two
          producer policies at turn nine.
        </p>
        <StreamBuffer />
        <p>
          With backpressure, four chunks trigger a pause. The producer waits
          until the queue drains. Ignoring the signal lets the queue grow past
          four. Node's <code>highWaterMark</code> is a threshold. It does not
          cap total process memory. Depending on the stream, it measures bytes,
          objects or UTF-16 code units.
        </p>
        <blockquote>
          Budget for every buffer. A transform can have both input and output
          buffers, and a single large object can exceed a budget even when the
          object count is small.
        </blockquote>
      </>
    ),
    errors: (
      <>
        <p>
          If the destination runs out of space, pipeline rejects and tears down
          the participating streams as appropriate. A partial file can remain.
          For production exports, write to a unique temporary path, publish the
          completed result only on success and clean up only temporary files
          owned by this run.
        </p>
        <p>
          For imports, <code>on('data', async row =&gt; save(row))</code> can
          still accumulate pending writes. The event emitter does not await the
          handler. Use an async iterator with an awaited bounded batch and
          record progress only after a durable commit. Try the{' '}
          <Link to="/article/learn-streaming-csv-imports">
            CSV backlog model
          </Link>{' '}
          to see the effect over a minute.
        </p>
        <p>
          Read{' '}
          <a href="https://nodejs.org/api/stream.html#buffering">
            Node's stream buffering guide
          </a>{' '}
          and{' '}
          <a href="https://nodejs.org/en/learn/modules/backpressuring-in-streams">
            backpressure walkthrough
          </a>
          .
        </p>
      </>
    ),
    recall: (
      <Recall
        question="A write returns false at chunk 50. Which chunk should you send after drain?"
        answer="Chunk 51. Chunk 50 was already accepted. Also handle stream errors and premature closure, since a failed stream may never emit drain. Prefer pipeline for ordinary chains."
      />
    ),
  },
  'learn-nodejs-worker-threads': {
    concept: (
      <>
        <p>
          A workshop report computes a ranking from thousands of scores. An
          uninterrupted calculation can delay every health check on the main
          thread. Moving the calculation to a worker lets another JavaScript
          thread make progress while the main event loop answers requests.
        </p>
        <p>
          Each Node worker has a separate V8 isolate with its own JavaScript
          heap and event loop. Workers share the process. They are distinct from
          libuv's native pool, which Node uses for operations such as
          asynchronous file access. Putting a normal network request in a worker
          usually adds coordination costs without speeding up the remote
          service.
        </p>
        <p>
          A useful first test is a CPU profile. If most time is spent waiting
          for an external API, address the dependency. If a JavaScript function
          holds the thread for long stretches, first check whether a cheaper
          algorithm or a smaller input solves it.
        </p>
      </>
    ),
    worker: (
      <>
        <p>
          Save this single file as <code>report.mjs</code>. The main thread and
          the worker load the same module. The <code>isMainThread</code> guard
          ensures a worker does not spawn another copy recursively.
        </p>
        <Example file="report.mjs" />
        <ol>
          <li>
            Run <code>node report.mjs</code>. The parent sends a small input
            through workerData and registers a listener for the result.
          </li>
          <li>
            The worker adds the integers from one through one million and posts
            the total to its parent. This small loop demonstrates the message
            path. A formula would be faster for this particular sum.
          </li>
          <li>
            The parent waits for exit and checks that a result arrived. Expect{' '}
            <code>Total 500000500000</code>. The promise from <code>once</code>{' '}
            rejects if the worker emits an error while the parent is waiting.
          </li>
        </ol>
        <p>
          Worker startup can also fail synchronously. In a service, handle that
          failure where you create the worker and return a clear error for the
          affected job. A failed worker may leave side effects behind, so retry
          only when the job can safely run again.
        </p>
      </>
    ),
    experiment: (
      <>
        <p>
          Assume a spare CPU core, 100 ms of calculation and negligible message
          handling. A health check arrives at 20 ms and takes 10 ms. Choose
          Worker thread and increase startup delay. Which response gets faster?
          Which gets slower?
        </p>
        <WorkerTimeline />
        <p>
          Offloading can improve responsiveness even when the report finishes
          later. The chart treats startup as a delay on the worker side. Real
          startup, copying, CPU contention and dispatch also cost time on the
          main thread. Measure both report latency and event loop delay.
        </p>
      </>
    ),
    pool: (
      <>
        <p>
          For recurring reports, reuse workers. Start with a small pool sized
          against the CPU available to the service. Limit waiting jobs and
          reject or defer excess work. Track queue wait separately from
          execution time. Give each job an ID so a late result cannot complete a
          different request.
        </p>
        <ul>
          <li>
            <strong>Clone.</strong> The default message mechanism copies
            supported data. This is convenient for small inputs. Large object
            graphs can cost more to copy than to process.
          </li>
          <li>
            <strong>Transfer.</strong> A dedicated transferable ArrayBuffer can
            move to a worker. Its original views can no longer use that memory.
            Be careful with pooled Node buffers that may share backing storage.
          </li>
          <li>
            <strong>Share.</strong> A SharedArrayBuffer allows concurrent
            access. Use explicit synchronization such as Atomics where required.
            Start with messages when shared memory is unnecessary.
          </li>
        </ul>
        <p>
          A timeout on the parent only ends its wait. A long synchronous worker
          loop cannot process a queued cancellation message until it yields.
          Split work into chunks to check cancellation, or terminate and replace
          the worker if abandoning the entire job is safe. See{' '}
          <a href="https://nodejs.org/api/worker_threads.html">
            Node's worker thread API
          </a>
          .
        </p>
      </>
    ),
    recall: (
      <Recall
        question="A dashboard is slow because every request waits on a distant database. Should you create a worker per request?"
        answer="Usually no. The socket already allows asynchronous waiting. Inspect the query, network and connection pool first. Profile any CPU work on the returned rows separately."
      />
    ),
  },
  'learn-nodejs-configuration': {
    concept: (
      <>
        <p>
          Developers run a registration API on port 3000. Staging assigns port
          8080. Production calls a ticket provider with its own credential. All
          three should run the same application build. The deployment supplies
          the differences when the process starts.
        </p>
        <ul>
          <li>
            <strong>Public settings</strong> include the port and environment
            name. A documented default is reasonable when it is safe. The
            example requires both so mistakes stop startup.
          </li>
          <li>
            <strong>Secrets</strong> include API tokens, passwords and
            connection strings containing credentials. Never hardcode them,
            including as fallback values, fixture strings or Docker build
            arguments.
          </li>
          <li>
            <strong>Configuration code</strong> defines which fields are
            required, parses them once and hands each component only what it
            needs. Keep provider access on the server.
          </li>
        </ul>
        <p>
          Environment variables reach Node through <code>process.env</code>.
          Values are strings when present. The string <code>"false"</code> is
          truthy and <code>"3000" + 1</code> produces <code>"30001"</code>.
          Validate and convert values before using them.
        </p>
      </>
    ),
    dotenv: (
      <>
        <p>
          In a separate Node.js project, install <code>dotenv</code> 17 and{' '}
          <code>zod</code> 4 with <code>pnpm add dotenv@17 zod@4</code>. The
          first loads settings. The second validates and converts them. Use the
          following three steps for local development.
        </p>
        <ol>
          <li>
            Add the following patterns to <code>.gitignore</code> before
            creating any local files with credentials.
          </li>
        </ol>
        <pre>
          <code>{`.env
.env.*
!.env.example`}</code>
        </pre>
        <ol start={2}>
          <li>
            Commit only a template named <code>.env.example</code>. Leave the
            token blank. This exercise uses a disposable value and never
            contacts a provider.
          </li>
        </ol>
        <pre>
          <code>{`APP_ENV=development
PORT=3000
API_TOKEN=`}</code>
        </pre>
        <ol start={3}>
          <li>
            Copy the template to <code>.env</code> in the working directory. Use
            the loader below when you run the validation example. A blank token
            should fail the first validation check.
          </li>
        </ol>
        <pre>
          <code>{`node -r dotenv/config config.mjs`}</code>
        </pre>
        <p>
          Preloading runs dotenv before application imports read settings. With
          its default behavior, a value already present in the host environment
          wins over a duplicate in the file. An empty host value can therefore
          preserve a missing credential. Avoid turning on override without a
          specific reason.
        </p>
        <p>
          Node.js 22 also supports <code>node --env-file=.env config.mjs</code>.
          Choose one loader. For a separate test file, explicitly pass{' '}
          <code>--env-file=.env.test</code>. Setting APP_ENV alone does not make
          either command select a different file.
        </p>
      </>
    ),
    validation: (
      <>
        <p>
          Save this module as <code>config.mjs</code>. The schema accepts a
          known environment name, a decimal port from 1 through 65535 and a
          nonblank token. It discards unrelated environment entries. Only field
          names appear in validation errors.
        </p>
        <Example file="config.mjs" />
        <p>
          Import this module before opening a listening socket or connecting to
          the provider. A validation error stops startup. Pass the numeric port
          to the server. The token transform returns a function. Only the
          provider client should call <code>config.API_TOKEN()</code> when
          building the outgoing request. Ordinary JSON serialization skips that
          function and Node's default inspection displays the function instead
          of the token. Freezing the object prevents accidental changes to its
          fields.
        </p>
        <p>
          The example checks for a nonblank token. Only a provider can confirm
          that it accepts the credential. Treat an authentication failure
          separately. Avoid logging the full configuration, a raw validation
          error, request headers or an entire environment dump.
        </p>
      </>
    ),
    experiment: (
      <>
        <p>
          Compare local and staging with the same file port. Then try a missing
          token and a port outside the valid range. The model uses only a
          presence flag for the token. It never reads your environment.
        </p>
        <ConfigExperiment />
        <p>
          Save this separate test script as <code>demo.mjs</code>. It supplies a
          disposable string before importing the configuration. Keep it out of
          the application startup path.
        </p>
        <Example file="demo.mjs" />
        <ol>
          <li>
            Start with a clean test shell and the blank template copied to{' '}
            <code>.env</code>. Run <code>node -r dotenv/config config.mjs</code>
            . Expect an error naming API_TOKEN.
          </li>
          <li>
            Run <code>node -r dotenv/config demo.mjs</code>. Expect the
            validated environment and port 3000. The dummy value exists only in
            this process.
          </li>
          <li>
            Set PORT to 70000 in the local file and rerun the demo. Expect an
            error naming PORT. Restore 3000 when you finish.
          </li>
        </ol>
      </>
    ),
    secrets: (
      <>
        <p>
          Use separate credentials for development, test, staging and
          production. Prefer a managed secret store with a workload identity
          that can read only the required secret. A platform can mount a
          protected file or deliver a secret through an SDK. Adapt the
          configuration boundary to read that source before validation. If the
          platform injects environment variables, run{' '}
          <code>node config.mjs</code> without a local dotenv file.
        </p>
        <p>
          Environment variables are a delivery mechanism. They can leak through
          diagnostics, child processes or logs. Keep secrets out of build
          artifacts and browser JavaScript. In Vite, values exposed through{' '}
          <code>VITE_</code> are public to the client. A static blog cannot
          protect a provider token. A server must make that private call.
        </p>
        <p>
          If a credential reaches Git, treat it as exposed. Revoke or rotate it
          promptly, update the secret store, reload consumers and verify the old
          credential no longer works. Check provider audit logs and follow the
          incident process for repository history and build artifacts. Adding a
          path to .gitignore cannot untrack a committed file.
        </p>
        <p>
          For routine rotation, plan how consumers reload new values. This
          module reads configuration once per process, so changing the source
          requires a restart or a deliberately designed refresh mechanism.
        </p>
        <p>
          References include the{' '}
          <a href="https://github.com/motdotla/dotenv">dotenv guide</a>,{' '}
          <a href="https://nodejs.org/docs/latest-v22.x/api/cli.html#--env-filefile">
            Node's file loader
          </a>
          , <a href="https://zod.dev/basics">Zod parsing</a>,{' '}
          <a href="https://vite.dev/guide/env-and-mode">
            Vite environment variables
          </a>{' '}
          and{' '}
          <a href="https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html">
            OWASP secrets management
          </a>
          .
        </p>
      </>
    ),
    recall: (
      <Recall
        question="Staging starts on port 8080 even though the file says 3000. A teammate proposes logging process.env. What would you check?"
        answer="Inspect the host's port setting and the loader order. The host wins by default. Log only the validated environment name and effective port. A full environment dump could expose unrelated credentials."
      />
    ),
  },
}

/** Render the same ordered headings in the chapter and its navigation. */
export function RuntimeLesson({
  chapter,
}: {
  readonly chapter: Chapter
}): ReactElement {
  const sections: Readonly<Record<string, ReactElement>> = content[chapter.slug]
  return (
    <div className="prose">
      <nav
        aria-label="In this lesson"
        className="my-6 grid gap-2 rounded-xl border border-(--line) bg-(--surface) p-5 text-sm sm:grid-cols-2"
      >
        {chapter.sections.map(([id, title], index) => (
          <Link key={id} to={'/article/' + chapter.slug + '?section=' + id}>
            {index + 1}. {title}
          </Link>
        ))}
      </nav>
      {chapter.sections.map(([id, title]) => (
        <section key={id}>
          <h2 id={id}>{title}</h2>
          {sections[id]}
        </section>
      ))}
    </div>
  )
}
