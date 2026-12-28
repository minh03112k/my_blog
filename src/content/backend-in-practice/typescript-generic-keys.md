{
  "slug": "typescript-generic-keys",
  "title": "Keep a generic TypeScript field reader precise",
  "description": "A reporting helper returns a union for every column. Preserve the relationship between the selected key and the value a caller receives.",
  "category": "Backend & Data",
  "tags": [
    "TypeScript",
    "Generics",
    "keyof",
    "Indexed access",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 12,
    "section": "Senior TypeScript"
  }
}
---

## Your 90-second answer

> Our check-in report has a name, a visit count and a checked-in flag. A helper accepts any valid column, but reading visits returns string, number or boolean. How would you let the caller use numeric methods safely?

Compare a literal key with a column selected at runtime. Explain why giving the function a generic return type chosen independently by the caller is risky.

[I'd make the key a type parameter K constrained to keyof Attendee. The return type is Attendee indexed by K. With the literal visits, TypeScript infers number. A variable that might represent any of the keys still produces a union, so the caller must narrow it. I wouldn't let callers pick an unrelated result type because that would let them claim the name column is numeric.](#check-answer)

[Jump to the interactive diagram](#/article/typescript-generic-keys?section=interactive-diagram)

## Interview follow-ups

### Take a column from a URL

A query string can contain any text. Can you cast it to keyof Attendee before calling the helper?

[I'd check the value against the allowed report columns before reading a field. A cast would leave a misspelled or disallowed key unchanged. The public list may also be smaller than the full set of fields on an attendee record.](#check-answer)

### Add an optional column

We add an optional company name. What should the return type be when the caller selects company?

[With strict null checks, reading the optional property yields string or undefined. I'd make the report choose a fallback when the value is missing. A non-null assertion would hide the case without supplying a value.](#check-answer)

## Score your answer out of four

- I constrained the input key to the record's keys.
- I derived the return type from the selected key.
- I explained why a union of keys can still yield a union of values.
- I distinguished public column validation from compile-time checking.

**Try again in 30 seconds.** Explain why replacing the generic key with keyof Attendee widens the return type.

## Interactive diagram

Choose a field, then change the signature. The example shows how the declared type changes while the runtime value stays the same. It illustrates these specific signatures without running a compiler in the browser.

[Explore the diagram](#field-types)

## Worked example

A report renderer formats a visit count to zero decimal places. Here are two signatures over the same data. Both functions execute the same property read.

```ts
type Attendee = {
  name: string
  visits: number
  checkedIn: boolean
}

function readWide(row: Attendee, key: keyof Attendee) {
  return row[key]
}

function read<K extends keyof Attendee>(
  row: Attendee,
  key: K,
): Attendee[K] {
  return row[key]
}

const row = { name: 'Ada', visits: 4, checkedIn: false }
const count = read(row, 'visits')
const label = count.toFixed(0)
```

The first function accepts `'visits'` but its return type covers every column. The second function captures the key chosen for that call. Substitute `'visits'` for `K` and the indexed access becomes `Attendee['visits']`, which is `number`.

Try changing the call to `readWide(row, 'visits')`. The following line fails type checking. A string or boolean has no `toFixed` method. Changing the generic call to `read(row, 'name')` fails on that line too, this time because the compiler knows it got a string.

This precision matters in a reusable report builder. If the only caller always reads visits, `row.visits` already gives the right type. The extra abstraction earns its place when different callers select different columns.

See [generic constraints](https://www.typescriptlang.org/docs/handbook/2/generics.html#using-type-parameters-in-generic-constraints) and [indexed access types](https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html).
