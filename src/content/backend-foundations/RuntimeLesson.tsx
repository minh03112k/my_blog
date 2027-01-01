import type { ReactElement, ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import {
  CallbackTiming,
  EventLoopLab,
} from '../../components/organisms/EventLoopLab'
import { AsyncRuntime } from '../../components/organisms/AsyncRuntime'
import { ThreadTimeline } from '../../components/organisms/ThreadTimeline'
import { BookingRequests } from '../../components/organisms/BookingRequests'
import {
  StackFrames,
  CallbackChoice,
  TimerThreshold,
  PromiseOutcomes,
  MicrotaskQueue,
  AwaitTimeline,
  LoopPhases,
  TickOrder,
  LoopDelay,
} from '../../components/organisms/EventLoopFigures'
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

function RuntimeNotes({
  title,
  terms = [],
  children,
}: {
  readonly title: string
  readonly terms?: readonly string[]
  readonly children: ReactNode
}): ReactElement {
  const location = useLocation()
  const section = new URLSearchParams(location.search).get('section')
  const selected = terms.some((name) => 'runtime-' + name === section)
  return (
    <details
      key={selected ? location.key : title}
      className="practice-answer runtime-notes"
      open={selected}
    >
      <summary>{title}</summary>
      {children}
    </details>
  )
}

function RuntimeTerm({
  name,
  children,
}: {
  readonly name: string
  readonly children: ReactNode
}): ReactElement {
  const id = 'runtime-' + name
  const location = useLocation()
  const selected = new URLSearchParams(location.search).get('section') === id
  const state: unknown = location.state
  const role =
    state &&
    typeof state === 'object' &&
    'runtimeRole' in state &&
    typeof state.runtimeRole === 'string'
      ? state.runtimeRole
      : null
  return (
    <p id={id} className={selected ? 'async-target' : undefined}>
      {children}
      {selected && role && (
        <span className="block mt-2">
          <strong>In this example</strong> · {role}
        </span>
      )}
      {selected && (
        <Link className="block" to="?section=async-map">
          ← Back to the diagram
        </Link>
      )}
    </p>
  )
}

function Definition({
  children,
}: {
  readonly children: ReactNode
}): ReactElement {
  return (
    <div className="my-4 rounded-r-lg border-l-4 border-(--violet) bg-(--soft) px-5 py-4 leading-relaxed">
      <span className="mb-1 block text-sm font-semibold text-(--violet)">
        Definition
      </span>
      {children}
    </div>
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
        <Definition>
          The <strong>event loop</strong> is the part of Node.js that repeatedly
          checks for work it can run, calls the functions that handle that work
          and waits when nothing is ready.
        </Definition>
        <p>
          When you click a seat, your <strong>browser</strong> acts as a{' '}
          <strong>client</strong>. It sends a request asking if A7 is available.
          The <strong>server</strong> is the program that receives that request
          and sends a response. It needs the <strong>database</strong>, which
          stores the seat records, to find the answer.
        </p>
        <p>
          An <strong>event</strong> is something the program can react to. Your
          click is an event in the browser. The request arriving is a different
          event on the server. Later, data arriving from the database gives the
          server another event to handle.
        </p>
        <p>
          The ticket server runs inside the <strong>Node.js runtime</strong>,
          the software that runs JavaScript and connects it to the network. The
          event loop and your JavaScript share its <strong>main thread</strong>.
          Think of that thread as the place where one JavaScript instruction
          runs at a time.
        </p>
        <p>
          <Link to="/nodejs-runtime">
            Explore the Node.js runtime diagrams and glossary →
          </Link>
        </p>
        <BookingRequests />
        <h3>Why does the second browser get a reply first?</h3>
        <p>
          Checking A7 takes the database 100 milliseconds. Once the server sends
          the query, its JavaScript function can return. The browser still needs
          an answer, but the main thread is free. The server already has the
          seating chart in memory, so it can answer the second request during
          those 100 milliseconds.
        </p>
        <h3>What makes it a loop?</h3>
        <p>
          Each time a function returns control to Node, the loop can check for
          more work. If nothing is ready, it can sleep until the operating
          system signals activity. In this example it wakes for the chart
          request, then again for the database reply. The server keeps listening
          after both visitors have their answers.
        </p>
        <p>
          Pause at step 6. A and B both need an answer. Only B is running
          JavaScript. The next diagram shows{' '}
          <Link to="/article/learn-nodejs-event-loop?section=concurrency">
            how one thread serves both visitors
          </Link>{' '}
          on a timeline.
        </p>
      </>
    ),
    concurrency: (
      <>
        <Definition>
          A <strong>thread</strong> is one sequence of instructions a computer
          executes. When people call Node.js <strong>single-threaded</strong>,
          they mean that by default your server runs its JavaScript on one main
          thread. It can run code for A or B at a given instant, even when both
          requests are unfinished.
        </Definition>
        <p>
          <strong>Concurrency</strong> means tasks can make progress over the
          same period. <strong>Parallelism</strong> means work actually runs at
          the same instant. Two browser requests can overlap even if their
          JavaScript takes turns. Meanwhile, the database can run a query on its
          own processor at the same instant Node runs JavaScript.
        </p>
        <h3>Where does A go while B runs?</h3>
        <p>
          Browser A asked about seat A7. Browser B wants the seating chart.
          While the database checks the seat, the server keeps A’s connection
          open. The code that talks to the database remembers which function to
          call when the result arrives. That function keeps a reference to A’s
          response, so it knows where to send the answer. Those records take up
          memory without using a JavaScript thread to wait.
        </p>
        <p>
          This is <strong>non-blocking input/output (I/O)</strong>. The server
          starts a network operation and gets control back before the operation
          finishes. The operating system watches the network connections. When
          B’s request arrives, the loop can run B’s code. Later, it can handle
          the database reply for A. This is why one JavaScript thread can serve
          many connected clients when most of them are waiting.
        </p>
        <h3>What would a server with two threads do?</h3>
        <p>
          Compare the same two requests on Node.js and a Java server using
          Apache Tomcat with two available request threads. In this example
          Tomcat uses <strong>blocking I/O</strong>. Thread 1 stays assigned to
          A until the database replies. It can sleep during that wait, but it
          cannot take B. Thread 2 handles B.
        </p>
        <p>
          A arrives at 0 ms and B arrives at 30 ms. Start at{' '}
          <strong>40 ms</strong>. The white markers show the same instant on
          every row. Stripes mean waiting. Switch to{' '}
          <strong>CPU calculation</strong> to replace the database lookup with
          100 ms of price calculations on the server’s processor.
        </p>
        <ThreadTimeline />
        <h3>Why does a calculation change the answer?</h3>
        <p>
          In the database example, A uses the main thread for 10 ms to start the
          query and 10 ms to send the reply. The request lasts 120 ms, but it
          needs only 20 ms of JavaScript. B can use the gap.
        </p>
        <p>
          Now A spends the middle 100 ms calculating a ticket price in
          JavaScript. The event loop shares that thread, so it cannot interrupt
          A to run B. B waits from 30 to 120 ms, then needs 20 ms for the chart.
          Even if you declare the price function <code>async</code>, the
          calculation still runs on that thread.
        </p>
        <p>
          With two Tomcat threads, the operating system can run A and B on
          separate processor cores. If the server has only one logical CPU
          available, the operating system gives each thread a turn. The two
          requests still make progress over the same period, but their code
          cannot run in parallel.
        </p>
        <h3>Is this a difference between languages?</h3>
        <p>
          The difference comes from how the server schedules work. A Python
          program using{' '}
          <a href="https://docs.python.org/3/library/asyncio-dev.html#concurrency-and-multithreading">
            asyncio
          </a>{' '}
          can also let tasks take turns on one event loop. The{' '}
          <a href="https://tomcat.apache.org/tomcat-10.1-doc/config/http.html">
            Tomcat example
          </a>{' '}
          uses one thread per active request. If both are occupied, a third
          request may have to wait. Java also supports asynchronous servers.
        </p>
        <p>
          A Node.js <strong>process</strong> is a running instance of the
          program. It can contain several threads. To find out which ones your
          code uses,{' '}
          <Link to="/article/learn-nodejs-event-loop?section=async-work">
            follow a query and a file read through Node.js
          </Link>
          .
        </p>
        <Recall
          question="At 80 ms in the database example, A is still waiting and B has finished. How many request functions are running on the Node.js main thread?"
          answer="Zero. A is still open, but the database is doing the work. The main thread can handle another request. Switch to CPU calculation at 80 ms and A is running while B waits."
        />
      </>
    ),
    'async-work': (
      <>
        <p>
          <strong>What changes when the price arrives first?</strong> With{' '}
          <code>Promise.all</code>, the ticket page waits for the seat too. With
          two independent functions, the page can show the price right away. Use
          Next to follow the call stack. The rightmost frame runs now. Watch
          which function returns when the first reply arrives.
        </p>
        <p>
          <Link to="/async-lab">
            Open the interactive map of V8 memory and the microtask queue →
          </Link>
        </p>
        <AsyncRuntime />
        <RuntimeNotes title="Why does one function wait when another can resume?">
          <p>
            At <code>await</code>, V8 saves where to resume and attaches a
            handler to the promise. When that promise fulfills, V8 queues the
            handler as a microtask. It runs those jobs in the order they enter
            the queue.
          </p>
          <ul>
            <li>
              <strong>Sequential.</strong> One function pauses twice. It resumes
              once to start the second query and again to show the ticket.
            </li>
            <li>
              <strong>Promise.all.</strong> One function awaits a combined
              promise. The first result fills its slot. The last one lets the
              function resume with both values in input order.
            </li>
            <li>
              <strong>Two functions.</strong> Each awaits its own promise.
              Whichever resume job enters the queue first runs first. Here the
              two functions update separate parts of the page.
            </li>
          </ul>
          <p>
            What matters is <strong>which promise each function awaits</strong>.
            A third function can use{' '}
            <code>await Promise.all([loadSeat(), loadPrice()])</code> to wait
            for both updates. These functions display the values without
            returning them, so the caller gets{' '}
            <code>[undefined, undefined]</code>. If either rejects, the combined
            promise rejects without cancelling the other operation.
          </p>
          <p>
            These example times assume{' '}
            <a href="https://node-postgres.com/features/pooling">
              two available database connections
            </a>
            . On one ordinary PostgreSQL connection, queries run in sequence.
          </p>
          <p>
            See{' '}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all">
              Promise.all
            </a>{' '}
            and{' '}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await">
              how await resumes
            </a>
            .
          </p>
        </RuntimeNotes>
        <RuntimeNotes
          title="Who handles the work in Node.js?"
          terms={['v8', 'api', 'loop', 'socket', 'pool', 'driver']}
        >
          <Definition>
            An <strong>asynchronous operation</strong> lets the caller continue
            before the result is ready. PostgreSQL runs a seat query. A libuv
            worker requests file data from the operating system. V8 runs the
            JavaScript that uses either result.
          </Definition>
          <h3>Who is on the main thread?</h3>
          <RuntimeTerm name="v8">
            <strong>V8</strong> is the engine that executes your JavaScript. It
            runs one piece of JavaScript at a time on this server’s main thread,
            including the code that runs after an <code>await</code>.
          </RuntimeTerm>
          <RuntimeTerm name="api">
            A <strong>Node API</strong> is a function or object that Node
            provides to JavaScript. For files and network connections these APIs
            connect your calls to native code, the compiled part of the runtime
            that can call system libraries.
          </RuntimeTerm>
          <RuntimeTerm name="loop">
            <strong>libuv</strong> is the library Node uses to coordinate input
            and output. Its <strong>event loop</strong> checks for ready work
            and delivers results to Node. In this server the loop and V8 take
            turns on the same main thread. While V8 is running your code, the
            loop cannot start another request handler.
          </RuntimeTerm>
          <h3>Who works while the main thread is free?</h3>
          <RuntimeTerm name="socket">
            The <strong>operating system (OS)</strong> manages network
            connections, files and devices. A <strong>TCP socket</strong> is one
            end of a network connection. The OS can tell libuv when bytes are
            ready to read from the socket.
          </RuntimeTerm>
          <RuntimeTerm name="pool">
            The <strong>libuv thread pool</strong> is a small group of native
            helper threads inside the Node process. A worker can wait for a file
            operation without tying up the main thread. Both routes eventually
            bring the result back to Node.
          </RuntimeTerm>
          <p>
            In the single-request examples, A starts the operation. B is a
            second visitor. The moving light follows a request or result between
            components. Dashed boxes are unused. Amber shows B running while A
            waits. A <strong>callback</strong> is a function you give Node or a
            library to call when the result arrives.
          </p>
          <h3>Who resolves the promise when I await a query?</h3>
          <RuntimeTerm name="driver">
            The <strong>database driver</strong> resolves the promise. It is a
            library that speaks the database’s network protocol. Here{' '}
            <code>db</code> is a connected client from <code>pg</code>, the
            PostgreSQL driver for Node.js. For <code>await db.query(sql)</code>,
            the driver sends the SQL and gives you a promise, an object that
            represents the future result. Later, it turns the reply into rows
            and calls <code>resolve(result)</code> on success or{' '}
            <code>reject(error)</code> on failure.
          </RuntimeTerm>
          <p>
            When V8 reaches <code>await</code>, it saves the function’s local
            variables and its next instruction. It registers two handlers on the
            promise. One resumes the function with a value. The other throws the
            error at the <code>await</code>, where a <code>catch</code> block
            can handle it. This saved work is called a{' '}
            <strong>continuation</strong>.
          </p>
          <p>
            Choose <strong>Await query</strong> and follow seat A7. The V8 queue
            holds <strong>microtasks</strong>, small jobs that can run once the
            current code finishes. Watch the queue when the reply arrives. Can
            you spot the step where the promise is fulfilled but{' '}
            <code>lookup()</code> is still paused?
          </p>
        </RuntimeNotes>
        <RuntimeNotes title="How does one awaited query resume?">
          <ol>
            <li>
              <strong>While the query is pending</strong>, the promise holds the
              saved handlers. V8 can serve B. Receiving network bytes alone
              leaves the promise pending.
            </li>
            <li>
              <strong>When the driver resolves its promise</strong>, V8
              schedules work in the microtask queue. In this version of{' '}
              <a href="https://github.com/brianc/node-postgres/blob/master/packages/pg/lib/client.js">
                pg’s client code
              </a>
              , the driver returns a promise from <code>.catch(…)</code>. On
              success, one microtask passes the value through that chain to the
              promise you awaited. Other drivers can take fewer steps.
            </li>
            <li>
              <strong>When the awaited promise fulfills</strong>, V8 queues the
              job that resumes <code>lookup()</code>. Node lets V8 process
              microtasks after the I/O callback returns. V8 runs the queued jobs
              in order, including jobs added during that process. The function
              can resume before the next I/O callback.
            </li>
          </ol>
          <p>
            The highlighted line moves when V8 runs that job. The value of{' '}
            <code>await db.query(sql)</code> becomes the query result. The next
            line returns the first row. The caller of <code>lookup()</code> gets
            a separate promise that fulfills with that row. See{' '}
            <a href="https://v8.dev/blog/fast-async">
              V8’s explanation of async functions
            </a>
            .
          </p>
          <Recall
            question="The database has replied, but B is still calculating. Can A run the line after await?"
            answer="No. The driver still needs the main thread to decode the reply. Even after the promise fulfills, A resumes only when V8 runs its queued handler."
          />
        </RuntimeNotes>
        <RuntimeNotes
          title="Compare a query, a file read and a calculation"
          terms={['postgres', 'files']}
        >
          <p>
            Choose <strong>Seat query</strong> and stop at step 5. Then try{' '}
            <strong>File read</strong> at the same step. While V8 serves B,
            which component is doing A’s work?
          </p>
          <RuntimeTerm name="postgres">
            <strong>PostgreSQL</strong> is the database server that stores seat
            records and runs SQL queries. The database driver already has an
            open network connection to PostgreSQL. It sends a query and
            remembers the callback. On Linux, libuv can ask the OS which of many
            connections are ready in one call. PostgreSQL spends the time
            checking A7. No pool worker is reserved for that socket. Opening a
            new connection can involve other work, such as looking up a host
            name, which can use the pool.
          </RuntimeTerm>
          <RuntimeTerm name="files">
            The <strong>file system</strong> is the part of the OS that
            organizes files and handles access to their contents. A regular file
            can appear ready even when reading its bytes will make the calling
            thread wait. Node’s asynchronous file API lets a pool worker do that
            part. After the read, your callback still runs on the main thread.
            The diagram groups the file operations into one trip so you can see
            who waits.
          </RuntimeTerm>
          <p>
            <strong>Price calculation.</strong> A promise represents an eventual
            result. The example starts with a shopping cart already in memory.
            Calling <code>then</code> schedules the price calculation to run a
            little later on the same thread. For expensive JavaScript that needs
            to run in parallel, you can give the calculation to a{' '}
            <Link to="/article/learn-nodejs-worker-threads">worker thread</Link>
            . That worker has its own V8 environment. The libuv pool does not
            automatically take your JavaScript functions.
          </p>
        </RuntimeNotes>
        <RuntimeNotes title="Try a real file read on Node.js">
          <p>
            Save this as <code>read-demo.mjs</code> and run{' '}
            <code>node read-demo.mjs</code>. The script reads its own source
            file. The number after each message identifies the thread running
            that line of JavaScript. Which message will appear last?
          </p>
          <Example file="read-demo.mjs" />
          <details className="practice-answer">
            <summary>Compare the output</summary>
            <p>
              You should see <code>Start read on 0</code>, then{' '}
              <code>Continue on 0</code>, then <code>File callback on 0</code>{' '}
              with the byte count. The script continued before the callback ran.
              All three messages came from the main JavaScript thread.
            </p>
            <p>
              The worker is invisible in these logs because it runs native file
              operations. Node’s{' '}
              <a href="https://nodejs.org/docs/latest-v22.x/api/fs.html#callback-api">
                file system documentation
              </a>{' '}
              explains which part uses the pool. The logs show where the
              JavaScript ran.
            </p>
          </details>
          <Recall
            question="The file is ready, but B has 40 ms of JavaScript left to run. Would adding more pool threads make sendMap run immediately?"
            answer="No. The worker has finished its part. Node needs the main thread to call sendMap. The earliest it can start is after B gives back control, at least 40 ms from now."
          />
          <p>
            For the underlying mechanisms, see{' '}
            <a href="https://nodejs.org/en/learn/getting-started/the-v8-javascript-engine">
              V8 in Node.js
            </a>
            ,{' '}
            <a href="https://docs.libuv.org/en/v1.x/design.html">
              libuv’s I/O design
            </a>
            ,{' '}
            <a href="https://docs.libuv.org/en/v1.x/threadpool.html">
              thread pool scheduling
            </a>{' '}
            and the Node.js guide to{' '}
            <a href="https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop">
              keeping the event loop responsive
            </a>
            .
          </p>
        </RuntimeNotes>
      </>
    ),
    concept: (
      <>
        <Definition>
          The <strong>call stack</strong> is the record of active function calls
          on a thread. The most recent call sits on top. When it returns,
          execution continues in the call underneath.
        </Definition>
        <StackFrames />
        <p>
          Inside Node, <strong>V8</strong> is the engine that executes your
          JavaScript. It keeps a record called a <strong>frame</strong> for each
          active call. Each frame remembers where to continue when a nested call
          returns.
        </p>
        <p>
          In this example, <em>script</em> means the code outside the function.
          Each <code>console.log</code> prints one message.
        </p>
        <pre>
          <code>{`function book() {
  console.log('booked')
}
book()
console.log('end')`}</code>
        </pre>
        <p>
          Defining <code>book</code> saves its instructions. The parentheses in{' '}
          <code>book()</code> tell V8 to run them. V8 adds a frame for{' '}
          <code>book()</code> above the script. When the function returns, V8
          removes its frame. The script can now print <code>end</code>.
        </p>
        <p>
          This is <strong>synchronous</strong> execution. The caller waits for
          the call to return before continuing. Returning from{' '}
          <code>book()</code> gives control back to the script. The event loop
          still has to wait for that script to finish. What if we want some work
          to happen after the script finishes?
        </p>
      </>
    ),
    callbacks: (
      <>
        <Definition>
          A <strong>callback</strong> is a function you pass to other code so
          that the other code can call it. The receiver decides when to call it.
        </Definition>
        <CallbackChoice />
        <p>
          The ticket site needs to send a confirmation. Different callers may
          want an email or a text message. We can let the caller choose by
          passing a function into <code>book</code>.
        </p>
        <p>
          In <code>book(email)</code>, the name <code>email</code> passes the
          function itself. Inside <code>book</code> we call that same function{' '}
          <code>notify</code>. Writing <code>notify()</code> runs it
          immediately. A callback can be synchronous.
        </p>
      </>
    ),
    timers: (
      <>
        <Definition>
          A <strong>timer</strong> is a request for Node to run a callback after
          a minimum delay. The delay determines when the callback becomes
          eligible. The event loop determines when it runs.
        </Definition>
        <TimerThreshold />
        <p>
          For example, you might send a reminder if a customer leaves a booking
          unfinished. Here we'll use the shortest delay to isolate what
          scheduling does. The messages stand in for the real operations.
        </p>
        <p>
          In <code>setTimeout(notify, 0)</code>, the function goes to Node's
          timer system. Node records the function and when it becomes eligible.
          This is <strong>asynchronous</strong> execution. The caller can
          continue before the operation finishes. Here, the setup call returns
          straight away and Node calls the function later. Compare the
          highlighted line in the two versions.
        </p>
        <CallbackTiming />
        <p>
          Node.js 22 treats a zero delay as a minimum of 1 ms. Suppose the
          script keeps calculating for another 50 ms. After 1 ms the timer can
          be due, but V8 is still busy. Once the script returns, the event loop
          can give the timer a turn. Node calls the saved function, creating a
          fresh frame for it. <strong>Ready</strong> means the wait condition is
          satisfied. <strong>Running</strong> means the function is on top of
          the stack.
        </p>
        <Recall
          question="If you change the delay to 500 ms, does the script also wait 500 ms to print end?"
          answer="No. Only the earliest time for the email changes. Setting up the timer returns immediately, so the script can print end while Node tracks the delay."
        />
      </>
    ),
    promises: (
      <>
        <Definition>
          A <strong>promise</strong> is a JavaScript object that represents the
          eventual outcome of an operation. It lets you specify what to do when
          the operation succeeds or fails.
        </Definition>
        <PromiseOutcomes />
        <p>
          A timer works when you know how long to wait. For seat A7 we have a
          different problem. The database might answer in 5 ms or 500 ms. We
          need to continue when the result exists. Guessing a delay could show
          the customer an answer too early.
        </p>
        <RuntimeTerm name="promise">
          A <strong>query promise</strong> represents the eventual result of a
          database query. It starts <strong>pending</strong>. It can become{' '}
          <strong>fulfilled</strong> with a result whose first row contains seat
          A7, or <strong>rejected</strong> with a reason such as a connection
          error. Once either happens, the outcome is fixed. We call that{' '}
          <strong>settled</strong>. The database does the lookup. The promise
          gives your code a way to receive its outcome.
        </RuntimeTerm>
        <h3>What does then do?</h3>
        <p>
          Assume the seat is already in memory. We can use{' '}
          <code>Promise.resolve('A7')</code> to create a fulfilled promise.
          Calling <code>then</code> registers a callback to receive the value.
          We call this function the fulfillment handler. The expression{' '}
          <code>id =&gt; console.log(id)</code> is a function that takes the
          seat ID and prints it.
        </p>
        <pre>
          <code>{`const seat = Promise.resolve('A7')
seat.then(id => console.log(id))
console.log('end')`}</code>
        </pre>
        <p>
          This prints <code>end</code> and then <code>A7</code>. The value
          exists on the first line. Why wait? Promise handlers always run
          asynchronously, so the caller can finish setting up its own state
          whether the result came from memory or a slow database.
        </p>
      </>
    ),
    microtasks: (
      <>
        <Definition>
          A <strong>microtask</strong> is a job that JavaScript runs after the
          current code finishes and before the event loop moves on to the next
          ordinary callback. A promise handler is one example.
        </Definition>
        <MicrotaskQueue />
        <RuntimeTerm name="jobs">
          The <strong>microtask queue</strong> is V8’s waiting list of jobs
          ready to run, such as a promise handler or the code after an{' '}
          <code>await</code>. A stack takes the newest call first. A queue takes
          the oldest job first.
        </RuntimeTerm>
        <p>
          In the seat example, the promise already has the value A7 when{' '}
          <code>then</code> registers the handler. V8 puts the job of running
          that handler in the queue. The script prints <code>end</code> and
          returns. V8 then runs the handler, which prints <code>A7</code>.
        </p>
        <p>
          With a pending promise, <code>then</code> stores the handler on the
          promise. This saved instruction is called a <strong>reaction</strong>.
          It can wait there for seconds without taking a turn on the stack.
          Fulfillment puts the success reaction into the microtask queue.
          Rejection schedules the corresponding error handling.
        </p>
        <h3>Why does a later promise handler beat an earlier timer?</h3>
        <p>
          Let's add a record of the booking to an audit log. This time the timer
          handles the email and a promise handler records the audit. The empty
          parentheses in <code>() =&gt; ...</code> mean the function needs no
          arguments.
        </p>
        <pre>
          <code>{`setTimeout(() => console.log('email'), 0)
Promise.resolve().then(() => console.log('audit'))
console.log('booked')`}</code>
        </pre>
        <p>
          The timer registers with Node. The promise queues a microtask in V8.
          The script prints <code>booked</code> and returns. At this point Node
          gives V8 a chance to empty its microtask queue before processing
          timers. That moment is called a <strong>microtask checkpoint</strong>.
          So <code>audit</code> prints before <code>email</code> even if the
          timer is due. The two callbacks were waiting in different places.
        </p>
        <Recall
          question="What if the promise is still pending when the email timer fires?"
          answer="The email can print first. There is no audit microtask yet. The promise must fulfill before V8 can queue that handler."
        />
      </>
    ),
    await: (
      <>
        <Definition>
          <strong>async</strong> marks a function that always returns a promise.
          Inside it, <strong>await</strong> pauses that function until the
          result is available or an error occurs. Other code can run on the same
          thread while the function is paused.
        </Definition>
        <AwaitTimeline />
        <p>
          A booking page needs the seat ID before it can display the ticket.
          With <code>then</code> you put the display code inside a callback.
          With <code>await</code> you can write it on the next line and let V8
          remember where to continue.
        </p>
        <pre>
          <code>{`async function show(seat) {
  const id = await seat
  console.log(id)
}
show(Promise.resolve('A7'))
console.log('end')`}</code>
        </pre>
        <p>
          Calling <code>show</code> still starts it immediately. At{' '}
          <code>await</code>, V8 saves the function's local state and the place
          to resume. That remaining work is the <strong>continuation</strong>.
          The function leaves the stack, so its caller can print{' '}
          <code>end</code>.
        </p>
        <p>
          Even with A7 already available, the continuation runs as a microtask.
          It resumes the function, assigns A7 to <code>id</code> and prints it.
          If the promise rejects, execution resumes by throwing at the{' '}
          <code>await</code> expression, where a surrounding{' '}
          <code>try/catch</code> can handle the error.
        </p>
        <h3>What if the lookup really takes time?</h3>
        <p>
          Keep the <code>show</code> definition and replace the two lines after
          it with this code.
        </p>
        <pre>
          <code>{`const seat = new Promise(resolve => {
  setTimeout(() => {
    resolve('A7')
    console.log('sent')
  }, 10)
})
show(seat)
console.log('end')`}</code>
        </pre>
        <p>
          The function inside <code>new Promise</code>, called the{' '}
          <strong>executor</strong>, runs immediately. Here it starts a timer to
          simulate a database. JavaScript supplies <code>resolve</code>, a
          function the executor can use to provide the result. Until the timer
          calls it, the promise stays pending, so the continuation waits on the
          promise.
        </p>
        <p>
          First the script prints <code>end</code>. Later the timer callback
          calls <code>resolve('A7')</code>. That fulfills the promise and queues
          the continuation. The timer callback still owns the stack, so it
          prints <code>sent</code>. Only then can the continuation print{' '}
          <code>A7</code>. The <code>await</code> paused one function. The
          thread remained available to run the timer that produced the answer.
        </p>
        <h3>What if two functions need the same seat?</h3>
        <p>
          Suppose we also need to record who saw the seat. Just before calling{' '}
          <code>show(seat)</code>, add{' '}
          <code>seat.then(() =&gt; console.log('audit'))</code>. Both functions
          now depend on one lookup.
        </p>
        <p>
          The pending promise saves the audit handler first. When{' '}
          <code>show</code> reaches <code>await</code>, the same promise saves
          the continuation second. When A7 arrives, V8 queues both jobs in that
          order. The timer finishes printing <code>sent</code>, then the audit
          handler prints <code>audit</code>, then <code>show</code> prints{' '}
          <code>A7</code>.
        </p>
        <Recall
          question="What changes if you move the audit subscription just after the call to show?"
          answer="The lookup still runs once. Now show reaches await first, so its continuation joins the queue first when the seat becomes available. The output becomes end, sent, A7, audit."
        />
        <p>
          For more practice, follow a{' '}
          <Link to="/article/learn-nodejs-promises">
            promise through a rejection
          </Link>{' '}
          or compare{' '}
          <Link to="/article/learn-nodejs-async-await">
            two ways to await seat lookups
          </Link>
          .
        </p>
      </>
    ),
    phases: (
      <>
        <Definition>
          A <strong>phase</strong> is a stage of the event loop that handles a
          particular kind of work. One trip through the loop is an{' '}
          <strong>iteration</strong>. A phase can run several callbacks or have
          nothing to do on that trip.
        </Definition>
        <LoopPhases />
        <p>
          So far, one timer supplied the result. A real server can have many
          things ready at once. How does a database reply get a turn alongside a
          file read and an expired timer?
        </p>
        <h3>Where the waiting happens</h3>
        <p>
          Reading a file or receiving a database reply is <strong>input</strong>
          . Sending a query is <strong>output</strong>. Developers call these
          operations <strong>I/O</strong>. Node uses a library called{' '}
          <strong>libuv</strong> to run the event loop and coordinate I/O with
          the operating system.
        </p>
        <ul>
          <li>
            <strong>Network.</strong> A database driver is the library your
            application uses to talk to a database. It sends a query over a
            socket, a connection to the database server. PostgreSQL runs the
            query. The operating system tells Node when the socket has activity.
            One loop can monitor many connections without reserving a worker for
            each one.
          </li>
          <li>
            <strong>Files.</strong> For an asynchronous file read, libuv can ask
            a thread in its <strong>worker pool</strong> to do the blocking
            work. This group of threads also handles some DNS lookups and
            compression. The completion comes back to the loop. Your JavaScript
            callback runs on the main thread.
          </li>
        </ul>
        <h3>How the loop takes turns</h3>
        <p>
          Follow a file read through Node.js 22. Suppose its JavaScript callback
          schedules both an immediate and a timer.
        </p>
        <ol>
          <li>
            <strong>Poll.</strong> The loop checks for I/O and can wait here
            when there's nothing else to run. When the read completes, Node can
            run our file callback. Inside it, <code>setImmediate(fn)</code>{' '}
            requests a turn for <code>fn</code> after poll.
          </li>
          <li>
            <strong>Check.</strong> Node calls the functions scheduled with{' '}
            <code>setImmediate</code>. This is useful when you've processed a
            batch of rows and want to let the loop handle I/O between batches.
          </li>
          <li>
            <strong>Timers.</strong> In this example the timer callback gets its
            chance after check, once the delay has elapsed. Node can wait longer
            if other JavaScript is running.
          </li>
        </ol>
        <p>
          This order holds when you schedule both functions inside the same I/O
          callback. Schedule the same pair at the top of a script and the order
          can vary with timing. Avoid relying on a fixed winner there.
        </p>
        <details className="practice-answer">
          <summary>What else happens on a trip around the loop?</summary>
          <p>
            After check, Node handles some close notifications, such as a socket
            closing abruptly. In a normal Node.js 22 iteration, libuv processes
            timers after poll and check. On the way back to poll, pending
            callbacks handle some deferred system events, then internal idle and
            prepare hooks run. A phase can have no work.
          </p>
          <p>
            An active server, a file operation or a referenced timer can keep
            the loop alive. A pending promise by itself cannot. Without a source
            of future events, Node can exit.
          </p>
        </details>
      </>
    ),
    ticks: (
      <>
        <Definition>
          <strong>process.nextTick</strong> is a Node.js function that places a
          callback in a special queue. Node checks this queue after the current
          JavaScript returns to Node, before moving on to the next phase.
        </Definition>
        <TickOrder />
        <p>
          A library might already have seat A7 in memory. If it announces the
          result immediately, the caller could miss it. Waiting until the caller
          finishes gives it time to register a listener, a function that runs
          when the library announces the result.
        </p>
        <p>
          At the end of the file callback, Node empties its nextTick queue
          first. Then V8 runs its microtasks. Only after that can the loop move
          on to other callbacks. The name <code>nextTick</code> can be
          misleading because the function can run within the same loop
          iteration.
        </p>
        <p>
          <code>queueMicrotask(fn)</code> puts a function directly into V8's
          microtask queue. Use it when you want the same scheduling as a promise
          handler without creating a promise. If you queue it before a handler
          on a fulfilled promise, it runs first. Reverse those two calls and
          their order reverses.
        </p>
        <pre>
          <code>{`setTimeout(() => {
  queueMicrotask(() => console.log('audit'))
  process.nextTick(() => console.log('tick'))
  console.log('sent')
}, 0)`}</code>
        </pre>
        <p>
          Start inside the timer. Both scheduling calls return, so the timer
          prints <code>sent</code>. Returning from this callback hands control
          to Node. Its queue produces <code>tick</code> before V8's queue
          produces <code>audit</code>. The order within a queue only matters
          after you know which queue Node will process.
        </p>
        <details className="practice-answer">
          <summary>Does nextTick always run before promises?</summary>
          <p>
            The starting point matters. If a microtask schedules a tick, V8
            finishes draining its current microtasks before Node processes the
            tick. Top-level ES module code runs during microtask processing, so
            moving code from a CommonJS script to an ES module can change the
            order.
          </p>
          <p>
            A microtask can add another microtask. If that continues forever,
            Node never gets back to the next I/O callback. This is called{' '}
            <strong>starvation</strong>. Repeatedly awaiting a fulfilled promise
            can cause the same delay. For sustained computation, consider a{' '}
            <Link to="/article/learn-nodejs-worker-threads">
              JavaScript worker thread
            </Link>
            , which can execute JavaScript independently of the main thread.
          </p>
        </details>
      </>
    ),
    practice: (
      <>
        <p>
          Start with <strong>Timer vs promise</strong>. At each pause, ask which
          function is running, what is waiting and what would make it ready.
        </p>
        <p>
          Each step highlights the relevant code. The stack shows who has
          control. The Node APIs panel shows what Node is tracking. A queue
          shows what is ready to run, with the oldest job on the left. Short
          calls such as <code>console.log</code> and Node internals are omitted.
        </p>
        <p>
          Press <strong>Step</strong> until the program prints{' '}
          <code>booked</code>. Look under <code>book()</code>. The script still
          has to print <code>end</code>. Watch for the first moment when the
          stack is empty. Which job can run then?
        </p>
        <EventLoopLab />
        <Recall
          question="Why did audit run before email?"
          answer="The script returned, so V8 could run the queued audit handler before Node processed timers. Registering the email timer first gave it no priority over the microtask."
        />
        <h3>Follow a pending promise</h3>
        <ol>
          <li>
            Choose <strong>Pending &amp; await</strong>. Jump to{' '}
            <strong>Suspend</strong>, then step to line 14.
          </li>
          <li>
            Find <code>audit</code> and <code>resume</code> on the seat promise.
            Check that the microtask queue is empty.
          </li>
          <li>
            Step to <code>resolve('A7')</code>. Watch both jobs move. Before
            stepping again, identify the function that still has to print{' '}
            <code>sent</code>.
          </li>
        </ol>
        <h3>Compare two queue orders</h3>
        <ol>
          <li>
            Choose <strong>Node I/O</strong>. The program reads its own file.
            Jump to <strong>nextTick</strong>, just after the file callback
            returns.
          </li>
          <li>
            Inspect the queues and predict the next three messages. Step through
            them to check your prediction.
          </li>
          <li>
            Swap lines 9 and 10 and jump to <strong>nextTick</strong> again.
            Compare the two microtasks. Which queue stayed the same?
          </li>
        </ol>
        <Recall
          question="Why does tick keep its place?"
          answer="Node drains its own nextTick queue first at this callback boundary. Swapping the two lines changes only the order of then and micro within V8's microtask queue."
        />
        <p>
          To check the simulation, save a listing using the filename shown above
          it and run it with Node.js 22, for example <code>node order.cjs</code>
          . The <code>.cjs</code> extension tells Node to run a CommonJS script.
        </p>
        <p>
          For a browser comparison, try{' '}
          <a href="https://www.jsv9000.app/">JavaScript Visualizer 9000</a> and
          watch{' '}
          <a href="https://www.youtube.com/watch?v=eiC58R16hb8&amp;t=382s">
            Lydia Hallie's microtask walkthrough at 6:22
          </a>
          . The browser uses Web APIs for network requests. You can reuse the
          reasoning about the stack and promise handlers. Node adds its own
          phases and nextTick queue.
        </p>
      </>
    ),
    experiment: (
      <>
        <p>
          Back to the ticket site. While a customer waits for seat A7, a second
          request arrives. We'll use a health check, a small request that tests
          whether the server can respond. The report below lists available
          seats.
        </p>
        <pre>
          <code>{`async function report(db, sql) {
  const result = await db.query(sql)
  return JSON.stringify(result.rows)
}`}</code>
        </pre>
        <p>
          The driver sends the query and returns a promise. At{' '}
          <code>await</code> the function suspends. Node can run the health
          check while PostgreSQL works. Later the driver receives the reply and
          fulfills the promise. The continuation calls{' '}
          <code>JSON.stringify</code> to turn the rows into text. This
          calculation occupies the main thread until it finishes.
        </p>
        <p>
          Compare two runs that isolate each cost. Choose{' '}
          <strong>Wait for I/O</strong> and step to 20 ms. The green health
          check can run while the report waits. Now choose{' '}
          <strong>Run JavaScript</strong> and step to 20 ms again. The health
          check has arrived, but the report is still using the thread.
        </p>
        <EventLoopWalkthrough />
        <p>
          With a 100 ms database wait, the check starts at 20 ms and finishes at
          30 ms. With 100 ms of JavaScript, it waits 80 ms and finishes at 110
          ms. The check itself always needs 10 ms. To explain the extra 80 ms,
          identify who had the thread when the check arrived.
        </p>
      </>
    ),
    diagnosis: (
      <>
        <Definition>
          <strong>Event loop delay</strong> is the extra time ready work waits
          because the event loop cannot get to it yet. If a timer is due at 10
          ms and runs at 35 ms, it ran 25 ms late.
        </Definition>
        <LoopDelay />
        <p>
          Suppose the database reports that the seat query took 15 ms but
          customers waited 400 ms. Compare the query time, time spent waiting
          for a database connection, time spent formatting the response and
          delays seen by unrelated requests. The same slow endpoint can have
          different causes.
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
            <strong>Only database operations slow down.</strong> The driver
            reuses a group of connections called a pool. If only one is
            available and it runs one query at a time, three of four lookups may
            be waiting for that connection.
          </li>
        </ul>
        <details className="practice-answer">
          <summary>How can I measure event loop delay in a service?</summary>
          <p>
            Node's <code>monitorEventLoopDelay</code> in{' '}
            <code>node:perf_hooks</code> uses a repeating timer to measure how
            late the loop gets to it. Collect samples while the server is
            handling typical traffic. The 99th percentile is the value at or
            below which about 99% of the samples fall. Divide that number by one
            million to convert nanoseconds to milliseconds.
          </p>
          <p>
            A spike tells you the timer had to wait. To find out what was
            running then, capture a CPU profile, a record of which functions
            were using processor time.
          </p>
        </details>
        <p>
          Review the MDN explanations of{' '}
          <a href="https://developer.mozilla.org/en-US/docs/Glossary/Callback_function">
            callbacks
          </a>{' '}
          and{' '}
          <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await">
            await
          </a>
          . Read more in the Node.js guides to{' '}
          <a href="https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick">
            loop phases
          </a>
          ,{' '}
          <a href="https://nodejs.org/en/learn/http/anatomy-of-an-http-transaction">
            HTTP requests and responses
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
          question="What is the event loop, and what makes it a loop?"
          answer="It is the part of Node that checks for ready work and calls the functions that handle it. It repeats that check while the server is active. If nothing is ready, it can wait for the next event."
        />
        <Recall
          question="How can a single JavaScript thread serve two visitors at once?"
          answer="Both requests can be open together. After A starts a database query and returns control, the event loop can run B’s code. When A’s result arrives, the server can finish A. Their JavaScript runs at separate times on the same thread."
        />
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
