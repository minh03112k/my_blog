{
  "slug": "nodejs-concurrency",
  "title": "Limit concurrency in a Node.js job queue",
  "description": "A badge printer accepts three requests at once. Design a worker that keeps the printer busy without flooding it.",
  "category": "Backend & Data",
  "tags": [
    "Node.js",
    "Promises",
    "Concurrency",
    "Queues",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 7,
    "section": "Senior Node.js"
  }
}
---

## Your 90-second answer

> We have 12 badges to print. The provider accepts three concurrent requests. Each takes 100 ms. A developer suggests awaiting Promise.all over the whole list. What happens, and how would you change it?

Give the first and last completion times. Assume the provider rejects excess requests immediately and the three accepted requests run independently.

[Calling the request function inside map starts all 12 attempts before Promise.all gets the list. Nine can be rejected immediately. The aggregate rejects on the first failure, but accepted requests can still print. I'd use three workers that each take one badge and wait for the provider before taking another. Under these assumptions the first three finish at 100 ms and the last three at 400 ms. I'd record outcomes by badge ID so recovery can distinguish a failed attempt from an unknown result.](#check-answer)

[Jump to the interactive diagram](#/article/nodejs-concurrency?section=interactive-diagram)

## Interview follow-ups

### Add a second process

A second replica starts the same worker with three slots. Is the provider still protected?

[Each process owns three slots, so together they can send six requests. I would allocate a shared quota through the job system or divide the allowance across known workers. I'd also claim each job atomically to keep two workers from printing the same badge.](#check-answer)

### Handle an ambiguous failure

The provider prints a badge, then the connection drops. Would you retry automatically?

[A missing reply leaves the outcome unknown. I'd reuse a stable idempotency key if the provider supports one. Otherwise I'd look up the provider job or reconcile before retrying. Blind retries could print duplicates.](#check-answer)

## Score your answer out of four

- I identified which expression starts the requests.
- I calculated four waves and a 400 ms makespan.
- I distinguished a process limit from a provider limit.
- I accounted for a lost response after printing.

**Try again in 30 seconds.** Explain why a concurrency limit of three does not enforce three requests per second.

## Interactive diagram

Pick three slots and move the clock to 250 ms. How many badges are still queued? The simulator assumes the provider accepts the selected limit. Raising it models buying more capacity.

[Explore the diagram](#request-pool)

## Worked example

With three slots at 250 ms, badges 1 to 6 have finished. Workers are printing 7 to 9. The last three are waiting. Each completion frees a slot immediately, so a slow badge doesn't force the entire group to wait.

This example uses a finite array and a shared iterator inside one JavaScript process. The provider function returns a promise that settles when its slot is free.

```ts
async function printBatch(
  ids: readonly string[],
  print: (id: string) => Promise<void>,
) {
  const pending = ids.values()
  const uncertain: string[] = []

  async function worker() {
    while (true) {
      const next = pending.next()
      if (next.done) return
      try {
        await print(next.value)
      } catch {
        uncertain.push(next.value)
      }
    }
  }

  await Promise.all([worker(), worker(), worker()])
  return uncertain
}
```

Each call to `pending.next()` runs synchronously before the worker suspends. A rejected print enters the review list. The example treats every rejection conservatively. In production, store attempts durably and separate definite rejections from ambiguous failures. A process crash would lose this in-memory list.

Three workers completing one request every 100 ms could start about 30 requests a second under continuous load. A provider with a separate rate quota needs a check on start times as well. Watch the age of the oldest queued badge alongside the number of active requests.

See [Promise.all rejection behavior](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
