import { Fragment, type ReactNode } from "react"

/** A sentence of `SOCIAL_TEXTS` with the name drawn where its `{name}` stands (a node: the masked span of a name, or a list of names). */
export function withName(template: string, name: ReactNode): ReactNode {
  const [before, after = ""] = template.split("{name}")
  return (
    <Fragment>
      {before}
      {name}
      {after}
    </Fragment>
  )
}
