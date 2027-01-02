"use client"

import { AnimatePresence, MotionConfig } from "motion/react"
import { TURNED_STYLE, usePhoneTurn } from "./phone-turn"
import { useCallback, useEffect, useRef, useState } from "react"
import type { OptionValues } from "@pbgo/engine-kit"
import { cn } from "@pbgo/ui/utils"
import { afterRoundMoment } from "../../lib/round-moment"
import { playSound } from "../../lib/sound"
import type { SeatAvatarInput } from "../../lib/seat-avatar"
import { BetaFeedback, useBeta } from "./beta-feedback"
import { Chat } from "./chat"
import { ANNOUNCEMENT_LABELS } from "../../lib/announcement-settings"
import { ANNOUNCEMENT_PREVIEW, Announcement, type AnnouncementSettings } from "./announcement"
import { useGame } from "./context"
import { GuestDock, useGameMenu, useGuestName } from "./game-menu"
import { useHudDock } from "./hud-dock"
import { TableDebug } from "./table-debug"
import { TablePlayers } from "./table-players"
import { useSiteSettings } from "../settings-provider"
import { useBinding } from "../../lib/binding-context"
import { cornerLogoHeight } from "../../lib/corner-logo"
import { BOARD_ASIDE_VW, RAIL } from "../../lib/rail"
import { RailContext, useRail } from "../../lib/use-rail"
import { PromptHost } from "./prompt-host"
import { useAidsSync } from "./aids"
import { CardHintHost } from "./card-hint-host"
import { RestartNotice } from "./restart-notice"
import { TakeBack } from "./take-back"

// The log of the turns is in its own file, in the game's look; the games keep importing it from here
export { groupTurns, PlayerName, Ticker, type HistoryTurn } from "./ticker"
export { TurnInfo, TurnInfoLabel, TurnInfoValue } from "./turn-info"

/**
 * The game's logo at the top left, where the column of information leaves it the corner (nothing for a game whose Studio has none), and, under it, the line of a game in beta that asks for a word (`BetaFeedback`).
 */
function CornerLogo({ gameCode }: { gameCode: string }) {
  const { title, logo } = useSiteSettings()
  const { Logo } = useBinding()
  const beta = useBeta()
  if (!logo && !beta) return null
  return (
    <div className="absolute top-[max(3rem,env(safe-area-inset-top))] left-[max(3.75rem,env(safe-area-inset-left))] z-10 flex flex-col items-start gap-4">
      {logo && (
        <div style={{ height: cornerLogoHeight(logo) }}>
          <Logo src={logo} alt={title} className="h-full w-auto max-w-none object-contain object-left" />
        </div>
      )}
      <BetaFeedback gameCode={gameCode} />
    </div>
  )
}

/**
 * The top right of the screen, in the platform's look: the dock of the visitor's social panel (the app's, `useHudDock`), whose picture opens the menu of the game (its sound, its language, its setup, its rules, the way out…) with the
 * pages of their account, or, when there is no dock to show, the picture alone in a bar with the same menu (`GuestDock`); then the players of the table under it, with what each has so far. The dock opens over the players, hence the stacking.
 */
function TableCorner({ gameCode, options, onLeave, turns, scorePictures, className }: { gameCode: string; options: OptionValues; onLeave: () => void; turns: boolean; scorePictures?: readonly (string | null)[]; className?: string }) {
  const Dock = useHudDock()
  const menu = useGameMenu({ gameCode, options, onLeave })
  const name = useGuestName()
  const guest = <GuestDock menu={menu} name={name} />
  const rail = useRail()
  return (
    <div className={cn("flex flex-col items-end gap-8 short:gap-6 rail:contents", className)}>
      <div className="relative rail:contents">
        {rail === 0 && (
          // No logo in a window with no column: the line of a game in beta stands beside the dock, and leaves its place to the panel while it is open
          <div className="absolute inset-y-0 right-full mr-3 flex items-center group-has-[[data-slot=social-dock][data-state=open]]/hud:invisible">
            <BetaFeedback gameCode={gameCode} compact />
          </div>
        )}
        {/* eslint-disable-next-line react-hooks/static-components -- the dock is the app's component, given once by the context for the life of the page: it is not made while drawing */}
        <div className="platform relative z-20 font-sans text-foreground rail:mb-7 rail:self-end">{Dock ? <Dock menu={menu} guest={name} fallback={guest} /> : guest}</div>
      </div>
      <TablePlayers turns={turns} scorePictures={scorePictures} className="relative z-10 rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:invisible rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:transition-[visibility] rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:delay-250 rail:group-has-[[data-slot=social-dock][data-state=open]]/hud:duration-0 rail:order-2" />
    </div>
  )
}

/**
 * Standard game screen: the table (children) full screen. On a computer the right of it is the column of information (`lib/rail`), laid on the table with no card behind it: the social dock, the round, the players with their scores and the crown that turns beside the one who plays, the last turns of the
 * log, and the chat at its foot, a little wider than the column; the board stands a hair to the left of the middle, clear of it (`RailContext`, `RAIL.centre`), with the game's logo at the top left. The social panel opens over the column and the chat and moves nothing: the header goes over the chat while it is open, and what is under the panel is put away once it is covered (`invisible`, after the time the panel takes), so that nothing shows through it or around it.
 *
 * Where the window has no room for the column (a phone, a tablet held upright) the same parts stand in the corners, so that the cards keep the middle and the bottom: top left the state of the game (`ticker`: whose turn it is, what to do, the round, the history),
 * in the game's look; top right the social dock, the one island in the platform's look, with the settings and the way out, and the players of the table with their scores under it; bottom right the chat of the table, which only shows when it has
 * something to say. The players and the chat are still drawn in the platform's look (`platform-look.test.ts` lists what has not moved to the game's yet).
 * `overlay` is for the game's own buttons and panels. The table, the HUD and the overlay are as tall as the window and the cookie banner floats over all of them.
 *
 * `MotionConfig` makes every `motion` component below it follow the visitor's `prefers-reduced-motion`.
 *
 * The root clips (`overflow-clip`), it does not hide: a board may run past the screen on purpose (Courtisans' hand peeks from the
 * bottom), and an `overflow-hidden` box is still a scroll container, so focusing a card or a `scrollIntoView` would scroll the
 * whole table, HUD included, out of view. A clipped box cannot be scrolled.
 */
export function GameHud({
  onLeave,
  turns = true,
  scorePictures,
  ticker,
  overlay,
  children,
}: {
  onLeave: () => void
  /** False in a game with no turns, where anybody may play at any time (the board says so on its seats too, `active` of `PlayerSeat`): the list of the players shows no crown */
  turns?: boolean
  /** The pictures of the sides that share a score, in the order of `view.sharedScores`: the symbol of a team, at the left of its score in the list of the players */
  scorePictures?: readonly (string | null)[]
  ticker?: React.ReactNode
  overlay?: React.ReactNode
  children: React.ReactNode
}) {
  const { game } = useGame()
  // A phone held upright sees the screen turned, already the right way up for a phone turned to the left (`lib/phone-turn`)
  const turned = usePhoneTurn()
  // The aids the player switched off, kept the same on this device and on their account
  useAidsSync()
  const rail = useRail()
  // The table fills the whole screen, under the consent banner, which floats over it (`AnalyticsProvider floating`): a canvas that shrank with the banner would reflow the scene. The HUD and the game's overlays are in a layer as
  // tall as the window: the banner passes over them too and moves nothing (the owner's rule). The layer lets the pointer through to the table, and `contents` keeps the overlay's own pointer events
  return (
    <MotionConfig reducedMotion="user">
      <main className="group/hud relative h-dvh w-full overflow-clip bg-background text-foreground" data-turned={turned || undefined} data-rail={rail > 0 || undefined} data-corners={rail === 0 || undefined} style={{ ...(turned && TURNED_STYLE), "--rail": `${rail}px`, "--rail-mirror": rail > 0 ? `calc(${rail}px - ${BOARD_ASIDE_VW}vw)` : "0px" } as React.CSSProperties}>
        <div className="absolute inset-0">
          <RailContext.Provider value={rail}>{children}</RailContext.Provider>
        </div>
        <div className="pointer-events-none absolute inset-0">
          {rail > 0 && <CornerLogo gameCode={game.code} />}
          <header
            className={cn(
              "pointer-events-none absolute z-20 flex group-has-[[data-slot=social-dock][data-state=open]]/hud:z-40 pt-[max(1.25rem,env(safe-area-inset-top))]",
              // the foot of the column is the chat's: its field, and its last messages while they show
              rail > 0
                ? "inset-y-0 right-0 flex-col pb-20 [transition:padding_250ms_var(--ease-standard),z-index_0s_250ms] group-has-[[data-slot=social-dock][data-state=open]]/hud:[transition:padding_250ms_var(--ease-standard)] motion-reduce:[transition:z-index_0s_250ms] group-has-[[data-chat-shown]]/hud:pb-60"
                : "inset-x-0 top-0 items-start justify-between gap-4 [transition:z-index_0s_250ms] group-has-[[data-slot=social-dock][data-state=open]]/hud:[transition:none] pr-[max(1.5rem,env(safe-area-inset-right))] pb-8 pl-[max(1.5rem,env(safe-area-inset-left))] short:gap-2 short:pt-[max(0.75rem,env(safe-area-inset-top))] short:pr-[max(1rem,env(safe-area-inset-right))] short:pl-[max(1rem,env(safe-area-inset-left))]",
            )}
            style={rail > 0 ? { width: rail, paddingRight: RAIL.margin } : undefined}
          >
            {ticker}
            <TableCorner className="ml-auto" gameCode={game.code} options={game.options} onLeave={onLeave} turns={turns} scorePictures={scorePictures} />
          </header>
          <CardHintHost />
          <TakeBack />
          <RestartNotice />
          <div className="pointer-events-auto contents">{overlay}</div>
        </div>
        <Chat />
        <TableDebug />
        <PromptHost />
      </main>
    </MotionConfig>
  )
}

type Queued<T extends string> = { id: number; text: string; subtitle?: string; type: T; sound?: string; seats?: SeatAvatarInput[]; forced?: boolean }
let counter = 0

/**
 * Queue of full-screen announcements: `announce(text, type, { subtitle, sound, seats, replace })`, one at a time, each for its preset's duration.
 * `seats` are the players shown with it (`seatsOf` in `lib/seat-avatar`): the viewer for "your turn", the winners for a victory.
 * `replace` drops the queued announcements of the given types (e.g. a stale "your turn"); `first` puts it at the front.
 * The current one is also read out in a polite live region, for visitors who do not see the screen.
 */
export function useAnnouncements<T extends string>(settings: Record<T, AnnouncementSettings>, { paused = false }: { paused?: boolean } = {}) {
  const [queue, setQueue] = useState<Queued<T>[]>([])
  // What an announcement that is not drawn says, for the live region alone
  const [spoken, setSpoken] = useState<string | null>(null)
  const latest = useRef(settings)
  useEffect(() => {
    latest.current = settings
  })
  // paused (e.g. during the opening), the queue waits without showing anything
  const current = paused ? null : (queue[0] ?? null)
  // The last announcement of each kind, for the "Play" button of its folder in the debug panel
  const last = useRef<Partial<Record<string, { text: string; subtitle?: string; seats?: SeatAvatarInput[] }>>>({})
  // What waits for the end of a round to play out (`afterRoundMoment`), called off when the screen goes
  const held = useRef(new Set<() => void>())
  useEffect(() => {
    const waiting = held.current
    return () => waiting.forEach((off) => off())
  }, [])
  const announce = useCallback((text: string, type: T, options: { subtitle?: string; sound?: string; seats?: SeatAvatarInput[]; replace?: T[]; first?: boolean } = {}) => {
    last.current[type] = { text, subtitle: options.subtitle, seats: options.seats }
    // A kind that is not drawn (`shown`: the start, the turn) plays its sound and is read out, and draws nothing
    if (latest.current[type]?.shown === false) {
      const off = afterRoundMoment(() => {
        if (options.sound && latest.current[type]?.sound) playSound(options.sound, { bus: "alerts" })
        setSpoken([text, options.subtitle].filter(Boolean).join(". "))
      })
      held.current.add(off)
      if (options.replace) setQueue((q) => q.filter((x) => !options.replace!.includes(x.type)))
      return
    }
    const item = { id: ++counter, text, type, subtitle: options.subtitle, sound: options.sound, seats: options.seats }
    setQueue((q) => {
      const kept = options.replace ? q.filter((x) => !options.replace!.includes(x.type)) : q
      return options.first ? [item, ...kept] : [...kept, item]
    })
  }, [])
  const clear = useCallback(() => setQueue([]), [])
  // The debug panel plays a kind again, drawn whatever its `shown`: the last one the board said, or its name
  useEffect(() => {
    const play = (event: Event) => {
      const type = (event as CustomEvent<string>).detail as T
      if (!(type in latest.current)) return
      const seen = last.current[type] ?? { text: ANNOUNCEMENT_LABELS[type] ?? type, subtitle: "Preview" }
      setQueue([{ id: ++counter, type, ...seen, forced: true }])
    }
    window.addEventListener(ANNOUNCEMENT_PREVIEW, play)
    return () => window.removeEventListener(ANNOUNCEMENT_PREVIEW, play)
  }, [])
  const duration = current ? settings[current.type].duration : 0
  useEffect(() => {
    if (!current) return
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), duration * 1000)
    return () => clearTimeout(timer)
  }, [current, duration])
  const element = (
    <>
      <div role="status" aria-live="polite" className="ph-mask sr-only">
        {current ? [current.text, current.subtitle].filter(Boolean).join(". ") : spoken}
      </div>
      <AnimatePresence>
        {current && (
          <Announcement key={current.id} text={current.text} subtitle={current.subtitle} settings={current.forced ? { ...settings[current.type], shown: true } : settings[current.type]} sound={current.sound} seats={current.seats} live={false} />
        )}
      </AnimatePresence>
    </>
  )
  return { announce, clear, current, element }
}
