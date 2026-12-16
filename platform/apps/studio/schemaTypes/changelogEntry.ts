import { RocketIcon } from "@sanity/icons/Rocket"
import { defineField, defineType } from "sanity"
import { translatedField } from "./translations"

/** The English row of a translated field, for the preview of a list. */
const englishOf = (rows: unknown): string | undefined =>
  Array.isArray(rows) ? (rows.find((row) => typeof row === "object" && row !== null && (row as { language?: unknown }).language === "en") as { value?: unknown } | undefined)?.value?.toString() : undefined

/**
 * One day of the hub's changelog (`/changelog`, and the three latest on About), in every language of the platform: the way the owner liked
 * Arc's release notes, one paragraph of a greeting (`hello`), two or three plain sentences of what changed (`text`) and a sign-off (`bye`),
 * which the pages run together. No title, no list, no picture. A language left empty reads English. The pages read the published entries,
 * the newest first (`@pbgo/catalog/changelog`).
 */
export const changelogEntry = defineType({
  name: "changelogEntry",
  title: "Changelog entry",
  type: "document",
  icon: RocketIcon,
  fields: [
    defineField({ name: "date", title: "Date", type: "date", validation: (rule) => rule.required() }),
    translatedField({ name: "hello", title: "Greeting", kind: "string" }),
    translatedField({ name: "text", title: "What changed", kind: "paragraph" }),
    translatedField({ name: "bye", title: "Sign-off", kind: "string" }),
  ],
  preview: {
    select: { date: "date", text: "text" },
    prepare: ({ date, text }: { date?: string; text?: unknown }) => ({ title: date ?? "No date", subtitle: englishOf(text) }),
  },
  orderings: [{ title: "Newest first", name: "newest", by: [{ field: "date", direction: "desc" }] }],
})
