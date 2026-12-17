import { cn } from "@pbgo/ui/utils"
import type { ReactNode } from "react"
import type { Block } from "../lib/article-body"

/**
 * The body of an article of the platform's news (`lib/article-body.ts`), drawn in the platform's type: what the hub's article page and
 * the gamemaster's preview show alike. Lists are the runs of items that follow one another. A link opens in a new tab when it leaves
 * the site.
 */
export function ArticleBody({ blocks, className }: { blocks: readonly Block[]; className?: string }) {
  const out: ReactNode[] = []
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!
    if (b.listItem) {
      const items: Block[] = []
      while (blocks[i]?.listItem === b.listItem) items.push(blocks[i++]!)
      i--
      const List = b.listItem === "number" ? "ol" : "ul"
      out.push(
        <List key={b._key || i} className={cn("flex flex-col gap-1.5 pl-5", b.listItem === "number" ? "list-decimal" : "list-disc")}>
          {items.map((item, j) => (
            <li key={item._key || j}>
              <Spans block={item} />
            </li>
          ))}
        </List>,
      )
      continue
    }
    if (b.style === "h2")
      out.push(
        <h2 key={b._key || i} className="pt-4 text-2xl whitespace-pre-line text-foreground">
          <Spans block={b} />
        </h2>,
      )
    else if (b.style === "h3")
      out.push(
        <h3 key={b._key || i} className="pt-2 text-lg whitespace-pre-line text-foreground">
          <Spans block={b} />
        </h3>,
      )
    else
      out.push(
        <p key={b._key || i}>
          <Spans block={b} />
        </p>,
      )
  }
  return <div className={cn("flex flex-col gap-4 text-base leading-relaxed text-muted-foreground", className)}>{out}</div>
}

function Spans({ block }: { block: Block }) {
  return (
    <>
      {block.children.map((c, i) => {
        let node: ReactNode = c.text
        if (c.marks.includes("em")) node = <em>{node}</em>
        if (c.marks.includes("strong")) node = <strong className="text-foreground">{node}</strong>
        const link = block.markDefs.find((d) => c.marks.includes(d._key))
        if (link) {
          const outside = /^https?:/.test(link.href) && !link.href.startsWith("https://playboardgamesonline.app")
          node = (
            <a href={link.href} className="text-foreground underline underline-offset-4" {...(outside ? { target: "_blank", rel: "noreferrer" } : {})}>
              {node}
            </a>
          )
        }
        return <span key={c._key || i}>{node}</span>
      })}
    </>
  )
}
