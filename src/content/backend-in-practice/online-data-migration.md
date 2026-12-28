{
  "slug": "online-data-migration",
  "title": "Migrate 100 million records while writes continue",
  "description": "Migration interview · Explain how to keep a database copy current, prove it is correct and recover after cutover.",
  "category": "Backend & Data",
  "tags": [
    "Data migration",
    "CDC",
    "PostgreSQL",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 6,
    "section": "Node.js, TypeScript and data pipelines"
  }
}
---

## Your 90-second answer

> Move 100 million workshop registrations to a new database while people keep signing up. We can pause writes briefly at the end. How would you prevent lost updates and decide when to switch?

Draw a timeline with one update during the copy. Tell the interviewer which database accepts writes at each point and when you would stop the migration.

[I'd first agree on the maximum write pause and how we'd recover changes if we had to switch back. I'd pair a consistent snapshot with a change stream position and keep the source as the only application writer. While I copy the snapshot in batches, I'd retain later changes. Then I'd replay them in order and commit each source transaction together with its replay position on the target. On restart I can skip positions already applied. Before switching, I'd pause writers, drain transactions and catch up to the final source position. I'd compare IDs, session assignments and cancellations at that point. If checks fail, I'd reopen the source. Otherwise I'd switch traffic and verify a fresh signup.](#check-answer)

[Jump to the interactive diagram](#/article/online-data-migration?section=interactive-diagram)

## Interview follow-ups

### Estimate time to catch up

The copy is complete. We have 900,000 changes waiting. The source adds 3,000 changes per second and replay handles 4,000. Can we switch in ten minutes if the write pause is limited to 30 seconds?

[With steady rates the backlog shrinks by 1,000 per second. It takes 900 seconds, or 15 minutes, to catch up while writes continue. Even after ten minutes we still have 300,000 changes. Pausing writes then would take 75 seconds just to replay them. I'd delay the switch or increase measured replay capacity and reserve time for verification.](#check-answer)

### Rehearse the first minute after cutover

A signup succeeds on the new database. One minute later the application starts returning errors. Can you point traffic straight back to the old database?

[The old copy lacks that signup. Pause writes and account for every change since the switch. Use a tested reverse synchronization path and verify it before switching back, or repair the new system while it remains authoritative.](#check-answer)

## Score your answer out of four

- I paired the snapshot with a stream position so updates during the copy are covered.
- I explained how the target saves progress with each update.
- I gave a measurable reason to delay cutover.
- I explained what happens to new writes if we need to switch back.

**Try again in 30 seconds.** Explain why equal row counts and zero replay lag can still leave an attendee in the wrong session.

## Interactive diagram

Try a replay rate of 4,000 changes per second. Find the earliest minute when a 30-second pause covers replay alone. Leave additional time for validation.

[Explore the diagram](#migration-backlog)

## Worked example

At 09:00 the team starts copying 100 million registrations. At 09:03 an attendee changes from the morning workshop to the evening one. The copy finishes at 11:00. Both databases now contain exactly 100 million rows. The new one still sends the attendee to the wrong room.

A row count can catch a missing registration. It can't tell us whether we copied the latest choice.

## Give the copy a precise starting point

A **snapshot** gives the copy a consistent view of the source at one point. **Change data capture**, or CDC, collects inserts, updates and deletes as the source continues to serve customers. The key is to know exactly where the snapshot ends and the stream begins.

Suppose we copy the snapshot first and only start watching changes at 11:00. Nothing will tell us about the switch at 09:03. Reading the current clock just before the copy is also unreliable. A transaction can start before that time and commit later.

PostgreSQL can [export a snapshot when creating a logical replication slot](https://www.postgresql.org/docs/current/logicaldecoding-explanation.html#LOGICALDECODING-EXPLANATION-EXPORTED-SNAPSHOTS). This gives a consumer a consistent snapshot and a corresponding starting point for changes. Other systems have their own mechanisms for pairing the two.

For this migration we choose a straightforward sequence.

1. Establish the snapshot and stream position together. Retain changes from that point while the copy runs.
2. Copy the snapshot in batches. Checkpoint each completed range of source keys.
3. Replay committed changes in order, preserving transaction boundaries. Keep consuming changes while the source accepts writes.

We finish copying before replay so a late snapshot batch can't overwrite the newer evening choice. The cost is storage for pending changes. Watch retained log volume, available disk and whether replay can catch up with new writes. If the snapshot is lost during a restart, a range checkpoint alone can't recreate it.

## Rehearse a crash during replay

Imagine the source reports these changes in order. The numbers stand for stream positions.

```text
41   Create registration A in Morning
42   Move A to Evening
43   Cancel A
```

The consumer applies 42 and crashes before it acknowledges receipt. The source can send 42 again. Setting the session to Evening twice leaves the same value. Incrementing an evening counter twice would double count one attendee.

For a single ordered consumer, store the last applied position in the target transaction that updates the registration. On restart, skip committed positions and resume with the next one. Acknowledge the stream only after the target commits. This also keeps an older replay of 42 from bringing back a cancelled signup after 43. If the migration triggers external emails, a database transaction alone can't undo or deduplicate those sends.

## Prove the target is ready

Compare both sides at the same logical point. While writes continue, a newer source total and an older target total can differ even when replay works correctly. Rehearse the comparison before the final switch so you know how long it takes.

- Compare the set of registration IDs in each key range. Investigate missing and extra rows separately.
- Compare the session, status and form version for each registration ID. Two people can swap sessions without changing either total. Check for responses that refer to a missing version.
- Compare counts by workshop, session and status. The morning to evening change moves two totals even though the overall count stays fixed.
- Trace a few known edits and cancellations through both systems. Verify what an attendee actually sees.

## Switch the writer once

In this design we accept a brief pause in submissions.

1. Stop new writes to the old database, including background jobs.
2. Let active transactions finish and record the final source position.
3. Wait for the target to apply through that position, then run the final comparisons.

If a check fails, keep the old database authoritative and resume there. Once the checks pass, direct reads and writes to the target and reopen submissions. Verify a new signup, an edit and a cancellation. Keep the old writer disabled so the two copies can't diverge through independent updates.
