"use client"

import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { enterFullscreen, fullscreenOffer, isIPhone } from "../../lib/fullscreen"
import { SmartphoneIcon } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { EASE_STANDARD } from "@pbgo/ui/motion"
import { Button } from "@pbgo/ui/platform/button"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { ApiClientError } from "../../lib/api"
import type { BoardProps } from "../../lib/binding"
import { useApi, useBinding } from "../../lib/binding-context"
import type { PublicGame } from "../../lib/game-types"
import { checkWords, collectiveProgress, type CurtainState, curtainState, type LoadingRow, loadingRows, READY_LOAD_GRACE_MS, secondsLeft } from "../../lib/ready-curtain"
import { openingLength, openingOf } from "../../lib/opening"
import { useDeadline } from "../../lib/use-deadline"
import { SANDBOX_CODE } from "../../lib/sandbox"
import { type LoadingProgress, openLoading } from "../../lib/realtime"
import { useGraphics } from "../../lib/graphics"
import { BoardBoundary } from "./board-boundary"
import { NoGraphics } from "./no-graphics"
import { StartScreen } from "./start-screen"
import { TableLineProvider } from "./table-line"
import { useSkin, useText, useWords } from "../skin-provider"

/** Tries to say "I'm ready" this many times before leaving it to the next change of the table */
const READY_ATTEMPTS = 3

/**
 * The board of a table that has started, behind the start screen (PLT-107). The board is drawn from the first moment, from the view the table gives the player, and loads its pictures behind the screen (`held`, `onLoaded` and `onProgress` of
 * `BoardProps`); the screen is the platform's (`StartScreen`) and shows one collective bar, how far every board of the table is, a row for each player and a button, "I'm here", which every player presses to say they are there: the host who started
 * the table included, and the player who took its last seat, since a table that is full begins by itself and must not draw an absent player into a game. Nothing is automatic. A player is ready when they have pressed it and their board is loaded: the
 * table is told (`POST …/ready`) when both are true, and a press made before the board is loaded is kept until it is. While the table is `starting` the screen stays up for everybody, loaded or not, until the last player is ready and the game begins;
 * then it goes, for each player, and the board plays its opening from then on. A player who has not pressed when the time is up is unseated by the table. A player who comes back to a game under way gets the same screen with their own bar only, no
 * button and no barrier: it goes as soon as their board is loaded.
 */
export function BoardEntry({
  game,
  receivedAt,
  reload,
  data,
  onUpdate,
  onLeave,
  onCancel,
  onKick,
  onBoardLoaded,
}: {
  game: PublicGame
  /** When `game` arrived, in `performance.now()` terms: the time left of the check is measured from then */
  receivedAt: number
  reload: () => void
  data?: unknown
  onUpdate: BoardProps["onUpdate"]
  onLeave: () => void
  /** The player cancels while the table is in its ready check; no button without it (the made-up table) */
  onCancel?: () => void
  /** The host removes a player from the ready check: given to the host alone */
  onKick?: (player: { id: string; nickname: string }) => void
  /** The board of this player is loaded, behind the screen: for the made-up table, which begins then by itself */
  onBoardLoaded?: () => void
}) {
  const { Game, SLUG } = useBinding()
  const t = useText()
  const api = useApi()
  const graphics = useGraphics()
  const starting = game.status === "starting"
  const meId = game.meId

  // How far this player's board is: it reports it, and it is loaded when it says so, or when a board that does not is no longer waited for
  const [reported, setReported] = useState(0)
  const [boardLoaded, setBoardLoaded] = useState(false)
  const [graceOver, setGraceOver] = useState(false)
  const onLoaded = useCallback(() => setBoardLoaded(true), [])
  const onProgress = useCallback((share: number) => setReported((value) => Math.max(value, Math.min(1, share))), [])
  useEffect(() => {
    const timer = setTimeout(() => setGraceOver(true), READY_LOAD_GRACE_MS)
    return () => clearTimeout(timer)
  }, [])
  const loaded = boardLoaded || graceOver
  const own = loaded ? 1 : reported
  useEffect(() => {
    if (loaded) onBoardLoaded?.()
  }, [loaded, onBoardLoaded])

  // The player said they are there: nothing is sent before, whatever the board is doing. The table has them down as ready, or knew it when the page opened (back during the check): it stays so when the game begins and the table forgets the marks
  const [confirmed, setConfirmed] = useState(false)
  const [sent, setSent] = useState(false)
  const [knownReady, setKnownReady] = useState(false)
  if (!knownReady && meId && game.ready.includes(meId)) setKnownReady(true)
  const marked = knownReady || sent

  // The host removed a player during the check: the game is set up again for the seats that stay, so the board is drawn anew from the new game and nobody is marked ready any more. A player who had pressed is not asked twice: it is said again once the new board is loaded
  const seats = game.players.map((player) => player.id).join(" ")
  const [deal, setDeal] = useState({ seats, count: 0 })
  if (starting && deal.seats !== seats) {
    setDeal({ seats, count: deal.count + 1 })
    setConfirmed(confirmed || marked)
    setSent(false)
    setKnownReady(false)
    setReported(0)
    setBoardLoaded(false)
  }

  // A player is ready when they said they are there and their board is loaded; a press made before the board is loaded is sent when it is. The table decides, once everybody is
  useEffect(() => {
    if (!starting || !confirmed || !loaded || marked) return
    let stopped = false
    void (async () => {
      for (let attempt = 1; attempt <= READY_ATTEMPTS && !stopped; attempt++) {
        try {
          onUpdate(await api.ready(game.code))
          if (!stopped) setSent(true)
          return
        } catch (error) {
          // Unseated while the board loaded (the check ended): the table says so when it is asked, and the page leaves it
          if (error instanceof ApiClientError && error.code === "UNKNOWN_PLAYER") return reload()
          await new Promise((resolve) => setTimeout(resolve, 800 * attempt))
        }
      }
      // The table could not be told: the button is theirs again, to press once the line is back, instead of a wait for nothing
      if (!stopped) setConfirmed(false)
    })()
    return () => {
      stopped = true
    }
  }, [starting, confirmed, loaded, marked, deal.count, api, game.code, onUpdate, reload])

  // How far the others are: what the boards of the table tell each other, while the check lasts
  const [others, setOthers] = useState<LoadingProgress>({})
  const channel = useRef<ReturnType<typeof openLoading>>(null)
  useEffect(() => {
    if (!starting || !meId || game.code === SANDBOX_CODE) return
    const open = openLoading(SLUG, game.code, meId, setOthers)
    channel.current = open
    return () => {
      open?.close()
      channel.current = null
    }
  }, [starting, meId, SLUG, game.code])
  // What this board has loaded is said again whenever it changes and to a channel that has just opened (this effect runs after the one that opens it)
  useEffect(() => {
    channel.current?.report(own)
  }, [own, starting, meId, SLUG, game.code])

  // The deadline of a game with a clock: counted down here for every board, and the table asked to play it when it ends
  const deadlineAt = useDeadline(game, receivedAt, async () => onUpdate(await api.tick(game.code)))

  // The time left, measured from the moment the table said it; when it is up the table is asked at once, and again until it answers: the first look at it ends the check
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!starting) return
    const timer = setInterval(() => setNow(performance.now()), 250)
    return () => clearInterval(timer)
  }, [starting])
  const left = secondsLeft(game.readyInMs, receivedAt, now)
  const timeUp = starting && left === 0
  useEffect(() => {
    if (!timeUp) return
    reload()
    const timer = setInterval(reload, 1500)
    return () => clearInterval(timer)
  }, [timeUp, reload])

  const { desktopOnly } = useSkin()
  const state = curtainState({ status: game.status, confirmed, marked, loaded })
  const lifted = state === "lifted"
  const opening = openingOf()
  const rows = useMemo(() => loadingRows({ players: game.players, ready: game.ready, reported: others, meId, own }), [game.players, game.ready, others, meId, own])
  const line = useMemo(() => ({ onUpdate, receivedAt }), [onUpdate, receivedAt])
  if (!Game) return null
  // Asked before anybody can say they are there: a player who would see no board is not drawn into a game, and is told what to do
  if (!graphics) return <NoGraphics onLeave={starting && onCancel ? onCancel : onLeave} />
  const ready = rows.filter((row) => row.ready).length

  return (
    <>
      {/* Nothing under the screen can be reached by the keyboard either */}
      <div className="contents" inert={!lifted}>
        <BoardBoundary onRestart={reload}>
          <TableLineProvider value={line}>
            <Game key={deal.count} game={game} data={data} onUpdate={onUpdate} onLeave={onLeave} held={!lifted} deadlineAt={deadlineAt} onLoaded={onLoaded} onProgress={onProgress} />
          </TableLineProvider>
        </BoardBoundary>
      </div>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {!lifted && (
            <motion.div
              key="start-screen"
              // Over the board and its HUD, below the wall of the narrow screens and the cookie banner. It covers the whole window, as the board does, so that none of the board shows under the banner, which floats over the screen and takes no room from it.
              // It leaves as the opening of the game (`OPENING`): the words go, the black opens onto the table and the logo goes last; the board plays its entrance and its deal under it from the same moment
              className="fixed inset-x-0 top-0 z-[45] h-dvh"
              exit="gone"
              variants={{ gone: { pointerEvents: "none", transition: { duration: openingLength(opening) } } }}
            >
              <motion.div
                aria-hidden
                className="platform absolute inset-0 bg-background"
                variants={{ gone: { opacity: 0, transition: { delay: opening.veil.delay, duration: opening.veil.duration, ease: EASE_STANDARD } } }}
              />
              <div className="relative">
                {starting ? (
                  <CheckScreen
                    state={state}
                    onConfirm={() => {
                      setConfirmed(true)
                      phoneFullscreen(desktopOnly)
                    }}
                    progress={collectiveProgress(rows)}
                    caption={t("readyCount", { ready, count: rows.length })}
                    seconds={left}
                    rows={rows}
                    onCancel={onCancel}
                    onKick={
                      onKick &&
                      ((id) => {
                        const player = game.players.find((candidate) => candidate.id === id)
                        if (player) onKick(player)
                      })
                    }
                  />
                ) : (
                  <StartScreen title={t("loadingTable")} progress={own} caption={`${Math.round(own * 100)}%`} backdrop={false} />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </>
  )
}

/**
 * The start screen of a table in its ready check: the words for where the player stands, the bar and a row for each player, and the button. The button is theirs to press until they do: it takes the focus when the screen comes up, so that Enter or Space
 * presses it, and from the press on it is disabled, with a spinner, and says that the others are awaited. Under it, every player can cancel at any moment, and the host has a cross on the row of each other player to remove them.
 */
function CheckScreen({
  state,
  onConfirm,
  progress,
  caption,
  seconds,
  rows,
  onCancel,
  onKick,
}: {
  state: Exclude<CurtainState, "lifted">
  onConfirm: () => void
  progress: number
  caption: string
  seconds: number | null
  rows: readonly LoadingRow[]
  onCancel?: () => void
  onKick?: (id: string) => void
}) {
  const t = useText()
  const words = checkWords(state, useWords())
  const pressed = state !== "confirm"
  return (
    <StartScreen title={words.title} subtitle={words.subtitle} progress={progress} caption={caption} seconds={seconds} rows={rows} onKick={onKick} backdrop={false}>
      <div className="flex flex-col items-center gap-2 short:flex-row">
        <Button size="xl" className="min-w-64" autoFocus disabled={pressed} onClick={onConfirm}>
          {pressed && <Spinner data-icon="inline-start" />}
          {words.button}
        </Button>
        {onCancel && (
          <Button size="lg" variant="ghost" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
      </div>
      <TurnPhone />
    </StartScreen>
  )
}

/**
 * Under the button, on an iPhone held upright: turn the phone. The board is drawn sideways there (`lib/phone-turn`) and no browser of an iPhone can hold the screen sideways, so the player is told before the game begins. The line goes when the phone is turned.
 */
function TurnPhone() {
  const t = useText()
  const { desktopOnly } = useSkin()
  const iPhone = useSyncExternalStore(
    () => () => {},
    () => isIPhone(navigator.userAgent),
    () => false,
  )
  if (desktopOnly || !iPhone) return null
  return (
    <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground landscape:hidden">
      <SmartphoneIcon aria-hidden className="size-4 shrink-0 rotate-90" strokeWidth={2} />
      {t("turnPhone")}
    </p>
  )
}

/**
 * On a phone, in a game that phones may play, the press of "I'm here" puts the page full screen and holds it sideways where the browser can (Android; an iPhone's Safari cannot: its board is drawn turned while the phone stays upright,
 * `lib/phone-turn`). The press is the gesture a browser asks for before it goes full screen.
 */
function phoneFullscreen(desktopOnly: boolean) {
  if (desktopOnly) return
  const offer = fullscreenOffer({
    coarse: matchMedia("(pointer: coarse)").matches,
    canFullscreen: !!document.fullscreenEnabled,
    isFullscreen: !!document.fullscreenElement,
    standalone: matchMedia("(display-mode: standalone)").matches,
    appleWebKit: "standalone" in navigator,
  })
  if (offer === "fullscreen") void enterFullscreen()
}
