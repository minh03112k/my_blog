{
  "slug": "typescript-runtime-validation",
  "title": "Validate a booking webhook in TypeScript",
  "description": "A partner sends a string where your service expects a number. Decide what to accept, what to reject and where types start helping.",
  "category": "Backend & Data",
  "tags": [
    "TypeScript",
    "unknown",
    "Zod",
    "Webhooks",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 10,
    "section": "Senior TypeScript"
  }
}
---

## Your 90-second answer

> A partner sends a booking webhook with a booking ID and a seat count. Our TypeScript handler calls it a Booking, but adding 1 to the seat count produces the string 21. How did that get through?

The contract requires a nonempty ID and a positive integer. Explain what you would do with the string `"2"`, the number `0` and a missing ID.

[The incoming value was probably the string 2. Adding a number to it concatenates text. A type assertion can convince the compiler without changing that value. I'd take the decoded payload as unknown, validate it at the boundary and pass only the parsed output to the booking handler. Under this contract I'd reject the string, zero and a missing ID. I'd record which field failed and work with the partner before accepting another format.](#check-answer)

[Jump to the interactive diagram](#/article/typescript-runtime-validation?section=interactive-diagram)

## Interview follow-ups

### Support an older partner

One partner documents seat counts as decimal strings. Would you enable automatic number conversion for everyone?

[I'd isolate that partner's format in its own adapter. I'd validate the string as decimal digits before conversion, then check range and positivity. That keeps empty strings, whitespace and unexpected text from acquiring unintended meanings.](#check-answer)

### Handle a duplicate delivery

The same valid event arrives twice. Does passing validation make the second write safe?

[Validation tells me the event has an acceptable shape. I'd also need a stable event ID and a durable uniqueness check scoped to the sender. I'd store the processing result and the booking change atomically so a redelivery can't reserve more seats.](#check-answer)

## Score your answer out of four

- I explained why the result became text.
- I used unknown at the input and parsed data inside the application.
- I defined a policy for coercion and invalid records.
- I separated payload validity from duplicate processing.

**Try again in 30 seconds.** Explain what an assertion changes at compile time and what the process actually receives at runtime.

## Interactive diagram

Choose a delivery. The diagram runs the Zod schema below in your browser. Predict the branch before switching between the string and the number.

[Explore the diagram](#payload-validation)

## Worked example

The queue consumer receives decoded JSON from an authenticated partner. Its job is to decide whether the message represents a booking. We want the schema and the TypeScript type to stay aligned as the contract evolves.

```ts
import { z } from 'zod'

const booking = z.strictObject({
  id: z.string().min(1),
  seats: z.number().int().positive(),
})

type Booking = z.infer<typeof booking>

function decode(input: unknown) {
  const parsed = booking.safeParse(input)
  if (!parsed.success) {
    return { kind: 'invalid', issues: parsed.error.issues } as const
  }
  return { kind: 'accepted', value: parsed.data } as const
}
```

Use `decode({ id: 'B7', seats: 2 })` and the accepted branch has a numeric `seats` field. Change the number to a string and the invalid branch contains an issue for that field. The caller narrows on `kind` before accessing the booking.

This example rejects extra keys. If the provider independently adds optional metadata, strict rejection can break otherwise valid deliveries. Agree on an extension policy, then test an unexpected field alongside malformed values. Syntax errors during JSON decoding also need handling before this function runs.

Even a well-formed request for two seats may exceed remaining capacity. Check that condition when writing the reservation, where concurrent requests can be coordinated.

See [Zod parsing and inferred types](https://zod.dev/basics).
