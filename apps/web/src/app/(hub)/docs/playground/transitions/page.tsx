import type { Metadata } from "next"
import { TransitionsLab } from "./transitions-lab"

const DESCRIPTION = "The transitions of the kit on every game's real board: the opening, the end of a round and the end of a game, with every setting."

export const metadata: Metadata = { title: "Transitions lab", description: DESCRIPTION, alternates: { canonical: "/docs/playground/transitions" } }

/** The transitions lab, beside the ambience lab: a game's real board fills the window and the controls are at its side. `noindex` and out of the analytics like every page of the docs (`docs/layout.tsx`) */
export default function TransitionsLabPage() {
  return <TransitionsLab boards={process.env.VERCEL_ENV === "production" ? "/gamemaster" : ""} />
}
