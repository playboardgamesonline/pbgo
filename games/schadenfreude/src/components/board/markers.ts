import { fitOutline, makeFlatPiece, type OutlinePoint, type PieceModel } from "@pbgo/table"
import shapes from "./markers.json"

/** The five score markers of the box, in the order of the players' colours (`playerColors` of `lib/skin.ts`): yellow, green, blue, pink, orange */
export const MARKERS = ["archer", "witch", "knight", "queen", "viking"] as const
export type MarkerName = (typeof MARKERS)[number]

/** How thick a marker is, a share of its width: the wooden blocks of the box are chunky */
const THICKNESS = 0.46

/** The outline of the marker cut in the block (traced on the publisher's picture of the five), stood up on its foot, its drawn face toward the viewer */
function standing(name: MarkerName): PieceModel {
  const outline = fitOutline(shapes[name].outline as unknown as OutlinePoint[])
  const foot = Math.min(...outline.map(([, y]) => y))
  const flat = makeFlatPiece({ name, outline, height: THICKNESS })
  return {
    ...flat,
    height: 1,
    geometry: (size) => {
      const block = flat.geometry(size)
      block.translate(0, (-THICKNESS * size) / 2, 0)
      block.rotateX(Math.PI / 2)
      block.translate(0, -foot * size, 0)
      return block
    },
  }
}

const made = new Map<MarkerName, PieceModel>()

/** The block of a marker, made once */
export function markerModel(name: MarkerName): PieceModel {
  let model = made.get(name)
  if (!model) made.set(name, (model = standing(name)))
  return model
}

/** The colour of the block, the one of its face */
export const markerColor = (name: MarkerName): string => shapes[name].color
