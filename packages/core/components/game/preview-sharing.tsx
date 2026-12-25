"use client"

import { CopyIcon, DownloadIcon, Share2Icon, type LucideIcon } from "lucide-react"
import { useEffect, useMemo } from "react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@pbgo/ui/game/dialog"
import { useSiteSettings } from "../settings-provider"
import { useText } from "../skin-provider"
import { copyImage, shareFile, canShare, downloadFile } from "./sharing"

/** One way to share, a row of the list under the picture: its icon, what it does, the whole width to press. */
function Option({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onPress}
        className="flex h-12 w-full cursor-pointer items-center gap-3.5 rounded-xl px-3 text-left text-base tracking-[-0.01em]! normal-case! outline-none transition-colors hover:bg-foreground/10 focus-visible:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-foreground/40 active:bg-foreground/15 motion-reduce:transition-none"
      >
        <Icon aria-hidden className="size-5 shrink-0 text-foreground/70" />
        {label}
      </button>
    </li>
  )
}

/** The window that shares a finished game: its picture, and under it what can be done with it, in a list. In a short window (a phone held sideways) the list stands beside the picture. */
export function SharePreview({ file, text, onClose }: { file: File | null; text: string; onClose: () => void }) {
  const { title } = useSiteSettings()
  const t = useText()
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const native = !!file && canShare(file)
  const copyable = typeof window !== "undefined" && "ClipboardItem" in window && !!navigator.clipboard?.write

  async function copy() {
    if (!file) return
    try {
      await copyImage(file)
      toast.success(t("imageCopied"))
    } catch {
      toast.error(t("copyFailed"))
    }
  }

  async function share() {
    if (!file) return
    try {
      await shareFile(file, text, title)
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error(t("shareFailed"))
    }
  }

  return (
    <Dialog open={!!file} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="brand-type w-[min(calc(100vw-2rem),26rem)] max-w-none gap-4 rounded-3xl border-[0.5px] border-foreground/15 bg-surface-dark p-4 text-foreground sm:max-w-none short:w-[min(calc(100vw-2rem),40rem)] short:grid-cols-[1.4fr_1fr] short:items-center">
        <DialogTitle className="px-1 pt-1 font-heading text-lg tracking-(--tracking-tight) short:col-span-2">{t("shareResult")}</DialogTitle>
        <DialogDescription className="sr-only">{text}</DialogDescription>
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={t("resultAlt")} className="aspect-4/3 w-full rounded-2xl" />
        )}
        <ul className="flex flex-col">
          {native && <Option icon={Share2Icon} label={t("share")} onPress={() => void share()} />}
          {copyable && <Option icon={CopyIcon} label={t("copyImage")} onPress={() => void copy()} />}
          <Option icon={DownloadIcon} label={t("download")} onPress={() => file && downloadFile(file)} />
        </ul>
      </DialogContent>
    </Dialog>
  )
}
