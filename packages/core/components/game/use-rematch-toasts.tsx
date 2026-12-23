"use client"

import { RepeatIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import type { PublicGame } from "../../lib/game-types"
import { rematchToastId, watchRematch, type RematchWatch } from "../../lib/rematch"
import type { SeatAvatar } from "../../lib/seat-avatar"
import { SeatAvatarMark, useSeatTheme } from "./seat-label"
import { useText } from "../skin-provider"

/** How long a request for a rematch stays up, in milliseconds: long enough to reach its button. */
const REQUEST_MS = 12_000

/**
 * The request of another player, in the shape of the table's other pills (the stalled turn's): a rounded pill in the card's own surface (the middle of the table made darker) with their picture, their name and the round button that agrees, which closes it. `faceOf` gives the picture of a player. Set in the platform's type, as the end screen. Pure presentation.
 */
export function RematchRequest({ avatar, nickname, onAgree }: { avatar: SeatAvatar; nickname: string; onAgree: () => void }) {
  const t = useText()
  const seat = useSeatTheme()
  // The sentence of the language with the name in it, set apart: "{name} wants a rematch"
  const [before = "", after = ""] = t("rematchAsks").split("{name}")
  return (
    <div role="status" className="brand-type pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full border border-foreground/15 bg-[color-mix(in_oklab,var(--surface)_62%,black)] p-2 text-sm text-foreground shadow-[0_6px_18px_rgb(0_0_0/35%)]">
      <SeatAvatarMark avatar={avatar} theme={{ ...seat, font: "var(--font-title)" }} size="sm" className="size-8 shrink-0 text-xs" />
      <span className="min-w-0 truncate pr-1">
        {before}
        <span className="ph-mask font-semibold">{nickname}</span>
        {after}
      </span>
      <button
        type="button"
        onClick={onAgree}
        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-foreground px-3.5 font-semibold text-background transition-opacity hover:opacity-85 motion-reduce:transition-none"
      >
        <HugeiconsIcon icon={RepeatIcon} strokeWidth={2} className="size-3.5" />
        {t("rematch")}
      </button>
    </div>
  )
}

/**
 * Tells the visitor when another player asks for a rematch, in a toast of the game (its toaster, in its look) with the button that agrees (`vote` is what the card's own button does, and answers whether it went through). The first read of the table tells
 * nothing: the votes that are there when the end screen opens are on the card. A visitor who agreed is told nothing, and the toasts that are up go once they have, and with the screen. Nobody who left the table is asked for anything.
 */
export function useRematchToasts(game: PublicGame, mine: boolean, vote: () => Promise<boolean>, faceOf: (playerId: string) => SeatAvatar) {
  const { code, replay, players, meId } = game
  const voteRef = useRef(vote)
  const faceRef = useRef(faceOf)
  const seen = useRef<RematchWatch>(null)
  const raised = useRef(new Set<string>())

  useEffect(() => {
    voteRef.current = vote
    faceRef.current = faceOf
  }, [vote, faceOf])

  useEffect(() => {
    const news = watchRematch(seen.current, replay, meId)
    seen.current = news.seen
    if (mine) return
    for (const id of news.tell) {
      const player = players.find((candidate) => candidate.id === id)
      if (!player || player.left) continue
      const toastId = rematchToastId(code, id)
      raised.current.add(toastId)
      const avatar = faceRef.current(id)
      toast.custom(
        (shown) => (
          <RematchRequest
            avatar={avatar}
            nickname={player.nickname}
            onAgree={() => {
              toast.dismiss(shown)
              void voteRef.current()
            }}
          />
        ),
        { id: toastId, duration: REQUEST_MS, unstyled: true, className: "flex justify-center w-full" },
      )
    }
    }, [code, replay, players, meId, mine])

  useEffect(() => {
    if (!mine) return
    for (const id of raised.current) toast.dismiss(id)
    raised.current.clear()
  }, [mine])

  useEffect(() => {
    const ids = raised.current
    return () => {
      for (const id of ids) toast.dismiss(id)
      ids.clear()
    }
  }, [])
}
