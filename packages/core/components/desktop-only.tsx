"use client"

import { MaximizeIcon, MonitorIcon, ShareIcon, SmartphoneIcon, XIcon } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { enterFullscreen, fullscreenOffer, type FullscreenOffer as Offer } from "../lib/fullscreen"
import { useSkin, useText } from "./skin-provider"

/**
 * Game pages (the board) and their admin preview, `/<slug>/game/…` and `/<slug>/preview/game` (shown by the gamemaster as
 * `/gamemaster/<slug>/preview/game`): the only ones the wall covers.
 */
const GAME_PAGES = /^(?:\/[^/]+\/(?:game|preview\/game)|\/gamemaster\/[^/]+\/preview\/game)(\/|$)/

/** The pages a phone may play on, once a game lets phones in: a board, and the made-up table of the previews (`/<slug>/preview/play`), where a phone is tried first */
const PLAY_PAGES = /^(?:\/[^/]+\/(?:game|preview\/game|preview\/play)|\/gamemaster\/[^/]+\/preview\/(?:game|play))(\/|$)/

/**
 * Below 900 px, covers the game pages when the skin asks for it (`interface.desktopOnly`, true by default).
 * The hub, with the page of the game where a table is opened, the rules and the rest of the site are not covered: they stay readable on mobile (search engines).
 *
 * A game that lets phones in (`desktopOnly` off) is played sideways: a phone held upright is asked to turn (`RotatePhone`), and a phone held sideways gets the offer of the full screen once (`FullscreenOffer`).
 */
export function DesktopOnly() {
  const { desktopOnly, decor } = useSkin()
  const t = useText()
  const pathname = usePathname()
  if (!desktopOnly) return PLAY_PAGES.test(pathname ?? "") ? <PhoneShell /> : null
  if (!GAME_PAGES.test(pathname ?? "")) return null
  return (
    <div className="fixed inset-0 z-[100] hidden flex-col items-center justify-center gap-5 bg-background px-8 text-center max-[899px]:flex">
      {decor.pattern && (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[length:128px_128px] opacity-[0.07]" style={{ backgroundImage: `url(${decor.pattern})` }} />
      )}
      <MonitorIcon className="relative size-12 text-foreground/80" strokeWidth={1.4} />
      <p className="relative max-w-sm font-display text-lg leading-snug text-balance text-foreground/85">{t("desktopOnly")}</p>
    </div>
  )
}

function PhoneShell() {
  return (
    <>
      <RotatePhone />
      <FullscreenOffer />
    </>
  )
}

/**
 * A phone held upright on a game that plays sideways: the whole screen asks to turn it, with a phone that turns, and, where the browser can, the button that puts the game full screen, which turns it sideways by itself (Android).
 * Drawn by the CSS alone (`portrait`, under 900 px), so that it shows from the first paint, before any script.
 */
function RotatePhone() {
  const t = useText()
  const { decor } = useSkin()
  const reduced = useReducedMotion()
  const offer = useOffer()
  return (
    <div className="fixed inset-0 z-[100] hidden flex-col items-center justify-center gap-6 bg-background px-8 text-center max-[899px]:portrait:flex">
      {decor.pattern && (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[length:128px_128px] opacity-[0.07]" style={{ backgroundImage: `url(${decor.pattern})` }} />
      )}
      <motion.div
        aria-hidden
        className="relative text-foreground/85"
        animate={reduced ? undefined : { rotate: [0, 0, -90, -90, 0] }}
        transition={{ duration: 2.6, times: [0, 0.25, 0.5, 0.85, 1], ease: "easeInOut", repeat: Infinity }}
      >
        <SmartphoneIcon className="size-14" strokeWidth={1.4} />
      </motion.div>
      <p className="relative max-w-xs font-display text-xl leading-snug text-balance text-foreground">{t("rotatePhone")}</p>
      {offer === "fullscreen" && (
        <button
          type="button"
          onClick={() => void enterFullscreen()}
          className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background"
        >
          <MaximizeIcon className="size-4" strokeWidth={2} />
          {t("fullscreenOffer")}
        </button>
      )}
    </div>
  )
}

/**
 * Once a page, on a phone held sideways: a small pill at the top of the board that offers the full screen (Android) or says how to add the platform's web app to the home screen (an iPhone, `lib/fullscreen`). It leaves by itself after
 * a while, or with its cross; nothing is kept on the device, so a new page offers it again.
 */
function FullscreenOffer() {
  const t = useText()
  const offer = useOffer()
  const [gone, setGone] = useState(false)
  const sideways = useSideways()
  // the time it stays counts from when it can be seen: a page opened upright waits for the phone to turn
  useEffect(() => {
    if (!offer || !sideways) return
    const id = setTimeout(() => setGone(true), 12000)
    return () => clearTimeout(id)
  }, [offer, sideways])
  if (!offer || gone) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[90] hidden justify-center px-4 max-[899px]:landscape:flex short:flex">
      <div className="platform pointer-events-auto flex max-w-md items-center gap-1 rounded-full border glass py-1 pr-1 pl-3 font-sans text-sm text-foreground shadow-float">
        {offer === "fullscreen" ? (
          <button
            type="button"
            onClick={() => {
              setGone(true)
              void enterFullscreen()
            }}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-2 font-semibold"
          >
            <MaximizeIcon className="size-4" strokeWidth={2} />
            {t("fullscreenOffer")}
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 py-1.5 pr-1 leading-snug">
            <ShareIcon className="size-4 shrink-0" strokeWidth={2} />
            {t("installAppHint")}
          </span>
        )}
        <button type="button" aria-label={t("fullscreenLater")} title={t("fullscreenLater")} onClick={() => setGone(true)} className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-muted">
          <XIcon className="size-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}

/** Whether the window is held sideways (the media query that shows the offer) */
function useSideways(): boolean {
  const [sideways, setSideways] = useState(false)
  useEffect(() => {
    const query = matchMedia("(orientation: landscape)")
    const read = () => setSideways(query.matches)
    read()
    query.addEventListener("change", read)
    return () => query.removeEventListener("change", read)
  }, [])
  return sideways
}

/** What this browser can be offered (`fullscreenOffer`), read once mounted (the server knows nothing of it) and again when the page enters or leaves the full screen */
function useOffer(): Offer {
  const [offer, setOffer] = useState<Offer>(null)
  useEffect(() => {
    const read = () =>
      setOffer(
        fullscreenOffer({
          coarse: matchMedia("(pointer: coarse)").matches,
          canFullscreen: !!document.fullscreenEnabled,
          isFullscreen: !!document.fullscreenElement,
          standalone: matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
          appleWebKit: "standalone" in navigator,
        }),
      )
    read()
    document.addEventListener("fullscreenchange", read)
    return () => document.removeEventListener("fullscreenchange", read)
  }, [])
  return offer
}
