import { type SurfaceProps, TABLE_FABRICS } from "@pbgo/table"
import { Color } from "three"

/**
 * The mat of the table: a plain wine velvet, as the cushion of a court, with nothing woven into it (the owner, 2026-12-23: a velvet, no pattern). It is drawn by the kit from the colours of the settings (nothing to license, nothing to load): the pile catches
 * the light in broad soft folds, its fine nap is the relief of the kit's velvet, and the pool of light of the kit lights the middle.
 */

/** Pixels across one repeat of the mat, and world units it covers: the velvet's shading spans the whole repeat, wide enough that it does not show as a pattern */
const TILE_PIXELS = 1024
const TILE_WORLD = 17

/** How far the velvet (the edge of the table) and the middle of the pool are taken toward black from the colours of the settings */
const EDGE_DARKER = 0.12
const MIDDLE_DARKER = 0.28

const mixed = (from: string, to: string, share: number) => `#${new Color(from).lerp(new Color(to), share).getHexString()}`

/**
 * The mat, as data for the shared `Table`: the velvet is `surfaceDark` of the settings, and the pool of light the `surface` colour in the middle. Changing the colours in the gamemaster changes the mat with them. In a page with no document (a test), the
 * layers are left out and the mat is its colour alone.
 */
export function matOf({ surface, surfaceDark }: { surface: string; surfaceDark: string }, radius: number): SurfaceProps {
  return {
    ...TABLE_FABRICS.velvet,
    color: mixed(surfaceDark, "#000000", EDGE_DARKER),
    layers: typeof document === "undefined" ? [] : [{ kind: "velvet", strength: 0.8, patches: 4 }],
    resolution: TILE_PIXELS,
    tile: TILE_WORLD,
    light: { center: mixed(surface, "#000000", MIDDLE_DARKER), radius },
  }
}
