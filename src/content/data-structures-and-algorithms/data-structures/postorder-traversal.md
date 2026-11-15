{
  "slug": "postorder-traversal",
  "title": "Postorder Traversal",
  "description": "Visit the current node after its children.",
  "category": "Backend & Data",
  "tags": ["Data structures", "Algorithms"],
  "date": "2026-11-01",
  "chapter": {
    "parent": "trees",
    "order": 6,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

A "postorder" traversal also visits all the nodes in a tree. It's called "postorder" because the current node is visited after its children. The following tree:

![postorder traversal tree](/images/data-structures-and-algorithms/FUhHnqu-595x445.png)

Would be visited in this order:

```json
[2, 3, 7, 9, 12, 10, 8, 5]
```

### Postorder Traversal

[Watch a recursive traversal visit each node and build the output list.](#postorder-traversal-walkthrough)

## Compare traversal orders

See [Comparing the three traversals](#/article/comparing-tree-traversals) for their visit orders, outputs on this tree, use cases, and complexity.
