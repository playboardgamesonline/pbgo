import type { Metadata } from "next"
import { UsagePage } from "@pbgo/core/pages/admin/platform-usage"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Usage & limits" }

/** `/gamemaster/usage`: what the platform uses of the free plans of its services. A static segment, so it answers before `/gamemaster/[game]`. */
export default function GamemasterUsage() {
  return <UsagePage games={GAMES} />
}
