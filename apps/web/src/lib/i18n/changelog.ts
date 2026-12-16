import { inLanguage, type ChangelogEntry } from "@pbgo/catalog/changelog"
import type { SiteLocale } from "./locales"

// The changelog of the site (`/changelog`, `/fr/changelog`…): what changed for the players, one dated entry per day that something shipped, the newest first, in every language of the hub's pages.
// The entries are written in the platform's Sanity project (`changelogEntry`, its Studio's "Changelog"), read by `getChangelog` of `@pbgo/catalog/server`: this file only words the page and draws an entry. The owner's rules
// for an entry (2026-12-15): minimal. Two or three short sentences at most, friendly but plain: say what improved, without making a fuss, and nothing that brings nothing (no "today was all about feel"). Each
// opens with a greeting and ends with a sign-off, as Arc's notes do, all in one paragraph with the text (`entryText`); About shows the latest entries word for word as the changelog does (`latestChangelog`).
// Ask of each item whether a player cares: small fixes (the cookie banner) and details (a badge) stay out. No title, no list, no picture.

/** A short line of an entry, for a card (the home's "What's new"): its first sentences, up to about `max` characters (at least one full sentence past a very short one), cut at the end of a sentence. */
export function summaryOf(text: string, max = 240): string {
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]+\s*/g) ?? [text]
  let summary = ""
  for (const sentence of sentences) {
    if (summary.length > 60 && (summary + sentence).length > max) break
    summary += sentence
  }
  return summary.trim()
}

/** The whole paragraph of an entry, as the changelog shows it: its greeting, what changed and its sign-off, run together in one paragraph (no line between them, the owner's word). */
export const entryText = (entry: ChangelogEntry, locale: SiteLocale) =>
  [inLanguage(entry.hello, locale), inLanguage(entry.text, locale), inLanguage(entry.bye, locale)].filter(Boolean).join(locale === "zh" || locale === "ja" ? "" : " ")

/** The day of an entry, in the page's language ("15 December 2026", "15 décembre 2026", "2026年12月15日"). */
export const entryDay = (date: string, locale: SiteLocale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))

/** The words of the page itself. */
export const CHANGELOG_PAGE: Record<SiteLocale, { title: string; lead: string }> = {
  en: { title: "Changelog", lead: "What's new on Play Board Games Online: the new games, the features and the fixes, update after update." },
  fr: { title: "Nouveautés", lead: "Ce qui change sur Play Board Games Online : les nouveaux jeux, les nouvelles fonctions et les corrections, mise à jour après mise à jour." },
  es: { title: "Novedades", lead: "Lo nuevo en Play Board Games Online: los juegos nuevos, las funciones y las correcciones, actualización tras actualización." },
  de: { title: "Neuigkeiten", lead: "Was es Neues auf Play Board Games Online gibt: neue Spiele, Funktionen und Korrekturen, Update für Update." },
  zh: { title: "更新日志", lead: "Play Board Games Online 的最新动态：新游戏、新功能和修复，一次次更新都记录在这里。" },
  ja: { title: "更新履歴", lead: "Play Board Games Online の最新情報です。新しいゲーム、機能、修正をアップデートごとにお知らせします。" },
  ru: { title: "Что нового", lead: "Что нового на Play Board Games Online: новые игры, функции и исправления, обновление за обновлением." },
  ar: { title: "ما الجديد", lead: "الجديد في Play Board Games Online: الألعاب الجديدة والميزات والإصلاحات، تحديثًا بعد تحديث." },
  bn: { title: "নতুন কী", lead: "Play Board Games Online-এ নতুন কী: নতুন গেম, ফিচার আর সংশোধন, প্রতিটি আপডেটে।" },
  hi: { title: "नया क्या है", lead: "Play Board Games Online पर नया क्या है: नए गेम, नई सुविधाएँ और सुधार, हर अपडेट के साथ।" },
  pt: { title: "Novidades", lead: "O que há de novo no Play Board Games Online: jogos novos, recursos e correções, atualização após atualização." },
  ko: { title: "업데이트 소식", lead: "Play Board Games Online의 새로운 소식이에요. 새 게임, 기능, 수정 사항을 업데이트마다 알려 드려요." },
}

/** An entry as the pages draw it: its anchor, its day (the machine's and the reader's) and its whole paragraph (`entryText`). */
export type ChangelogItem = { id: string; date: string; day: string; text: string }

/** Every entry of the changelog in a language, newest first (`entries`: `getChangelog()`): what `/changelog` lists, and the one source of the latest entries that About shows (`latestChangelog`), so the two never differ. */
export const changelogItems = (entries: readonly ChangelogEntry[], locale: SiteLocale): ChangelogItem[] => entries.map((entry) => ({ id: entry.id, date: entry.date, day: entryDay(entry.date, locale), text: entryText(entry, locale) }))

/** The `count` latest entries, word for word as `/changelog` shows them (About's timeline): an entry published in the Studio reaches both at once. */
export const latestChangelog = (entries: readonly ChangelogEntry[], locale: SiteLocale, count: number): ChangelogItem[] => changelogItems(entries, locale).slice(0, count)
