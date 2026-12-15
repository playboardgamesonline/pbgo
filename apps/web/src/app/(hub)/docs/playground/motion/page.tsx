import type { Metadata } from "next"
import { MotionLab } from "./motion-lab"

const DESCRIPTION = "The motion of a card game on one table: hover, pick, throw, deal and read a card, in a game's own motion or in the kit's motion language, with less motion and in slow motion."

export const metadata: Metadata = { title: "Motion lab", description: DESCRIPTION, alternates: { canonical: "/docs/playground/motion" } }

/** The motion lab, beside the playground: the table fills the window and the controls are at its side. `noindex` and out of the analytics like every page of the docs (`docs/layout.tsx`) */
export default function MotionLabPage() {
  return <MotionLab />
}
