"use client"

import { Sent02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { ImagePlusIcon, Loader2Icon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@pbgo/ui/game/dialog"
import { cn } from "@pbgo/ui/utils"
import { ApiClientError } from "../lib/api"
import { useGameSlug } from "../lib/binding-context"
import { isPreviewWindow } from "../lib/preview"
import { useProfile } from "../lib/profile"
import { useSkin, useText } from "./skin-provider"
import { ICON_BUTTON } from "./sound/sound"

export const FEEDBACK_TYPES = [
  { value: "review", text: "feedbackTypeReview" },
  { value: "bug", text: "feedbackTypeBug" },
  { value: "suggestion", text: "feedbackTypeSuggestion" },
  { value: "other", text: "feedbackTypeOther" },
] as const
export type FeedbackType = (typeof FEEDBACK_TYPES)[number]["value"]

const MAX_INPUT = 12 * 1024 * 1024
const FIELD =
  "w-full rounded-xl border border-foreground/20 bg-surface-dark/80 px-3 text-base outline-none placeholder:text-foreground/40 focus:border-foreground/60"

/** Shrinks the screenshot (1600 px max) and re-encodes it in the browser: a light upload whatever the original size. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85))
  if (!blob) throw new Error("image")
  return new File([blob], "screenshot.webp", { type: "image/webp" })
}

/**
 * What the feedback form holds and what sending it does (type, message, optional e-mail and screenshot → admin, Tasks › Feedback), apart from how it looks: the game's window below and the platform's (`FeedbackWindow`, in the menu of
 * a game's screen) both draw it. `onSent` is called once the message has arrived and the form is empty again.
 */
export function useFeedback({ gameCode, onSent }: { gameCode?: string; onSent: () => void }) {
  const slug = useGameSlug()
  const t = useText()
  const { errors } = useSkin()
  const { profile } = useProfile()
  const [type, setType] = useState<FeedbackType>("review")
  const [message, setMessage] = useState("")
  const [email, setEmail] = useState("")
  // "Tell me when it's fixed": offered for a bug report with an address only
  const [notifyFixed, setNotifyFixed] = useState(false)
  const canNotifyFixed = type === "bug" && email.trim() !== ""
  const [trap, setTrap] = useState("")
  // The screenshot with the address the browser gives it for the preview: made when the screenshot is picked, let go of when it is replaced, removed or sent
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null)
  const screenshot = shot?.file ?? null
  const preview = shot?.url ?? null
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!shot) return
    return () => URL.revokeObjectURL(shot.url)
  }, [shot])

  async function pick(file: File | undefined) {
    if (!file) return
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast.error(new ApiClientError("INVALID_IMAGE").message)
    if (file.size > MAX_INPUT) return toast.error(new ApiClientError("FILE_TOO_BIG").message)
    try {
      const shrunk = await shrink(file)
      setShot({ file: shrunk, url: URL.createObjectURL(shrunk) })
    } catch {
      toast.error(new ApiClientError("INVALID_IMAGE").message)
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (!message.trim() || sending || isPreviewWindow()) return
    setSending(true)
    try {
      const body = new FormData()
      body.set("type", type)
      body.set("message", message)
      body.set("email", email)
      if (canNotifyFixed && notifyFixed) body.set("notifyFixed", "1")
      body.set("website", trap)
      body.set("nickname", profile.nickname || "")
      body.set("gameCode", gameCode ?? "")
      body.set("page", window.location.pathname)
      if (screenshot) body.set("screenshot", screenshot)
      const res = await fetch(`/api/${slug}/feedback`, { method: "POST", body })
      if (!res.ok) throw new ApiClientError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "SERVER_ERROR")
      toast.success(t("feedbackThanks"))
      setMessage("")
      setEmail("")
      setNotifyFixed(false)
      setShot(null)
      setType("review")
      onSent()
    } catch (err) {
      toast.error((err as Error).message ?? errors.SERVER_ERROR)
    } finally {
      setSending(false)
    }
  }

  return { type, setType, message, setMessage, email, setEmail, canNotifyFixed, notifyFixed, setNotifyFixed, trap, setTrap, preview, removeScreenshot: () => setShot(null), sending, pick, send }
}

/** "Feedback" button (outside the game, apart from the game buttons): type, message, optional e-mail and screenshot → admin, Tasks › Feedback. */
export function FeedbackButton({ gameCode, className, asRow }: { gameCode?: string; className?: string; asRow?: boolean }) {
  const t = useText()
  const [open, setOpen] = useState(false)
  const { type, setType, message, setMessage, email, setEmail, canNotifyFixed, notifyFixed, setNotifyFixed, trap, setTrap, preview, removeScreenshot, sending, pick, send } = useFeedback({
    gameCode,
    onSent: () => setOpen(false),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {asRow ? (
          <button type="button" className={cn("flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm normal-case! tracking-normal! transition-colors hover:bg-foreground/10", className)}>
            <HugeiconsIcon icon={Sent02Icon} strokeWidth={1} className="size-4.5 [&_*]:[vector-effect:non-scaling-stroke]" />
            {t("feedbackButton")}
          </button>
        ) : (
          <button type="button" aria-label={t("feedbackButton")} title={t("feedbackButton")} className={cn(ICON_BUTTON, className)}>
            <HugeiconsIcon icon={Sent02Icon} strokeWidth={1.6} className="size-7" />
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] w-[min(92vw,30rem)] overflow-y-auto rounded-2xl border-0 bg-surface p-6 text-foreground">
        <DialogTitle className="font-display text-2xl">{t("feedbackTitle")}</DialogTitle>
        <DialogDescription className="sr-only">{t("feedbackButton")}</DialogDescription>
        <form onSubmit={send} autoComplete="off" className="flex flex-col gap-3">
          <select
            aria-label={t("feedbackType")}
            value={type}
            onChange={(e) => setType(e.target.value as FeedbackType)}
            className={cn(FIELD, "h-12 cursor-pointer")}
          >
            {FEEDBACK_TYPES.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.text)}
              </option>
            ))}
          </select>
          <textarea
            autoFocus
            required
            value={message}
            maxLength={2000}
            rows={5}
            onChange={(e) => setMessage(e.target.value)}
            onPaste={(e) => {
              const image = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"))
              if (image) {
                e.preventDefault()
                void pick(image)
              }
            }}
            placeholder={t("feedbackPlaceholder")}
            className={cn(FIELD, "resize-none py-3")}
          />
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("feedbackEmail")}
            className={cn(FIELD, "h-12")}
          />
          {canNotifyFixed && (
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 px-1 text-sm text-foreground/80">
              <input type="checkbox" checked={notifyFixed} onChange={(e) => setNotifyFixed(e.target.checked)} className="size-4 cursor-pointer accent-current" />
              {t("feedbackNotifyFixed")}
            </label>
          )}
          {/* Honeypot: invisible to humans, filled in by bots */}
          <input
            tabIndex={-1}
            aria-hidden
            autoComplete="off"
            name="website"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
          />
          {preview ? (
            <div className="relative w-fit">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" className="max-h-32 rounded-lg border border-foreground/20" />
              <button
                type="button"
                aria-label={t("feedbackScreenshotRemove")}
                title={t("feedbackScreenshotRemove")}
                onClick={removeScreenshot}
                className="absolute -top-2 -right-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-foreground text-background"
              >
                <XIcon className="size-3.5" />
              </button>
            </div>
          ) : (
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-sm text-foreground/70 hover:text-foreground">
              <ImagePlusIcon className="size-5" strokeWidth={1.6} />
              {t("feedbackScreenshotAdd")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  void pick(e.target.files?.[0])
                  e.target.value = ""
                }}
              />
            </label>
          )}
          <button
            type="submit"
            disabled={!message.trim() || sending}
            className="mt-1 inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-foreground font-display text-lg text-background transition-transform hover:scale-[1.02] disabled:cursor-default disabled:opacity-50 disabled:hover:scale-100"
          >
            {sending && <Loader2Icon className="size-4 animate-spin" />}
            {t("feedbackSend")}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
