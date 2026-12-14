"use client"

import { ImageUpload01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardContent } from "@pbgo/ui/platform/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Textarea } from "@pbgo/ui/platform/textarea"
import { markdownToBlocks, readingMinutes, slugOf } from "../../lib/article-body"
import { ArticleBody } from "../article-body"

export type EditorArticle = {
  id: string | null
  title: string
  slug: string
  excerpt: string
  body: string
  author: string
  cover: string | null
  publishedAt: string | null
  changed: boolean
}

const API = "/gamemaster/api/news"

const ERRORS: Record<string, string> = {
  NEWS_TITLE_REQUIRED: "Give the article a title.",
  NEWS_SLUG_TAKEN: "Another article has this address: change the slug.",
  NEWS_NOT_CONFIGURED: "SANITY_API_WRITE_TOKEN_PLATFORM is not set on this deployment.",
  FILE_TOO_LARGE: "The picture is over 8 MB.",
  INVALID_FILE: "That file is not a picture.",
}

/** The gamemaster's editor of an article: its fields at the left, the article as the hub will show it at the right. */
export function NewsEditor({ article }: { article: EditorArticle }) {
  const router = useRouter()
  const [draft, setDraft] = useState(article)
  const [slugEdited, setSlugEdited] = useState(!!article.id)
  const [busy, start] = useTransition()
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null)
  const [dirty, setDirty] = useState(false)
  const blocks = useMemo(() => markdownToBlocks(draft.body), [draft.body])
  const live = !!article.publishedAt

  const set = (patch: Partial<EditorArticle>) => {
    setDraft((d) => ({ ...d, ...patch, ...(patch.title !== undefined && !slugEdited ? { slug: slugOf(patch.title) } : {}) }))
    setDirty(true)
  }

  const call = async (url: string, init: RequestInit): Promise<Record<string, unknown> | null> => {
    const res = await fetch(url, init)
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok) {
      setMessage({ tone: "error", text: ERRORS[String(body.error)] ?? `Sanity refused it (${String(body.error ?? res.status)}).` })
      return null
    }
    return body
  }

  const save = async (): Promise<string | null> => {
    const body = await call(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft }) })
    if (!body) return null
    const id = String(body.id)
    setDirty(false)
    if (!draft.id) {
      setDraft((d) => ({ ...d, id }))
      router.replace(`/gamemaster/news/${id}`)
    }
    return id
  }

  const run = (fn: () => Promise<void>) =>
    start(async () => {
      setMessage(null)
      await fn()
      router.refresh()
    })

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardContent>
          <FieldGroup>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={live ? "secondary" : "outline"}>{live ? (article.changed || dirty ? "Published · changes not live" : "Published") : "Draft"}</Badge>
              <span className="text-xs text-muted-foreground">{readingMinutes(blocks)} min read</span>
            </div>
            <Field>
              <FieldLabel htmlFor="news-title">Title</FieldLabel>
              <Input id="news-title" value={draft.title} maxLength={160} onChange={(e) => set({ title: e.target.value })} placeholder="Skull King is live" />
            </Field>
            <Field>
              <FieldLabel htmlFor="news-slug">Address</FieldLabel>
              <Input
                id="news-slug"
                value={draft.slug}
                maxLength={80}
                onChange={(e) => {
                  setSlugEdited(true)
                  set({ slug: slugOf(e.target.value) || e.target.value.toLowerCase() })
                }}
              />
              <FieldDescription>/news/{draft.slug || "…"}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="news-excerpt">Summary</FieldLabel>
              <Textarea id="news-excerpt" value={draft.excerpt} maxLength={280} rows={3} onChange={(e) => set({ excerpt: e.target.value })} />
              <FieldDescription>{280 - draft.excerpt.length} characters left · shown on the home and in the list</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="news-body">Text</FieldLabel>
              <Textarea id="news-body" value={draft.body} rows={16} onChange={(e) => set({ body: e.target.value })} className="font-mono text-sm" />
              <FieldDescription>A blank line between paragraphs · ## Heading · - list · **bold** · *italic* · [words](https://…)</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="news-author">Author</FieldLabel>
              <Input id="news-author" value={draft.author} maxLength={80} onChange={(e) => set({ author: e.target.value })} placeholder="The PBGO team" />
            </Field>
            <Field>
              <FieldLabel htmlFor="news-cover">Cover</FieldLabel>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <HugeiconsIcon icon={ImageUpload01Icon} strokeWidth={2} className="size-4" aria-hidden="true" />
                {draft.cover ? "Replace the picture" : "Add a picture"}
                <input
                  id="news-cover"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    run(async () => {
                      const id = draft.id ?? (await save())
                      if (!id) return
                      const form = new FormData()
                      form.append("file", file)
                      if (await call(`${API}/${id}/cover`, { method: "POST", body: form })) {
                        setDraft((d) => ({ ...d, cover: URL.createObjectURL(file) }))
                        setMessage({ tone: "ok", text: "Cover saved on the draft." })
                      }
                    })
                  }}
                />
              </label>
            </Field>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const id = await save()
                    if (!id) return
                    if (await call(`${API}/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "publish" }) }))
                      setMessage({ tone: "ok", text: live ? "The changes are live." : "Published: it is on the hub now." })
                  })
                }
              >
                {live ? "Publish changes" : "Publish"}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    if (await save()) setMessage({ tone: "ok", text: "Draft saved. Nothing changes on the hub until you publish." })
                  })
                }
              >
                Save draft
              </Button>
              {live && (
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      if (await call(`${API}/${article.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "unpublish" }) }))
                        setMessage({ tone: "ok", text: "Taken off the hub. The text is kept as a draft." })
                    })
                  }
                >
                  Unpublish
                </Button>
              )}
              {draft.id && (
                <Button
                  variant="ghost"
                  className="ml-auto text-destructive"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm("Delete this article for good? This cannot be undone.")) return
                    run(async () => {
                      if (await call(`${API}/${draft.id}`, { method: "DELETE" })) router.push("/gamemaster/news")
                    })
                  }}
                >
                  Delete
                </Button>
              )}
            </div>
            {message && <p className={message.tone === "error" ? "text-sm text-destructive" : "text-sm text-success"}>{message.text}</p>}
          </FieldGroup>
        </CardContent>
      </Card>
      <Card className="gap-0 overflow-hidden pt-0">
        {draft.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- a preview of the draft's own picture, from Sanity's CDN or the file just picked
          <img src={draft.cover} alt="" className="aspect-[2/1] w-full object-cover" />
        ) : (
          <div className="flex aspect-[2/1] w-full items-center justify-center bg-muted text-sm text-muted-foreground">No cover</div>
        )}
        <CardContent className="flex flex-col gap-4 pt-6">
          <span className="text-xs text-muted-foreground">Preview</span>
          <h1 className="text-3xl text-foreground">{draft.title || "Untitled"}</h1>
          {draft.excerpt && <p className="text-lg text-muted-foreground">{draft.excerpt}</p>}
          <ArticleBody blocks={blocks} />
        </CardContent>
      </Card>
    </div>
  )
}
