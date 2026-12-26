"use client"

import type { PlayerView } from "@the-werewolves-of-millers-hollow/engine"
import { useMemo } from "react"
import { gameCloth, PlayerSeat, Table, Timer, useMatPicture, useSettings, Zone, type ZoneCard } from "@pbgo/table"
import { lightOf } from "@pbgo/table/table-lights"
import { BUILDING_NAMES, ROLE_NAMES, WORDS } from "../../lib/words"
import { CAMERA } from "./camera"
import { CLOCK, cardPose, DECK_POSE, LAYOUT_SETTINGS, middlePose, seatBox, seatFrame, seats } from "./layout"
import type { ClientCatalog } from "../../lib/catalog"
import { CARD_SIZE, MAT_COLOR, MAT_LIGHT, useFaces } from "./textures"

/** The village at night: the moon through the leaves of a garden, a few fireflies */
const LIGHT = lightOf({ place: "garden" })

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
      {view.timer && <Timer endsAt={deadlineAt} seconds={view.timer.seconds} at={CLOCK.at} size={CLOCK.size} />}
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
  // The table: a night-dark cloth with the official Werewolf card strewn over it, tone on tone, faint
  const wolf = useMatPicture(props.catalog.faces.werewolf)
  const surface = useMemo(
    () => ({
      ...gameCloth(MAT_COLOR, wolf && { kind: "motif", picture: wolf, line: "#3a3440", ink: "light", levels: [10, 200], across: 5, scale: 0.6, opacity: 0.08, scatter: { jitter: 0.5, sizes: [0.4, 1], gaps: 0.4 } }),
      light: MAT_LIGHT,
    }),
    [wolf],
  )
  return (
    <Table camera={CAMERA} surface={surface} ambience={LIGHT} held={props.held} onLoaded={props.onLoaded}>
      <World {...props} />
    </Table>
  )
}
