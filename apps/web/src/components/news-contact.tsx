"use client"

import { useState } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@pbgo/ui/platform/dialog"
import { Input } from "@pbgo/ui/platform/input"
import { Textarea } from "@pbgo/ui/platform/textarea"
import type { NewsWords } from "@/lib/i18n/news"

type State = "idle" | "sending" | "sent" | "failed" | "tooMany" | "badEmail"

/**
 * The contact of a news (`newsContact`): a card beside its text, a question and a "Write a message" button that opens a window with the form, an address and a message
 * sent to `POST /api/hub/contact`, which keeps them with the feedback for the gamemaster. A field no person sees (`website`) catches the robots.
 * Its words are the page's (`NEWS_TEXTS`). `bare` draws the button alone, with no card and no question: in the close of a news, under its last heading, which asks it.
 */
export function NewsContact({ words, bare = false }: { words: NewsWords["contact"]; bare?: boolean }) {
  const [open, setOpen] = useState(false)
  const trigger = (
    <DialogTrigger asChild>
      <Button size="lg">{words.open}</Button>
    </DialogTrigger>
  )
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {bare ? (
        trigger
      ) : (
        <div className="flex w-full flex-col items-start gap-6 rounded-3xl bg-card p-8 ring-1 ring-border">
          <p className="font-heading text-2xl text-balance text-foreground">{words.lead}</p>
          {trigger}
        </div>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{words.title}</DialogTitle>
          <DialogDescription className="sr-only">{words.message}</DialogDescription>
        </DialogHeader>
        <ContactForm words={words} />
      </DialogContent>
    </Dialog>
  )
}

function ContactForm({ words }: { words: NewsWords["contact"] }) {
  const [state, setState] = useState<State>("idle")
  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    form.set("type", "other")
    form.set("page", window.location.pathname)
    setState("sending")
    try {
      const response = await fetch("/api/hub/contact", { method: "POST", body: form })
      if (response.ok) return setState("sent")
      const { error } = (await response.json().catch(() => ({}))) as { error?: string }
      setState(error === "TOO_MANY_REQUESTS" ? "tooMany" : error === "INVALID_EMAIL" ? "badEmail" : "failed")
    } catch {
      setState("failed")
    }
  }
  if (state === "sent")
    return (
      <div className="flex min-h-48 w-full items-center justify-center text-center text-foreground">
        <p role="status">{words.sent}</p>
      </div>
    )
  const problem = state === "failed" || state === "tooMany" || state === "badEmail" ? words[state] : null
  return (
    <form onSubmit={send} className="flex w-full flex-col gap-3">
      <Input name="email" type="email" required autoComplete="email" maxLength={254} placeholder={words.email} aria-label={words.email} />
      <Textarea name="message" required maxLength={2000} rows={5} placeholder={words.message} aria-label={words.message} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="flex items-center justify-between gap-4">
        <p role="alert" className="text-sm text-muted-foreground">
          {problem}
        </p>
        <Button type="submit" disabled={state === "sending"}>
          {words.send}
        </Button>
      </div>
    </form>
  )
}
