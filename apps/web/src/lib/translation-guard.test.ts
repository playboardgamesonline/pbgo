import { describe, expect, it } from "vitest"
import { TRANSLATION_GUARD_SCRIPT } from "./translation-guard"

// A small model of the DOM: the two calls throw as a browser does when the node is not a child.
class FakeNode {
  parentNode: FakeNode | null = null
  childNodes: FakeNode[] = []
  constructor(readonly name: string) {}
  removeChild(child: FakeNode): FakeNode {
    const index = this.childNodes.indexOf(child)
    if (index === -1) throw new Error("NotFoundError: removeChild")
    this.childNodes.splice(index, 1)
    child.parentNode = null
    return child
  }
  insertBefore(node: FakeNode, before: FakeNode | null): FakeNode {
    node.parentNode?.removeChild(node)
    const index = before ? this.childNodes.indexOf(before) : this.childNodes.length
    if (index === -1) throw new Error("NotFoundError: insertBefore")
    this.childNodes.splice(index, 0, node)
    node.parentNode = this
    return node
  }
  appendChild(node: FakeNode): FakeNode {
    return this.insertBefore(node, null)
  }
}

function guarded(): typeof FakeNode {
  class Node extends FakeNode {}
  new Function("Node", TRANSLATION_GUARD_SCRIPT)(Node)
  return Node
}

const names = (node: FakeNode) => node.childNodes.map((child) => child.name)

/** What a browser's translator does to a text node: it takes it out and puts its own wrapper, holding the translated text, in its place. */
function translate(Node: typeof FakeNode, text: FakeNode): FakeNode {
  const parent = text.parentNode!
  const wrapper = new Node(`font(${text.name})`)
  parent.insertBefore(wrapper, text)
  parent.removeChild(text)
  return wrapper
}

describe("the translation guard", () => {
  it("leaves the calls as they were on a page nobody translated", () => {
    const Node = guarded()
    const parent = new Node("div")
    const a = parent.appendChild(new Node("a"))
    const c = parent.appendChild(new Node("c"))
    parent.insertBefore(new Node("b"), c)
    expect(names(parent)).toEqual(["a", "b", "c"])
    parent.removeChild(a)
    expect(names(parent)).toEqual(["b", "c"])
  })

  it("lets React remove a text node that the translator took out", () => {
    const Node = guarded()
    const parent = new Node("div")
    const text = parent.appendChild(new Node("text"))
    translate(Node, text)
    expect(() => parent.removeChild(text)).not.toThrow()
    expect(names(parent)).toEqual(["font(text)"])
  })

  it("inserts before a translated node by placing the new one before its wrapper", () => {
    const Node = guarded()
    const parent = new Node("div")
    const text = parent.appendChild(new Node("text"))
    const wrapper = new Node("font")
    parent.insertBefore(wrapper, text)
    parent.removeChild(text)
    wrapper.appendChild(text)
    parent.insertBefore(new Node("new"), text)
    expect(names(parent)).toEqual(["new", "font"])
  })

  it("removes a node that a wrapper now holds, from the wrapper", () => {
    const Node = guarded()
    const parent = new Node("div")
    const text = parent.appendChild(new Node("text"))
    const wrapper = new Node("font")
    parent.insertBefore(wrapper, text)
    wrapper.appendChild(text)
    parent.removeChild(text)
    expect(names(wrapper)).toEqual([])
  })

  it("appends when the node to insert before is gone from the page", () => {
    const Node = guarded()
    const parent = new Node("div")
    const text = parent.appendChild(new Node("text"))
    translate(Node, text)
    expect(() => parent.insertBefore(new Node("new"), text)).not.toThrow()
    expect(names(parent)).toEqual(["font(text)", "new"])
  })

  it("installs itself once", () => {
    class Node extends FakeNode {}
    new Function("Node", TRANSLATION_GUARD_SCRIPT)(Node)
    const first = Node.prototype.removeChild
    new Function("Node", TRANSLATION_GUARD_SCRIPT)(Node)
    expect(Node.prototype.removeChild).toBe(first)
  })
})
