import { DocumentTextIcon } from "@sanity/icons/DocumentText"
import { defineArrayMember, defineField, defineType } from "sanity"
import { checkSlug } from "./rules"
import { translatedField } from "./translations"

/** The English row of a translated field, for a preview and the source of the slug. */
export const englishOf = (rows: unknown): string | undefined =>
  Array.isArray(rows) ? (rows.find((row) => typeof row === "object" && row !== null && (row as { language?: unknown }).language === "en") as { value?: unknown } | undefined)?.value?.toString() : undefined

/**
 * A news of the hub (`/news`, `/news/<slug>`, the latest three on About and the latest on the signed-in home), in every language of the platform, a language left empty reading English.
 * A news is visual: a cover (a picture, and a short clip that plays over it when there is one), then its sections in order, each a paragraph of text, a picture or a clip with its caption,
 * or a row of games with a button to each one's page. `games` are the games it speaks of: the hub ends the news with them, so that every news leads to the games it names.
 * The text is written plainly, a blank line between two paragraphs, `**bold**` and `[words](/game/skyjo)` for a link.
 */
export const article = defineType({
  name: "article",
  title: "News",
  type: "document",
  icon: DocumentTextIcon,
  fields: [
    translatedField({ name: "title", title: "Title", kind: "string" }),
    defineField({
      name: "slug",
      title: "Slug (its address, from the English title)",
      type: "slug",
      options: { source: (doc) => englishOf((doc as { title?: unknown }).title) ?? "", maxLength: 80 },
      validation: (rule) => rule.required().custom(checkSlug),
    }),
    translatedField({ name: "excerpt", title: "Summary (one or two sentences: the cards and the search engines)", kind: "paragraph" }),
    defineField({ name: "publishedAt", title: "Day of the news", type: "datetime", validation: (rule) => rule.required() }),
    // The cover and the pictures can differ by language (a capture of the site in that language); a language left empty shows the English one
    translatedField({ name: "cover", title: "Cover (16:9, a crafted picture, never a raw capture of a game)", kind: "image", options: { hotspot: true } }),
    defineField({ name: "coverVideo", title: "Cover clip (MP4 or WebM, a few seconds, no sound: plays over the cover)", type: "file", options: { accept: "video/mp4,video/webm" } }),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      of: [defineArrayMember({ type: "newsText" }), defineArrayMember({ type: "newsMedia" }), defineArrayMember({ type: "newsGames" }), defineArrayMember({ type: "newsContact" })],
    }),
    defineField({
      name: "games",
      title: "Games it speaks of (a button to each one ends the news)",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "game" }] })],
      validation: (rule) => rule.unique(),
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "publishedAt", media: "cover.0.value" },
    prepare: ({ title, subtitle, media }: { title?: unknown; subtitle?: string; media?: never }) => ({ title: englishOf(title) ?? "Untitled", subtitle, media }),
  },
  orderings: [{ title: "Newest first", name: "newest", by: [{ field: "publishedAt", direction: "desc" }] }],
})

/** A paragraph (or a few) of a news. */
export const newsText = defineType({
  name: "newsText",
  title: "Text",
  type: "object",
  fields: [translatedField({ name: "text", title: "Text (a blank line between paragraphs, **bold**, [words](/game/skyjo))", kind: "paragraph" })],
  preview: { select: { text: "text" }, prepare: ({ text }: { text?: unknown }) => ({ title: englishOf(text) ?? "Text", subtitle: "Text" }) },
})

/** A picture or a clip of a news, with its caption: a capture of a game, a phone, a moment of play. */
export const newsMedia = defineType({
  name: "newsMedia",
  title: "Picture or clip",
  type: "object",
  fields: [
    translatedField({ name: "image", title: "Picture (or the poster of the clip), a capture in each language", kind: "image", options: { hotspot: true } }),
    defineField({ name: "video", title: "Clip (MP4 or WebM, a few seconds, no sound: loops in place of the picture)", type: "file", options: { accept: "video/mp4,video/webm" } }),
    translatedField({ name: "caption", title: "Caption", kind: "string" }),
    defineField({
      name: "frame",
      title: "Shape",
      type: "string",
      options: { list: [{ title: "Wide (a screen)", value: "wide" }, { title: "Phone (upright, centred)", value: "phone" }, { title: "Cut-out (a transparent PNG, drawn as it is)", value: "free" }], layout: "radio" },
      initialValue: "wide",
    }),
  ],
  preview: {
    select: { caption: "caption", media: "image.0.value", video: "video.asset.originalFilename" },
    prepare: ({ caption, media, video }: { caption?: unknown; media?: never; video?: string }) => ({ title: englishOf(caption) ?? "Picture", subtitle: video ? "Clip" : "Picture", media }),
  },
})

/** A row of games in a news, each with a button to its page. */
export const newsGames = defineType({
  name: "newsGames",
  title: "Games",
  type: "object",
  fields: [
    defineField({
      name: "games",
      title: "Games",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "game" }] })],
      validation: (rule) => rule.required().min(1).unique(),
    }),
  ],
  preview: { select: { count: "games.length" }, prepare: ({ count }: { count?: number }) => ({ title: `${count ?? 0} games`, subtitle: "Games" }) },
})

/** A contact form in a news (an address and a message), sent to the platform: it reaches the gamemaster's feedback. */
export const newsContact = defineType({
  name: "newsContact",
  title: "Contact form",
  type: "object",
  fields: [defineField({ name: "label", title: "Internal note (not shown)", type: "string" })],
  preview: { prepare: () => ({ title: "Contact form", subtitle: "An address and a message, sent to the platform" }) },
})
