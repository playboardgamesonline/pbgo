import { FELT_MAT, type MatLayer, type SurfaceProps } from "@pbgo/table"
import { Color } from "three"

/**
 * The mat of the table: a wine velvet with a light lattice woven into it, a line of red and a line of gold in turn, as the cushion of a court is trimmed. It is drawn by the kit from the colours of the settings (nothing to license, nothing to load): the pile
 * of the velvet is shaded in broad soft patches with a fine nap over them, the lattice is low enough that the cards keep their contrast, and the pool of light of the kit lights the middle.
 */

/** Pixels across one repeat of the mat, and world units it covers: the velvet's shading spans the whole repeat, so that it does not show as a pattern */
const TILE_PIXELS = 2048
const TILE_WORLD = 8.8

/** Diamonds of the lattice across one repeat: a diamond is a little narrower than a card. Every other line is gold */
const DIAMONDS = 12

/** How far the velvet (the edge of the table) and the middle of the pool are taken toward black from the colours of the settings */
const EDGE_DARKER = 0.3
const MIDDLE_DARKER = 0.1

const mixed = (from: string, to: string, share: number) => `#${new Color(from).lerp(new Color(to), share).getHexString()}`

/**
 * The mat, as data for the shared `Table`: the velvet is `surfaceDark` of the settings, the red lines of the lattice the `surface` colour taken toward white, the gold ones the `accent`, and the pool of light the `surface` colour in the middle.
 * Changing the colours in the gamemaster changes the mat with them. In a page with no document (a test), the layers are left out and the mat is its colour alone.
 */
export function matOf({ surface, surfaceDark, accent }: { surface: string; surfaceDark: string; accent: string }, radius: number): SurfaceProps {
  const cloth = mixed(surfaceDark, "#000000", EDGE_DARKER)
  const layers: MatLayer[] = []
  if (typeof document !== "undefined")
    layers.push(
      { kind: "velvet", strength: 0.55 },
      { kind: "felt", strength: 0.35, fibre: 9, density: 1.4 },
      { kind: "lattice", line: mixed(surface, "#ffffff", 0.18), diamonds: DIAMONDS, width: 2, opacity: 0.16 },
      { kind: "lattice", line: accent, diamonds: DIAMONDS / 2, width: 2, opacity: 0.2 },
    )
  return { ...FELT_MAT, color: cloth, layers, resolution: TILE_PIXELS, tile: TILE_WORLD, light: { center: mixed(surface, "#000000", MIDDLE_DARKER), radius } }
}
