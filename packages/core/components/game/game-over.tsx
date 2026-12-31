"use client"

import type { PlayerResult } from "@pbgo/engine-kit"
import { useEffect, useMemo, useState, type CSSProperties } from "react"
import { toast } from "sonner"
import { trackClient } from "@pbgo/analytics/client"
import { CREST_COLOURS } from "@pbgo/ui/crest-colours"
import { CROWN_SRC, TurnCrown } from "@pbgo/ui/game/turn-crown"
import { RankEmblem } from "@pbgo/ui/platform/rank-emblem"
import { cn } from "@pbgo/ui/utils"
import { useApi, useBinding } from "../../lib/binding-context"
import { endingOf, labelledPlacesOf, type Place, scoredOf, summaryOf, type GameOverEntry } from "../../lib/game-over"
import type { PublicGame } from "../../lib/game-types"
import { endMomentLeft } from "../../lib/end-moment"
import { tableDark, useTableCapture } from "../../lib/photo"
import { rematchOf } from "../../lib/rematch"
import { seatAvatar } from "../../lib/seat-avatar"
import { gameOverTheme } from "../../lib/ui-theme"
import { gameUrl } from "../../lib/site-url"
import { useMotion } from "../../lib/use-motion"
import { useSiteSettings } from "../settings-provider"
import { useSkin, useText, useWords } from "../skin-provider"
import { useContinue } from "./continue-context"
import { useGame } from "./context"
import { AnimatePresence } from "motion/react"
import { GameOverCard, GameOverVeil, ResultsButton, type ResultDetailRenderer } from "./game-over-card"
import { HostIcon } from "./host-icon"
import { SessionRating } from "./session-rating"
import { SharePanel } from "./share-panel"
import { useSeatTheme } from "./seat-label"
import { generateShareImage, shareLookOf, type ShareRow, uploadShare } from "./sharing"
import type { HistoryTurn } from "./ticker"
import { useRankChange } from "./use-rank-change"
import { useRematchToasts } from "./use-rematch-toasts"

/** How long after the end the table is photographed: what lands on it at the end (a celebration) is in the picture */
const SHOT_DELAY = 2400

/** The colours of the rank crests, which the platform's stylesheet names and a game's does not: the emblem of a rank is the same picture on every screen. */
const CREST_STYLE = CREST_COLOURS as CSSProperties

export type { GameOverCardProps, ResultDetailRenderer } from "./game-over-card"
export { winnerAnnouncement } from "../../lib/game-over"

/** How long the window has kept its size before the table is photographed again, so that the canvas has its new size too */
const RESIZE_SETTLE_MS = 300

/** The picture of the table behind the card, in pixels: about the proportions of the card, at twice its size, upright or, in a short window (a phone held sideways), wide */
const TABLE_PICTURE = { tall: { width: 900, height: 1200 }, short: { width: 900, height: 700 } } as const
/** Up to this height of the window, in CSS pixels, the card is in its short layout */
const SHORT_WINDOW = 480

/**
 * The end screen of a game, in the game's look (`GameOverCard`, dressed by `UI_THEME.gameOver` and `UI_THEME.seat` and the skin: its crown and its pattern): centered on the screen over a veil that dims the board, closed to look at the table and opened again with the button at the foot of the screen, it puts the winner at its head on the game's art and the others in rows, says how the game ended for
 * the visitor, and has the two buttons that go on from it. "Continue" leaves the finished table and goes on to the platform (`useContinue`: `GameClient` owns where). "Rematch" votes for another game at the same table (`POST …/replay`) and says how many of the
 * players still there agreed; when somebody else asks first, a toast of the game has the button that agrees (`useRematchToasts`). A member sees the experience the game gave them (+N XP, one point for each action they played, whatever the mode) and, for a table that counted for the rank, the rank points it gave or took (`useRankChange`). The share thumbnail is the share button's, drawn in the background.
 * `renderDetail`: the game's own rendering of a player's score breakdown (default: `label +n` chips). The table that lost together has no winner: the card says "Defeat".
 * `history`: the history of the game as the board gives its ticker (`groupTurns`); with it the card has its History view. `labelOf`: what a game played in teams calls a place, its team's name, written
 * on its row and after the names of its players in the scores.
 */
export function GameOver({
  onUpdate,
  renderDetail,
  history,
  sentences,
  labelOf,
}: {
  onUpdate: (p: PublicGame) => void
  renderDetail?: ResultDetailRenderer
  history?: readonly HistoryTurn[]
  sentences?: boolean
  labelOf?: (place: Place) => string | undefined
}) {
  const words = useWords()
  const t = useText()
  const { GAME, SLUG, UI_THEME } = useBinding()
  const api = useApi()
  const { hostIcon, decor, locale } = useSkin()
  const seat = useSeatTheme()
  const theme = useMemo(() => gameOverTheme(UI_THEME?.gameOver), [UI_THEME?.gameOver])
  const { view, game, nickname, color, avatarUrl } = useGame()
  const { title, logo } = useSiteSettings()
  const mode = useMotion()
  const goOn = useContinue()
  const [voting, setVoting] = useState(false)
  const [image, setImage] = useState<File | null>(null)
  // The page of the card that shares the game is open
  const [sharing, setSharing] = useState(false)
  // The card can be closed to look at the table as the game left it, and opened again
  const [open, setOpen] = useState(true)
  // The table's moment of the end of the game (the camera to the winners, the rain) plays out before the card comes
  const [waiting, setWaiting] = useState(() => endMomentLeft() > 0)
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setWaiting(false), endMomentLeft())
    return () => clearTimeout(timer)
  }, [waiting])
  const results = game.status === "over" ? view.results : null
  const lost = !!results && endingOf(results) === "defeat"
  const me = game.players.find((player) => player.id === game.meId)
  const rematch = rematchOf(game.players, game.replay, game.meId, GAME?.minPlayers ?? 1)
  // A guest has no rank to move and earns no experience: they are told how long the game lasted, for the share picture
  const rank = useRankChange(game.code, !!results && !!me)
  const seconds = rank?.seconds ?? null
  // The table seen from above, with nothing on it: the background of the card. Taken in the next frame, once the board has drawn what it just changed, and again when the window has a new size (a phone turned)
  const captureTable = useTableCapture()
  const [table, setTable] = useState<string | null>(null)
  // The dark of that table: the ground of the card and of the picture to share, so that both are of one colour with the table
  const [dark, setDark] = useState<string | null>(null)
  const over = !!results
  // Each player who sees the end is counted: the server's `game_finished` names the last one to move alone
  const seated = !!me
  const seats = game.players.length
  useEffect(() => {
    if (over && seated) trackClient("game_end_seen", { game: SLUG, players: seats })
  }, [over, seated, seats, SLUG])
  useEffect(() => {
    if (!captureTable || !over) return
    let timer = 0
    const take = () => {
      const { width, height } = window.innerHeight <= SHORT_WINDOW ? TABLE_PICTURE.short : TABLE_PICTURE.tall
      setTable(captureTable(width, height))
    }
    const frame = requestAnimationFrame(take)
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(take, RESIZE_SETTLE_MS)
    }
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener("resize", onResize)
    }
  }, [captureTable, over])
  useEffect(() => {
    if (!table) return
    let cancelled = false
    void tableDark(table).then((color) => !cancelled && setDark(color))
    return () => void (cancelled = true)
  }, [table])
  // The rank points of every player of a ranked game, by the place they sat at
  const pointsOf = useMemo(() => (rank?.seats?.length ? Object.fromEntries(rank.seats.flatMap(({ seat, points }) => (game.players[seat] ? [[game.players[seat]!.id, points]] : []))) : undefined), [rank, game.players])
  // The share picture, small in the corner of the card
  const imageUrl = useMemo(() => (image ? URL.createObjectURL(image) : null), [image])
  useEffect(() => () => void (imageUrl && URL.revokeObjectURL(imageUrl)), [imageUrl])

  const resultsKey = results ? `${game.code}|${results.coop ?? ""}|${results.winners.join()}|${results.players.map((j) => `${j.playerId}:${j.total}`).join()}` : null
  // Photographs the table and draws the picture to share
  async function drawShare() {
    if (!results) return null
    const lines: ShareRow[] = [...results.players]
      .sort((a, b) => a.rank - b.rank)
      .map((j) => ({
        rank: j.rank,
        nickname: game.players.find((x) => x.id === j.playerId)?.nickname ?? "?",
        color: color(j.playerId),
        total: j.total,
        winner: results.winners.includes(j.playerId),
      }))
    return generateShareImage({ lines, title, lost, scored: scoredOf(results), seconds }, shareLookOf(logo, CROWN_SRC, dark), `${SLUG}-${game.code}`, locale, t)
  }
  useEffect(() => {
    if (!results) return
    let cancelled = false
    const timer = setTimeout(() => {
      drawShare()
        .then((f) => !cancelled && setImage(f))
        .catch(() => !cancelled && toast.error(t("imageError")))
    }, SHOT_DELAY)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultsKey, locale, dark, seconds])

  /** Opens the page of the card that shares the game, on a picture drawn again from the table as it is now: on a page that was just loaded, the first one was taken before the cards had their faces. */
  async function openShare() {
    const file = await drawShare().catch(() => null)
    if (file) setImage(file)
    setSharing(true)
  }

  /** Votes for another game: whether it went through (a vote that is refused says why, in a toast, and the button can be pressed again). */
  async function vote(): Promise<boolean> {
    setVoting(true)
    try {
      onUpdate(await api.replay(game.code))
      return true
    } catch (e) {
      toast.error((e as Error).message)
      return false
    } finally {
      setVoting(false)
    }
  }
  useRematchToasts(game, rematch.mine, vote, (id) => seatAvatar({ nickname: nickname(id), color: color(id), imageUrl: avatarUrl(id) }))

  if (!results || waiting) return null
  // The card and the question in the corner share one ground: the dark of the table under them
  const look = dark ? { ...theme, surface: dark } : theme
  const entry = (result: PlayerResult): GameOverEntry => ({ result, nickname: nickname(result.playerId), color: color(result.playerId), imageUrl: avatarUrl(result.playerId) })
  // Players who share a rank share a place on the podium (a tie, the members of a team, named by the game when it gives `labelOf`); a table that plays together has one place
  const places = labelledPlacesOf(results, labelOf).map((place) => ({ rank: place.rank, entries: place.results.map(entry), ...(place.label ? { label: place.label } : {}) }))
  // A table that lost together has no winner to name: the text names the whole table
  const names = (lost ? results.players : results.players.filter((v) => results.winners.includes(v.playerId))).map((v) => nickname(v.playerId)).join(" & ")
  const points = (lost ? results.players[0]?.total : results.players.find((v) => results.winners.includes(v.playerId))?.total) ?? 0
  // The sentence that says the points is for one winner of a game that counts them: a team, a tie or a game with no points is told in two words
  const shareText = !scoredOf(results) || (!lost && results.winners.length > 1) ? `${names} · ${t(lost ? "defeatTitle" : "victoryTitle")}` : lost ? t("lostWith", { names, points }) : t("winsWith", { names, points })

  return (
    <>
      {/* Now and then, in the corner: how much the player enjoyed the game */}
      <SessionRating game={SLUG} code={game.code} players={game.players.length} ranked={!!rank?.ranked} member={!!me?.tag} theme={look} motion={mode} enabled={!!me} tucked={open} />
      <AnimatePresence>
        {open && (
          <div key="result" className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-8 short:p-3">
            <GameOverVeil motion={mode} onClose={() => setOpen(false)} />
            <GameOverCard
              theme={look}
              seat={seat}
              pattern={decor.pattern}
              table={table}
              shareImage={imageUrl}
              sharing={sharing && image && imageUrl ? <SharePanel file={image} src={imageUrl} text={shareText} link={gameUrl(SLUG)} publish={(file) => uploadShare(SLUG, game.code, file, locale)} onBack={() => setSharing(false)} /> : undefined}
              pointsOf={pointsOf}
              game={title}
              crown={(size) => (hostIcon ? <HostIcon className={cn("inline-block shrink-0 bg-current", size)} /> : <TurnCrown still className={size} />)}
              summary={summaryOf(results, game.meId, words, labelOf)}
              places={places}
              winners={results.winners}
              together={results.coop}
              meId={game.meId}
              rank={rank}
              history={history}
              sentences={sentences}
              rematch={rematch}
              voting={voting}
              onRematch={() => void vote()}
              onContinue={goOn ?? undefined}
              signInHref={me && !me.tag ? `/login?next=${encodeURIComponent(`/game/${SLUG}`)}` : undefined}
              onShare={image ? () => void openShare() : undefined}
              renderDetail={renderDetail}
              onClose={() => {
                setOpen(false)
                setSharing(false)
              }}
              emblem={(rank) => <RankEmblem rank={rank} className="size-10 rounded-xl text-xl" style={CREST_STYLE} />}
              motion={mode}
            />
          </div>
        )}
      </AnimatePresence>
      {!open && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center pb-6">
          <ResultsButton onOpen={() => setOpen(true)} />
        </div>
      )}
    </>
  )
}
