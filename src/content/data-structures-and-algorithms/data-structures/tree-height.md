{
  "slug": "tree-height",
  "title": "Tree Height",
  "description": "Calculate a tree's height by recursively finding the longer path through its children.",
  "category": "Backend & Data",
  "tags": [
    "Data structures",
    "Algorithms",
    "Python"
  ],
  "date": "2026-11-15",
  "chapter": {
    "parent": "trees",
    "order": 10,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

## Count the longest path

The **height** of a tree measures its longest path from the root to a leaf. This implementation counts **nodes** along that path:

- An empty tree has height `0`.
- A leaf has height `1`.
- Any other node has height `1 + max(left_height, right_height)`.

Some definitions count edges instead. Under that convention, a leaf has height `0`, and a nonempty tree's height is one less than the result returned here. Use one convention consistently when comparing heights.

Height looks down toward descendants. **Depth** counts edges from the root to a particular node, so the root has depth `0`.

## Implement the recursive method

Add this method inside the `BSTNode` class from [Search for a Value](#/article/search-for-a-value). That class uses `None` for missing children and allows an empty root with `BSTNode()`.

```python
    def height(self) -> int:
        left_height = 0
        right_height = 0

        if self.val is None:
            return 0

        if self.left is not None:
            left_height = self.left.height()

        if self.right is not None:
            right_height = self.right.height()

        return max(left_height, right_height) + 1
```

Each call calculates both child heights, chooses the larger one, and adds `1` for the current node. A missing child keeps its initial height of `0`. The empty-root check uses `is None`, so a node storing `0` still counts as a node.

This follows the same pattern as [postorder traversal](#/article/postorder-traversal): finish the children before calculating the current node's result. Height depends on the tree's shape, so the method also works on binary trees without BST ordering.

## Walk through an example

After adding the method, run this below the class definition:

```python
root = BSTNode(8)
for val in [3, 10, 1, 6, 14]:
    root.insert(val)

print(root.height())        # 3
print(root.left.height())   # 2
print(root.right.height())  # 2

print(BSTNode().height())   # 0
print(BSTNode(0).height())  # 1
```

The resulting tree is:

```text
        8
       / \
      3   10
     / \    \
    1   6    14
```

The leaves `1`, `6`, and `14` each return `1`. Node `3` returns `max(1, 1) + 1 = 2`. Node `10` has no left child, so it returns `max(0, 1) + 1 = 2`. Finally, root `8` returns `max(2, 2) + 1 = 3`.

Use `max`, rather than adding the child heights, because height measures one longest path. This tree contains six nodes, but its height is three.

## Calculation cost

Unlike BST search, which follows one path, calculating height visits **every node**. For `n` nodes, it takes `O(n)` time, even when the tree is balanced.

Recursive calls use `O(h)` stack space, where `h` is the tree's height. That is `O(log n)` for a balanced tree and `O(n)` for a skewed tree. A sufficiently deep tree can exceed Python's recursion limit.
