{
  "slug": "typescript-job-states",
  "title": "Model email delivery with a discriminated union",
  "description": "Replace contradictory status flags with a type that tells the support dashboard exactly when a receipt exists.",
  "category": "Backend & Data",
  "tags": [
    "TypeScript",
    "Discriminated unions",
    "never",
    "State machines",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 11,
    "section": "Senior TypeScript"
  }
}
---

## Your 90-second answer

> A support screen shows both Sent and Failed for a ticket email. The API has two booleans and optional receipt and error fields. How would you change the model so this is harder to get wrong?

The worker can queue, start, succeed or fail. Support can retry failed jobs. Show how the compiler would catch a new state that the dashboard forgot to render.

[I'd give each job one status and define a discriminated union. Only a sent job has a receipt, and only a failed job has a failure reason. The dashboard switches on status and uses a never check for exhaustiveness. A new variant then breaks the build at unhandled switches. I'd also guard transitions at the database. The type describes valid snapshots, but two workers can still race to update the same row.](#check-answer)

[Jump to the interactive diagram](#/article/typescript-job-states?section=interactive-diagram)

## Interview follow-ups

### Reject a late result

Attempt one times out. Attempt two succeeds. A failure callback from attempt one arrives late. What keeps it from overwriting success?

[I'd attach an attempt ID to every run and update only the row whose current attempt matches and whose status is still running. A stale result updates zero rows. I'd record it for investigation without overwriting the newer outcome.](#check-answer)

### Deploy a new status

A newer server sends a deferred status to an older dashboard. Will the never check handle it?

[The compiler can check the variants known at build time. I'd validate the wire format at runtime and route unfamiliar values to an explicit unsupported state. The dashboard can show a neutral message and disable actions until it understands that state.](#check-answer)

## Score your answer out of four

- I made contradictory status flags impossible in the typed model.
- I tied the receipt and reason to their respective variants.
- I showed how never exposes a missing case.
- I protected the stored state against a late callback.

**Try again in 30 seconds.** Explain the difference between a valid state and a valid transition.

## Interactive diagram

Select Start, Fail and Retry. Start the queued job again, then select Succeed. Notice when the receipt becomes available. Reset begins a separate exercise.

[Explore the diagram](#job-states)

## Worked example

Support wants to copy a receipt when an email has been accepted for delivery. A missing receipt in a sent job should be visible during development. Giving every job a nullable receipt would force every caller to reconstruct that rule.

```ts
type Job =
  | { status: 'queued' }
  | { status: 'running' }
  | { status: 'sent'; receipt: string }
  | { status: 'failed'; reason: string }

function describe(job: Job): string {
  switch (job.status) {
    case 'queued': return 'Waiting for a worker'
    case 'running': return 'Sending'
    case 'sent': return 'Receipt ' + job.receipt
    case 'failed': return 'Failed because ' + job.reason
  }
  const unhandled: never = job
  return unhandled
}
```

Add a variant with `status: 'deferred'` and a retry time. The line assigning `job` to `never` now fails. TypeScript has narrowed the remaining possibilities to the deferred job, so the dashboard needs a decision about how to display it.

The retry button in the diagram puts a failed job back into the queue. In a real service, keep the previous attempt's history separately so support can see why it failed. A fresh queued job should have no current error or receipt.

A provider timeout can also leave delivery uncertain. The diagram models a definite failure. For an ambiguous timeout, introduce a reconciliation state and check the provider's record before retrying the email.

See [TypeScript narrowing and exhaustiveness checking](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking).
