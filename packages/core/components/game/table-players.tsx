"use client"

import { TurnCrown } from "@pbgo/ui/game/turn-crown"
import { cn } from "@pbgo/ui/utils"
import { AnimatePresence, motion } from "motion/react"
import { useId } from "react"
import { EASE_STANDARD, fade } from "../../lib/motion-preference"
import type { PublicGame } from "../../lib/game-types"
import { scoreGroups } from "../../lib/score-groups"
import { useMotion } from "../../lib/use-motion"
import { useText } from "../skin-provider"
import { useGame } from "./context"
import { PlayerCard } from "./player-card"
import { PlayerSeatLabel } from "./player-seat"
import { useTurnHeld } from "./turn-held"

/**
 * The players of the table, in the game's look, under the dock at the top right of the screen and in view for as long as the game runs: text laid straight on the table with no card and no halo behind it (a halo is cut by the box of a truncated name), under a small title in
 * the display font (the quiet line of the log's status), aligned to the right, over a hairline (the log's, turned the other way), a row for each player with their seat label (the game's `UI_THEME.seat`: its shape, its ring, the colour of its names) in the size of the text beside it (the viewer's own row says "Me" in place of their nickname, which leaves the room to the others), and what they have so far (`view.standings`, in seat
 * order). In the column of information the list is as wide as its longest row and lies against the right edge, the crown at the left of the picture, so that the rows keep their place as it goes round. A gold crown turns beside whoever plays (`TurnCrown` of `@pbgo/ui/game`, the one of the board filmed; still where motion is reduced): it is what says whose turn it is, and it waits for the table like the banner (`useTurnHeld`). Whom the game waits for stays at full strength while the others fade, and a player who is away fades more; when the game waits for nobody, every row is the same. The pointer on a row opens the card of the player (`PlayerCard`, the social side of a seat,
 * in the dock's look). A score that several players have together (`view.sharedScores`: the whole table in a game played on one side, or a team) is written once, larger, at the right of their rows, which a thin brace holds together (`scoreGroups`).
 * A score stands 2rem at least from the longest name (1.5rem on a phone), so that the two are read as two columns.
 * The air between two rows is the padding of the rows, so that the pointer never crosses a gap between them; and a little air is left at the right of the section.
 */
export function TablePlayers({ className }: { className?: string }) {
  const t = useText()
  const { game, view } = useGame()
  const titleId = useId()
  const scores = new Map((view.standings ?? []).map((standing) => [standing.playerId, standing.score]))
  return (
    <div className={cn("group/players flex w-fit max-w-64 flex-col pr-2 font-sans text-foreground rail:max-w-[calc(100%-2rem)] rail:self-end rail:pr-0", className)}>
      <h2 id={titleId} className="-mr-[0.18em] text-right font-display text-sm leading-tight tracking-[0.18em] text-foreground/70 uppercase short:text-xs rail:sr-only">
        {t("players")}
      </h2>
      <div aria-hidden className="mt-2 h-px w-full bg-gradient-to-l from-foreground/40 to-transparent short:mt-1.5 rail:hidden" />
      {/* one grid for the groups, so that the braces of two teams stand one over the other whatever the length of their scores */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 snug:gap-x-2">
        {scoreGroups(game.players, view.sharedScores).map((group) => (
          <div key={group.players[0]?.id} className="col-span-full grid grid-cols-subgrid">
            <div className={cn("flex min-w-0 items-stretch gap-2.5 snug:gap-2", !group.shared && "col-span-full")}>
              <ul aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col">
                {group.players.map((player) => (
                  <PlayerRow key={player.id} player={player} score={scores.get(player.id)} />
                ))}
              </ul>
              {group.shared && <span aria-hidden className="my-2 w-1.5 shrink-0 rounded-r-md border-y border-r border-foreground/40" />}
            </div>
            {group.shared && <SharedScoreValue score={group.shared.score} of={group.shared.of} />}
          </div>
        ))}
      </div>
    </div>
  )
}

/** The one score of the players a brace holds together, in the game's display font: the number in its accent, and the most it can reach small under it */
function SharedScoreValue({ score, of }: { score: number; of?: number }) {
  return (
    <p className="flex min-w-7 shrink-0 flex-col items-center justify-center gap-1 self-center font-display leading-none tabular-nums">
      <span className="text-[length:calc(1.75rem*var(--display-scale,1))] text-[color-mix(in_oklab,var(--accent-game)_75%,var(--foreground))] short:text-[length:calc(1.375rem*var(--display-scale,1))]">{score}</span>
      {of !== undefined && <span className="text-[length:calc(0.875rem*var(--display-scale,1))] text-foreground/70 short:text-[length:calc(0.75rem*var(--display-scale,1))]">/{of}</span>}
    </p>
  )
}

/** One player of the list: their seat label, the crown while they play, and their own score when they have one */
function PlayerRow({ player, score }: { player: PublicGame["players"][number]; score?: number }) {
  const t = useText()
  const { game } = useGame()
  const motionMode = useMotion()
  const held = useTurnHeld()
  const anyWaiting = game.status !== "over" && !held && game.waitingFor.length > 0
  const away = !game.present.includes(player.id)
  const me = player.id === game.meId
  const plays = anyWaiting && game.waitingFor.includes(player.id)
  return (
    <li>
      <PlayerCard player={player} away={away} me={me} host={player.id === game.hostId}>
        <div
          className={cn(
            "pointer-events-auto relative flex items-center gap-3 py-2.5 snug:justify-end snug:py-1.5 transition-opacity hover:opacity-100 motion-reduce:transition-none short:py-2 rail:py-1.5",
            away ? "opacity-50" : anyWaiting && !plays && "opacity-70",
          )}
        >
          <PlayerSeatLabel playerId={player.id} size="sm" label={me ? t("me") : undefined} className="min-w-0 text-base leading-tight short:text-sm" nameClassName="font-display text-[length:calc(1em*var(--display-scale,1))] brightness-150 snug:sr-only snug:group-focus-within/players:not-sr-only snug:group-hover/players:not-sr-only" />
          <AnimatePresence initial={false}>
            {plays && (
              <motion.span key="crown" initial={{ opacity: 0, scale: motionMode === "reduced" ? 1 : 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: fade(motionMode, 0.25), ease: EASE_STANDARD }} className="shrink-0 snug:order-first rail:absolute rail:right-full rail:mr-2">
                <TurnCrown still={motionMode === "reduced"} className="-my-1 size-6 short:size-5" />
              </motion.span>
            )}
          </AnimatePresence>
          {score !== undefined && <span className="ml-auto pl-5 short:pl-3 snug:ml-0 snug:pl-0 font-display text-[length:calc(1.125rem*var(--display-scale,1))] leading-none tabular-nums short:text-[length:calc(1rem*var(--display-scale,1))]">{score}</span>}
        </div>
      </PlayerCard>
    </li>
  )
}
