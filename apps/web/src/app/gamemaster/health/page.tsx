import type { Metadata } from "next"
import { PlatformHealthPage } from "@pbgo/core/pages/admin/platform"
import { GAMES } from "@pbgo/games/registry"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Health" }

/** `/gamemaster/health`: browser errors, stuck tables, services and the registry. A static segment, so it answers before `/gamemaster/[game]`. */
export default function GamemasterHealth() {
  return <PlatformHealthPage games={GAMES} />
}
