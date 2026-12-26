"use client"

import { CATEGORIES, type PlayerView } from "@yams/engine"
import { useSiteSettings } from "@pbgo/core/components/settings-provider"
import {
  DiceTray,
  Die,
  effectiveState,
  gameCloth,
  useMatPicture,
  Hotspot,
  hotspotOf,
  NO_TOUCH,
  Sheet,
  type SheetLook,
  gridCells,
  Table,
  TABLE_VIGNETTE,
  Timer,
  type Touch,
  useLettering,
  useSettings,
  useViewport,
  ZoneGlow,
} from "@pbgo/table"
import { lightOf } from "@pbgo/table/table-lights"
import { useDeferredValue, useMemo, useState } from "react"
import { boxName, type ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { cameraFor } from "./camera"
import { BONUS_ROW, boxOfRow, HEADER_ROW, LAYOUT, restingSpot, rowOfBox, SHEET_ROWS, tableOf, TOTAL_ROW, UPPER_TOTAL_ROW } from "./layout"
import { PACE_FIELDS, PACE_SETTINGS, type Timeline } from "./pacing"

export type YamsMove = { type: "roll"; keep?: number[] } | { type: "score"; category: string }

export type SceneProps = {
  view: PlayerView
  /** The words of the board, from the game's Sanity project */
  catalog: ClientCatalog
  /** A player's nickname, for the head of their column */
  nameOf: (id: string) => string
  /** The colour of each player, by id */
  colorOf: (id: string) => string
  /** What the viewer sends: a roll, a box written. The platform puts the player in */
  onAction: (action: YamsMove) => void
  /** A move is on its way to the server: nothing can be pressed until the answer comes */
  sending: boolean
  /** What the last move did and when, from the log (`timelineOf`) */
  timeline: Timeline
  /** The last move is still playing out: the dice are rolling */
  busy: boolean
  /** Where the clock of the step ends, on the page's own clock (`deadlineAt` of the board props), null when none runs */
  deadlineAt: number | null
  /** The start screen is up (`held` of the shared `Table`) */
  held?: boolean
  /** Called once when the table is drawn (`onLoaded` of the shared `Table`) */
  onLoaded?: () => void
}

const DIE_IDS = [0, 1, 2, 3, 4]

function World({ view, catalog, nameOf, colorOf, onAction, sending, timeline, busy, deadlineAt }: SceneProps) {
  useSettings("Pace", PACE_SETTINGS, PACE_FIELDS, { order: 2 })
  const lettering = useLettering()
  const { theme } = useSiteSettings()
  const { words } = catalog
  const players = view.players.length
  const { sheet, tray } = tableOf(players)
  const meId = view.meId
  const myTurn = !!meId && view.activePlayerId === meId && view.phase === "playing" && !sending
  const myColumn = view.players.findIndex((player) => player.id === meId)
  const activeColumn = view.players.findIndex((player) => player.id === view.activePlayerId)

  // The dice: the faces of the turn going on, else the last faces seen (a new turn starts from the dice of the one before, lying in a row). Each die is thrown again when the count of rolls goes up and the last roll did
  // not keep it; a die kept stays where it lay
  const [dice, setDice] = useState(() => ({ thrown: view.thrown, faces: view.dice.length === 5 ? view.dice : [1, 2, 3, 4, 5], keys: DIE_IDS.map(() => view.thrown) }))
  if (dice.thrown !== view.thrown) {
    const kept = timeline.kept ?? []
    setDice({ thrown: view.thrown, faces: view.dice.length === 5 ? view.dice : dice.faces, keys: dice.keys.map((key, i) => (kept.includes(i) ? key : view.thrown)) })
  }
  const faces = view.dice.length === 5 ? view.dice : dice.faces

  // The dice the viewer keeps for the next roll: a press on a die keeps it (it is lifted) or lets it go. Cleared with every roll and every turn
  const [kept, setKept] = useState<number[]>([])
  const [keptAt, setKeptAt] = useState(view.thrown)
  if (keptAt !== view.thrown) {
    setKeptAt(view.thrown)
    setKept([])
  }
  const canKeep = myTurn && view.rolls > 0 && view.rolls < 3 && !busy
  const canRoll = myTurn && view.rolls < 3 && !busy && kept.length < 5
  const canScore = myTurn && view.rolls > 0 && !busy
  const toggle = (i: number) => setKept((now) => (now.includes(i) ? now.filter((each) => each !== i) : [...now, i]))
  const roll = () => onAction(view.rolls === 0 ? { type: "roll" } : { type: "roll", keep: [...kept].sort((a, b) => a - b) })

  // The tray is where the dice are rolled: lit while the viewer can roll, brighter under the pointer
  const [trayTouch, setTrayTouch] = useState<Touch>(NO_TOUCH)
  const trayArea = hotspotOf({ frame: { x: tray.x, z: tray.z, yaw: 0 }, box: { minX: -tray.width / 2, maxX: tray.width / 2, minZ: -tray.depth / 2, maxZ: tray.depth / 2 } })

  // The sheet: a column for each player, a row for each box, and the totals. The boxes the viewer can write in are ringed on their turn, with what each would score written faintly; the column of the player whose turn
  // it is shows the same faint scores to everybody, the dice being public
  const cells = useMemo(() => {
    const labels = LAYOUT.labels / tableOf(players).sheet.width
    return gridCells({ columns: players, rows: SHEET_ROWS, x: labels, width: 1 - labels })
  }, [players])
  const look = (index: number): SheetLook => {
    const row = Math.floor(index / players)
    const column = index % players
    const player = view.players[column]!
    if (row === HEADER_ROW) return { text: nameOf(player.id), ...(player.id === meId ? { color: colorOf(player.id) } : {}) }
    if (row === UPPER_TOTAL_ROW) return { text: String(player.upper) }
    if (row === BONUS_ROW) return { text: player.bonus > 0 ? String(player.bonus) : "" }
    if (row === TOTAL_ROW) return { text: String(player.total) }
    const box = boxOfRow(row)
    const score = player.scores[box]
    if (score !== null && score !== undefined) return { text: String(score) }
    const potential = column === activeColumn ? view.potential[box] : null
    return potential === null || potential === undefined ? {} : { text: String(potential), faint: true }
  }
  const halo = canScore && myColumn >= 0 ? CATEGORIES.flatMap((_, box) => (view.players[myColumn]!.scores[box] === null ? [rowOfBox(box) * players + myColumn] : [])) : null
  const labels: [number, string][] = [
    ...CATEGORIES.map((category, box) => [rowOfBox(box), boxName(words, category)] as [number, string]),
    [UPPER_TOTAL_ROW, words.upperTotal],
    [BONUS_ROW, words.upperBonus],
    [TOTAL_ROW, words.grandTotal],
  ]
  const printed = (g: CanvasRenderingContext2D, size: { width: number; height: number }) => {
    const rowHeight = size.height / SHEET_ROWS
    const labelWidth = (LAYOUT.labels / sheet.width) * size.width
    g.fillStyle = theme.background
    g.textBaseline = "middle"
    g.textAlign = "left"
    g.font = `${lettering.weight} ${Math.round(rowHeight * 0.42)}px ${lettering.display}`
    for (const [row, text] of labels) {
      g.font = `${row === TOTAL_ROW || row === UPPER_TOTAL_ROW ? 700 : lettering.weight} ${Math.round(rowHeight * 0.42)}px ${lettering.display}`
      g.fillText(text, rowHeight * 0.4, (row + 0.5) * rowHeight, labelWidth - rowHeight * 0.6)
    }
    // the rules under the names, between the two parts and above the total
    g.strokeStyle = theme.background
    g.lineWidth = Math.max(2, rowHeight * 0.05)
    for (const row of [1, BONUS_ROW + 1, TOTAL_ROW]) {
      g.beginPath()
      g.moveTo(rowHeight * 0.3, row * rowHeight)
      g.lineTo(size.width - rowHeight * 0.3, row * rowHeight)
      g.stroke()
    }
  }
  const onCell = (index: number) => {
    const box = boxOfRow(Math.floor(index / players))
    if (box >= 0 && canScore) onAction({ type: "score", category: CATEGORIES[box]! })
  }

  return (
    <>
      <Sheet
        at={{ x: sheet.x, z: sheet.z }}
        width={sheet.width}
        height={sheet.depth}
        cells={cells}
        look={look}
        printed={printed}
        halo={halo}
        onCell={onCell}
        disabled={!canScore}
        paper={theme.foreground}
        ink={theme.background}
        accent={theme.accent}
        font={lettering.display}
      />

      {/* The tray, lit while the viewer can roll: a press rolls the dice that are not kept */}
      {canRoll && <ZoneGlow size={{ width: trayArea.width, depth: trayArea.depth }} frame={trayArea.at} state={effectiveState("interactive", trayTouch)} />}
      {canRoll && <Hotspot {...trayArea} hitY={0.02} ariaLabel={words.rollHere} onPress={roll} onTouch={setTrayTouch} />}

      <DiceTray area={{ x: tray.x, z: tray.z, width: tray.width, depth: tray.depth }}>
        {DIE_IDS.map((i) => (
          <Die
            key={i}
            id={`die-${i}`}
            size={LAYOUT.die}
            value={faces[i] ?? 1}
            roll={dice.keys[i]}
            at={restingSpot(tray, i)}
            lift={kept.includes(i) ? LAYOUT.lift : 0}
            body={theme.foreground}
            ink={theme.background}
            {...(canKeep ? { onClick: () => toggle(i) } : {})}
          />
        ))}
      </DiceTray>
      {/* The dice can be kept from the keyboard too: one hidden button for each die */}
      {canKeep &&
        DIE_IDS.map((i) => (
          <Hotspot
            key={`keep-${i}`}
            at={{ x: restingSpot(tray, i).x, z: tray.z + tray.depth / 2 + 0.3, yaw: 0 }}
            width={0.01}
            depth={0.01}
            ariaLabel={fill(kept.includes(i) ? words.releaseDie : words.keepDie, { value: faces[i] ?? 1 })}
            onPress={() => toggle(i)}
          />
        ))}

      {/* The boxes can be written from the keyboard too: one hidden button for each box the viewer can write in */}
      {canScore &&
        myColumn >= 0 &&
        CATEGORIES.map((category, box) =>
          view.players[myColumn]!.scores[box] === null ? (
            <Hotspot
              key={`box-${category}`}
              at={{ x: sheet.x - sheet.width / 2 - 0.3, z: sheet.z - sheet.depth / 2 + (rowOfBox(box) + 0.5) * LAYOUT.row, yaw: 0 }}
              width={0.01}
              depth={0.01}
              ariaLabel={fill(words.writeBox, { points: view.potential[box] ?? 0, box: boxName(words, category) })}
              onPress={() => onAction({ type: "score", category })}
            />
          ) : null,
        )}

      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={{ x: tray.x + tray.width / 2 + 0.6, z: tray.z }} size={1.1} shadow={false} />}
    </>
  )
}

/** The light of the table: a lamp over the dice, discreet, so that the dice and the sheet stay what is read */
const TABLE_LIGHT = lightOf({ place: "lamp", strength: 0.35 })

export function Scene(props: SceneProps) {
  const players = props.view.players.length
  const viewport = useDeferredValue(useViewport())
  const camera = useMemo(() => cameraFor(players, viewport), [players, viewport])
  const { theme } = useSiteSettings()
  // The table: the colour of the game's settings with its motif (the pips of a die in rows, `tableMotif` in Sanity) laid over it at a low opacity
  const motif = useMatPicture(props.catalog.motifUrl)
  const surface = useMemo(() => gameCloth(theme.surface, motif && { kind: "picture" as const, picture: motif, opacity: 0.16 }), [motif, theme.surface])
  return (
    <Table round={props.view.round} camera={camera} ambience={TABLE_LIGHT} surface={surface} vignette={TABLE_VIGNETTE} held={props.held} onLoaded={props.onLoaded}>
      <World {...props} />
    </Table>
  )
}
