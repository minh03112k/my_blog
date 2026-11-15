{
  "slug": "hashmaps",
  "title": "Hashmaps",
  "description": "A hash map or \"hash table\" is a data structure that maps keys to values:",
  "category": "Backend & Data",
  "tags": [
    "Data structures",
    "Algorithms"
  ],
  "date": "2026-11-15",
  "chapter": {
    "parent": "data-structures-and-algorithms",
    "order": 12,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

A hash map or "hash table" is a data structure that maps keys to values:

```text
"bob" -> "ross"
"pablo" -> "picasso"
"leonardo" -> "davinci"
```

The lookup, insertion, and deletion operations of a hashmap have an average computational cost of O(1). Assuming you know the key, nothing beats a hashmap! A Python dictionary is an example of a hashmap. See, you already know what a hashmap is!

## Under the Hood

While hashmaps are simple to use - you're already proficient with them if you know how to use a Python dictionary - the implementation is a bit trickier.

Hashmaps are built on top of arrays (or in the case of ours, a Python list). They use a hash function to convert a "hashable" key into an index in the array. From a high-level, all that matters to us is that the hash function:

- Takes a key and returns an integer.
- Always returns the same integer for the same key.
- Always returns a valid index in the array (e.g. not negative, and not greater than the array size)

![hash map image link](/images/data-structures-and-algorithms/hashmap.svg)

Ideally the hash function hashes each key to a unique index, but most hash table designs employ an imperfect hash function, which might cause hash collisions where the hash function generates the same index for more than one key. An example of a collision in the above example would be "bob" and "leonardo" both hashing to index 3. Ideally "leonardo" would hash to some other index, like 2.

Such collisions are typically accommodated for, and are not a problem in practice.

### Question 1: Hash maps use `Arrays` under the hood

Underneath the hood, a hash map allocates a fixed-size contiguous block of memory—an **array** (or a list in Python).

When you insert a key-value pair, the hash function converts the key into an integer index, and the value is placed at that specific index in the underlying array. Because arrays allow instant access by index (`array[i]`), this design is what makes hash maps so fast.

---

### Question 2: What is the Big O complexity to iterate over all the keys and values in a hash map? `O(n)`

The question notes this is a trick question because we often associate hash maps with `O(1)` time complexity.

- Looking up, inserting, or deleting a **single** key is on average `O(1)`.
- However, if you want to visit **every** item stored in the map (e.g., `for key, value in my_dict.items():`), you must touch all `n` elements.

Processing `n` items one by one scales linearly with the number of items stored, which gives an overall time complexity of `O(n)`.

---

### Question 3: Hash maps can (in most cases) map `hashable` keys to `any` values

- **Keys must be `hashable`:** The hash function needs to convert the key into a consistent integer index. In Python, an object is hashable if it has a hash value that never changes during its lifetime (which generally means immutable types like strings, integers, floats, or tuples of immutable types). Mutable objects like lists or dictionaries cannot be used as keys because changing their contents would change where they belong in the map.
- **Values can be `any`:** Once the map finds the correct slot or bucket using the key's hash, it simply stores a reference to the value. The hash map doesn't inspect or hash the value, so it can be absolutely anything—strings, integers, lists, objects, or even another nested hash map.

## Hash Function

Let's build a toy hash map in Python. In the real world, you would almost always use the built-in Python dictionary if you need a hash map. However, just using a dictionary doesn't teach us about what's going on under the hood!

```python
class HashMap:
    def key_to_index(self, key: str) -> int:
        total = 0
        # Sum each character's Unicode code point to get a repeatable number.
        for char in key:
            total += ord(char)

        # Modulo gives an index from 0 to size - 1; size must be positive.
        # Different keys can produce the same index (a hash collision).
        index = total % len(self.hashmap)

        return index
    # don't touch below this line

    def __init__(self, size: int) -> None:
        self.hashmap = [None for i in range(size)]

    def __repr__(self) -> str:
        buckets = []
        for v in self.hashmap:
            if v is not None:
                buckets.append(v)
        return str(buckets)
```

```python
hashmap = HashMap(10)
hashmap.key_to_index("cat")
```

| Step | Operation | Result |
| --- | --- | --- |
| 1 | `ord("c")` | 99 |
| 2 | `ord("a")` | 97 |
| 3 | `ord("t")` | 116 |
| 4 | Sum | 312 |
| 5 | `312 % 10` | 2 |
| 6 | Return | `2` |

So `"cat"` maps to index `2`.

![Ten array slots indexed 0 to 9, with index 2 highlighted after hashing "cat". All slots contain None.](/images/data-structures-and-algorithms/hashmap-array-slots.svg)

`key_to_index("cat")` returns `2`; it doesn't store a value, so every slot is still `None`.

## Insert

Now that we have some building blocks for our hashmap, we need a way to start inserting values.

```python
from typing import Any


class HashMap:
    def insert(self, key: str, value: Any) -> None:
        storage_index = self.key_to_index(key)

        pair = (key, value)

        # This replaces any pair already stored at this index.
        self.hashmap[storage_index] = pair

    # don't touch below this line

    def __init__(self, size: int) -> None:
        self.hashmap = [None for i in range(size)]

    def key_to_index(self, key: str) -> int:
        total = 0
        for c in key:
            total += ord(c)
        return total % len(self.hashmap)

    def __repr__(self) -> str:
        final = ""
        for i, v in enumerate(self.hashmap):
            if v is not None:
                final += f" - {i}: {v!s}\n"
            else:
                final += f" - {i}: None\n"
        return final
```

This version stores one pair per slot. If two different keys map to the same index, the later insert overwrites the earlier pair.

### Visualize it

Suppose your hashmap has 5 slots:

![Illustrative five-slot array with ("alice", value) stored at index 3 and None in the other slots.](/images/data-structures-and-algorithms/hashmap-insert-slots.svg)

Illustrative example: the pair is stored at index 3.

With the `key_to_index` function above, `"alice"` hashes to index `0` (`510 % 5 = 0`). Inserting `"alice"` into a `HashMap(5)` would store the pair at index `0`.
