import { type PlayerView, WIRE_KEYS, type WireKey } from "@timebomb/engine"
import type { AidInfo } from "@pbgo/core/lib/aid-info"

/**
 * What the aids tell a player of Time Bomb (docs/engine/02-components/37-aids.md), all of it what the rules let them know: how many wires of each kind they have not seen yet (`cards-left`), the wires the table uses less the ones cut
 * face up and the ones still face down in front of them, which they looked at when they were dealt.
 */
export function aidInfoOf(view: PlayerView, names: Record<WireKey, string>): AidInfo {
  const cut = new Map<WireKey, number>()
  for (const wire of view.cuts) cut.set(wire.wire.type, (cut.get(wire.wire.type) ?? 0) + 1)
  const left = WIRE_KEYS.flatMap((kind) => {
    const count = view.inPlay[kind] - (cut.get(kind) ?? 0) - (view.me?.left[kind] ?? 0)
    return count > 0 ? [{ label: names[kind], count, of: view.inPlay[kind] }] : []
  })
  return { left }
}
