import type { PracticeSlug } from './index'

type Lesson = {
  readonly intro: string
  readonly concept: string
  readonly example: string
  readonly explain: string
  readonly experiment: readonly string[]
  readonly takeaway: string
  readonly question: string
  readonly answer: string
  readonly source: readonly [string, string]
}

/** Separate examples teach the mechanism before the timed question. */
export const lessons: Record<PracticeSlug, Lesson> = {
  'nodejs-event-loop': {
    intro:
      'A server handles two requests. One builds a report. The other checks whether the server is alive. Both arrive at the same Node.js process. To predict the delay, follow the work on its main JavaScript thread.',
    concept:
      'A callback is a function that runs when an event needs attention. The call stack holds the functions currently running. On one thread, a second request cannot interrupt a function halfway through. Once the stack clears, Node can process more work. The event loop coordinates when callbacks get a turn.',
    example: `const rows = await db.query(sql)
const report = JSON.stringify(rows)`,
    explain:
      'The database driver sends the query over a network connection. This is input and output, or I/O. The driver returns a promise, an object that represents a future result. The function pauses at await. While PostgreSQL works, Node can handle the health check.',
    experiment: [
      'Choose Wait for I/O and press Play. Pause at 20 ms, when the green health check arrives. You can also use the arrows to move one step at a time.',
      'Choose Run JavaScript. Play to 20 ms again. Which request now owns the thread?',
      'Finish the run and compare the health check times on the bars.',
    ],
    takeaway:
      'When the reply arrives, the driver resolves the promise. Node schedules the rest of the function as a microtask. That code runs on the same thread once the current JavaScript finishes. Converting a large result to JSON can delay other requests even if the database was fast. Measure query time and event loop delay separately.',
    question:
      'If you put JSON.parse(text) inside an async function, can another callback interrupt the parse?',
    answer:
      'No. The parse runs synchronously. Even after an await, the next stretch of JavaScript runs on the same thread. Large independent computations can move to a worker thread. A socket query usually needs no worker thread, and a connection pool can still limit how many queries run together.',
    source: [
      'Node.js on the event loop and worker pool',
      'https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop',
    ],
  },
  'nodejs-concurrency': {
    intro:
      'Twelve guests arrive together. Each needs a badge, but the printing service has only three printers. Your code must decide when to send the next request.',
    concept:
      'Concurrency counts jobs in progress at a given instant. Throughput counts completions over time. A queue holds jobs until a slot opens. In this example a slot stays occupied until the provider finishes printing.',
    example: `const jobs = ids.map(id => print(id))
await Promise.all(jobs)`,
    explain:
      'The first line calls print once for every ID. If print starts a request immediately, all twelve have started by the second line. Promise.all waits for the results and rejects if any input rejects. It cannot take back calls already made. Instead, let each of three workers take one ID, await printing and then claim the next ID.',
    experiment: [
      'Choose 3 at once and move elapsed time to 250 ms. Find the three badges currently printing.',
      'Keep the clock fixed and switch to 6 at once. Assume enough printers for each experiment.',
    ],
    takeaway:
      'With three slots and a constant 100 ms per badge, each slot can finish ten badges per second under continuous load. A limit of three in flight can therefore allow 30 starts per second. A separate rate limit controls starts over time.',
    question:
      'Two servers each run three workers. What could go wrong with a shared printer account?',
    answer:
      'They can send six requests at once. Divide the three slots between servers or coordinate them centrally. Claim each badge once and give retries a stable request ID so a lost response need not mean a second print.',
    source: [
      'MDN on Promise.all',
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all',
    ],
  },
  'nodejs-deadlines': {
    intro:
      'A visitor wants the last seat. The page has 500 ms to respond. Reading the ticket took 150 ms and preparing the response needs 50 ms. That leaves at most 300 ms for the seat lookup.',
    concept:
      'A deadline is the latest acceptable finish time. A timeout limits how long you wait. A cancellation signal asks the operation itself to stop. Those decisions affect different parts of a request.',
    example: `const signal = AbortSignal.timeout(300)
const response = await fetch(url, { signal })
const data = await response.json()`,
    explain:
      'In this Node.js example, fetch listens to the signal. It can resolve as soon as the response headers arrive. Reading the body can take longer, so the signal still matters after the first await. A timer racing the fetch promise only decides which result the caller observes.',
    experiment: [
      'Set the deadline to 300 ms. Choose Race a timer and compare the handler and local fetch bars.',
      'Choose Abort fetch. What happens to the remote service?',
    ],
    takeaway:
      'A server may already have acted before the connection closes. The model assumes the remote service finishes at 800 ms. Production timers can also fire late if JavaScript blocks the event loop. Recalculate the remaining time before retrying.',
    question:
      'A reservation request timed out. Is the seat definitely still available?',
    answer:
      'The result is unknown. The reservation could have committed before the connection closed. Look up the request ID or retry with the same idempotency key if the service supports it. That key lets the service recognize a repeated operation.',
    source: [
      'MDN on cancelling a fetch',
      'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request',
    ],
  },
  'nodejs-memory-leaks': {
    intro:
      'An attendance dashboard subscribes each browser tab to updates. The tab closes, but the server still holds the objects it used. To find out why, trace who can still reach them.',
    concept:
      'The garbage collector can reclaim objects when the program can no longer reach them. An event bus stores functions called listeners. A listener can keep access to variables from the function that created it. That retained environment is part of a closure.',
    example: `const update = count => session.send(count)
bus.on('count', update)
connection.once('close', () => {
  bus.off('count', update)
})`,
    explain:
      'The shared bus holds update. The callback uses session. This gives the long-lived bus a path to the session even after the client disconnects. Removing the same function on close breaks that path. A second arrow function with the same body would have a different identity.',
    experiment: [
      'Move closed connections to six. Follow one arrow from the bus to a session.',
      'Select Remove listener and look for the missing reference. GC stands for garbage collection.',
    ],
    takeaway:
      'A session becomes eligible for collection when its last reference disappears. Memory use may take time to fall. Repeat the connection cycle and check whether listener counts return to baseline. If they do, look for another retaining path in a heap snapshot.',
    question:
      'Could you use once for the count update instead of handling close?',
    answer:
      'The first update would remove the listener even when the tab still needs updates. If no update ever arrives, a disconnected tab could stay reachable. Attach cleanup to the event that ends the subscription.',
    source: [
      'Node.js on EventEmitter listeners',
      'https://nodejs.org/api/events.html',
    ],
  },
  'typescript-runtime-validation': {
    intro:
      'A partner sends a booking message. Your handler expects two seats and adds one. The total on screen is 21. Where did the extra digit come from?',
    concept:
      'TypeScript checks your program before it runs. A webhook is an HTTP request from another application, and that application can send any JSON. Treat the parsed value as unknown until you inspect it. An assertion such as "as Booking" changes what the compiler assumes about the value.',
    example: `"2" + 1  // "21"
 2  + 1  // 3`,
    explain:
      "With a string on the left, JavaScript joins text. A runtime schema describes which values are acceptable and checks them when the request arrives. Here we require a nonempty string ID and a positive whole number of seats. Zod's safeParse returns either validated data or a description of the problems.",
    experiment: [
      'Choose String and then Valid. Watch the quotation marks around the seat count.',
      'Choose Zero. Its JavaScript type is correct. Which additional rule fails?',
    ],
    takeaway:
      'Keep validation at the entry to your application. If one older partner sends numeric strings, give that format an explicit conversion rule before applying the same numeric checks. A blank string should never silently become a seat count.',
    question:
      'The same valid message arrives twice. Does the schema prevent a second booking?',
    answer:
      'No. Both messages pass. Save a unique delivery ID with the booking change in one transaction. A repeated ID can then return the existing result without adding more seats.',
    source: ['Zod on parsing and inferred types', 'https://zod.dev/basics'],
  },
  'typescript-job-states': {
    intro:
      'A ticket email has a sent flag and a failed flag. A retry sets sent to true and leaves failed untouched. Support now sees both labels. A better model gives each attempt one status.',
    concept:
      'A union lets a value take one of several shapes. Give every shape a field named status with a specific value. That shared field is the discriminant. When you check its value, TypeScript narrows the possible shapes to the matching ones.',
    example: `type Result =
  | { status: 'sent'; receipt: string }
  | { status: 'failed'; reason: string }

function label(result: Result) {
  if (result.status === 'sent') return result.receipt
  return result.reason
}`,
    explain:
      'Only success requires a receipt. After the early return, the remaining branch must be a failure, so the reason is available there. The full job also spends time queued and running. Neither state has a final result yet.',
    experiment: [
      'Select Start, Fail and Retry. Look at the highlighted status.',
      'Start the new attempt and select Succeed. Notice which actions are allowed at each step.',
    ],
    takeaway:
      'The union describes a single moment. Transition rules describe what can happen next. A server should check the current state and attempt ID together before accepting a result. Otherwise an old failure could overwrite a new success.',
    question:
      'What helps you find every screen that needs to handle a new deferred state?',
    answer:
      'Handle each status in a switch and require the remaining value to have type never. That type represents no possible values. A new unhandled case makes the check fail at compile time. Separately validate messages from services that may already send the new status.',
    source: [
      'TypeScript on narrowing and exhaustiveness',
      'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking',
    ],
  },
  'typescript-generic-keys': {
    intro:
      'A check-in report has a name, a visit count and a yes or no flag. A helper can read any of the three fields. When you specifically request visits, you want to use number methods immediately.',
    concept:
      'The operator keyof gives you the allowed property names of a type. For this report they are name, visits and checkedIn. An indexed access such as Attendee["visits"] gives you the type of the value at that key. A generic parameter remembers which key the caller supplied.',
    example: `type Attendee = {
  name: string
  visits: number
  checkedIn: boolean
}

function read<K extends keyof Attendee>(
  row: Attendee, key: K
): Attendee[K] {
  return row[key]
}`,
    explain:
      'K stands for a key chosen at the call. The constraint after extends keeps that choice within the known keys. With the literal "visits", substitute "visits" for K on the return line. The resulting type is number. With a key that might be any of the three, the result could have any of the three value types.',
    experiment: [
      'Select visits and choose Generic key K. Read the type shown below the value.',
      'Switch to All keys. The value stays 4. Compare the types visible to the caller for these signatures.',
    ],
    takeaway:
      'The generic preserves information the caller already has. A field name from a URL starts as untrusted text. Compare it with an explicit list of allowed fields before reading it, and narrow the result if several fields remain possible.',
    question:
      'What changes if the report also has a nickname that some attendees omit?',
    answer:
      'With strict null checks, reading an optional nickname returns string or undefined. Check for a missing value or supply a fallback before calling a string method. Knowing the exact key cannot make an optional value present.',
    source: [
      'TypeScript on indexed access types',
      'https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html',
    ],
  },
  'designing-short-links': {
    intro:
      'A workshop has a printed poster and an email invitation. Both take visitors to the same signup form. At noon, the email offer ends. People in front of the poster should still be able to register.',
    concept:
      'A short link is a saved instruction. The code in the URL identifies the instruction. The destination tells the browser where to go. An expiration time says when to stop following the instruction. Two codes can therefore point to one destination.',
    example: `Code       Destination    Expires
/poster    /signup        never
/mail      /signup        12:00`,
    explain:
      'When a visitor opens /mail, the server looks up the code. Before noon it sends a temporary redirect with status 302 and a Location header pointing to /signup. The browser makes another request to that address. At noon our policy returns 404. Prevent caching of the expiring redirect so later clicks still reach the server.',
    experiment: [
      'At 11:59, follow both links to the form.',
      'Switch to 12:00. Which field on the saved link explains why only one response changes?',
    ],
    takeaway:
      'The database should require each code to be unique. If two creators generate the same code at once, one insert can succeed and the other can try a fresh code. Making the destination unique would prevent the two rows we need.',
    question:
      'The organizer prints 500 posters, then moves the form. Which part must stay stable?',
    answer:
      'Keep the printed code and update its destination. Invalidate any cached mapping. The email keeps its own destination and deadline. For creation retries, a separate request ID lets the server recognize an earlier successful insert.',
    source: [
      'MDN on temporary redirects',
      'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/302',
    ],
  },
  'read-replica-lag': {
    intro:
      'You save a short link and immediately send it to a friend. Their first click fails. Refreshing works. To understand how both results are possible, follow the insert across two servers.',
    concept:
      'The primary database accepts writes. A read replica keeps a copy so it can serve queries. With asynchronous replication, the primary can confirm a transaction before the replica shows it. The time between the two is a form of replication lag.',
    example: `  0 ms   Primary commits the link
 40 ms   Replica receives the change
120 ms   Replica applies the change`,
    explain:
      'A commit makes the change available to new reads on the primary. The replica receives a log of changes and replays them into its own data. Receiving a record and applying it are separate steps. At 60 ms the replica has the update in its log, but its table still lacks the row.',
    experiment: [
      'Drag the slider to 40 ms. Check whether the replica can find the link.',
      'Move to 120 ms and compare the responses. Assume each lookup starts a fresh query.',
    ],
    takeaway:
      'A missing row on a lagging replica can mean "not here yet." For a brand new link, a service could retry a miss on the primary before returning 404. That costs an extra read. A busy service also needs to limit how many genuine misses reach the primary.',
    question:
      "Would remembering the creator's last write in their own browser help the friend?",
    answer:
      'No. The friend has a different session. To protect that first click, the server needs a rule that works across sessions, such as checking a replica miss on the primary. Avoid caching a premature 404.',
    source: [
      'PostgreSQL on standby servers and streaming replication',
      'https://www.postgresql.org/docs/current/warm-standby.html',
    ],
  },
  'mongodb-or-postgresql': {
    intro:
      "An attendee entered 4 on a registration form. Yesterday the question asked about previous visits. Today it asks how many guests are coming. Reading the answer against today's form would reserve four extra seats.",
    concept:
      'A form has a stable identity across edits. A published version records exactly what the attendee saw. Keep each published version unchanged. A response stores a reference to that version and the answers keyed by question ID.',
    example: `Form A, version 3     q1 = previous visits
Form A, version 4     q1 = guests
Response 81           A / v3 / q1 = 4`,
    explain:
      'Start with what the application reads together. In MongoDB you can embed a bounded set of questions in a version document, then store the growing collection of submissions separately. In PostgreSQL a foreign key can enforce that each response references a real version. Joining responses with tickets is useful for attendance reports.',
    experiment: [
      'Load response 81 with the saved version. What did the visitor count?',
      'Switch to the latest version. What would the organizer believe if you had discarded the original question?',
    ],
    takeaway:
      'For the latest responses to one version, an index can group rows by version ID, then sort by submission time and a unique ID to break ties. An inbox across versions needs a different grouping. Start with the actual query and check its plan.',
    question:
      'Someone opens version 3 and submits after version 4 goes live. What should the server validate?',
    answer:
      'Check whether version 3 still accepts submissions. If it does, validate against version 3 and store that ID. Otherwise ask the visitor to reload. Interpreting their values against version 4 silently changes the answers.',
    source: [
      'MongoDB on embedding and referencing data',
      'https://www.mongodb.com/docs/manual/data-modeling/concepts/embedding-vs-references/',
    ],
  },
  'streaming-csv-imports': {
    intro:
      'A 50 GB file can fit through a process with 512 MB of memory because the process only needs a small part at a time. There is a catch. The reader can create work faster than the database finishes it.',
    concept:
      'A stream delivers chunks incrementally. A CSV parser turns those chunks into records. Every record waiting for a database write still takes memory. Backpressure means the consumer can slow down the producer when its buffers fill.',
    example: `for await (const row of parsedRows) {
  await save(row)
}`,
    explain:
      'This simple loop waits for one save before asking for another record. An async event listener can start a save and return a promise that the emitter ignores. Thousands of writes may then pile up. For more throughput, gather a bounded batch and await its commit. Set limits on record size and account for buffers inside each stream.',
    experiment: [
      'Move time forward ten seconds. With 8,000 rows arriving and 2,000 leaving per second, 60,000 rows are waiting.',
      'Increase the write rate and compare the slope. This chart assumes the parser never slows down.',
    ],
    takeaway:
      'A count of rows is only part of a memory estimate. Each row may retain strings, buffers and pending work. Inspect peak memory under load. Keep IDs such as 007 as text and reject empty numeric fields before conversion.',
    question:
      'Batch two commits before batch one. Is it safe to resume after batch two if the process crashes?',
    answer:
      'No. A checkpoint marks how far you can skip without losing records. Leave it before the gap until both batches are durable. Track completed batches or make repeated writes safe, and bind the checkpoint to the same file version.',
    source: [
      'Node.js on backpressure in streams',
      'https://nodejs.org/en/learn/modules/backpressuring-in-streams',
    ],
  },
  'online-data-migration': {
    intro:
      "Copying all registrations takes hours. At 09:00 you copy Ada's seat. At 09:03 she switches seats. By lunchtime the copy has the right number of guests and the wrong seat assignment.",
    concept:
      'A snapshot is a consistent view of the source at a point in its history. A change stream records later inserts, edits and deletes. Use a database mechanism that pairs the snapshot with a position in that stream. A clock reading alone can miss transactions that commit during the copy.',
    example: `Snapshot       Ada → seat A
Next change    Ada → seat B
After replay   Ada → seat B`,
    explain:
      "Keep the source as the only application writer. Retain changes while the snapshot is copied. Replay them in order. Store each transaction's changes and its completed position together on the target. If replay stops, that position tells you where to resume.",
    experiment: [
      'Set replay to 3,000 changes per second. The line is flat because changes arrive just as fast.',
      'Increase replay to 4,000 and move to 10 minutes. Compare the time to catch up while writes continue with the time needed if writes pause.',
    ],
    takeaway:
      'While writes continue, each second removes only the difference between the rates. During a pause, all replay capacity can drain the queue. Allow time to finish active transactions, replay through the final position and compare actual records before switching traffic.',
    question:
      'A new signup lands on the target just after the switch. Can you simply route everyone back?',
    answer:
      'The old source lacks that signup. Pause writes, account for changes accepted by the target and verify them on the source before switching back. Without a tested way to do that, repairing the target may be safer.',
    source: [
      'PostgreSQL on logical decoding and exported snapshots',
      'https://www.postgresql.org/docs/current/logicaldecoding-explanation.html',
    ],
  },
}
