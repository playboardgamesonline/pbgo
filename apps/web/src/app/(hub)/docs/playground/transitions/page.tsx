import type { Metadata } from "next"
import { TransitionsLab } from "./transitions-lab"

const DESCRIPTION = "The transitions of every game on one table: the opening, the end of a round, the end of a game and a moment told at the top of the screen, with every setting of the kit."

export const metadata: Metadata = { title: "Transitions lab", description: DESCRIPTION, alternates: { canonical: "/docs/playground/transitions" } }

/** The transitions lab, beside the motion lab: the table fills the window and the controls are at its side. `noindex` and out of the analytics like every page of the docs (`docs/layout.tsx`) */
export default function TransitionsLabPage() {
  return <TransitionsLab />
}
