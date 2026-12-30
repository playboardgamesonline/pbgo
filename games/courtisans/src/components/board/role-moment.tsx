"use client"

import { Burst, type FlatPicture, flatPicture, PicturePop, type Pose } from "@pbgo/table"
import { useEffect, useState } from "react"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import { DL } from "./layout"

/** How wide the pictogram of a role is drawn, in pixels: an SVG is as sharp as its canvas */
const ACROSS = 256

/** Just over the cards: a domain that is unfolded is the highest of them */
const OVER_CARDS = 0.5

/** The pictogram of a role, from the game's Sanity project. Null while it loads and when the project has none: the table then plays the burst alone */
export function usePictogram(url: string | null): FlatPicture | null {
  const [picture, setPicture] = useState<{ url: string; picture: FlatPicture | null } | null>(null)
  useEffect(() => {
    if (!url) return
    let active = true
    void flatPicture(url, ACROSS).then((loaded) => active && setPicture({ url, picture: loaded }))
    return () => {
      active = false
    }
  }, [url])
  return picture && picture.url === url ? picture.picture : null
}

/** The roles whose card is told on the table as it lands */
export type ToldRole = "guard" | "assassin"

/** The red of a blow, the one a loss has at every table (`Burst`) */
export const BLOW = "#e0353f"

/**
 * A Guard or an Assassin has landed on the table, at the Queen's or in a domain: a ring of light bursts from the card and the pictogram of the role pops over it (the kit's `Burst` and `PicturePop`), once `landed`. A Guard's is the gold of the game, an Assassin's
 * the red of a blow
 */
export function RoleMoment({ role, landed, pose, picture }: { role: ToldRole; landed: boolean; pose: Pose; picture: FlatPicture | null }) {
  const { theme } = useSiteSettings()
  const at = { x: pose.position.x, z: pose.position.z }
  const play = landed ? 1 : 0
  const color = role === "guard" ? theme.accent : BLOW
  return (
    <>
      <group position-y={OVER_CARDS - 0.05}>
        <Burst play={play} at={at} size={DL * 1.3} color={color} />
      </group>
      {picture && <PicturePop play={play} picture={picture} at={at} y={OVER_CARDS} width={DL * 1.35} ground={theme.surfaceDark} rim={color} />}
    </>
  )
}

/** The card an Assassin eliminates is struck: a red ring alone, as for every loss, `delay` seconds from now */
export function Struck({ pose, delay }: { pose: Pose; delay: number }) {
  return (
    <group position-y={OVER_CARDS - 0.05}>
      <Burst play={1} at={{ x: pose.position.x, z: pose.position.z }} size={DL} color={BLOW} rays={0} delay={delay} />
    </group>
  )
}
