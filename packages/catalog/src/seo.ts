// The SEO of the hub's game pages (`/game/<slug>`) as pure functions: which of them search engines may index, a page's metadata and
// JSON-LD, and the sitemap. Nothing is read here and no framework runs (only Next's `Metadata` and `MetadataRoute` types), so the tests
// read this file as it is; apps/web hands it what the page loaded (see docs/catalog.md).

import type { Metadata, MetadataRoute } from "next"
import { OG_LOCALES, type Locale } from "@pbgo/core/lib/i18n"
import { pickLocalized, sharePicture, type CatalogEntry, type Creator } from "./catalog"
import { indexEntry } from "./filter"
import { localePath, PAGE_LOCALES, playLead, playTitle, searchTitle, type PageLocale } from "./play-phrase"
import { shelvesWithPages, type ShelfPage } from "./shelves"

/**
 * Whether search engines may index the hub page of a game (`/game/<slug>`): the one rule behind the page's `robots` meta, its JSON-LD and
 * its line of the sitemap. A live game follows the registry's `indexable` flag, as its own home does, so a Sanity project that is down never
 * turns it into a `noindex`. A game to come is indexable once its game in the Studio has a description, in any language: until then the page
 * has nothing to say and stays out of the results.
 */
export function isIndexable(entry: CatalogEntry): boolean {
  return entry.live ? entry.indexable : pickLocalized(entry.game.descriptions, "en") !== null
}

/** A text on one line: every run of white space (a line break of the source included) is one space. */
const flatten = (text: string) => text.replace(/\s+/g, " ").trim()

/**
 * A description as a meta description: on one line, at most `max` characters (a search result cuts about there), cut between two words
 * and closed with "…". Characters are counted as the reader sees them, so an emoji is one.
 */
export function metaDescription(text: string, max = 160): string {
  const line = flatten(text)
  const chars = [...line]
  if (chars.length <= max) return line
  // Room for the ellipsis. When the cut falls inside a word, that word goes (a first word longer than the room is cut as it stands)
  const head = chars.slice(0, max - 1).join("")
  const kept = /\s/.test(chars[max - 1] ?? "") ? head : head.replace(/\s+\S*$/, "")
  return `${kept.replace(/[\s,;:.!?–—-]+$/, "")}…`
}

/**
 * What the SEO of a game's page needs to know about the game, live or to come: plain data that `gameSeo` makes from the game's
 * catalog entry, and that `gameMetadata` and `gameJsonLd` read.
 */
export type GameSeo = {
  slug: string
  name: string
  /** The other names the game is known by, each once: its English name and the ones it has in the other languages (`names` of the Studio), without the page's own. */
  otherNames: string[]
  /** The language of the page (`/game/<slug>` in English, `/fr/game/<slug>` in French): its title, its lead, its last line and its address. */
  locale: PageLocale
  /** The languages the game has a page worth indexing in: English always, French when the game has a French description. The others are `hreflang` alternates of each other. */
  locales: PageLocale[]
  /** `isIndexable` of the game's catalog entry. */
  indexable: boolean
  /** The `live` flag of the game's catalog entry: a game that is not live is coming soon, and its page does not promise a table (`playLead`). */
  live: boolean
  /** In the visitor's language, else English, else French, else any: `language` is the one taken. Null: no language has a text. */
  description: { text: string; language: Locale } | null
  /** The picture the page shares. `wide`: a social card only goes large with a wide picture. Null: the game has none and the page shares text alone. */
  image: { url: string; wide: boolean } | null
  /** The picture a link to the page unfurls with: the game's cover with the site's logo, made by the site (`previewPath`). Null: the game has no cover, and the link takes `image`. */
  preview: string | null
  players: { min: number; max: number | null } | null
  /** One duration, in minutes. */
  minutes: number | null
  /** The minimum age in years. */
  age: number | null
  /** The people credited on the game, with what they did on it. */
  creators: Creator[]
  publishers: { name: string; url: string | null }[]
}

/** The size of the preview of a game's links, 16:9 (`LINK_PREVIEW` of `@pbgo/core/server/link-preview`). */
const PREVIEW_SIZE = { width: 1200, height: 675 }

/** The look of the preview: a new number is a new address, which the networks, which keep the pictures they have seen, read again. */
const PREVIEW_LOOK = 2

/** The address of the preview of a game's links, the route `/api/catalog/<slug>/share`: it holds the start of the name of the cover's file, and where it is cut (`coverFocus`), so that a new cover or a new framing is a new address. */
export function previewPath(slug: string, cover: string | null, focus = 0.5): string | null {
  if (!cover) return null
  const file = cover.slice(cover.lastIndexOf("/") + 1)
  return `/api/catalog/${slug}/share?v=${encodeURIComponent(file.slice(0, 12))}-${Math.round(focus * 1000)}-${PREVIEW_LOOK}`
}

/**
 * The SEO data of a game's page, from the values of its game in the Studio (`registryRow` for a live game that has none, which has no picture
 * and no text). `description` is the one the page shows, in the visitor's language (`pickLocalized`).
 */
export function gameSeo(entry: CatalogEntry, description: GameSeo["description"], locale: PageLocale = "en"): GameSeo {
  const { game } = entry
  const locales = gameLocales(entry)
  return {
    slug: entry.slug,
    name: game.name,
    otherNames: [...new Set(Object.values(game.names ?? {}))].filter((name) => name !== undefined && name !== game.name),
    locale,
    locales,
    // A page in a language the game has no text in would be the English page with a French title: it stays out of the results, and points to the English one
    indexable: isIndexable(entry) && locales.includes(locale),
    live: entry.live,
    description,
    image: sharePicture(game),
    preview: previewPath(entry.slug, game.pictures.cover, game.coverFocus),
    players: game.players,
    minutes: game.duration,
    age: game.age,
    creators: game.creators,
    publishers: game.publishers,
  }
}

// The phrase a game's page is found by, "Play Courtisans online" (`playTitle`), and the sentence that opens its description (`playLead`, "Play Courtisans online for free, no download, with friends and players from around the world.", or "…, coming soon." for a game that is not
// live) are written in `play-phrase.ts`, so that the checks of production (`pnpm check:production`) read the same words. They are exported from here, as ever.
export { localePath, PAGE_LOCALES, playLead, playTitle, searchTitle, type PageLocale }

/** The Open Graph locale of a page's language. */
const OG_PAGE_LOCALES: Record<PageLocale, string> = {
  ...OG_LOCALES,
  zh: "zh_CN",
  ja: "ja_JP",
  ru: "ru_RU",
  ar: "ar_AR",
  bn: "bn_BD",
  hi: "hi_IN",
  pt: "pt_BR",
  ko: "ko_KR",
}

/** The languages a game has a page worth indexing in: English, and every other language of `PAGE_LOCALES` its game in the Studio has a description in (the Studio writes four: French, Spanish, German and English). */
export function gameLocales(entry: CatalogEntry): PageLocale[] {
  const descriptions: Partial<Record<string, string>> = entry.game.descriptions
  return PAGE_LOCALES.filter((locale) => locale === "en" || Boolean(descriptions[locale]))
}

/** How many play, in each language: from a least with no most, one count, or a range. */
type PlayersWords = { from: (min: number) => string; exactly: (count: number) => string; range: (min: number, max: number) => string }

const PLAYERS: Record<PageLocale, PlayersWords> = {
  en: { from: (min) => `for ${min} or more players`, exactly: (n) => `for ${n} ${n === 1 ? "player" : "players"}`, range: (min, max) => `for ${min} to ${max} players` },
  fr: { from: (min) => `à partir de ${min} ${min === 1 ? "joueur" : "joueurs"}`, exactly: (n) => `à ${n} ${n === 1 ? "joueur" : "joueurs"}`, range: (min, max) => `de ${min} à ${max} joueurs` },
  es: { from: (min) => `desde ${min} ${min === 1 ? "jugador" : "jugadores"}`, exactly: (n) => `para ${n} ${n === 1 ? "jugador" : "jugadores"}`, range: (min, max) => `de ${min} a ${max} jugadores` },
  de: { from: (min) => `ab ${min} Spielern`, exactly: (n) => `für ${n} Spieler`, range: (min, max) => `für ${min} bis ${max} Spieler` },
  zh: { from: (min) => `${min} 人以上`, exactly: (n) => `${n} 人`, range: (min, max) => `${min}–${max} 人` },
  ja: { from: (min) => `${min}人以上`, exactly: (n) => `${n}人`, range: (min, max) => `${min}〜${max}人` },
  ru: { from: (min) => `от ${min} ${min === 1 ? "игрока" : "игроков"}`, exactly: (n) => `для ${n} ${n === 1 ? "игрока" : "игроков"}`, range: (min, max) => `для ${min}–${max} игроков` },
  ar: { from: (min) => `من ${min} لاعبين فأكثر`, exactly: (n) => `لـ${n} لاعبين`, range: (min, max) => `من ${min} إلى ${max} لاعبين` },
  bn: { from: (min) => `${min} বা তার বেশি খেলোয়াড়ের জন্য`, exactly: (n) => `${n} জন খেলোয়াড়ের জন্য`, range: (min, max) => `${min} থেকে ${max} জন খেলোয়াড়ের জন্য` },
  hi: { from: (min) => `${min} या ज़्यादा खिलाड़ियों के लिए`, exactly: (n) => `${n} खिलाड़ियों के लिए`, range: (min, max) => `${min} से ${max} खिलाड़ियों के लिए` },
  pt: { from: (min) => `a partir de ${min} ${min === 1 ? "jogador" : "jogadores"}`, exactly: (n) => `para ${n} ${n === 1 ? "jogador" : "jogadores"}`, range: (min, max) => `de ${min} a ${max} jogadores` },
  ko: { from: (min) => `${min}명 이상`, exactly: (n) => `${n}명`, range: (min, max) => `${min}~${max}명` },
}

/** How many play, as a sentence says it: "for 2 to 5 players", "for 3 or more players", "for 2 players". Null when the game's players are not known. */
function playersPhrase(players: GameSeo["players"], locale: PageLocale): string | null {
  if (!players) return null
  const words = PLAYERS[locale]
  if (players.max === null) return words.from(players.min)
  if (players.min === players.max) return words.exactly(players.min)
  return words.range(players.min, players.max)
}

/** The line itself in each language, with the players' phrase (`many`, followed by its comma) or nothing where it is not known. */
const LINES: Record<PageLocale, (name: string, many: string) => string> = {
  en: (name, many) => `Play ${name} online with friends and players from around the world, ${many}for free in your browser.`,
  fr: (name, many) => `Jouez à ${name} en ligne avec vos amis et des joueurs du monde entier, ${many}gratuitement dans votre navigateur.`,
  es: (name, many) => `Juega a ${name} online con amigos y jugadores de todo el mundo, ${many}gratis en tu navegador.`,
  de: (name, many) => `Spiel ${name} online mit Freunden und Spielern aus aller Welt, ${many}kostenlos im Browser.`,
  zh: (name, many) => `和朋友以及世界各地的玩家在线玩 ${name}，${many.replace(", ", "，")}在浏览器中免费畅玩。`,
  ja: (name, many) => `${name}を友達や世界中のプレイヤーとオンラインで。${many.replace(", ", "、")}ブラウザから無料で遊べます。`,
  ru: (name, many) => `Играй в ${name} онлайн с друзьями и игроками со всего мира, ${many}бесплатно в браузере.`,
  ar: (name, many) => `العب ${name} عبر الإنترنت مع أصدقائك ولاعبين من حول العالم، ${many.replace(", ", "، ")}مجانًا في متصفحك.`,
  bn: (name, many) => `বন্ধু আর সারা বিশ্বের খেলোয়াড়দের সাথে অনলাইনে ${name} খেলো, ${many}তোমার ব্রাউজারে বিনামূল্যে।`,
  hi: (name, many) => `दोस्तों और दुनिया भर के खिलाड़ियों के साथ ${name} ऑनलाइन खेलो, ${many}अपने ब्राउज़र में मुफ़्त।`,
  pt: (name, many) => `Jogue ${name} online com amigos e jogadores do mundo todo, ${many}de graça no navegador.`,
  ko: (name, many) => `친구들, 전 세계 플레이어와 함께 ${name}을(를) 온라인으로 즐기세요. ${many.replace(", ", " · ")}브라우저에서 무료로.`,
}

/**
 * The line at the foot of every game's page, the same for all of them, live or to come (the head already says a game is coming soon): it starts
 * with the phrase, "Play Courtisans online", then with whom, for how many players when the game says, and where. Without the players the line
 * is shorter, never wrong.
 */
export function playLine({ name, players, locale = "en" }: Pick<GameSeo, "name" | "players"> & { locale?: PageLocale }): string {
  const howMany = playersPhrase(players, locale)
  return LINES[locale](name, howMany ? `${howMany}, ` : "")
}

/** The URL of a game's page on the hub, in a language. */
const pageUrl = (site: string, slug: string, locale: PageLocale = "en") => `${site}${localePath(`/game/${slug}`, locale)}`

/** The `hreflang` alternates of a game's page: one address per language the game has a page in, and English as the default for every other language. */
function languageAlternates(site: string, game: Pick<GameSeo, "slug" | "locales">): Record<string, string> {
  return {
    ...Object.fromEntries(game.locales.map((locale) => [locale, pageUrl(site, game.slug, locale)])),
    "x-default": pageUrl(site, game.slug, "en"),
  }
}

/** The site's own share picture, as Next's metadata takes it: a path of the site, its size and its text (`apps/web/src/lib/share-image.ts`). */
export type SiteImage = { url: string; width: number; height: number; alt: string }

/** A URL as a crawler needs it, whole: a picture of the catalog is a path of the site. */
const absoluteUrl = (site: string, url: string) => new URL(url, site).href

/**
 * The metadata of a game's page, for `generateMetadata`. Next merges a page's metadata into its layout's one key by key, so what the
 * hub's layout sets and the page does not (the site's description, the share image of the site) stays, and what the page sets replaces it
 * whole: `openGraph` and `twitter` are written out in full, with the type, the site name and the URL again. A key with nothing to say is
 * left out, never set to `undefined`: Next reads a key that is present as an override.
 *
 * The page is found by the phrase "Play <name> online" (`playTitle`): the title is that phrase, with "for free" for a live game (`searchTitle`), and the description opens with the sentence that
 * starts with it (`playLead`) before the game's own text, the lead alone for a game that has none. So a page always has a description.
 *
 * A page that is not indexable still carries its title, description and picture, for the link previews of chats and social networks.
 * The titles of `openGraph` and `twitter` are not run through the layout's template, so they carry the site name themselves.
 *
 * The link of a game that has a cover unfurls with that cover and the site's logo (`preview`); the JSON-LD keeps the bare cover (`gameJsonLd`), which is the thumbnail of a search result.
 * A game with no picture of its own shares the site's (`site.image`, large), the one its layout gives every other page: since the page's
 * `openGraph` replaces the layout's whole, it has to be named here again, or the link would unfurl with no picture.
 */
export function gameMetadata(game: GameSeo, site: { url: string; name: string; image?: SiteImage }): Metadata {
  const url = pageUrl(site.url, game.slug, game.locale)
  // A page in a language the game has no text in points to the English one, which says the same
  const canonical = game.locales.includes(game.locale) ? url : pageUrl(site.url, game.slug, "en")
  const phrase = searchTitle(game, game.locale)
  const title = `${phrase} · ${site.name}`
  const lead = playLead(game, game.locale)
  const description = metaDescription(game.description ? `${lead} ${game.description.text}` : lead)
  const preview = game.preview ? absoluteUrl(site.url, game.preview) : null
  const image = game.image ? absoluteUrl(site.url, game.image.url) : null
  const images = preview ? { og: [{ url: preview, ...PREVIEW_SIZE, type: "image/jpeg", alt: game.name }], twitter: [preview] } : image ? { og: [{ url: image }], twitter: [image] } : site.image ? { og: [site.image], twitter: [site.image] } : null
  return {
    title: phrase,
    description,
    alternates: { canonical, ...(game.locales.length > 1 ? { languages: languageAlternates(site.url, game) } : {}) },
    robots: game.indexable
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: site.name,
      url,
      title,
      description,
      ...(game.locale !== "en" ? { locale: OG_PAGE_LOCALES[game.locale] } : game.description ? { locale: OG_LOCALES[game.description.language] } : {}),
      ...(images ? { images: images.og } : {}),
    },
    twitter: {
      card: game.image ? (game.image.wide ? "summary_large_image" : "summary") : site.image ? "summary_large_image" : "summary",
      title,
      description,
      ...(images ? { images: images.twitter } : {}),
    },
  }
}

/** A length of time in minutes as ISO 8601 ("PT30M", "PT1H30M", "PT2H"). */
function isoDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `PT${hours ? `${hours}H` : ""}${rest || !hours ? `${rest}M` : ""}`
}

const people = (names: string[]) => names.map((name) => ({ "@type": "Person", name }))

/** The people who made the game (its designers, solo designers included) are its authors in JSON-LD; everyone else credited on it is a contributor. */
const isAuthor = (creator: Creator) => creator.roles.some((role) => role === "designer" || role === "soloDesigner")

/**
 * The schema.org `Game` of a game's page, for a `<script type="application/ld+json">`. Only what the game has: a field with no value is
 * absent, not empty. The illustrators are `contributor`s (schema.org has no `illustrator` on a Game). There is no `inLanguage`: the text is
 * in the language it was found in, which is not always the visitor's.
 */
export function gameJsonLd(game: GameSeo, site: string): Record<string, unknown> {
  const image = game.image ? absoluteUrl(site, game.image.url) : null
  const { players } = game
  const authors = game.creators.filter(isAuthor).map((creator) => creator.name)
  const contributors = game.creators.filter((creator) => !isAuthor(creator)).map((creator) => creator.name)
  return {
    "@context": "https://schema.org",
    "@type": "Game",
    name: game.name,
    // A search for the name a game has elsewhere finds its page too ("Courtisans" is "Hof-Verrat" in German)
    ...(game.otherNames.length ? { alternateName: game.otherNames } : {}),
    url: pageUrl(site, game.slug, game.locale),
    ...(game.description ? { description: flatten(game.description.text) } : {}),
    ...(image ? { image } : {}),
    // The page is about this game, and its picture is the one Google should show beside the result (`primaryImageOfPage`, which Google
    // reads as the preferred image of a page): without it, Google picks an image of the page itself, which may be another game's card
    ...(image
      ? { mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl(site, game.slug, game.locale), primaryImageOfPage: { "@type": "ImageObject", url: image } } }
      : {}),
    ...(players
      ? { numberOfPlayers: { "@type": "QuantitativeValue", minValue: players.min, ...(players.max === null ? {} : { maxValue: players.max }) } }
      : {}),
    ...(game.minutes ? { timeRequired: isoDuration(game.minutes) } : {}),
    ...(game.age === null ? {} : { typicalAgeRange: `${game.age}-` }),
    ...(authors.length ? { author: people(authors) } : {}),
    ...(contributors.length ? { contributor: people(contributors) } : {}),
    ...(game.publishers.length
      ? { publisher: game.publishers.map(({ name, url }) => ({ "@type": "Organization", name, ...(url ? { url } : {}) })) }
      : {}),
  }
}

/** JSON-LD as the text of its `<script>`: `<` is escaped, so that a name can never close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

/**
 * The JSON-LD of the page of a shelf (`/games/<theme>`): a schema.org `CollectionPage` whose `mainEntity` is an `ItemList` of its games, in the order of the page, each by the
 * address of its page and its name. Every game is listed, indexable or not: the list says what the page shows.
 */
/**
 * The site itself, on its home only: a `WebSite` with its name, which Google shows as the site's name above a result ("Play Board Games Online" and not
 * the bare domain), and the shorter names it may use instead.
 */
export function siteJsonLd(site: string, name: string, alternateNames: readonly string[] = []) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    ...(alternateNames.length > 0 ? { alternateName: [...alternateNames] } : {}),
    url: `${site}/`,
  }
}

export function shelfJsonLd(site: string, page: ShelfPage, entries: readonly CatalogEntry[], path = `/games/${page.slug}`) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: page.title,
    description: page.description,
    url: `${site}${path}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: entries.length,
      itemListElement: entries.map((entry, index) => ({ "@type": "ListItem", position: index + 1, url: pageUrl(site, entry.slug), name: entry.game.name })),
    },
  }
}

export type SitemapItem = MetadataRoute.Sitemap[number]

/** When a game's page last changed: its game's last edit in the Studio. A live game with none (`registryRow`) has no such date. */
function lastModified(entry: CatalogEntry): Date | undefined {
  const time = Date.parse(entry.game.updatedAt)
  return Number.isFinite(time) ? new Date(time) : undefined
}

/**
 * The sitemap: the hub, its list of games (`/games`), then the hub page of every indexable game of the catalog (`isIndexable`, so the
 * sitemap lists exactly the pages that do not say `noindex`). A game has no home of its own (`/<slug>` shows its hub page, whose canonical is `/game/<slug>`), so its
 * address is not listed. `site` is the origin, without a trailing slash.
 */
export function sitemapItems(site: string, entries: readonly CatalogEntry[]): SitemapItem[] {
  return [
    { url: site, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/games`, changeFrequency: "weekly", priority: 0.9 },
    // The pages of the shelves that have one (`/games/cooperative`…): the same rule as the page, `shelvesWithPages`
    ...shelvesWithPages(entries.map(indexEntry)).map((page): SitemapItem => ({ url: `${site}/games/${page.slug}`, changeFrequency: "weekly", priority: 0.7 })),
    // Every indexable game in each language it has a page in, English first; a game with more than one names the others as its alternates
    ...entries.filter(isIndexable).flatMap((entry): SitemapItem[] => {
      const modified = lastModified(entry)
      const locales = gameLocales(entry)
      return locales.map((locale) => ({
        url: pageUrl(site, entry.slug, locale),
        ...(modified ? { lastModified: modified } : {}),
        changeFrequency: entry.live ? "weekly" : "monthly",
        priority: entry.live ? 0.8 : 0.6,
        ...(locales.length > 1 ? { alternates: { languages: languageAlternates(site, { slug: entry.slug, locales }) } } : {}),
      }))
    }),
  ]
}
