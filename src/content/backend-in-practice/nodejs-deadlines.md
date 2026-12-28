{
  "slug": "nodejs-deadlines",
  "title": "Cancel slow requests in Node.js",
  "description": "A seat lookup misses its deadline. Trace what the caller, the HTTP client and the remote service do next.",
  "category": "Backend & Data",
  "tags": [
    "Node.js",
    "AbortSignal",
    "Fetch",
    "Timeouts",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 8,
    "section": "Senior Node.js"
  }
}
---

## Your 90-second answer

> Our endpoint waits up to 300 ms for a seat lookup. A teammate races fetch against a timer. Users get a quick error, yet the process still has hundreds of outstanding requests. Why?

Assume the reply takes 800 ms. Describe what is still running at 301 ms and where you would put the deadline.

[Promise.race settles the promise the handler awaits. It doesn't tell fetch to stop. At 301 ms the client may still be waiting for the reply. I'd pass an abort signal into fetch and keep it active while reading the body. I'd combine the caller's cancellation with the remaining request budget. Aborting the client won't guarantee that the remote service stops. I'd measure active requests and deadline failures separately, then check whether the dependency honors cancellation.](#check-answer)

[Jump to the interactive diagram](#/article/nodejs-deadlines?section=interactive-diagram)

## Interview follow-ups

### Headers arrive early

Headers arrive at 150 ms. The body stalls until 800 ms. Is a timer around the initial fetch sufficient?

[No. The fetch promise can resolve once headers arrive. I would keep the signal active through body consumption. Aborting can interrupt reading the body. It cannot preempt a synchronous JSON parse already running on the JavaScript thread.](#check-answer)

### Spend a shared budget

The caller allows 500 ms. We have already spent 220 ms and need 80 ms to finish our own response. How much time can we spend on the dependency?

[At most 200 ms remain for that dependency, including connection time and any retry delay. I'd recompute the remaining budget before each attempt and skip an attempt that can't reasonably finish in time.](#check-answer)

## Score your answer out of four

- I explained why a losing promise can continue running.
- I covered the body read as well as the headers.
- I calculated the remaining budget across attempts.
- I distinguished client cancellation from server completion.

**Try again in 30 seconds.** Explain why a timed-out reservation might still have succeeded.

## Interactive diagram

Toggle the timeout strategy at 300 ms. The remote service in this model always finishes. The orange segment measures how much longer the local fetch runs after the handler stops waiting.

[Explore the diagram](#request-deadline)

## Worked example

Suppose a phone requests the remaining seat count, then the user navigates away. The HTTP layer passes a signal that it aborts when the caller leaves. The lookup also needs its own upper bound if the caller stays connected.

This Node.js 22 example gives one attempt the remaining budget in whole milliseconds. It returns an unvalidated JSON value so the next layer must check the response shape.

```ts
async function readAvailability(
  url: URL,
  caller: AbortSignal,
  remainingMs: number,
): Promise<unknown> {
  if (!Number.isSafeInteger(remainingMs) || remainingMs <= 0) {
    throw new RangeError('Expected a positive request budget')
  }
  const signal = AbortSignal.any([
    caller,
    AbortSignal.timeout(remainingMs),
  ])
  const response = await fetch(url, { signal })
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error(`Availability HTTP ${response.status}`)
  }
  return response.json()
}
```

A timer alone can't guarantee wall clock precision. A busy event loop can delay delivery of the abort event. If the deadline and reply both fall at 800 ms, the caller must tolerate either outcome.

For a read, a timeout can lead to a message that availability is temporarily unknown. For a reservation, the server might have committed before the timeout. Check the reservation by request ID before issuing a second write.

Read about [Node's abort signals](https://nodejs.org/api/globals.html#class-abortsignal) and [cancelling a fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request).
