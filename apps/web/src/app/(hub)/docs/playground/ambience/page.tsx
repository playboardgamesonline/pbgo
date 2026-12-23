import type { Metadata } from "next"
import { AmbienceLab } from "./ambience-lab"

const DESCRIPTION = "The light and the air of every game's table: a window, leaves, a lantern, a fire, water and snow, on the games' real boards, with every setting of the kit."

export const metadata: Metadata = { title: "Ambience lab", description: DESCRIPTION, alternates: { canonical: "/docs/playground/ambience" } }

/**
 * The ambience lab, beside the transitions lab: a game's real board fills the window and the controls are at its side. The board is the made-up table of the game (`/<slug>/preview/play`), which on production only the signed-in gamemaster sees, under
 * the address its session is sent to. `noindex` and out of the analytics like every page of the docs (`docs/layout.tsx`)
 */
export default function AmbienceLabPage() {
  return <AmbienceLab boards={process.env.VERCEL_ENV === "production" ? "/gamemaster" : ""} />
}
