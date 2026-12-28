{
  "slug": "nodejs-event-loop",
  "title": "Explain the Node.js event loop under load",
  "description": "Node.js interview · Predict when a health check can run and explain what happens on either side of await.",
  "category": "Backend & Data",
  "tags": [
    "Node.js",
    "Event loop",
    "libuv",
    "Async I/O",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 4,
    "section": "Node.js, TypeScript and data pipelines"
  }
}
---

## Your 90-second answer

> A Node.js handler takes 100 ms. A health check arrives 20 ms after it starts and needs 10 ms of JavaScript. When does it finish if the handler is waiting on PostgreSQL? What if the handler is parsing JSON?

Assume one event loop, no other work and negligible setup time. Give both finish times before explaining the mechanism.

[If the handler is waiting for a query on an open socket, the health check can start at 20 ms and finish at 30 ms. PostgreSQL runs the query. Node can handle another callback while the operating system waits for network activity. When the driver resolves the promise, the handler resumes on the same JavaScript thread. If the first handler spends the full 100 ms parsing JSON on the main thread, the check waits until 100 ms and finishes at 110 ms. Marking the handler async won't move the parse to another thread. I'd measure event loop delay and profile the parse before deciding whether to reduce the payload or use workers.](#check-answer)

[Jump to the interactive diagram](#/article/nodejs-event-loop?section=interactive-diagram)

## Interview follow-ups

### Run four queries at once

If I run four database queries with `Promise.all`, do they each get a libuv worker? What would limit their concurrency?

[No. A typical PostgreSQL driver uses sockets. Promise.all observes the promises from the calls I start. It doesn't assign threads. The connection pool, driver and database limit how many queries can make progress together. With one connection that serializes queries, four pending promises can still mean one active query.](#check-answer)

### Diagnose a slow endpoint

A database timing shows 15 milliseconds, but the endpoint takes 400 milliseconds and unrelated health checks slow down during each response. What would you measure next?

[Measure event loop delay and capture a CPU profile during the slowdown. Check time spent decoding rows, transforming objects and serializing JSON. A fast query can still send enough data to keep the main thread busy.](#check-answer)

## Score your answer out of four

- I gave both finish times and accounted for the 80 ms wait.
- I identified who executes the SQL and who runs the JavaScript continuation.
- I explained why four promises can still mean one active query.
- I chose a measurement before proposing a worker pool.

**Try again in 30 seconds.** Explain to a teammate why adding `await` before a synchronous parse won't free the thread during parsing.

## Interactive diagram

Press Play or step through the two requests. At 20 ms, find the health check. Switch to Run JavaScript and replay the same arrivals. The striped bar shows time spent waiting.

[Explore the diagram](#event-loop-timeline)

## Worked example

A registration request takes 100 milliseconds. A health check arrives 20 milliseconds after it starts. Sometimes the health check completes almost immediately. Sometimes it waits another 80 milliseconds.

The first request took the same time in both cases. To predict the second request, we need to know **who was doing the work**.

## Compare two requests on one event loop

In this model the health check needs 10 milliseconds of JavaScript. The first request either waits for a database or spends 100 milliseconds calculating a report on the main thread. The diagram above shows when the health check can start.

These are illustrative times. The model leaves out network transit and the small amount of JavaScript needed to start and finish the database request.

## Follow a query across the socket

Input and output, or I/O, move data between a program and something outside it. Sending a query and reading its reply are I/O for Node.js. The database server does the work of finding and sorting the rows.

Consider this handler fragment. Assume the driver already has a connection to PostgreSQL.

```js
async function listResponses(db, versionId) {
  const result = await db.query(
    'SELECT id FROM responses WHERE version_id = $1 LIMIT 20',
    [versionId]
  )
  return result.rows.map(row => row.id)
}
```

1. JavaScript calls the driver. The driver starts the query and returns a promise.
2. At `await`, the function suspends. Once the current JavaScript work finishes, the event loop can run other callbacks, including the health check.
3. The operating system handles network I/O. Node uses a library called libuv to receive notifications about the socket. The driver processes the reply and settles the promise.
4. The continuation runs as a promise microtask on the same JavaScript thread. Mapping the rows uses that thread again.

This is what *event driven* looks like in practice. The arrival of a request or the availability of a reply triggers work. The network wait is *nonblocking* because other callbacks can run during it.

## Compare a file read with a calculation

A call to `fs.promises.readFile` also returns a promise, but the route differs. Node normally uses [libuv's worker pool](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop) for asynchronous file operations. A worker handles file work while the event loop can serve other requests. A busy pool can delay the next file read even when the loop is responsive.

Now try this small program in Node. Predict the order of the three messages.

```js
async function parseReport(text) {
  console.log('Parsing')
  return JSON.parse(text)
}

const report = parseReport('[4, 7]')
console.log('Returned')
report.then(rows => console.log(rows.length))
```

It prints `Parsing`, then `Returned`, then `2`. The parse finishes before the caller gets the promise. An `async` function runs its body synchronously up to the first suspension. Moving that parse below an `await` would delay when the parse starts. Once it starts, it still occupies the thread.

For a large report, first ask whether the database can return fewer rows or compute a total. If profiling shows expensive JavaScript that can run independently, a pool of [worker threads](https://nodejs.org/api/worker_threads.html) can run it in parallel. Budget for transferring the data and keeping the workers alive. Those workers run your JavaScript, while libuv's pool handles built-in operations such as file reads.
