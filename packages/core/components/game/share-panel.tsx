"use client"

import { ArrowLeft01Icon, Copy01Icon, Download01Icon, Share01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { useEffect, useRef } from "react"
import { toast } from "sonner"
import { SOCIAL_NAMES, SocialTile, socialLabel, type SocialName } from "@pbgo/ui/brands"
import { cn } from "@pbgo/ui/utils"
import { useSiteSettings } from "../settings-provider"
import { useText } from "../skin-provider"
import { canShare, copyImage, downloadFile, shareFile, socialPostUrl } from "./sharing"

/** One thing to do with the picture, a button of the row at the foot: its icon and, beside it, what it does; `wide` takes a row of its own. */
function Option({ icon, label, wide = false, onPress }: { icon: IconSvgElement; label: string; wide?: boolean; onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} className={cn("flex h-12 min-w-0 flex-1 items-center short:flex-none justify-center gap-2 rounded-full bg-current/10 px-2 text-sm leading-none font-semibold tracking-[-0.01em]! normal-case! short:h-10 cursor-pointer outline-none transition-colors hover:bg-current/20 focus-visible:ring-2 focus-visible:ring-current/40 active:bg-current/25 motion-reduce:transition-none", wide && "basis-full short:basis-auto")}>
      <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  )
}

/** How long the post waits for the picture to be copied, in milliseconds */
const COPY_MOST = 900

const copyable = () => typeof window !== "undefined" && "ClipboardItem" in window && !!navigator.clipboard?.write

/**
 * The page of the end card that shares the game (`sharing` of `GameOverCard`): a button that goes back to the result, the picture, the social networks in their own colours, and what else can be done with it. A network takes no picture from a link, so its button copies the picture first, ready to be pasted in the post, then opens the post with its text and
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
        <div className="flex flex-col gap-4 pt-1 short:gap-3">
          <ul className="flex items-start justify-between">
            {SOCIAL_NAMES.map((social) => (
              <li key={social} className="min-w-0 flex-1">
                <button type="button" onClick={() => void post(social)} title={socialLabel(social)} className="group flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl text-xs leading-none font-semibold tracking-[-0.01em]! normal-case! outline-none max-sm:text-[0.6875rem]">
                  <SocialTile social={social} className="ring-offset-2 ring-offset-(--go-surface) transition-transform group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-current/60 group-active:translate-y-0 motion-reduce:transition-none short:size-10" />
                  <span className="opacity-80 short:sr-only">{socialLabel(social)}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 short:flex-col short:flex-nowrap">
            {native && <Option wide icon={Share01Icon} label={t("share")} onPress={() => void share()} />}
            {copyable() && <Option icon={Copy01Icon} label={t("copyImage")} onPress={() => void copy().then((ok) => ok || toast.error(t("copyFailed")))} />}
            <Option icon={Download01Icon} label={t("download")} onPress={() => downloadFile(file)} />
          </div>
        </div>
      </div>
    </div>
  )
}
