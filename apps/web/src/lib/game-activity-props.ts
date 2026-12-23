import { Brain02Icon, ChildIcon, HourglassIcon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { ordinal, profilePath, type TimeFormat } from "@pbgo/accounts"
import { SPOKEN_LANGUAGES } from "@pbgo/accounts/language"
import { unmetCriteria, type Unmet, type Viewer } from "@pbgo/core/lib/table-settings"
import type { LeaderboardRow } from "@pbgo/ui/leaderboard"
import type { LobbyDetailProps } from "@pbgo/ui/platform/lobby-panel"
import type { ExpansionFact, ExpansionOption, HelperOption, ModeOption } from "@pbgo/ui/platform/lobby-settings"
import type { TableCardProps } from "@pbgo/ui/platform/table-card"
import type { TableEntryProps } from "@pbgo/ui/platform/table-entry"
import { ageOf, hostOf, nicknameOf, paceLabel, playerRange, seatCount, seatsOf, tableAction, tagOf, type TableSeat, type TableState } from "@pbgo/ui/tables"
import { categoryIcon } from "./category-icons"
import { perTimeFormat } from "./time-format"
import type { Expansion, GameTable, HistoryEntry, Standing, TurnTimer } from "./game-activity"
import { durationLabel, playersLabel } from "./game-card-props"
import { GAME_PAGE_TEXTS } from "./i18n/game-page"
import { categoryName } from "./i18n/hub"
import type { SiteLocale } from "./i18n/locales"
import { uiWordsOf } from "./i18n/ui-words"
import type { UiWords } from "@pbgo/ui/words"

// What the blocks of a game's page draw, made of the rows of `game-activity.ts`: the one place that words a table (its name, its age, what to know before sitting down, what a visitor may do at it), a visitor's figures and games, and
// that picks what a leaderboard row shows of a standing. The components of `@pbgo/ui` draw what they are given; the docs' specimens run their demo rows through these functions too, so that they show what the page will.

/** The languages a lobby may ask its players to speak: one for each language people speak, so English once (a table is not played in "English (UK)"), each as its own name (the button that says who may join offers them, `LobbyAccess`). */
export const LANGUAGE_OPTIONS = SPOKEN_LANGUAGES.map(({ id, name }) => ({ value: id, label: name }))

/** The name of a language the lobby offers, as the button that says who may join writes it (its code when it is not one of them). */
const languageName = (code: string, locale: SiteLocale = "en"): string => languageOptions(locale).find(({ value }) => value === code)?.label ?? code

/** The languages a table may ask for, named in `locale` (`Intl.DisplayNames`), English the platform's own list. */
export function languageOptions(locale: SiteLocale = "en"): { value: string; label: string }[] {
  if (locale === "en") return LANGUAGE_OPTIONS
  const names = new Intl.DisplayNames([locale], { type: "language" })
  return LANGUAGE_OPTIONS.map(({ value, label }) => {
    const name = names.of(value)
    return { value, label: name ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1) : label }
  })
}

/** The pace of a table, when it is worth saying: a table with no clock, one that leaves days to play, or a clock that is not the usual one. The usual pace (`normal`) is not said. */
function paceFact(timer: TurnTimer, words: UiWords): string | undefined {
  if (timer === "slow") return words.table.slowTurns
  if (timer === "fast") return words.table.fastTurns
  if (timer === "none" || timer === "async") return words.paces[timer]
  return undefined
}

/** The seats of a table, in order: each person with their name, tag, picture, record and whether they opened it, `null` for a seat nobody took. */
export function seatsOfTable(table: GameTable): TableSeat[] {
  return seatsOf(
    table.players.map(({ seat, name, avatarUrl, playerId, record }) => {
      const nickname = name === null ? null : nicknameOf(name)
      const tag = name === null ? null : tagOf(name)
      return {
        seat,
        name: nickname,
        tag,
        avatarUrl,
        host: playerId === table.hostId,
        record,
        // An account's seat leads to its profile (PLT-39); a guest has no tag and no profile
        href: nickname !== null && tag !== null ? profilePath({ nickname, tag: Number(tag) }, "seat") : null,
      }
    }),
    table.seatsMax,
  )
}

/** What a visitor may do at a table: the rule of `tableAction` applied to the seats left. */
function actionOf(table: GameTable, seats: readonly TableSeat[]) {
  return tableAction(table.status === "lobby" ? "waiting" : "playing", seatCount(seats).free)
}

/**
 * An expansion as the settings of a lobby draw it (`LobbySettings`): its name, its pictures and its description as they are; what it changes about the game as the figures of the head of the page say them, with the same icons and in the same order (the
 * players, the duration, the complexity, the age), nothing for a figure that does not differ from its game's (`getExpansions` leaves it out); and the categories that it brings, as tags with the icon of each category.
 */
export function expansionOption(expansion: Expansion, locale: SiteLocale = "en"): ExpansionOption {
  const words = uiWordsOf(locale)
  const { id, name, description, coverUrl, coverRatio, boxUrl, boxRatio, locked } = expansion
  const facts: (ExpansionFact | null)[] = [
    expansion.players ? { icon: UserMultipleIcon, text: playersLabel(expansion.players, locale) ?? "" } : null,
    expansion.duration === null ? null : { icon: HourglassIcon, text: durationLabel(expansion.duration, locale) ?? "" },
    expansion.complexity === null ? null : { icon: Brain02Icon, text: words.table.complexity(expansion.complexity.toFixed(1)) },
    expansion.age === null ? null : { icon: ChildIcon, text: words.table.ages(expansion.age) },
  ]
  return {
    id,
    name,
    description,
    facts: facts.filter((fact) => fact !== null),
    tags: expansion.categories.map((label) => ({ label: categoryName(label, locale), icon: categoryIcon(label) })),
    coverUrl,
    coverRatio,
    boxUrl,
    boxRatio,
    // An expansion that cannot be played yet says so in the language of the page
    ...(locked ? { locked: locked.kind === "not-played" ? { ...locked, reason: GAME_PAGE_TEXTS[locale].comingSoon } : locked } : {}),
  }
}

/** What a public table asks of the people who sit at it, in words ("Silver and above", "French"): nothing for a table that is not public, which is reached by its link and asks for nothing. */
export function criteriaOf(table: Pick<GameTable, "visibility" | "minRank" | "language">, locale: SiteLocale = "en"): string[] {
  if (table.visibility !== "public") return []
  return [table.minRank ? uiWordsOf(locale).access.tierAndAbove(table.minRank) : undefined, table.language ? languageName(table.language, locale) : undefined].filter((criterion) => criterion !== undefined)
}

/** What a visitor does not meet at a table (its minimum rank, its language), or null: they meet it, or it asks for nothing, or there is no visitor to ask (`viewer` null). */
export function unmetOfTable(table: Pick<GameTable, "visibility" | "minRank" | "language">, viewer: Viewer | null): Unmet | null {
  if (!viewer) return null
  return unmetCriteria({ visibility: table.visibility, ...(table.minRank ? { minRank: table.minRank } : {}), ...(table.language ? { language: table.language } : {}) }, viewer)
}

/** What the button of a table says when the visitor does not meet what it asks: the rank or the language, in the words of its tags. */
function unmetLabel(table: Pick<GameTable, "minRank" | "language">, unmet: Unmet, locale: SiteLocale = "en"): string {
  const words = uiWordsOf(locale)
  if (unmet === "rank") return words.table.requires(words.access.tierAndAbove(table.minRank ?? ""))
  if (unmet === "gap") return words.table.tooFar
  return words.table.requires(languageName(table.language ?? "", locale))
}

/** How a table counts, in the word the screens use for it: "Ranked" for a table played for the rank, "Normal" for any other. */
export const modeOfTable = (table: Pick<GameTable, "ranked">, locale: SiteLocale = "en"): string => uiWordsOf(locale).modes[table.ranked ? "ranked" : "normal"]

/** The facts of a table worth saying before sitting down: how it counts, "Normal" or "Ranked" (a row has a badge for that, and leaves it out here), then the pace when it is not the usual one, then the expansions it is played with, then what it asks of its players. */
function factsOf(table: GameTable, expansions: readonly Expansion[], withMode = true, locale: SiteLocale = "en"): string[] {
  const names = table.expansions.flatMap((id) => expansions.find((expansion) => expansion.id === id)?.name ?? [])
  return [withMode ? modeOfTable(table, locale) : undefined, paceFact(table.turnTimer, uiWordsOf(locale)), ...names, ...criteriaOf(table, locale)].filter((fact) => fact !== undefined)
}

/** The name of a table: its host's, or its code when the host has deleted their account. */
function nameOfTable(table: GameTable, locale: SiteLocale = "en"): string {
  const host = table.players.find((player) => player.playerId === table.hostId)
  const words = uiWordsOf(locale).table
  return host?.name ? words.tableOf(nicknameOf(host.name)) : words.tableCode(table.code)
}

/** The age of a table in the words of its state: when a table that waits was opened, how long one that is played has been. */
function ageOfTable(table: GameTable, now: number, locale: SiteLocale = "en"): string {
  const words = uiWordsOf(locale)
  return table.status === "lobby" ? ageOf("waiting", table.createdAt, now, words) : ageOf("playing", table.startedAt ?? table.createdAt, now, words)
}

/** The card of a table of the game `slug`: `now` is when its age is counted from (the page's, so that every card of a page counts from the same moment), `expansions` the ones the game has, which name the ones the table is played with. */
export function tableCardProps(table: GameTable, slug: string, now: number = Date.now(), expansions: readonly Expansion[] = []): TableCardProps {
  const seats = seatsOfTable(table)
  return {
    state: table.status === "lobby" ? "waiting" : "playing",
    title: nameOfTable(table),
    seats,
    age: ageOfTable(table, now),
    facts: factsOf(table, expansions),
    action: actionOf(table, seats),
    href: `/${slug}/game/${table.code}`,
  }
}

/** The row of a table in the list of the open tables of the game `slug`: who hosts it, a circle for each of its seats, what to know about it and how old it is (`TableEntry`). `mine` is for the table that the visitor sits at, whose free seats invite instead of join. */
export function tableEntryProps(
  table: GameTable,
  slug: string,
  now: number = Date.now(),
  expansions: readonly Expansion[] = [],
  mine = false,
  unmet: Unmet | null = null,
  locale: SiteLocale = "en",
): Omit<TableEntryProps, "selected" | "onSelect" | "controls"> {
  const seats = seatsOfTable(table)
  // A visitor who does not meet what the table asks has no free seat to sit at: the row says what it asks (its facts), and the seats are not a way in
  const action = actionOf(table, seats)
  return {
    state: table.status === "lobby" ? "waiting" : "playing",
    seats,
    age: ageOfTable(table, now, locale),
    mode: table.ranked ? "ranked" : "normal",
    facts: factsOf(table, expansions, false, locale),
    action: unmet && action === "join" ? null : action,
    href: `/${slug}/game/${table.code}`,
    mine,
  }
}

/** The tables of a game as the list of cards draws them, in the order they come. */
export function tableListProps(tables: readonly GameTable[], slug: string, now: number = Date.now()): { id: string; card: TableCardProps }[] {
  return tables.map((table) => ({ id: table.id, card: tableCardProps(table, slug, now) }))
}

/** The row of a leaderboard for a standing: the nickname alone (the tag tells two players of one name apart on their profile), the rest as the standing has it: a place and a rank, never a rating. */
export function leaderboardRow(standing: Standing): LeaderboardRow {
  return {
    id: standing.playerId,
    place: standing.place,
    name: standing.nickname,
    avatarUrl: standing.avatarUrl,
    rank: standing.rank,
    // A player's name leads to their profile (PLT-39); one with no tag has none
    href: standing.tag > 0 ? profilePath({ nickname: standing.nickname, tag: standing.tag }, "leaderboard") : null,
  }
}

/**
 * What the panel says of a table: the one a visitor sits at (`mine`: "Your lobby", with, while it waits, a button that cannot be pressed and says how many have joined of those expected, which the one who opened it replaces with the page's button that starts the game (`editable`), and, for a game in play, a button back into it) or one they picked in the list of the open tables (its host's name, with the button that fits what they may do there: Join, or
 * Full, which cannot be pressed). It is who opened it (the line at the top, "Table created by Marly (3/5)"), its code, its people with their names, its settings at the bottom (the expansions of the game, `expansions`, and which of them the table is played with; how fast), for the visitor's own
 * lobby the number of players they may set (`players`, the game's least and most), at the top left in place of that line, and who may join, at the top right, and where it leads. `editable` is for a lobby that the visitor opened and still waits: they set it, and the others only read.
 */
export function tableDetailProps(
  table: GameTable,
  slug: string,
  mine = false,
  expansions: readonly Expansion[] = [],
  editable = false,
  players: { min: number | null; max: number | null } = { min: null, max: null },
  helpers: readonly HelperOption[] = [],
  unmet: Unmet | null = null,
  locale: SiteLocale = "en",
  modes: readonly ModeOption[] = [],
): Omit<LobbyDetailProps, "onClose"> {
  const words = uiWordsOf(locale)
  const state: TableState = table.status === "lobby" ? "waiting" : "playing"
  const seats = seatsOfTable(table)
  const href = `/${slug}/game/${table.code}`
  const way = actionOf(table, seats)
  const { taken, total } = seatCount(seats)
  return {
    state,
    // "you" is for the one who opened the table: a visitor who sat down at somebody else's reads the host's name
    createdBy: mine && "viewerIsHost" in table && table.viewerIsHost ? words.entry.you : (hostOf(seats) ?? words.entry.leftPlayer),
    title: mine ? (state === "waiting" ? words.table.yourLobby : words.table.yourGame) : nameOfTable(table, locale),
    description: mine && state === "waiting" ? words.table.shareLink(table.code) : words.table.tableCode(table.code),
    seats,
    settings: {
      expansions: expansions.map((expansion) => expansionOption(expansion, locale)),
      chosen: table.expansions,
      pace: table.turnTimer,
      // The modes of the game: switches for the lobby the visitor sets, and the ones on, by name, for a table that is read
      ...(modes.length > 0 ? { modes } : {}),
      // The helpers are for the lobby the visitor sets: a table of the list says none
      ...(editable ? { editable: true, helpers } : {}),
    },
    // Who may join a lobby and how many players it has are for its host to set, at the top of the panel and above the seats: every other table is read, and says what a public one asks as tags under its seats
    ...(editable
      ? { access: { defaultVisibility: table.visibility, defaultMinRank: table.minRank ?? null, defaultLanguage: table.language ?? null, languages: languageOptions(locale) }, playerRange: playerRange(players.min, players.max) }
      : { criteria: [modeOfTable(table, locale), ...criteriaOf(table, locale)] }),
    action: mine
      ? state === "playing"
        ? { label: words.table.rejoin, href }
        : // the one who opened the lobby starts it with the page's own button (`start`); anybody else waits for them
          editable
          ? null
          : { label: words.table.waitingToStart(taken, total), disabled: true }
      : way === "join" && unmet
        ? { label: unmetLabel(table, unmet, locale), disabled: true }
        : way === "join"
          ? { label: words.entry.join, href }
          : way === "full"
            ? { label: words.entry.full, disabled: true }
            : null,
    // The plus of a free seat: for the visitor who sits at the table, the menu that invites a friend or copies the link; for another, the way in, unless the table asks what they do not have
    ...(mine && state === "waiting" ? { invite: { link: href } } : way === "join" && !unmet ? { join: { href } } : {}),
  }
}

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })

/** "28 Oct": the day of an ISO date, written in UTC so that the server and the browser write the same one. */
export const dayOf = (iso: string, locale: SiteLocale = "en"): string => (locale === "en" ? DAY : new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" })).format(new Date(iso))

const FULL_DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

/** "28 Oct 2026": the day of an ISO date with its year, in UTC like `dayOf`. */
export const fullDayOf = (iso: string, locale: SiteLocale = "en"): string =>
  (locale === "en" ? FULL_DAY : new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })).format(new Date(iso))

// Automatic is the clock of 24 hours here, as it always was: the member's own choice replaces it
const TIME = perTimeFormat(({ hourCycle, hour }) => new Intl.DateTimeFormat("en-GB", { hour, minute: "2-digit", hourCycle: hourCycle ?? "h23", timeZone: "UTC" }))

/** "18:20": the time of an ISO date on a 24-hour clock, or "6:20 pm" when the member chose the clock of 12 hours, in UTC like `fullDayOf`, so that the server and the browser write the same. */
export const timeOf = (iso: string, format: TimeFormat = "auto"): string => TIME[format].format(new Date(iso))

/** A game a visitor finished, as a row of the recent games under the head says it. */
export type LastGame = {
  /** "28 Oct 2026": the day it ended, with its year. */
  day: string
  /** "18:20": the time it ended, on a 24-hour clock. */
  time: string
  /** Where they came: "1st", "2nd", "3rd", with no count of the players; none where no ranking applies (a game played together). */
  place: string | null
  /** The speed it was played at: the pace and its word ("Slow", "Normal", "Fast", "No timer", "Async": `PACES`), which a row says whatever the speed was. */
  pace: { value: TurnTimer; label: string }
}

/** What a row of the recent games under the head says of a game a visitor finished (`HistoryEntry`): the day, the time (written as the member chose), the place and the speed; the rank points, the players, how long it lasted and the expansions are the entry's own. */
export function lastGameOf(entry: HistoryEntry, format: TimeFormat = "auto", locale: SiteLocale = "en"): LastGame {
  const words = uiWordsOf(locale)
  return {
    day: fullDayOf(entry.finishedAt, locale),
    time: timeOf(entry.finishedAt, format),
    place: entry.place === null ? null : locale === "en" ? ordinal(entry.place) : words.ordinal(entry.place),
    pace: { value: entry.turnTimer, label: paceLabel(entry.turnTimer, words) },
  }
}
