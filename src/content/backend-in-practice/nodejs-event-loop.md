{
  "slug": "nodejs-event-loop",
  "title": "What Node.js does while you await",
  "description": "Trace a database query, a file read and a CPU calculation through the same request handler.",
  "category": "Backend & Data",
  "tags": [
    "Node.js",
    "Event loop",
    "libuv",
    "Async I/O"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 4,
    "section": "Processing registrations"
  }
}
---

A registration request takes 100 milliseconds. A health check arrives 20 milliseconds after it starts. Sometimes the health check completes almost immediately. Sometimes it waits another 80 milliseconds.

The first request took the same time in both cases. To predict the second request, we need to know **who was doing the work**.

## Compare two requests on one event loop

In this model the health check needs 10 milliseconds of JavaScript. The first request either waits for a database or spends 100 milliseconds calculating a report on the main thread. Switch between the two and follow the start of the health check.

[Compare waiting with computing](#event-loop-timeline)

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

## Diagnose a slow endpoint

A database timing shows 15 milliseconds, but the endpoint takes 400 milliseconds and unrelated health checks slow down during each response. What would you measure next?

[Measure event loop delay and capture a CPU profile during the slowdown. Check time spent decoding rows, transforming objects and serializing JSON. A fast query can still send enough data to keep the main thread busy.](#check-answer)
