import * as React from "react"

/**
 * The loose text of a component's children, each run of strings and numbers in a `<span>` of its own.
 *
 * A browser's page translator (Chrome's, Google Translate, Edge's) swaps the text nodes of a page for `<font>` elements of its own. React still holds the old nodes, and the
 * next time it puts an element beside one of them (`{busy && <Spinner />}{label}`) it calls `insertBefore` with a node that is no longer in the page: a `NotFoundError` that
 * takes the whole page down. A text wrapped in a span is safe: the translator rewrites what is inside the span, and the span stays where React left it.
 *
 * Consecutive strings and numbers make one span (`{count} players` is one run, with its space), keyed by its rank among the runs so that it stays the same node when an
 * element comes or goes beside it. Elements, and `null`, `false` and `undefined`, are left as they are.
 */
export function wrapLooseText(children: React.ReactNode): React.ReactNode {
  const items = React.Children.toArray(children)
  if (!items.some(isText)) return children
  const out: React.ReactNode[] = []
  let run: string[] = []
  let runs = 0
  const flush = () => {
    if (run.length === 0) return
    out.push(<span key={`text-${runs++}`}>{run.join("")}</span>)
    run = []
  }
  for (const item of items) {
    if (isText(item)) run.push(String(item))
    else {
      flush()
      out.push(item)
    }
  }
  flush()
  return out
}

function isText(node: React.ReactNode): node is string | number {
  return typeof node === "string" || typeof node === "number"
}
