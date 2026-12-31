"use client"

import type { PlayerView } from "@schadenfreude/engine"
import { flatPicture, loadEach, Picture, pictureLoader, type TableBox, TrackMarker } from "@pbgo/table"
import { use } from "react"
import type { Pictures } from "../../lib/catalog"
import { markerColor, markerModel, MARKERS } from "./markers"
import { sharing, SPACE_SHARE, spaceOf, trackSpaces } from "./track-spaces"

const load = pictureLoader(async ({ track, faces }: { track: string | null; faces: Pictures["markers"] }) => {
  const [board, markers] = await Promise.all([flatPicture(track, 512), loadEach(MARKERS, (name) => flatPicture(faces[name], 512))])
  return { board, markers }
})

/** The width of a marker, in spaces of the track: it covers the one it stands on, and is smaller when others stand there too */
const MARKER = { alone: 1.1, two: 0.8, more: 0.7, start: 0.85 }

/** The score track of the box, flat on the table on its side (a marker climbs from the left to the right), and the marker of each player standing on the space of their total. `totals` in seat order: a marker walks along the spaces when its total changes */
export function ScoreTrack({ pictures, box, players, totals }: { pictures: Pictures; box: TableBox; players: PlayerView["players"]; totals: readonly number[] }) {
  const { board, markers } = use(load({ track: pictures.track, faces: pictures.markers }))
  const width = box.maxZ - box.minZ
  const side = width * SPACE_SHARE
  const shared = sharing(totals)
  return (
    <>
      {board && <Picture texture={board.texture} width={width} at={{ x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 }} yaw={-Math.PI / 2} lift={0.004} order={-0.9} />}
      {players.map(({ id }, seat) => {
        const name = MARKERS[seat % MARKERS.length]!
        const space = spaceOf(totals[seat]!)
        const { slot, of } = shared[seat]!
        const size = side * (space === 0 ? MARKER.start : of === 1 ? MARKER.alone : of === 2 ? MARKER.two : MARKER.more)
        const face = markers[name]?.texture
        return <TrackMarker key={id} id={`marker-${id}`} spaces={trackSpaces(box, seat)} space={space} slot={slot} of={of} spread={size * 1.02} size={size} yaw={0} model={markerModel(name)} color={markerColor(name)} {...(face ? { faces: { top: face, bottom: face } } : {})} />
      })}
    </>
  )
}
