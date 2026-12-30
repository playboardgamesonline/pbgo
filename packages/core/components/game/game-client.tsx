"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { trackClient, useIdentifyPlayer } from "@pbgo/analytics/client"
import { Button } from "@pbgo/ui/platform/button"
import { PrimaryButton, Screen, Paragraph } from "../home/screen"
import { useApi, useBinding } from "../../lib/binding-context"
import { departedOf, departureKey, stillKnown } from "../../lib/departure"
import { putOff } from "../../lib/open-games"
import { checkEnd, checkEndWords, endedEarly } from "../../lib/ready-curtain"
import { continuePath, gamePath, searchPath, tablePath } from "../../lib/site-url"
import { restartCalledOff, restartOpen } from "../../lib/restart"
import { useLiveGame } from "../../lib/use-live-game"
import { useWakeLock } from "../../lib/use-wake-lock"
import { useText, useWords } from "../skin-provider"
import { ContinueProvider } from "./continue-context"
import { DepartureDialog, type DepartureChoice } from "./departure-dialog"
import { LeaveDialog } from "./leave-dialog"
import { PauseProvider } from "./pause-context"
import { PausedScreen } from "./paused-screen"
import { RestartProvider } from "./restart-context"
import { BoardEntry } from "./ready-screen"
import { StartScreen } from "./start-screen"

/** How long the words of a ready check that fell through stay on the screen before the page goes back to the table, in milliseconds */
const FAILED_MS = 3500

/** How long a player whom the game waits for stays away before the others are asked what they do, once the table says they are, in milliseconds */
const AWAY_MS = 15_000

/**
 * A table of the game, `/<slug>/game/<code>`: its board once it is started, behind the platform's start screen while the boards load and the players get ready (`BoardEntry`, PLT-107). A table is opened, joined and started on the platform's page of the game (PLT-106), so this
 * page has no lobby: the server sends the link of a table that waits to the platform (`GamePage`), and a table that is read as waiting here, a moment after it was not (the page was drawn from an older read), is sent there too, after a few words when it
 * was in its ready check (the players who were not ready are unseated, the others are back at the table, and a table where nobody was ready is gone: the player goes to the game's page). What is left is the board, a spinner while it loads, and the two screens
 * of a table that has no board for the visitor: one that does not exist, and one that started without them.
 *
 * While the boards load everybody may cancel, which leaves the table and ends the check for the others, and the host may remove a player, who the others then start without (`ranked`: not at a ranked table, which is not paused either); the page of whoever it happens to says which it was (`checkEnd`).
 *
 * A game that is paused has a screen of its own in place of the board (`PausedScreen`), for whoever pauses it from the menu (`PauseProvider`) and whoever comes back to it, and its board loads again once it goes on.
 *
 * "Start the game again" in the menu asks the player first, then opens the vote of the table (`RestartProvider`, `RestartNotice`); not in a ranked game.
 *
 * When somebody goes from the game, by leaving it or by closing the page while it waits for them, those who stay are asked what they do (`DepartureDialog`): go on, start again without them, or leave; the last one there is offered another
 * table of the game. Not in a ranked game, which is played to its end.
 *
 * "Leave" in the menu of the game really leaves (PLT-120): a table in its ready check or a game in progress asks first (`LeaveDialog`), then tells the server (the leave route: the seat is played from then on, and the player may open another
 * game at once), then takes the player to the platform's page of the game. A game that is over is left without asking, by that menu row and by the "Continue" of the end screen (`ContinueProvider`): the same call marks the seat, so that the
 * others' rematch no longer waits for the player, and the player goes on to the platform (`continuePath`: a member's home, a guest's public home).
 */
export function GameClient({ code, data, ranked = false }: { code: string; data?: unknown; ranked?: boolean }) {
  const router = useRouter()
  const t = useText()
  const words = useWords()
  const { SLUG, GAME, Game } = useBinding()
  const api = useApi()
  const { game, receivedAt, error, goneAt, apply, reload } = useLiveGame(code)
  const [asking, setAsking] = useState(false)
  // The player that the host is asked to confirm the removal of
  const [removing, setRemoving] = useState<{ id: string; nickname: string } | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [restarting, setRestarting] = useState(false)
  // The player has left: the screen goes on saying so until the page is gone, instead of showing the table as one they do not sit at
  const [left, setLeft] = useState(false)
  useIdentifyPlayer(game?.meId ?? null)
  // A phone does not go to sleep between two turns
  useWakeLock(!!game?.meId && (game.status === "starting" || game.status === "playing"))
  const waiting = game?.status === "lobby"
  const seated = !!game?.meId
  // The table was in its ready check when this page saw it with the player at it, and its game has not begun with them: if it is back in the lobby, gone, or going on without them, the check fell through. When it was due to end says whether somebody ended it
  const [sawCheck, setSawCheck] = useState(false)
  const [began, setBegan] = useState(false)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  if (!sawCheck && seated && game.status === "starting") setSawCheck(true)
  if (!began && seated && game.status !== "lobby" && game.status !== "starting") setBegan(true)
  if (seated && game.status === "starting" && game.readyInMs !== null && endsAt !== receivedAt + game.readyInMs) setEndsAt(receivedAt + game.readyInMs)
  const ended = checkEnd({ sawCheck, began, status: game?.status ?? null, players: game?.players.length ?? 0, seated, unknown: error !== null, early: endedEarly(endsAt, goneAt ?? receivedAt) })
  // The player's own cancel is on its way: the table may be read without them before the answer is there, which is nothing to tell them
  const leavingNow = leaving && (!seated || waiting || error !== null)
  const fellThrough = ended !== null && !leavingNow && !left
  const gone = ended?.to === "game"
  const backTo = gone ? gamePath(SLUG) : tablePath(SLUG, code)
  // A member's seat has a tag, a guest's has none: where they go on to is not the same (`continuePath`)
  const member = !!game?.players.find((player) => player.id === game.meId)?.tag

  // Where a player goes on to once the game is over, from the "Leave" of the menu or the "Continue" of the end screen: the table is left, and the screen says so until the page is gone, as the leave window's does
  async function goOn() {
    setLeft(true)
    try {
      await api.leave(code)
    } catch {
      // The player goes on anyway: a table they did not leave only goes on waiting for their word to a rematch
    }
    router.push(continuePath(member))
  }

  useEffect(() => {
    if (fellThrough) {
      const timer = setTimeout(() => router.replace(backTo), FAILED_MS)
      return () => clearTimeout(timer)
    }
    if (waiting && !leaving && !left) router.replace(tablePath(SLUG, code))
  }, [fellThrough, waiting, leaving, left, backTo, router, SLUG, code])

  // A vote to start the game again that somebody called off goes from the screen: the players are told that the game goes on
  const shown = useRef(game)
  useEffect(() => {
    const before = shown.current
    shown.current = game
    if (before && game && restartCalledOff(before, game)) toast(t("restartCalledOff"))
  }, [game, t])

  // Who went from the game and whom this player was asked about already: those who had left when the page opened are no news
  const [known, setKnown] = useState<ReadonlySet<string> | null>(null)
  if (game && known === null) setKnown(new Set(game.players.filter((player) => player.left).map((player) => departureKey("left", player.id))))
  if (game && known !== null && stillKnown(known, game.present) !== known) setKnown(stillKnown(known, game.present))
  const found = game && known && !ranked && !asking && !restarting ? departedOf(game, known, GAME?.minPlayers ?? 1) : null
  // A player who seems away is given a moment: a board that has just opened, or a phone that is back, is seen again within a few seconds
  const awayKey = found?.kind === "absent" ? found.gone.join(" ") : null
  const [awayFor, setAwayFor] = useState<string | null>(null)
  useEffect(() => {
    if (awayKey === null) return
    const timer = setTimeout(() => setAwayFor(awayKey), AWAY_MS)
    return () => {
      clearTimeout(timer)
      setAwayFor(null)
    }
  }, [awayKey])
  const departed = awayKey === null || awayFor === awayKey ? found : null

  async function afterDeparture(choice: DepartureChoice) {
    if (!departed) return
    const { kind, gone, alone } = departed
    if (choice === "restart") apply(await api.restart(code, true, { without: kind === "absent" ? gone : [] }))
    if (choice === "leave" || choice === "find") {
      setLeaving(true)
      try {
        await api.leave(code)
      } catch (failure) {
        setLeaving(false)
        throw failure
      }
      setLeft(true)
      router.push(choice === "find" ? searchPath(SLUG) : gamePath(SLUG))
    }
    trackClient("departure_answered", { game: SLUG, kind, alone, choice })
    setKnown((before) => new Set([...(before ?? []), ...gone.map((id) => departureKey(kind, id))]))
    // To go on is to play for who is away: refused when they are back or when the table has not waited long enough, and the notice of the board then offers it in its time
    if (choice === "continue" && kind === "absent" && !alone) await api.takeover(code, gone).then(apply, () => {})
  }

  if (left || leavingNow) return <StartScreen title={t("leavingTable")} busy />

  // Before the board: a check that fell through leaves nothing to play, whatever the page was last shown (a table that is gone is read as an error, and the game it held is still in hand)
  if (fellThrough)
    return (
      <StartScreen {...checkEndWords(ended, words)}>
        <Button onClick={() => router.replace(backTo)}>{gone ? t("backToGame") : t("backToTable")}</Button>
      </StartScreen>
    )

  const leaveDialog = (phase: "starting" | "playing" | "paused") => (
    <LeaveDialog
      open={asking}
      phase={phase}
      onOpenChange={setAsking}
      onConfirm={async () => {
        setLeaving(true)
        try {
          await api.leave(code)
        } catch (failure) {
          setLeaving(false)
          throw failure
        }
        setLeft(true)
        router.push(gamePath(SLUG))
      }}
    />
  )

  if (game?.status === "paused" && game.meId)
    return (
      <>
        <PausedScreen
          game={game}
          onResume={async () => apply(await api.resume(code))}
          onLater={() => {
            // They have just been told of this game: the hub does not tell them again at once, unless somebody comes back to it
            putOff({ game: SLUG, code: game.code, players: game.players.filter((player) => player.id !== game.meId).map((player) => ({ nickname: player.nickname, avatarUrl: null, present: game.present.includes(player.id) })) })
            router.push(continuePath(member))
          }}
          onGiveUp={() => setAsking(true)}
        />
        {leaveDialog("paused")}
      </>
    )

  async function pause() {
    try {
      apply(await api.pause(code))
    } catch (failure) {
      toast.error(failure instanceof Error && failure.message ? failure.message : t("somethingWrong"))
    }
  }

  if (Game && game && game.meId && game.status !== "lobby" && game.view) {
    const phase = game.status === "starting" ? "starting" : "playing"
    return (
      <>
        <PauseProvider value={game.status === "playing" && !ranked ? () => void pause() : null}>
          <RestartProvider value={game.status === "playing" && !ranked && !restartOpen(game) ? () => setRestarting(true) : null}>
          <ContinueProvider value={() => void goOn()}>
            <BoardEntry
              game={game}
              receivedAt={receivedAt}
              reload={reload}
              data={data}
              onUpdate={apply}
              onLeave={() => (game.status === "over" ? void goOn() : setAsking(true))}
              onCancel={() => setAsking(true)}
              onKick={game.hostId === game.meId && !ranked ? setRemoving : undefined}
            />
          </ContinueProvider>
          </RestartProvider>
        </PauseProvider>
        {leaveDialog(phase)}
        {departed && <DepartureDialog key={`${departed.kind}:${departed.gone.join()}`} departed={departed} names={departed.gone.map((id) => game.players.find((player) => player.id === id)?.nickname ?? "")} onChoose={afterDeparture} />}
        {restarting && phase === "playing" && (
          <LeaveDialog
            open
            phase="restarting"
            onOpenChange={() => setRestarting(false)}
            onConfirm={async () => {
              apply(await api.restart(code, true))
              setRestarting(false)
            }}
          />
        )}
        {removing && game.status === "starting" && (
          <LeaveDialog
            open
            phase="removing"
            name={removing.nickname}
            onOpenChange={() => setRemoving(null)}
            onConfirm={async () => {
              apply(await api.kick(code, removing.id))
              setRemoving(null)
            }}
          />
        )}
      </>
    )
  }

  const backButton = <PrimaryButton onClick={() => router.push(gamePath(SLUG))}>{t("backHome")}</PrimaryButton>

  if (error)
    return (
      <Screen cta={backButton}>
        <Paragraph>{t("gameNotFound", { code })}</Paragraph>
      </Screen>
    )

  // A game that ended a while ago has no board: the table lets go of its state a day after its last write (`FINISHED_STATE_RETENTION_HOURS`), and what the game was stays as a result
  if (game?.status === "over" && !game.view)
    return (
      <StartScreen title={t("tableClosedTitle")} subtitle={t("tableClosedText")}>
        <Button onClick={() => router.replace(gamePath(SLUG))}>{t("backToGame")}</Button>
      </StartScreen>
    )

  // The table is being read, it is on its way to the platform's page, or the visitor sits at it and its board is about to be drawn: the platform's screen, which the start screen goes on with
  if (!game || waiting || game.meId) return <StartScreen title={t("loadingTable")} busy />

  return (
    <Screen cta={backButton}>
      <Paragraph>{t("alreadyStarted")}</Paragraph>
    </Screen>
  )
}
