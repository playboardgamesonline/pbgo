"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef, useState } from "react"
import type { Texture } from "three"
import { cardGeometry, type CardSize } from "../card/geometry"
import { roundWait, usePilePlace, useTableMoments } from "./moments"
import { dealWait, openingElapsed, useOpening, useOpeningPile } from "./opening-clock"
import { dropPlanTo, LAYER, type PileAt, pileSlot, towerTop } from "./pack"
import { PackShuffle } from "./pack-shuffle"
import { dealShare, dealtCount } from "./round-pile"

const noRaycast = () => null

/** Cards that lie in a pile, face down, in a game that has no draw pile: the deal takes them one after the other until none is left */
export function DealtPile({ name, backs, size, at, onGone }: { name: string; backs: readonly Texture[]; size: CardSize; at: PileAt; onGone: () => void }) {
  const moments = useTableMoments()
  const opening = useOpening()
  const count = backs.length
  const [left, setLeft] = useState(count)
  const deal = useRef<{ start: number; seconds: number } | null>(null)
  usePilePlace({ key: name, at, count: left, shown: left, limit: count, y: pileSlot(at, 0).position.y, step: LAYER })
  useFrame(() => {
    if (roundWait(moments) > 0 || dealWait(opening) > 0) return
    const now = dealtCount(count, 0, dealShare(deal))
    if (now <= 0) onGone()
    else if (now !== left) setLeft(now)
  })
  const geometry = useMemo(() => cardGeometry(size.width, size.height, size.radius), [size])
  return backs.slice(0, left).map((back, i) => {
    const { position, quaternion, scale } = pileSlot(at, i)
    return (
      <group key={i} position={position} quaternion={quaternion} scale={scale}>
        <mesh geometry={geometry} raycast={noRaycast} rotation-y={Math.PI}>
          <meshBasicMaterial map={back} toneMapped={false} />
        </mesh>
      </group>
    )
  })
}

export type OpeningPackProps = {
  /** How many cards the first deal gives */
  count: number
  /** Where the pack lies: where the cards of the deal come in from */
  at: PileAt
  size: CardSize
  back: Texture
}

/**
 * The cards of the first deal, in a game that has no draw pile: at the opening they fall one by one onto the middle of the table, as a draw pile does (`Pile`), and the deal takes them from there until none is left. Drawn from behind the
 * start screen on, so that the deal waits for it; nothing on a table that has no opening to play
 */
export function OpeningPack({ count, at, size, back }: OpeningPackProps) {
  const opening = useOpening()
  // only the pack that is there before the screen goes falls: one drawn later is another deal's
  const [stage, setStage] = useState<"falls" | "lies" | "gone">(() => (opening && opening.start === null ? "falls" : "gone"))
  useOpeningPile(count)
  const started = opening?.start ?? null
  const fall = useMemo(() => {
    if (started === null || !opening?.times) return null
    const places = Array.from({ length: count }, (_, i) => pileSlot(at, i))
    // the last card lands as the deal is ready to begin, so that the fall is seen with the camera near, and the opening is no longer for it
    const lasts = dropPlanTo(places).length
    const plan = dropPlanTo(places, undefined, 3, Math.max(0, Math.max(opening.times.pile, opening.times.ready - lasts) - (openingElapsed(opening) ?? 0)))
    return { plan, cards: places.map((place, i) => ({ key: `fall-${i}`, front: back, back, from: towerTop(place) })) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- planned once, when the start screen goes: planned again, the cards would fall a second time
  }, [started])
  const backs = useMemo(() => Array.from({ length: count }, () => back), [count, back])
  if (stage === "gone" || !fall) return null
  if (stage === "falls") return <PackShuffle cards={fall.cards} size={size} plan={fall.plan} onDone={() => setStage("lies")} />
  return <DealtPile name="opening-pack" backs={backs} size={size} at={at} onGone={() => setStage("gone")} />
}
