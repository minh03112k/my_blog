{
  "slug": "designing-short-links",
  "title": "Design a URL shortener with expiring links",
  "description": "System design interview · Clarify what a link represents, sketch the API and defend your design under concurrent requests.",
  "category": "Backend & Data",
  "tags": [
    "System design",
    "URL shortener",
    "PostgreSQL",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 1,
    "section": "System design and databases"
  }
}
---

## Your 90-second answer

> We need short URLs for a workshop. A printed poster and a reminder email open the same form. Only the email link should expire at noon. Walk me through creation and redirect.

Ask two questions about the product before you draw the API. Then describe what the server does at exactly noon.

[Can anyone create a link? Can the destination change after we print it? Assuming public creation and fixed destinations, I'd give each link a unique code. A POST to /links takes the destination and an optional deadline. I'd insert a generated code under a unique constraint and retry a collision a limited number of times. A GET to the short URL looks up the code and checks its deadline. At noon the email returns 404 and the poster still redirects. I'd prevent browsers from caching the expiring redirect so a click after noon reaches the service.](#check-answer)

[Jump to the interactive diagram](#/article/designing-short-links?section=interactive-diagram)

## Interview follow-ups

### Handle a lost response

The insert succeeds, but the client times out and retries. How do you distinguish a retry from a request for a second link?

[I'd let the client supply a unique request ID for each creation attempt and reuse it on retries. I'd save that ID and the resulting link atomically. A repeated ID with the same input gets the original result. A new ID can create a second code for the same destination. I'd reject conflicting inputs for an existing ID.](#check-answer)

### Try a different requirement

A poster goes to print today. Next week the organizer wants to move only that poster to another form. Which rule changes, and which value must stay fixed?

[Keep the printed code fixed. Allow its destination to change, authorize the editor and invalidate cached redirects for that code. The email has its own row, so it can keep its original destination.](#check-answer)

## Score your answer out of four

- I asked about editing or ownership before choosing a schema.
- I explained why two codes can share a destination and why only one expires.
- I handled a code collision and a retried request as separate cases.
- I traced a click at noon through the cache as well as the database.

**Try again in 30 seconds.** In one sentence, explain why a unique destination column prevents the organizer from creating both links.

## Interactive diagram

Click each time to compare the two redirects. The email code is `/mail` and the printed code is `/poster`.

[Explore the diagram](#link-expiry)

## Worked example

At 11:59, the link on a workshop poster and the link in a reminder email both open the same registration form. At noon, the email promotion ends. The poster needs to keep working.

A design that stores one expiration time per destination has no way to do this. The two links share a destination, but each link has its own lifetime.

## Start with the product rules

Before drawing tables, ask what someone can do with a link. For this exercise, anyone can create or open one. A creator can choose an expiry time. Leaving it blank keeps the link active indefinitely. Once issued, a code always refers to its original destination.

Those rules give us a useful test. Submit the same destination twice, once with a deadline and once without one. We need two distinct codes. A service that looks up the destination and returns the first matching code would silently discard one of the requests.

## Give the link its own identity

An **entity** is something we need to track independently. Here we need to look up a short link by code and decide whether that particular link still works. The destination and deadline are attributes of that link.

A minimal PostgreSQL table captures the distinction.

```sql
CREATE TABLE short_links (
  code text PRIMARY KEY,
  destination text NOT NULL,
  expires_at timestamptz
);
```

The [primary key](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-PRIMARY-KEYS) makes each code unique. Multiple rows can hold the same destination. The application only creates and reads links in this design. The table alone would still allow an update.

Imagine two servers both choose the code `mail`. Even if each checks that the code is free, both checks could finish before either server inserts a row. The database can settle that race in a single statement. In this example the server generates codes, and the three parameters supply the code, destination and optional deadline.

```sql
INSERT INTO short_links (code, destination, expires_at)
VALUES ($1, $2, $3)
ON CONFLICT (code) DO NOTHING
RETURNING code;
```

A returned row confirms the insert. If the statement succeeds with no row, the code was taken. Try another generated code, with a limit on retries. If people can reserve a specific word, tell them when it's taken so they can choose another.

## Check the deadline on every redirect

For a request to `GET /mail`, we can ask the database for a destination that's valid when the lookup starts.

```sql
SELECT destination
FROM short_links
WHERE code = $1
  AND (expires_at IS NULL OR expires_at > statement_timestamp());
```

The strict comparison matters. At the exact deadline the query returns no row. We can return a temporary redirect with a `Location` header for a match and a 404 for either a missing or expired code. A product that wants a distinct "expired" page would need to distinguish those two cases.

Now put a cache in front of the lookup. A redirect cached for five minutes at 11:59 could stay usable until 12:04. For expiring links we can send [Cache-Control: no-store](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2.5) from the start. If the service also caches records internally, it must still check the stored deadline before sending each redirect.

Expiring the link only stops future redirects. Anyone who already has the destination can open it directly. If registration itself must close, the form service needs its own deadline check when accepting submissions.

## When a destination deserves a table

Suppose the organizer needs to disable every link to a cancelled workshop at once. Now the workshop has state that all of its links share. A workshop row with its own ID and status lets the service check that status alongside each link's deadline. An account becomes useful too if only the organizer can cancel.
