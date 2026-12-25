"use client"

import { ArrowLeft01Icon, Copy01Icon, Download01Icon, Share01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { SOCIAL_NAMES, SocialMark, socialLabel, type SocialName } from "@pbgo/ui/brands"
import { useSiteSettings } from "../settings-provider"
import { useText } from "../skin-provider"
import { canShare, copyImage, downloadFile, shareFile, socialPostUrl } from "./sharing"

const PRESS = "cursor-pointer outline-none transition-colors hover:bg-current/10 focus-visible:bg-current/10 focus-visible:ring-2 focus-visible:ring-current/40 active:bg-current/15 motion-reduce:transition-none"

/** One thing to do with the picture, a row as wide as the card: its icon and what it does. */
function Option({ icon, label, onPress }: { icon: IconSvgElement; label: string; onPress: () => void }) {
  return (
    <li>
      <button type="button" onClick={onPress} className={`flex h-12 w-full items-center gap-3.5 rounded-xl px-3 text-left text-base font-semibold tracking-[-0.01em]! normal-case! short:h-10 ${PRESS}`}>
        <HugeiconsIcon icon={icon} strokeWidth={2} className="size-5 shrink-0 opacity-70" />
        {label}
      </button>
    </li>
  )
}

/** How long the post waits for the picture to be copied, in milliseconds */
const COPY_MOST = 900

const copyable = () => typeof window !== "undefined" && "ClipboardItem" in window && !!navigator.clipboard?.write

/**
 * The page of the end card that shares the game (`sharing` of `GameOverCard`): a button that goes back to the result, the picture, what can be done with it, and the social networks. A network takes no picture from a link, so its button copies the picture first, ready to be pasted in the post, then opens the post with its text and
 * the link of the game; on a phone, Instagram opens the device's own share sheet, which hands it the picture. In a short window (a phone held sideways) the options stand beside the picture.
 */
export function SharePanel({ file, src, text, link, onBack }: { file: File; src: string; text: string; link: string; onBack: () => void }) {
  const { title } = useSiteSettings()
  const t = useText()
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => back.current?.focus({ preventScroll: true }), [])
  const native = canShare(file)

  async function copy() {
    try {
      await copyImage(file)
      toast.success(t("imageCopied"))
      return true
    } catch {
      return false
    }
  }

  async function share() {
    try {
      await shareFile(file, text, title)
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error(t("shareFailed"))
    }
  }

  async function post(social: SocialName) {
    if (social === "instagram" && native) return share()
    // Copied before the post opens, since a page that lost the focus cannot write to the clipboard; not waited for long, or the browser would take the new tab for a pop-up
    if (copyable()) await Promise.race([copy(), new Promise((done) => setTimeout(done, COPY_MOST))])
    const opened = window.open(socialPostUrl(social, `${title} · ${text}`, link), "_blank")
    if (opened) opened.opener = null
    else toast.error(t("shareFailed"))
  }

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 short:gap-2"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return
        e.stopPropagation()
        onBack()
      }}
    >
      <header className="flex h-9 shrink-0 items-center justify-center">
        <button
          ref={back}
          type="button"
          aria-label={t("viewResult")}
          title={t("viewResult")}
          onClick={onBack}
          className="absolute top-4 left-4 z-10 grid size-9 cursor-pointer place-items-center rounded-full bg-black/35 text-white outline-none transition-colors hover:bg-black/50 focus-visible:ring-2 focus-visible:ring-current/60 motion-reduce:transition-none"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-5" />
        </button>
        <h2 className="text-lg leading-none font-semibold tracking-(--tracking-tight)">{t("shareResult")}</h2>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto [scrollbar-width:none] short:grid short:grid-cols-[1.25fr_1fr] short:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture made in the browser */}
        <img src={src} alt={t("resultAlt")} className="ph-mask aspect-4/3 w-full shrink-0 rounded-2xl" />
        <div className="flex flex-col gap-3 short:gap-1.5">
          <ul className="flex flex-col">
            {native && <Option icon={Share01Icon} label={t("share")} onPress={() => void share()} />}
            {copyable() && <Option icon={Copy01Icon} label={t("copyImage")} onPress={() => void copy().then((ok) => ok || toast.error(t("copyFailed")))} />}
            <Option icon={Download01Icon} label={t("download")} onPress={() => downloadFile(file)} />
          </ul>
          <ul className="flex items-start justify-between border-t border-current/10 pt-3 short:pt-2">
            {SOCIAL_NAMES.map((social) => (
              <li key={social} className="min-w-0 flex-1">
                <button type="button" onClick={() => void post(social)} title={socialLabel(social)} className={`flex w-full flex-col items-center gap-1.5 rounded-xl py-2 text-xs leading-none max-sm:text-[0.6875rem] font-semibold tracking-[-0.01em]! normal-case! ${PRESS}`}>
                  <span className="grid size-11 place-items-center rounded-full bg-current/10 short:size-9">
                    <SocialMark social={social} className="size-5" />
                  </span>
                  <span className="opacity-70 short:sr-only">{socialLabel(social)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
