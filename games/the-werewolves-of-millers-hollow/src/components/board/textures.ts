"use client"

import type { RoleKey } from "@the-werewolves-of-millers-hollow/engine"
import { type CardSize, type MatLayer, paintFace } from "@pbgo/table"
import type { Texture } from "three"

/** Width and height of a character card in world units */
export const CARD_SIZE: CardSize = { width: 1.4, height: 1.4 }

/**
 * Stand-in faces until the official art is in the game's Sanity project (the round character cards of the 2020 edition): the brand's colours
 * (red #aa2324 for the Werewolves, parchment #e6c27c for the village, `brand.md`) and the role's name in the board's words. Replaced by the
 * pictures of the Studio at the step `game-assets`.
 */
const SIDE_STYLE = { werewolf: { bg: "#aa2324", ink: "#f4e6c8" }, village: { bg: "#e6c27c", ink: "#3b2410" } }
const FONT = 'Impact, "Arial Narrow", system-ui, sans-serif'

export function faceTexture(role: RoleKey, name: string): Texture {
  const { bg, ink } = role === "werewolf" ? SIDE_STYLE.werewolf : SIDE_STYLE.village
  return paintFace(`role:${role}:${name}`, CARD_SIZE, (ctx, w, h) => {
    ctx.fillStyle = "#14100c"
    ctx.fillRect(0, 0, w, h)
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 16, 0, Math.PI * 2)
    ctx.fillStyle = bg
    ctx.fill()
    ctx.fillStyle = ink
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `400 ${name.length > 10 ? 64 : 84}px ${FONT}`
    ctx.fillText(name.toUpperCase(), w / 2, h / 2)
  })
}

export function backTexture(): Texture {
  return paintFace("back", CARD_SIZE, (ctx, w, h) => {
    ctx.fillStyle = "#14100c"
    ctx.fillRect(0, 0, w, h)
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 16, 0, Math.PI * 2)
    ctx.fillStyle = "#2a1c14"
    ctx.fill()
    ctx.strokeStyle = "#b11116"
    ctx.lineWidth = 10
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(w / 2 + 40, h / 2 - 30, 90, 0, Math.PI * 2)
    ctx.fillStyle = "#e6c27c"
    ctx.globalAlpha = 0.6
    ctx.fill()
  })
}

/** The mat: a night-dark wood, with a pool of moonlight on the middle */
export const MAT_COLOR = "#0d0b0a"
export const MAT_LIGHT = { color: "#2a2630", radius: 22 }
export const MAT_LAYERS: MatLayer[] = [{ kind: "lattice", line: "#16130f", diamonds: 3, width: 2.5 }]
export const MAT_RESOLUTION = 256
