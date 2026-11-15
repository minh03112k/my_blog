{
  "slug": "preorder-traversal",
  "title": "Preorder Traversal",
  "description": "Visit the current node before its children.",
  "category": "Backend & Data",
  "tags": ["Data structures", "Algorithms"],
  "date": "2026-11-01",
  "chapter": {
    "parent": "trees",
    "order": 5,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

A "preorder" traversal is a way to visit all the nodes in a tree. It's called "preorder" because the current node is visited before its children. This tree:

![preorder traversal tree](/images/data-structures-and-algorithms/FUhHnqu-595x445.png)

Would be traversed in this order:

```json
[5, 3, 2, 8, 7, 10, 9, 12]
```

### Preorder Traversal

[Watch a recursive traversal visit each node and build the output list.](#preorder-traversal-walkthrough)

Sometimes it's useful (albeit a bit slow) to iterate over *all* the nodes in the tree. In the case of LockedIn, we've been asked to build a way to create a backup of our database indexes - this traversal will allow us to save all the data in the tree to a file.

## Compare traversal orders

See [Comparing the three traversals](#/article/comparing-tree-traversals) for their visit orders, outputs on this tree, use cases, and complexity.
