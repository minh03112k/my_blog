{
  "slug": "red-black-trees",
  "title": "Red black trees",
  "description": "BSTs have a problem.",
  "category": "Backend & Data",
  "tags": [
    "Data structures",
    "Algorithms"
  ],
  "date": "2026-11-15",
  "chapter": {
    "parent": "data-structures-and-algorithms",
    "order": 11,
    "section": "Data Structures"
  },
  "kind": "article"
}
---

## Unbalanced Trees

BSTs have a problem. While it's true that on average a `BST` has `O(log(n))` lookups, deletions, and insertions, that fundamental benefit can break down quickly.

If mostly sorted data, or even worse, *completely sorted* data, is inserted into a binary tree, the tree will be much deeper than it is wide. As you know by now, the Big O complexity of the tree's operations depend entirely on the *depth* of the tree.

### Unbalanced Tree

![unbalanced bst](/images/data-structures-and-algorithms/unbalanced-bst.svg)

### Balanced Tree

![balanced bst](/images/data-structures-and-algorithms/balanced-bst.svg)

Notice that both trees are valid BSTs, and both have the same number of nodes. The trouble is, in the unbalanced tree, there are more levels to traverse, bringing the Big O complexity closer to `O(n)` than `O(log(n))`.

## Red-Black Tree

A [red-black](https://en.wikipedia.org/wiki/Red%E2%80%93black_tree) tree is a *kind* of binary search tree that solves the "balancing" problem. It contains a bit of extra logic to ensure that as nodes are inserted and deleted, the tree remains relatively balanced.

### How It Works

Each node in an RB Tree stores an extra bit, called the "color": either red or black. The "color" ensures that the tree remains approximately balanced during insertions and deletions. When the tree is modified, the new tree is rearranged and repainted to restore the coloring properties that constrain how unbalanced the tree can become in the worst case.

[red_black](#red-black-tree-walkthrough)

The "red" and "black" nomenclature is arbitrary - you could call them "red vs blue" trees (shout-out rooster teeth), or not even call it "color" at all. The important part is just that we now have two "types" of nodes and that will affect the algorithm for balancing it.

#### List of Very Simple Rules

- Each node is either red or black.
- The root is black.
- All Nil leaf nodes are black.
- If a node is red, then both its children are black.
- All paths from a single node go through the same number of black nodes to reach any of its descendant Nil (black) nodes.
