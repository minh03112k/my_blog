{
  "slug": "streaming-csv-imports",
  "title": "How to import a 50 GB CSV in Node.js",
  "description": "Keep a slow database from filling memory, validate each record and restart from the last committed batch.",
  "category": "Backend & Data",
  "tags": [
    "Node.js",
    "TypeScript",
    "Streams",
    "ETL"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 5,
    "section": "Processing registrations"
  }
}
---

A registration platform sends a 50 GB export. The importer reads it as a stream, yet the process still runs out of memory. In the minutes before it crashes, the database writes 2,000 rows per second while the parser produces 8,000.

Every second, another 6,000 records have to wait somewhere. After one minute that's 360,000 pending records. Streaming the file solved the cost of reading it all at once. We also have to control the queue of unfinished writes.

## Let the writer set the pace

The tempting version starts a write for each parsed row.

```js
rows.on('data', async row => {
  await save(row)
})
```

The event emitter doesn't wait for that listener's promise. It can deliver the next row while the first save is still pending. Each outstanding operation may hold a row, a promise and a place in a connection queue.

**Backpressure** lets a slow consumer limit how much work the producer sends. With a Node readable stream, an async iterator lets us wait before asking for more records. The stream can still buffer some data. Its [high water mark](https://nodejs.org/api/stream.html#buffering) is a threshold, so set limits on record size too. One oversized field can be expensive on its own.

## Check the input before trusting TypeScript

Assume a CSV parser has already handled quotes, embedded line breaks and headers. It produces objects whose fields are strings. A TypeScript annotation can't check a file somebody else created. Treat each parsed value as `unknown` until a runtime check succeeds.

This example uses Zod and expects two columns. We keep the source ID as text so `007` still differs from `7`.

```ts
import { z } from 'zod'

const registration = z.object({
  id: z.string().trim().min(1),
  visits: z.string().regex(/^[0-9]+$/).transform(Number)
    .pipe(z.number().int().nonnegative()),
})
```

The digits check happens before conversion. An empty string would otherwise become zero with `Number('')`. That's the difference between a missing answer and a first visit.

## Commit a batch before requesting more

This TypeScript fragment continues the example. It assumes one immutable file, one importer and a parser positioned just after the last committed record. The `commit` callback saves the batch and its final record number together in a database transaction. It records invalid rows for review alongside the successful writes.

```ts
function checkRow(value: unknown, record: number) {
  const result = registration.safeParse(value)
  return result.success
    ? { record, data: result.data }
    : { record, errors: result.error.issues }
}

type CheckedRow = ReturnType<typeof checkRow>

async function load(
  rows: AsyncIterable<unknown>,
  checkpoint: number,
  commit: (batch: readonly CheckedRow[]) => Promise<void>,
) {
  let record = checkpoint
  let batch: CheckedRow[] = []
  for await (const row of rows) {
    batch.push(checkRow(row, ++record))
    if (batch.length === 500) {
      await commit(batch)
      batch = []
    }
  }
  if (batch.length) await commit(batch)
}
```

At most one batch is writing here. A file with 501 records makes two commits. The final line handles the last record. A rejected commit stops the loop, so the next attempt can read the durable checkpoint.

For a real import, associate that checkpoint with a file version. A record number is only meaningful for the same input in the same order. A quoted field can span several lines, so resume at a parsed record boundary. Use a stable source ID to prevent duplicate registrations on retries and a file ID plus record number to identify rejected rows.

This is **ETL**. We extract the CSV, transform and check the fields, then load the result. A warehouse might load raw records into a staging table first and transform them there. That changes the order to **ELT** and gives the team a stored input it can process again.

## Try parallel batches

Two batches run concurrently. Records 501 through 1,000 commit first. Records 1 through 500 fail. What is the highest safe checkpoint if we resume by skipping everything up to that number?

[Keep the checkpoint at zero. A single checkpoint can only cover an unbroken sequence of committed records. Retry with idempotent writes or track completed batches separately until the gap closes.](#check-answer)
