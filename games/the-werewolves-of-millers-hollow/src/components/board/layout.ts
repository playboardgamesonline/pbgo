import { frameBoxOfPoses, inFrame, onAxis, onTable, type Pose, SEAT_ARCS, seats as ringOf, type Spot, type TableBox } from "@pbgo/table"
import { CARD_SIZE } from "./textures"

/** A seat at the table: where it stands and the yaw that turns what lies there to face the middle */
/** How far the camera leans over the table, in degrees: the boxes of the seats are worked out for it */
export const VIEW_TILT = 46

export type SeatSpot = Required<Spot>

/** The ring of a village of eight to twelve: wide, since every player has one card and a plate */
export const LAYOUT_SETTINGS = { radiusX: 8.2, radiusZ: 5, reachX: 1.12, reachZ: 1.2 }

/** The seat of each player: the viewer in front, the others round the table in seat order at the kit's angles (`SEAT_ARCS`), each turned toward the middle */
export function seats(ids: string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, { radiusX: R.radiusX, radiusZ: R.radiusZ, first: SEAT_ARCS, me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]]))
}

/** The frame of a seat: just beyond it on the ring, turned like it, so that the top of the frame is toward the middle */
export function seatFrame(seat: SeatSpot): SeatSpot {
  return { x: seat.x * LAYOUT_SETTINGS.reachX, z: seat.z * LAYOUT_SETTINGS.reachZ, yaw: seat.yaw }
}

/** A player's character card, lying in the frame of their seat, face up when the viewer may know it: the one card of a player */
export function cardPose(seat: SeatSpot, up: boolean): Pose {
  return inFrame(seatFrame(seat), onTable(0, 0, { face: up ? "up" : "down", scale: 0.8 }))
}

/** The box of a seat's card, in its frame, as the camera sees it: the plate of the seat stands above it */
export function seatBox(seat: SeatSpot): TableBox {
  return onAxis(frameBoxOfPoses([onTable(0, 0, { scale: 0.8 })], CARD_SIZE, seatFrame(seat), { tilt: VIEW_TILT })!)
}

/** The cards of the middle, to the Thief, and the Actor's cards, to the Actor: side by side in the middle of the table */
export function middlePose(index: number, count = 2): Pose {
  return onTable((index - (count - 1) / 2) * 1.6, 0.4, { scale: 0.9 })
}

/** The hourglass of the clock: inside the ring, at the viewer's right of the middle, clear of the seats round it and of the cards of the middle */
export const CLOCK = { at: { x: 3.2, z: 1.2 }, size: 2 }

/** Where the cards are dealt from: above the middle of the table, face down */
export const DECK_POSE = onTable(0, -0.5, { y: 3.2, face: "down", scale: 0.9 })
