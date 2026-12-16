"use client"

import { useSeatPlace } from "../transitions/moments"
import { OpeningEmerge } from "../transitions/opening-clock"
import type { ReactNode } from "react"
import { useGame } from "@pbgo/core/components/game/context"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { signed } from "@pbgo/core/lib/game-over"
import { shortName } from "@pbgo/core/lib/short-name"
import type { SeatTheme } from "@pbgo/core/lib/ui-theme"
import type { TableBox } from "../box"
import { SeatGizmo } from "../debug/gizmos"
import { useSettingsVersion } from "../debug/settings"
import { DEBUG_VIEW } from "../debug/view"
import type { Spot } from "../layout"
import { TurnCrown, type TurnMarker } from "./crown"
import { usePlateScale } from "./plate-scale"
import { avatarOf, type Plate, plateAbove, plateBelow, plateOf, plateRow, scaledSeat, SEAT_SETTINGS, type SeatSettings } from "./placement"
import { SeatAvatarMesh } from "./seat-avatar-mesh"
import { seatStateOf } from "./state"
import { TableText, type TextStyle, useTextWidth } from "./table-text"

/** The height above the table of the lettering */
const TEXT_Y = 0.03
/** Where the plate of a seat stands when it is given neither `above` nor a `spot`: the middle of the table, which is where a board that places the plate itself draws it, in a group of its own */
const ORIGIN: Spot = { x: 0, z: 0 }

/** The font of the plate's lettering: Geist, the platform's own, a variable font (fontsource, `@fontsource-variable/geist`), so that the weight asked for is the weight drawn */
export const PLATE_FONT = '"Geist Variable", "Geist", ui-sans-serif, system-ui, sans-serif'
/** The weight of the name and of the info line: the platform's 600 */
export const PLATE_WEIGHT = 600

/** How much bigger than the info line the points of a round are written on it, in a break */
export const ROUND_POINTS_SCALE = 1.3

export type SeatProps = {
  nickname: string
  /** The seat colour: the name, and the avatar until a picture exists */
  color: string
  /** The account's picture; absent: the avatar is generated */
  imageUrl?: string | null
  /** How the game dresses its seat avatars (`UI_THEME.seat`, read with `useSeatTheme()`) */
  theme: SeatTheme
  /**
   * The frame of the seat: where it is on the table and the way it faces (`yaw`, from `seats()`: the top of the frame, its least z, is toward the middle of the table, the way the player who sits there looks). The plate is drawn in it and turns with it, as the cards the
   * game lays in the same frame do. Default: the world's own frame
   */
  frame?: Spot
  /**
   * The box of all of the player's cards in that frame (`frameBoxOfPoses` of the kit): the plate stands above it, on the side of the cards that faces the middle of the table, centred on them, the viewer's seat and every other, whichever way the seat is turned. This is how a
   * seat is placed unless the game places it itself
   */
  above?: TableBox
  /** The box of the player's cards that the plate stands under instead (`plateBelow`): on the side nearest the player, at the foot of a hand held upright in front of the viewer, which would hide a plate beyond it */
  below?: TableBox
  /** The plate turned to face the viewer about its own middle, its name read the right way up from the camera at every seat (the default, the owner's rule of 2026-12-16); `false` keeps it in the frame of the seat, read by the player who sits there */
  upright?: boolean
  /** Where the plate stands, in the frame of the seat, when the board works it out itself (a board whose plates do not stand on one side of the cards): it wins over `above` and `below` */
  plate?: Plate
  /** Where the plate stands when it has no `above`: the seat's spot on the ring (`seats()`), from which it stands out by `SEAT_SETTINGS`. Default: the middle of the frame, for a board that draws the seat in a group of its own */
  spot?: Spot
  /** The viewer's own seat, whose plate stands level with its spot instead of beyond it (only for a plate placed from its `spot`) */
  viewer?: boolean
  /** The player of the turn: the crown shows */
  active?: boolean
  /** What shows over the avatar of the player of the turn in place of the crown: a picture of the game's, a sprite that always faces the camera (TimeBomb's wire cutters). Absent or null: the crown */
  turnMarker?: TurnMarker | null
  /** The player is away: the plate fades */
  away?: boolean
  /** The info line under the name, already written in the visitor's language: the score ("132 pts") */
  line?: string
  /** A word on the same info line, after the score (Frozen, Stayed), plain text, written the same way */
  status?: string
  /**
   * The points the round gave the player, for the length of the break between two rounds (`docs/design/04-in-game/10-turn-and-round-end.md`): written first on the info line, signed and bigger ("+18"), and what follows it (`line`, the total, and `status`) goes quiet.
   * A round that gave nothing reads "0", dimmed. Absent or null outside a break
   */
  roundPoints?: number | null
  /** The points of the round as the game writes them, in its own words and the visitor's language ("+18", "+18 this hand"): written in place of the signed number. Read only with `roundPoints` */
  roundPointsText?: string
  /** What stands to the right of the plate, in a frame whose origin is the right edge of its lettering, level with the middle of the avatar (`0.2` is just right of the longer line): tokens, a count, an icon. For a game whose players hold things (Love Letter's affection tokens) */
  trailing?: ReactNode
  /** The widest the name, and the info line, may be, in world units: a longer one shrinks to it, with its proportions. `SEAT_SETTINGS.nameRoom` by default, which only a name of wide capitals goes beyond */
  room?: number
  /** The settings the plate follows: `SEAT_SETTINGS` unless a board makes its plates smaller at a bigger table (`scaledSeat`), in which case the layout that places them is given the same */
  settings?: SeatSettings
  /** The CSS font of the lettering; `PLATE_FONT` (Geist) by default */
  font?: string
  /** What is changed in the name's style (colour, effects) and in the info line's */
  nameStyle?: Partial<TextStyle>
  lineStyle?: Partial<TextStyle>
  /** What else stands at the seat, in the world's frame: the cards held there */
  children?: ReactNode
}

/**
 * The plate of a player at the table, one block that turns as one: the avatar at the left (always to the LEFT of the lettering, as the plate is read), and beside it the name with the info line under it, left-aligned (the score, then a status as plain text, side by side), and a
 * `trailing` slot to the right of the lettering. The avatar stands level with the middle of the two lines, or with the name when it stands alone. The turn crown stands centred above the avatar, as the camera sees it. Nothing lies under the plate: no light, no tint, in any state. The plate never
 * reacts to the pointer: choosing a player is the job of the `Hotspot` over their cards.
 *
 * It stands above the player's cards (`above`), in the frame of the seat: on the side of the cards that faces the middle of the table, turned with the seat, so that the name is read over the cards by the player who sits there, at every seat.
 */
export function Seat({
  nickname,
  color,
  imageUrl,
  theme,
  frame = ORIGIN,
  above,
  below,
  upright = true,
  plate: placed,
  spot = ORIGIN,
  viewer = false,
  active = false,
  turnMarker,
  away = false,
  line,
  status,
  roundPoints,
  roundPointsText,
  trailing,
  room,
  settings,
  font = PLATE_FONT,
  nameStyle,
  lineStyle,
  children,
}: SeatProps) {
  // The plate follows `SEAT_SETTINGS` as the knobs of the debug panel move them, and the panel can mark where the seat is
  useSettingsVersion()
  // the plates of a table are as big on the screen as at the game's table of six (`plates` of the `Table`): the settings the board gives, made that much smaller
  const scale = usePlateScale()
  const given = settings ?? SEAT_SETTINGS
  const S = scale === 1 ? given : scaledSeat(scale, given)
  const opacity = away ? S.awayOpacity : 1
  const name: TextStyle = { color, shadow: "rgba(0,0,0,0.6)|12|4", weight: PLATE_WEIGHT, ...nameStyle }
  const info = [line, status].filter((part): part is string => !!part).join("  ·  ")
  const nameText = shortName(nickname)
  const lineStyleOf: TextStyle = { color: "#f5f2ea", weight: PLATE_WEIGHT, ...lineStyle }
  // the block of the avatar and the two lines of lettering is centred on the plate, so the widths of the lettering place everything: both lines are held to the same room
  const roomOf = room ?? S.nameRoom
  // in a break the points of the round come first on the info line, bigger, and the rest of the line follows them, quiet
  const points = roundPoints === undefined || roundPoints === null ? "" : roundPointsText || signed(roundPoints)
  const pointsHeight = S.lineHeight * ROUND_POINTS_SCALE
  const pointsWidth = useTextWidth(points, lineStyleOf, pointsHeight, font, roomOf)
  const pointsGap = points !== "" && info !== "" ? S.lineHeight * 0.6 : 0
  const nameWidth = useTextWidth(nameText, name, S.nameHeight, font, roomOf)
  const infoWidth = useTextWidth(info, lineStyleOf, S.lineHeight, font, Math.max(S.lineHeight, roomOf - pointsWidth - pointsGap))
  const lineWidth = pointsWidth + pointsGap + infoWidth
  const text = { name: nameWidth, info: lineWidth === 0 ? null : lineWidth }
  // a plate turned to face the viewer stands out from the cards by the room its real width takes along the seat's axis
  const yaw = frame.yaw ?? 0
  const turned = upright ? yaw : 0
  const width = avatarOf(text, S) + S.avatarGap + Math.max(text.name, text.info ?? 0)
  const plate = placed ? placed : above ? plateAbove(above, S, turned, width) : below ? plateBelow(below, S, turned, width) : plateOf(spot, viewer, S)
  const row = plateRow(plate, text, S)
  // a name alone has a smaller avatar beside it (`avatarAlone`), and the crown over it shrinks with it
  const avatar = avatarOf(text, S)
  const crown = (S.crownSize * avatar) / S.avatarSize
  return (
    <group>
      <OpeningEmerge at={{ x: frame.x, z: frame.z }}>
        <group position={[frame.x, 0, frame.z]} rotation-y={yaw}>
          {/* the plate is turned about its middle to face the viewer, so that every name is read the right way up from the camera, whichever way its seat faces (the owner, 2026-12-16: a rule for every game) */}
          <group position={[plate.x, 0, plate.z]} rotation-y={upright ? -yaw : 0}>
            <group position={[-plate.x, 0, -plate.z]}>
              <group position={[row.avatarX, TEXT_Y, plate.z]}>
                <SeatAvatarMesh nickname={nickname} color={color} imageUrl={imageUrl} theme={theme} size={avatar} position={[0, 0, 0]} opacity={opacity} />
                <TurnCrown show={active} size={crown} position={[0, 0, 0]} reach={avatar / 2 + S.crownGap} yaw={upright ? 0 : yaw} marker={turnMarker} />
              </group>
              <TableText text={nameText} style={name} height={S.nameHeight} maxWidth={roomOf} position={[row.textX + nameWidth / 2, TEXT_Y, row.nameZ]} font={font} opacity={opacity} capsCentred />
              {points !== "" && (
                <TableText text={points} style={lineStyleOf} height={pointsHeight} maxWidth={roomOf} position={[row.textX + pointsWidth / 2, TEXT_Y, plate.lineZ]} font={font} opacity={opacity * (roundPoints === 0 ? 0.5 : 1)} capsCentred />
              )}
              {info !== "" && (
                <TableText
                  text={info}
                  style={lineStyleOf}
                  height={S.lineHeight}
                  maxWidth={Math.max(S.lineHeight, roomOf - pointsWidth - pointsGap)}
                  position={[row.textX + pointsWidth + pointsGap + infoWidth / 2, TEXT_Y, plate.lineZ]}
                  font={font}
                  opacity={opacity * (points !== "" ? 0.6 : 1)}
                  capsCentred
                />
              )}
              {trailing && <group position={[row.endX, TEXT_Y, plate.z]}>{trailing}</group>}
            </group>
          </group>
          {DEBUG_VIEW.seats && <SeatGizmo spot={above ? undefined : spot} plate={plate} cards={above ?? below} />}
        </group>
      </OpeningEmerge>
      {children}
    </group>
  )
}

/**
 * The `Seat` of a player of the table: with an `id` it takes the nickname, the seat colour, the account picture, the seat theme and the font of the seat
 * label from the platform, and what the table says of the player: the turn (`waitingFor`) and away (`present`). A prop of the same name wins.
 */
export function PlayerSeat({ id, ...props }: { id: string } & Omit<SeatProps, "nickname" | "color" | "imageUrl" | "theme">) {
  const { game, view, nickname, color, avatarUrl } = useGame()
  const theme = useSeatTheme()
  // where the player sits, for the camera of the end of the game
  useSeatPlace(id, props.frame)
  const { active, away } = seatStateOf({ status: game.status, waitingFor: game.waitingFor, present: game.present, winners: view.results?.winners ?? [] }, id)
  return <Seat nickname={nickname(id)} color={color(id)} imageUrl={avatarUrl(id)} theme={theme} active={active} away={away} {...props} />
}
