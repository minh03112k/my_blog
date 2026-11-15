{
  "slug": "comparing-tree-traversals",
  "title": "Comparing Tree Traversals",
  "description": "Compare preorder, inorder, and postorder with the same tree, example outputs, and use cases.",
  "category": "Backend & Data",
  "tags": [
    "Data structures",
    "Algorithms"
  ],
  "date": "2026-11-15",
  "chapter": {
    "parent": "trees",
    "order": 8,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

## Comparing the three traversals

All three are **depth-first traversals**: they finish a subtree before moving to the next one. They always explore the left subtree before the right subtree. The difference is **when they visit the current node**. Here, “visit” means appending its value to the output list.

Compare all three traversals on this binary search tree:

![Binary search tree with root 5 and values 2, 3, 5, 7, 8, 9, 10, and 12.](/images/data-structures-and-algorithms/FUhHnqu-595x445.png)

| Traversal | Order at every node | Output | Useful for |
| --- | --- | --- | --- |
| [Preorder](#/article/preorder-traversal) | **Current** → Left → Right | `[5, 3, 2, 8, 7, 10, 9, 12]` | Processing parents before their descendants, such as copying a tree. |
| [Inorder](#/article/inorder-traversal) | Left → **Current** → Right | `[2, 3, 5, 7, 8, 9, 10, 12]` | Reading BST values in sorted order. |
| [Postorder](#/article/postorder-traversal) | Left → Right → **Current** | `[2, 3, 7, 9, 12, 10, 8, 5]` | Processing children before their parent, such as calculating subtree heights. |

**Remember the name by the position of the current node:** pre = before its subtrees, in = between its subtrees, post = after its subtrees. Apply that rule recursively at every node, not just the root.

### What happens at the root?

For root `5`, the left subtree contains `3` and `2`; the right subtree is rooted at `8`.

- **Preorder:** append `5`, traverse the left subtree, then traverse the right subtree.
- **Inorder:** traverse the left subtree, append `5`, then traverse the right subtree.
- **Postorder:** traverse the left subtree, traverse the right subtree, then append `5`.

A recursive call returns to the line immediately after that call. For example, inorder finishes the entire left subtree of `5` before returning to append `5`. It then starts the right subtree.

### Cost and ordering

Each traversal visits all `n` nodes once, taking **O(n) time**. Recursive implementations use **O(h) call-stack space**, where `h` is the tree's height: `O(log n)` for a balanced tree and `O(n)` for a skewed tree. Storing the output list takes an additional **O(n) space**.

Inorder produces sorted output because this tree is a **BST**. An arbitrary binary tree does not guarantee sorted inorder output.
