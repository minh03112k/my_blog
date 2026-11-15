{
  "slug": "search-for-a-value",
  "title": "Search for a Value",
  "description": "Check whether a value exists in a binary search tree with a recursive Python search.",
  "category": "Backend & Data",
  "tags": [
    "Data structures",
    "Algorithms",
    "Python"
  ],
  "date": "2026-11-15",
  "chapter": {
    "parent": "trees",
    "order": 9,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

## Check whether a value exists

The `exists()` method returns `True` if a value is present in a [binary search tree](#/article/trees) and `False` otherwise. It uses the same comparisons as [insertion](#/article/insert-nodes): smaller values belong in the left subtree, and larger values belong in the right subtree.

At each node:

1. If the node is empty, return `False`.
2. If its value matches the search value, return `True`.
3. If the search value is smaller, continue in the left subtree.
4. If the search value is larger, continue in the right subtree.

If the required child is missing, return `False`. BST ordering rules out the other subtree, so there is no need to search it.

## Implement the recursive search

This complete example supports an empty root with `BSTNode()`. Use consistently ordered values, such as integers; `None` is reserved for an empty root and cannot be stored as a value.

```python
from typing import Any


class BSTNode:
    def exists(self, val: Any) -> bool:
        if self.val is None:
            return False

        if self.val == val:
            return True

        if val < self.val:
            return self.left is not None and self.left.exists(val)

        if val > self.val:
            return self.right is not None and self.right.exists(val)

        return False

    def __init__(self, val: Any = None) -> None:
        self.left: BSTNode | None = None
        self.right: BSTNode | None = None
        self.val = val

    def insert(self, val: Any) -> None:
        if self.val is None:
            self.val = val
            return

        if self.val == val:
            return

        if val < self.val:
            if self.left is None:
                self.left = BSTNode(val)
            else:
                self.left.insert(val)
            return

        if self.right is None:
            self.right = BSTNode(val)
        else:
            self.right.insert(val)
```

The `and` operator short-circuits: Python calls the child's `exists()` method only when that child is present. Returning the recursive result passes `True` or `False` back through every caller to the root. Searching does not change the tree.

The empty-root checks use `self.val is None`. A truthiness check such as `if not self.val` would also treat `0` as empty and could overwrite it during insertion.

## Try present and missing values

Run this after the class definition:

```python
root = BSTNode(8)
for val in [3, 10, 1, 6, 14]:
    root.insert(val)

print(root.exists(6))   # True
print(root.exists(8))   # True
print(root.exists(7))   # False
print(root.exists(15))  # False

empty = BSTNode()
print(empty.exists(6))  # False

empty.insert(0)
empty.insert(-1)
print(empty.exists(0))   # True
print(empty.exists(-1))  # True
```

The first tree matches the example in the Trees introduction:

```text
        8
       / \
      3   10
     / \    \
    1   6    14
```

Searching for `6` follows `8 → 3 → 6` and returns `True`. Searching for `7` follows the same path, then needs the right child of `6`. That child is missing, so the search returns `False`.

## Search cost

Search follows one path, taking `O(h)` time in the worst case, where `h` is the tree's height. Recursive calls use `O(h)` stack space.

For a balanced BST, the height is `O(log n)`. This implementation does not balance the tree, so a skewed tree can require `O(n)` time and stack space. Finding a match at the root takes `O(1)` time.
