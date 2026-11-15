{
  "slug": "inorder-traversal",
  "title": "Inorder Traversal",
  "description": "Visit the left subtree, current node, then right subtree.",
  "category": "Backend & Data",
  "tags": ["Data structures", "Algorithms"],
  "date": "2026-11-01",
  "chapter": {
    "parent": "trees",
    "order": 7,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

An "inorder" traversal is the most intuitive way to visit all the nodes in a tree. It's called "inorder" because the current node is visited between its children. In a binary search tree, it results in an ordered list of the values. The following tree:

![inorder traversal tree](/images/data-structures-and-algorithms/FUhHnqu-595x445.png)

Would be visited in this order:

```json
[2, 3, 5, 7, 8, 9, 10, 12]
```

### Inorder Traversal

[Watch a recursive traversal visit each node and build the output list.](#inorder-traversal-walkthrough)

See [Comparing Tree Traversals](#/article/comparing-tree-traversals) for visit orders, example outputs, use cases, and complexity.
