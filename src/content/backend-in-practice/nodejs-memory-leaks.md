{
  "slug": "nodejs-memory-leaks",
  "title": "Find a memory leak in a live Node.js dashboard",
  "description": "Trace a retained session after disconnect, fix the listener lifetime and verify that listener counts return to baseline.",
  "category": "Backend & Data",
  "tags": [
    "Node.js",
    "EventEmitter",
    "Memory",
    "Garbage collection",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 9,
    "section": "Senior Node.js"
  }
}
---

## Your 90-second answer

> Our attendance dashboard opens a live connection per browser tab. Every reconnect adds a listener to a shared event bus. Active clients return to zero each night, but memory keeps climbing. How would you investigate?

Draw the reference path from the server to a closed session. Name a signal that would make you abandon your first hypothesis.

[I'd compare active connections with listener counts on the shared bus during repeated connect and disconnect cycles. The bus can keep a callback reachable, and its closure can retain the session. I'd inspect a heap snapshot for the retaining path and remove the exact callback when its connection closes. I'd repeat the same workload and expect the listener count to return to baseline. If listeners stay flat while resident memory rises, I'd investigate buffers, native allocations and other retained objects.](#check-answer)

[Jump to the interactive diagram](#/article/nodejs-memory-leaks?section=interactive-diagram)

## Interview follow-ups

### Use a one-time listener

Could you subscribe to the shared update event with once instead?

[That would stop updates after the first event, even if the tab was still open. It could also retain a closed session forever if no update arrived. The close event is the right lifetime boundary for this subscription.](#check-answer)

### Interpret the warning

The listener warning disappears after raising the limit. How would you tell if the leak is fixed?

[Raising the warning threshold changes reporting. I'd measure listeners after every disconnect and count messages delivered to closed sessions. A healthy busy dashboard might legitimately have many listeners, but closed connections should release theirs.](#check-answer)

## Score your answer out of four

- I described the full reference path.
- I specified a repeatable reconnect experiment.
- I removed only the listener owned by the connection.
- I distinguished heap retention from overall process memory.

**Try again in 30 seconds.** Explain why garbage collection can run successfully while a closed session stays in memory.

## Interactive diagram

Increase the number of closed connections, then switch on cleanup. The diagram assumes one callback per connection and no other references to the sessions. GC means garbage collection.

[Explore the diagram](#listener-retention)

## Worked example

The bug appears when the event bus outlives every object that subscribes to it. A function created for one connection closes over the session. As long as the bus holds that function, the collector can still reach the session.

Here the connection owner calls `subscribe` once on open and calls the returned cleanup function on close or setup failure. This small test uses a dedicated bus, so its starting listener count is zero.

```ts
import { EventEmitter } from 'node:events'
import { strict as assert } from 'node:assert'

const bus = new EventEmitter()

function subscribe(session: { send: (count: number) => void }) {
  const update = (count: number) => session.send(count)
  bus.on('attendance', update)
  return () => bus.off('attendance', update)
}

const seen: number[] = []
const close = subscribe({ send: n => seen.push(n) })
bus.emit('attendance', 49)
close()
bus.emit('attendance', 50)

assert.deepEqual(seen, [49])
assert.equal(bus.listenerCount('attendance'), 0)
```

Passing a new arrow function to `off` would leave the original callback in place even if the source looked identical. Removing every listener would disconnect unrelated tabs. The cleanup closure remembers exactly which callback to remove.

For a stronger check, open two sessions, close one and publish an update. Only the open session should receive it. Then close the second and check the baseline again. Memory may take longer to drop because collection and memory reuse happen on their own schedule.

See [Node's EventEmitter listener APIs](https://nodejs.org/api/events.html) and [how to compare heap snapshots](https://nodejs.org/en/learn/diagnostics/memory/using-heap-snapshot).
