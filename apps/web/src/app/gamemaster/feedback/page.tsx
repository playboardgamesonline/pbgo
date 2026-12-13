import type { Metadata } from "next"
import { FeedbackBugsPage } from "@pbgo/core/pages/admin/platform"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Feedback & bugs" }

/** `/gamemaster/feedback`: what players sent and the open bugs, every game together. A static segment, so it answers before `/gamemaster/[game]`. */
export default function GamemasterFeedback() {
  return <FeedbackBugsPage games={GAMES} />
}
