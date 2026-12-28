{
  "slug": "read-replica-lag",
  "title": "Debug a 404 after a successful write",
  "description": "Database interview · Investigate an intermittent failure and choose a read strategy for creators and first-time visitors.",
  "category": "Backend & Data",
  "tags": [
    "PostgreSQL",
    "Replication",
    "Consistency",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 2,
    "section": "System design and databases"
  }
}
---

## Your 90-second answer

> A customer creates a short link. A friend opens it on a different device and gets a 404. A refresh works. How would you investigate, and what would you change?

Name two possible causes. Pick a measurement that could rule one out before proposing a fix.

[I'd trace the create and both reads using the link code and request IDs. First I'd verify that the insert committed before the first click. Then I'd check which database served each read and whether a cache supplied the 404. If the primary has the row while a replica still misses it, I'd check replay progress. For fixed links, I'd retry a replica miss on the primary before returning 404. That also helps someone opening a shared link on another device. I'd measure the extra primary traffic from invalid codes.](#check-answer)

[Jump to the interactive diagram](#/article/read-replica-lag?section=interactive-diagram)

## Interview follow-ups

### Read during replication lag

The primary commits at 0 ms. The standby receives the log at 40 ms and applies it at 120 ms. What should a fresh read at 60 ms return? Would waiting 120 ms before every read solve the problem?

[At 60 ms the standby has received the change but has yet to apply it. A lookup there misses the link. A fixed delay adds latency even when replay is fast and fails whenever lag exceeds that delay. For a read that must see the write, I'd use the primary or verify replay through the write's position before reading that standby.](#check-answer)

### Try another read

A workshop has 50 seats. The organizer sees 49 signups in a dashboard after the 50th person gets a confirmation. Someone else tries to claim the last seat. Which request can tolerate a stale count?

[The dashboard can show a delayed count if the product allows it. Claim the seat with a conditional write on the primary, such as decrementing only when seats remain. Even a fresh count followed by a separate write can race with another signup.](#check-answer)

## Score your answer out of four

- I checked the commit, cache and read destination before blaming replication.
- I distinguished receiving a change from making it visible to a query.
- My solution works for someone who never created the link.
- I explained why the seat claim needs a conditional write.

**Try again in 30 seconds.** Explain why a cancelled link can still redirect even with a fallback on every miss.

## Interactive diagram

Move the first click through time. Predict the result at 60 ms before checking the replica.

[Explore the diagram](#replica-lag)

## Worked example

The organizer creates `/poster`, copies the link and immediately gets a 404. Refreshing works. The database shows a successful insert, and nobody edited the link.

Both requests can be correct about the data they saw. The create request wrote to the primary database. The first click read a copy that hadn't applied the write yet.

## Separate the copy from its job

A **replica** is a database copy that receives changes from another database. Replication is the process of getting those changes there. A **read replica** serves queries against its copy. A team might also keep a standby ready to take over after a failure. Whether that standby accepts reads depends on its configuration.

In this example, the primary commits a new link at time zero. A replica receives the change 40 milliseconds later and finishes applying it at 120 milliseconds. Those times are invented so we can inspect the gap. The slider above lets you test a fresh query at any of these times.

## Receiving a change and seeing it are separate events

PostgreSQL records changes in a write-ahead log, or WAL. With asynchronous streaming replication, the primary can acknowledge a commit while a standby still has work to do. The standby replays the log to update the data its queries can see.

At 60 milliseconds the record has reached the standby. A new query there still sees the old state. At 120 milliseconds a new query sees the link. This delay between commit and visibility is the replication lag that matters to our reader.

A long transaction using a fixed snapshot can keep seeing an earlier state even after replay. The diagram assumes a fresh snapshot for each click.

## Pick a route for each promise

The promise "I can read what I just wrote" is called **read your writes**. A useful first design sends the creator's confirmation request to the primary after the insert commits. Reports that can tolerate a delay can use a replica.

That still leaves a problem for a public short link. The organizer can send the URL to someone on a different device. That visitor has no record of the creator's session. Routing only the creator to the primary won't help.

For our immutable links, we can look up a code on a replica and check the primary on a miss before returning 404. A hit still needs an expiry check. This works because a present code keeps its destination. It also means every invented code can cost a primary lookup. Watch the miss rate and limit repeated misses. Caching an early 404 could make the failure last longer than the lag.

If we later support cancellations, the replica can return a **hit** for a cancelled link. A fallback on misses would never run. Reads that must honor cancellation immediately need an authoritative status check.

## Decide who waits

Sleeping for 120 milliseconds would pass this example. A busy standby could take longer tomorrow. A stronger option is to make the write wait for replay. PostgreSQL's [synchronous replication settings](https://www.postgresql.org/docs/current/warm-standby.html#SYNCHRONOUS-REPLICATION) include `remote_apply`, which waits for the required synchronous standbys to apply the transaction. That adds time to the write and can stall it if too few standbys are available. An unrelated asynchronous replica can still lag.
