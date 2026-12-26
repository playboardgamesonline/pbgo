"use client"

import { NIGHT_STEPS, type PlayerView } from "@the-werewolves-of-millers-hollow/engine"
import { useDeferredValue, useMemo } from "react"
import { gameCloth, PlayerSeat, Table, Timer, useMatPicture, useSettings, useViewport, Zone, type ZoneCard } from "@pbgo/table"
import { BUILDING_NAMES, ROLE_NAMES, WORDS } from "../../lib/words"
import { cameraFor } from "./camera"
import { CLOCK, cardPose, DECK_POSE, LAYOUT_SETTINGS, middlePose, seatBox, seatFrame, seats } from "./layout"
import type { ClientCatalog } from "../../lib/catalog"
import { useDayAndNight } from "./day-and-night"
import { CARD_SIZE, MAT_COLOR, MAT_LIGHT, useFaces } from "./textures"

/** The hourglass of the village: an old one, turned in dark wood, its sand the ochre of the cards, lit by a candle behind it (owner, 2026-12-26: more stylised, in the look of the game, well lit) */
const HOURGLASS = { look: "turned", wood: "#6b4128", sand: "#e9a23b", glass: "#f3e2c4", glow: "#ffb057" } as const

const isNightStep = (phase: PlayerView["phase"]) => (NIGHT_STEPS as readonly string[]).includes(phase)

/**
 * The village round the table: each player's plate and their one character card, face up when the viewer may know it (their own, a Werewolf's
 * to the other Werewolves, every card of the dead, every card to the dead and at the end), and the two cards of the middle to the Thief.
 * A player who can be chosen now is pressed on their card (`onPick`); the panel of the game (`ActionPanel`) asks the same with buttons.
 */
function World({ view, catalog, pickable, picked, onPick, deadlineAt }: SceneProps) {
  useSettings("Layout", LAYOUT_SETTINGS, {
    radiusX: ["seat ring radius x", 4, 14, 0.1],
    radiusZ: ["seat ring radius z", 2, 10, 0.1],
    reachX: ["seat line reach x", 0.8, 1.6, 0.01],
    reachZ: ["seat line reach z", 0.8, 1.6, 0.01],
  }, { order: 1 })
  const meId = view.me ? view.players[view.me.seat]!.id : null
  const slots = useMemo(() => seats(view.players.map((p) => p.id), meId), [view.players, meId])
  const { face, back } = useFaces(catalog)

  const cards: ZoneCard[] = view.players.map((p) => {
    const card = p.card
    const canPick = pickable.includes(p.id)
    return {
      key: `seat:${p.id}`,
      id: card?.id,
      front: card ? face(card.type) : back,
      hint: card ? catalog.hints[card.type] : null,
      back,
      state: !p.alive ? "out" : picked.includes(p.id) ? "selected" : canPick ? "interactive" : "base",
      onPress: canPick ? () => onPick(p.id) : undefined,
    }
  })
  // The cards of the middle to the Thief, and the Actor's cards to the Actor
  const middle = [...(view.me?.middle ?? []), ...(view.me?.aside ?? [])]

  return (
    <>
      {view.players.map((p) => {
        const s = slots.get(p.id)!
        // The marks of the seat, in words until the art: the Sheriff and the Captain, the house, the Raven's poster, the Manipulator's group, the charmed and the mesmerized (to who knows them), the dead
        const line = [
          p.second ? WORDS.side(ROLE_NAMES[p.second.type]) : null,
          p.sheriff ? WORDS.sheriff : null,
          p.captain ? WORDS.captain : null,
          p.home ? BUILDING_NAMES[p.home] : null,
          p.poster ? WORDS.poster : null,
          p.group === null ? null : WORDS.group(p.group),
          view.me?.charmed.includes(p.id) ? WORDS.charmed : null,
          view.me?.mesmerized.includes(p.id) ? WORDS.mesmerized : null,
          p.silenced ? WORDS.silenced : null,
          p.alive ? null : WORDS.dead,
        ]
          .filter(Boolean)
          .join(" · ")
        return <PlayerSeat key={p.id} id={p.id} frame={seatFrame(s)} above={seatBox(s)} line={line || undefined} />
      })}
      <Zone layout={view.players.map((p) => cardPose(slots.get(p.id)!, p.card !== null))} size={CARD_SIZE} enter={DECK_POSE} cards={cards} />
      {middle.length > 0 && (
        <Zone
          layout={middle.map((_, i) => middlePose(i, middle.length))}
          size={CARD_SIZE}
          cards={middle.map((c) => ({ key: `middle:${c.id}`, id: c.id, front: face(c.type), back, hint: catalog.hints[c.type] }))}
        />
      )}
      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={CLOCK.at} size={CLOCK.size} {...HOURGLASS} />}
    </>
  )
}

type SceneProps = {
  view: PlayerView
  /** The official pictures of the cards, from the game's Sanity project */
  catalog: ClientCatalog
  /** The players the viewer may choose now */
  pickable: string[]
  /** The players the viewer has chosen in this step */
  picked: string[]
  onPick: (playerId: string) => void
  /** Where the clock of the step ends, on the page's own clock, null when none runs */
  deadlineAt: number | null
  held?: boolean
  onLoaded?: () => void
}

export function Scene(props: SceneProps) {
  // The table: a dark cloth under the motif of the Studio (from the official pictures), faint; the moon over it at night, the sun by day
  const motif = useMatPicture(props.catalog.motifUrl)
  const surface = useMemo(() => ({ ...gameCloth(MAT_COLOR, motif && { kind: "picture", picture: motif, opacity: 0.07 }), tile: 22, light: MAT_LIGHT }), [motif])
  const ambience = useDayAndNight(isNightStep(props.view.phase))
  // The camera stands where the whole village is in the window, clear of the column of information; a window dragged to another size waits before the camera follows
  const viewport = useDeferredValue(useViewport())
  const players = props.view.players.length
  const camera = useMemo(() => cameraFor(players, viewport), [players, viewport])
  return (
    <Table camera={camera} surface={surface} ambience={ambience} held={props.held} onLoaded={props.onLoaded}>
      <World {...props} />
    </Table>
  )
}
