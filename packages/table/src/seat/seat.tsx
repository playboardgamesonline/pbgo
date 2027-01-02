"use client"

import { useSeatPlace } from "../transitions/moments"
import { PlateTurn, TurnContext } from "../transitions/view"
import { OpeningEmerge } from "../transitions/opening-clock"
import { useFrame } from "@react-three/fiber"
import { easing } from "maath"
import { type ReactNode, useContext, useRef } from "react"
import type { Group, Texture } from "three"
import { usePlayHeld } from "@pbgo/core/lib/round-moment"
import { useGame } from "@pbgo/core/components/game/context"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { signed } from "@pbgo/core/lib/game-over"
import { shortName } from "@pbgo/core/lib/short-name"
import type { SeatTheme } from "@pbgo/core/lib/ui-theme"
import type { TableBox } from "../box"
import { SeatGizmo } from "../debug/gizmos"
import { useSettingsVersion } from "../debug/settings"
import { DEBUG_VIEW } from "../debug/view"
import { Picture } from "../floor/picture"
import { pictureAspect } from "../floor/picture-look"
import type { Spot } from "../layout"
import { motionDt } from "../motion/motion"
import { TurnCrown, type TurnMarker } from "./crown"
import { usePlateScale } from "./plate-scale"
import { avatarOf, crownRoom, type Plate, plateAbove, plateBelow, plateOf, plateRow, readableTurn, scaledSeat, SEAT_SETTINGS, type SeatSettings } from "./placement"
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

/** How tall the pictures of a `tally` are, in heights of the info line's lettering, and the gap between two of them, in heights of a picture */
export const TALLY = { height: 1.15, gap: 0.12 }

/**
 * A row of small pictures on the info line: one for each thing of a kind the player holds (Pili Pili's chilis, its penalty cards), `cap` of them at the most and the number of the others after them, written like the line ("+2"). Opt-in: a game that gives
 * none has the plate it had
 */
export type SeatTally = {
  /** The picture, one per thing held; null while it is not loaded or the game has none: the row is not drawn */
  texture: Texture | null
  /** How many the player holds; 0 draws no picture, and the plate keeps its info line all the same, so that it does not jump when the first one comes */
  count: number
  /** The most pictures in the row; more are written as a number after it. Default: no cap */
  cap?: number
}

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
  /** The plate kept in the slant of its seat but never read upside down from the camera: given a half turn about its middle where the seat faces the viewer (`readableTurn`; the default, the owner's rule of 2026-12-16). `false` keeps it in the frame of the seat whatever way it faces */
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
  /** A row of small pictures at the start of the info line, before the score and the status (after the points of a round, in a break): one per thing the player holds (`SeatTally`) */
  tally?: SeatTally
  /** What stands to the right of the plate, in a frame whose origin is the right edge of its lettering, level with the middle of the avatar (`0.2` is just right of the longer line): tokens, a count, an icon. For a game whose players hold things (Love Letter's affection tokens) */
  trailing?: ReactNode
  /** How wide `trailing` is, its gap included, in world units: the block that is centred on the player's cards then goes from the avatar to the end of it. 0 by default: what stands there hangs beside a plate that is centred without it, for a count that changes during the game and must not move the name */
  trailingWidth?: number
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

/** The room the lettering leaves the crown, in heights of the crown: a little air over it */
const CROWN_ROOM = 1.25

/** The lettering of a plate, that goes `aside` from the avatar along the plate to leave the crown its room, and comes back when the turn is over */
function Lettering({ aside, children }: { aside: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (ref.current) easing.damp(ref.current.position, "x", aside, 0.2, motionDt(dt))
  })
  return <group ref={ref}>{children}</group>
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
  tally,
  trailing,
  trailingWidth = 0,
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
  // the row of the tally: its pictures, then the number of those past the cap
  const tallyHeight = S.lineHeight * TALLY.height
  const tallyWide = tally?.texture ? tallyHeight * pictureAspect(tally.texture) : 0
  const tallyCount = tally?.texture ? Math.max(0, Math.floor(tally.count)) : 0
  const tallyShown = Math.min(tallyCount, tally?.cap ?? tallyCount)
  const tallyMore = tallyCount > tallyShown ? `+${tallyCount - tallyShown}` : ""
  const tallyStep = tallyWide + tallyHeight * TALLY.gap
  const tallyMoreWidth = useTextWidth(tallyMore, lineStyleOf, S.lineHeight, font, roomOf)
  const tallyPictures = tallyShown === 0 ? 0 : tallyShown * tallyStep - tallyHeight * TALLY.gap
  const tallyMoreGap = tallyMore !== "" && tallyPictures > 0 ? S.lineHeight * 0.3 : 0
  const tallyWidth = tallyPictures + tallyMoreGap + tallyMoreWidth
  // the parts of the info line, left to right, a gap between two that are not empty
  const lineGap = S.lineHeight * 0.6
  const pointsGap = points !== "" && (tallyWidth > 0 || info !== "") ? lineGap : 0
  const tallyX = pointsWidth + pointsGap
  const tallyGap = tallyWidth > 0 && info !== "" ? lineGap : 0
  const infoX = tallyX + tallyWidth + tallyGap
  const nameWidth = useTextWidth(nameText, name, S.nameHeight, font, roomOf)
  const infoRoom = Math.max(S.lineHeight, roomOf - infoX)
  const infoWidth = useTextWidth(info, lineStyleOf, S.lineHeight, font, infoRoom)
  const lineWidth = infoX + infoWidth
  const text = { name: nameWidth, info: lineWidth === 0 && !tally ? null : lineWidth }
  const yaw = frame.yaw ?? 0
  const turned = upright ? readableTurn(yaw) : 0
  const width = avatarOf(text, S) + S.avatarGap + Math.max(text.name, text.info ?? 0)
  const plateAt = (turn: number) => (placed ? placed : above ? plateAbove(above, S, turn, width) : below ? plateBelow(below, S, turn, width) : plateOf(spot, viewer, S))
  const plate = plateAt(turned)
  // the camera of the end of the game turns round the table: the plate turns the way it does, to be read from where it goes
  const circling = useContext(TurnContext)
  const readable = upright ? readableTurn(yaw - circling) : 0
  const settled = plateAt(readable)
  const here = { x: plate.x, z: plate.z, turn: turned }
  const there = readable === turned ? here : { x: settled.x, z: settled.z, turn: turned + Math.sign(circling) * Math.PI }
  const row = plateRow(plate, text, S, trailingWidth)
  // a name alone has a smaller avatar beside it (`avatarAlone`), and the crown over it shrinks with it
  const avatar = avatarOf(text, S)
  const crown = (S.crownSize * avatar) / S.avatarSize
  return (
    <group>
      <OpeningEmerge at={{ x: frame.x, z: frame.z }}>
        <group position={[frame.x, 0, frame.z]} rotation-y={yaw}>
          {/* the plate keeps the slant of its seat, its foot toward the middle of the table, and is turned about its middle where its seat faces the viewer, so that no name is read upside down (the owner, 2026-12-16: a rule for every game) */}
          <PlateTurn from={here} to={there}>
            <group position={[-plate.x, 0, -plate.z]}>
              <group position={[row.avatarX, TEXT_Y, plate.z]}>
                <SeatAvatarMesh nickname={nickname} color={color} imageUrl={imageUrl} theme={theme} size={avatar} position={[0, 0, 0]} opacity={opacity} />
                <TurnCrown show={active} size={crown} position={[0, 0, 0]} reach={avatar / 2 + S.crownGap} yaw={upright ? 0 : yaw} marker={turnMarker} />
              </group>
              <Lettering aside={active ? crownRoom(yaw + turned) * (crown * CROWN_ROOM + S.crownGap) : 0}>
                <TableText text={nameText} style={name} height={S.nameHeight} maxWidth={roomOf} position={[row.textX + nameWidth / 2, TEXT_Y, row.nameZ]} font={font} opacity={opacity} capsCentred personal />
                {points !== "" && (
                  <TableText text={points} style={lineStyleOf} height={pointsHeight} maxWidth={roomOf} position={[row.textX + pointsWidth / 2, TEXT_Y, plate.lineZ]} font={font} opacity={opacity * (roundPoints === 0 ? 0.5 : 1)} capsCentred />
                )}
                {tally?.texture &&
                  Array.from({ length: tallyShown }, (_, index) => (
                    <Picture
                      key={index}
                      texture={tally.texture!}
                      width={tallyWide}
                      at={{ x: row.textX + tallyX + index * tallyStep + tallyWide / 2, z: plate.lineZ }}
                      lift={TEXT_Y}
                      opacity={opacity * (points !== "" ? 0.6 : 1)}
                    />
                  ))}
                {tallyMore !== "" && (
                  <TableText
                    text={tallyMore}
                    style={lineStyleOf}
                    height={S.lineHeight}
                    maxWidth={roomOf}
                    position={[row.textX + tallyX + tallyPictures + tallyMoreGap + tallyMoreWidth / 2, TEXT_Y, plate.lineZ]}
                    font={font}
                    opacity={opacity * (points !== "" ? 0.6 : 1)}
                    capsCentred
                  />
                )}
                {info !== "" && (
                  <TableText
                    text={info}
                    style={lineStyleOf}
                    height={S.lineHeight}
                    maxWidth={infoRoom}
                    position={[row.textX + infoX + infoWidth / 2, TEXT_Y, plate.lineZ]}
                    font={font}
                    opacity={opacity * (points !== "" ? 0.6 : 1)}
                    capsCentred
                  />
                )}
                {trailing && <group position={[row.endX, TEXT_Y, plate.z]}>{trailing}</group>}
              </Lettering>
            </group>
          </PlateTurn>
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
  // nobody plays while the table opens, puts the last round away or deals: the crown comes with the play
  const waiting = usePlayHeld()
  return <Seat nickname={nickname(id)} color={color(id)} imageUrl={avatarUrl(id)} theme={theme} active={active && !waiting} away={away} {...props} />
}
