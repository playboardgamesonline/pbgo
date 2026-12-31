import { HoverLink as Link } from "@/components/hover-link"
import { type Article, type Block, gamesOfArticle, inLanguage, type NewsGame, type NewsSection, readingMinutesOf, summaryOfArticle, textBlocks } from "@pbgo/catalog/articles"
import { serializeJsonLd } from "@pbgo/catalog/seo"
import { ArticleBody } from "@pbgo/core/components/article-body"
import { Button } from "@pbgo/ui/platform/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@pbgo/ui/platform/empty"
import { cn } from "@pbgo/ui/utils"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { NewsContact } from "@/components/news-contact"
import { directionOf, hrefIn, localizedPath, type SiteLocale } from "@/lib/i18n/locales"
import { NEWS_TEXTS, newsDay } from "@/lib/i18n/news"
import { articleJsonLd } from "@/lib/i18n/news-metadata"

// The news of the hub, in every language of its pages (`/news`, `/fr/news`…, `/news/<slug>`, `/fr/news/<slug>`…): visual, a cover, then text, captures and clips in turn, and a
// button to the page of every game a news names, so that each news leads to the games it speaks of. What a news says is written in the platform's Studio (`@pbgo/catalog/articles`).

/** A picture of Sanity's image CDN at a width, cropped to 16:9 when `crop`. */
const sized = (url: string, width: number, crop = false) => `${url}?w=${width}${crop ? `&h=${Math.round((width * 9) / 16)}&fit=crop` : ""}&auto=format`

/** The links of a text to the site's pages, led to those pages in the reader's language (`/game/skyjo` → `/fr/game/skyjo`). */
const inPageLanguage = (blocks: Block[], locale: SiteLocale): Block[] => blocks.map((b) => ({ ...b, markDefs: b.markDefs.map((d) => ({ ...d, href: hrefIn(d.href, locale) })) }))

/** A cover, or a clip over it that plays by itself, muted and looping, when the news has one. */
function Cover({ article, locale, width, className }: { article: Article; locale: SiteLocale; width: number; className?: string }) {
  const poster = sized(inLanguage(article.cover, locale), width, true)
  return article.coverVideo ? (
    <video src={article.coverVideo} poster={poster} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" className={cn("aspect-video w-full object-cover", className)} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- Sanity's image CDN sizes it
    <img src={poster} alt="" className={cn("aspect-video w-full object-cover", className)} />
  )
}

/** A news as a card: its cover, its day, its title and its summary, the whole card leading to it. `large` is the first of the list, its cover beside its text from `md`. */
export function NewsCard({ article, locale, large = false, headingLevel = "h3" }: { article: Article; locale: SiteLocale; large?: boolean; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel
  return (
    <Link
      href={localizedPath(`/news/${article.slug}`, locale)}
      className={cn("group overflow-hidden rounded-4xl bg-card ring-1 ring-border transition-colors hover:ring-foreground/30", large ? "grid md:grid-cols-[3fr_2fr]" : "flex flex-col")}
    >
      <Cover article={article} locale={locale} width={large ? 1200 : 640} className={large ? "md:h-full" : undefined} />
      <div className={cn("flex flex-col gap-2", large ? "justify-center gap-3 p-8" : "p-5")}>
        <time dateTime={article.publishedAt} className="text-sm text-muted-foreground">
          {newsDay(article.publishedAt, locale)}
        </time>
        <Heading className={cn("text-pretty group-hover:underline group-hover:underline-offset-4", large ? "font-heading text-3xl" : "text-lg")}>{inLanguage(article.title, locale)}</Heading>
        <p className={cn("text-muted-foreground", large ? "line-clamp-4" : "line-clamp-2 text-sm")}>{summaryOfArticle(article, locale)}</p>
      </div>
    </Link>
  )
}

/** `/news` in a language: every news, the newest first and larger. */
export function NewsListView({ locale, articles }: { locale: SiteLocale; articles: readonly Article[] }) {
  const t = NEWS_TEXTS[locale]
  const [first, ...rest] = articles
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={t.title} />
        <section aria-label={t.title} className="mx-auto flex w-full max-w-page flex-col gap-8 px-gutter pb-section">
          {!first ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>{t.empty}</EmptyTitle>
                <EmptyDescription>{t.emptyText}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <NewsCard article={first} locale={locale} large headingLevel="h2" />
              {rest.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((a) => (
                    <NewsCard key={a.id} article={a} locale={locale} headingLevel="h2" />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}

/** How a game is drawn: a small block, the cover at the left of the name; a tile, the cover above it (beside a text, where a block would be too narrow); or a tile on a narrow screen that becomes a block from `lg` (a long row beside a text, three to a line on a phone too). */
type GameShape = "block" | "tile" | "tile-then-block"

/** A game a news names: its cover, its name and a button to its page on the hub, in the page's language, in one of its shapes. */
function GameButton({ game, locale, shape = "block" }: { game: NewsGame; locale: SiteLocale; shape?: GameShape }) {
  const t = NEWS_TEXTS[locale]
  const name = inLanguage(game.names, locale) || game.name
  const tile = shape !== "block"
  const both = shape === "tile-then-block"
  const cover = cn("aspect-4/3 rounded-nested", tile ? "w-full" : "h-14 shrink-0", both && "lg:h-14 lg:w-auto lg:shrink-0")
  return (
    <Link
      href={hrefIn(`/game/${game.slug}`, locale)}
      className={cn(
        "group nest-2xl/2 flex bg-card ring-1 ring-border transition-colors hover:ring-foreground/30",
        tile ? "flex-col gap-2" : "items-center gap-3",
        both && "lg:flex-row lg:items-center lg:gap-3",
      )}
    >
      {game.cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- Sanity's image CDN sizes it
        <img src={`${game.cover}?w=480&h=360&fit=crop&auto=format`} alt="" loading="lazy" className={cn(cover, "object-cover")} />
      ) : (
        <div className={cn(cover, "bg-muted")} />
      )}
      <div className={cn("flex min-w-0 flex-col gap-0.5", tile ? "px-1.5 pb-1" : "pr-2", both && "lg:px-0 lg:pr-2 lg:pb-0")}>
        <span className={cn("text-sm text-foreground", tile ? "truncate" : "line-clamp-2", both && "lg:line-clamp-2 lg:whitespace-normal")}>{name}</span>
        <span className="text-xs text-muted-foreground group-hover:text-foreground">{t.discover} →</span>
      </div>
    </Link>
  )
}

function GamesRow({ games, locale, shape = "block", className }: { games: readonly NewsGame[]; locale: SiteLocale; shape?: GameShape; className?: string }) {
  return (
    <div className={cn("grid gap-2 sm:gap-3", shape === "block" ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-3", className)}>
      {games.map((game) => (
        <GameButton key={game.slug} game={game} locale={locale} shape={shape} />
      ))}
    </div>
  )
}

/** The games in the close of a news: small tiles, centred, three to a line on a phone and five from `md`, where the row is a little wider than the text so that a name such as Courtisans fits. */
function GamesClose({ games, locale }: { games: readonly NewsGame[]; locale: SiteLocale }) {
  return (
    <div className="flex w-full flex-wrap justify-center gap-2 text-start md:w-[calc(100%+5rem)] md:gap-3">
      {games.map((game) => (
        <div key={game.slug} className="w-[calc((100%-1rem)/3)] md:w-[calc((100%-3rem)/5)]">
          <GameButton game={game} locale={locale} shape="tile" />
        </div>
      ))}
    </div>
  )
}

/** The games at the foot of a news: small blocks, one per line on a phone and three from `sm`, a line that is not full being centred. */
function GamesFoot({ games, locale }: { games: readonly NewsGame[]; locale: SiteLocale }) {
  return (
    <div className="flex w-full flex-wrap justify-center gap-2 text-start sm:gap-3">
      {games.map((game) => (
        <div key={game.slug} className="w-full sm:w-[calc((100%-1.5rem)/3)]">
          <GameButton game={game} locale={locale} />
        </div>
      ))}
    </div>
  )
}

/** A picture or a clip of a news with its caption: wide, a little wider than the text, a phone, upright and centred, or a cut-out (a transparent picture of pieces laid over one another), as wide as a wide one with no frame. `inline` is a picture beside its text, as wide as its half of the section. */
function Media({ section, locale, inline = false }: { section: MediaSection; locale: SiteLocale; inline?: boolean }) {
  const caption = inLanguage(section.caption, locale)
  const phone = section.frame === "phone"
  const picture = sized(inLanguage(section.image, locale), phone ? 720 : 1800)
  const free = section.frame === "free"
  const className = free ? "w-full" : cn("w-full bg-muted object-cover", phone ? "rounded-4xl ring-4 ring-border" : "rounded-3xl ring-1 ring-border")
  return (
    <figure className={cn("flex flex-col gap-3", phone ? "mx-auto w-full max-w-72" : !inline && "md:-mx-10")}>
      {section.video ? (
        <video src={section.video} poster={picture} autoPlay muted loop playsInline preload="metadata" className={className} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- Sanity's image CDN sizes it
        <img src={picture} alt={caption} loading="lazy" className={className} />
      )}
      {caption && <figcaption className="text-center text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  )
}

type TextSection = Extract<NewsSection, { kind: "text" }>
type MediaSection = Extract<NewsSection, { kind: "media" }>
type Visual = MediaSection | Extract<NewsSection, { kind: "games" }> | Extract<NewsSection, { kind: "contact" }>
type Part = { kind: "split"; text: TextSection; visuals: Visual[]; side: "left" | "right" } | { kind: "one"; section: NewsSection }

const isVisual = (section: NewsSection | undefined): section is Visual => section?.kind === "games" || section?.kind === "contact" || (section?.kind === "media" && section.frame !== "phone")

/** The sections of a news as the page lays them out: a text followed by its pictures (not phones) or its rows of games is one section, the text beside them from `lg`, on the left the first time, then on the right, in turn; the rest stays on its own, at the left of the page. */
export function partsOf(sections: readonly NewsSection[]): Part[] {
  const parts: Part[] = []
  let splits = 0
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i]!
    if (section.kind === "text" && isVisual(sections[i + 1])) {
      const visuals: Visual[] = []
      while (isVisual(sections[i + 1])) visuals.push(sections[++i] as Visual)
      parts.push({ kind: "split", text: section, visuals, side: splits++ % 2 === 0 ? "left" : "right" })
    } else parts.push({ kind: "one", section })
  }
  return parts
}

const isPlain = (section: NewsSection | undefined, locale: SiteLocale) => section?.kind === "text" && !inLanguage(section.text, locale).trimStart().startsWith("## ")

/** Where the close of a news starts: its last text with a heading, the plain texts just before it, and what follows it (its picture, the sign-off), drawn centred and narrow, the same at the end of every news. A news with no heading, or only one, has no close. */
export function closeStart(sections: readonly NewsSection[], locale: SiteLocale): number {
  for (let i = sections.length - 1; i > 0; i--) {
    const section = sections[i]!
    if (section.kind !== "text" || !inLanguage(section.text, locale).trimStart().startsWith("## ")) continue
    // The plain words just before it (a text with no heading) are part of the close
    let start = i
    while (start > 1 && isPlain(sections[start - 1], locale)) start--
    return start
  }
  return sections.length
}

/** A long row of games (more than two rows of three) takes the larger share of its section, as small blocks, so that it stays low; else the text takes a little more room than its pictures. */
const isWide = (part: Extract<Part, { kind: "split" }>) => part.visuals.some((v) => v.kind === "games" && v.games.length > 6)

/** A text of a news, in the page's language, its links leading to the pages in that language. */
function Text({ section, locale, className }: { section: TextSection; locale: SiteLocale; className?: string }) {
  return <ArticleBody blocks={inPageLanguage(textBlocks(section.text, locale), locale)} className={cn("text-balance text-base sm:text-lg [&_h2]:pt-0 [&_h2]:text-2xl sm:[&_h2]:text-3xl", className)} />
}

/** `/news/<slug>` in a language: a wide head (the day and the time of a read, the title, large, and the summary, at the left of the page, then the cover across the page and a short thick line under it), then the sections in order (`partsOf`: a text and its pictures or games side by side, the side changing from one to the next), all as wide as the head and nothing centred, then the close and the games it names, centred. A line break in the title is kept. */
export function ArticleView({ article, locale }: { article: Article; locale: SiteLocale }) {
  const t = NEWS_TEXTS[locale]
  const excerpt = inLanguage(article.excerpt, locale)
  const games = gamesOfArticle(article)
  // The games of the foot are those its rows of games did not already show
  const shown = new Set(article.sections.flatMap((s) => (s.kind === "games" ? s.games.map((g) => g.slug) : [])))
  const rest = games.filter((g) => !shown.has(g.slug))
  const close = closeStart(article.sections, locale)
  const parts = partsOf(article.sections.slice(0, close))
  return (
    <div className="flex min-h-svh flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd(article, locale)) }} />
      <main className="flex-1 pt-navbar" dir={directionOf(locale)}>
        <article className="flex flex-col gap-8 pt-12 pb-section max-sm:[--gutter:1.5rem]">
          <div className="mx-auto w-full max-w-6xl px-gutter">
            <Link href={localizedPath("/news", locale)} className="text-sm text-muted-foreground hover:text-foreground">
              ← {t.back}
            </Link>
          </div>
          <div className="mx-auto flex w-full max-w-6xl flex-col px-gutter pt-6">
            <header className="flex flex-col gap-4">
              <span className="pb-2 text-sm text-muted-foreground">
                <time dateTime={article.publishedAt}>{newsDay(article.publishedAt, locale)}</time> · {t.minutes(readingMinutesOf(article, locale))}
              </span>
              <h1 className="font-heading text-4xl leading-[1.05] tracking-tight whitespace-pre-line text-balance md:text-6xl lg:text-[4.25rem]">{inLanguage(article.title, locale)}</h1>
              {excerpt && <p className="max-w-5xl text-lg text-balance text-muted-foreground">{excerpt}</p>}
            </header>
          </div>
          {/* The cover, under the head, a little wider than the text, then a short thick line that sets it apart from the body */}
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-12 px-gutter pb-8">
            <Cover article={article} locale={locale} width={2400} className="rounded-3xl ring-1 ring-border" />
            <span aria-hidden="true" className="h-1.5 w-16 rounded-full bg-border" />
          </div>
          {parts.map((part, i) =>
            part.kind === "split" ? (
              <section
                key={part.text.key}
                className={cn(
                  "mx-auto grid w-full max-w-6xl items-center gap-8 px-gutter py-4 lg:gap-16 lg:py-10",
                  isWide(part) ? (part.side === "right" ? "lg:grid-cols-[3fr_2fr]" : "lg:grid-cols-[2fr_3fr]") : part.side === "right" ? "lg:grid-cols-[5fr_6fr]" : "lg:grid-cols-[6fr_5fr]",
                )}
              >
                <Text section={part.text} locale={locale} className={cn("lg:[&_h2]:text-4xl", part.side === "right" && "lg:order-last")} />
                <div className="flex flex-col gap-6">
                  {part.visuals.map((v) =>
                    v.kind === "media" ? (
                      <Media key={v.key} section={v} locale={locale} inline />
                    ) : v.kind === "contact" ? (
                      <NewsContact key={v.key} words={t.contact} />
                    ) : (
                      <GamesRow key={v.key} games={v.games} locale={locale} shape={v.games.length > 6 ? "tile-then-block" : "tile"} />
                    ),
                  )}
                </div>
              </section>
            ) : (
              <div key={part.section.key || i} className="mx-auto w-full max-w-6xl px-gutter">
                <div className="max-w-3xl">
                  {part.section.kind === "text" ? (
                    <Text section={part.section} locale={locale} />
                  ) : part.section.kind === "media" ? (
                    <Media section={part.section} locale={locale} inline />
                  ) : part.section.kind === "contact" ? (
                    <NewsContact words={t.contact} />
                  ) : (
                    <GamesRow games={part.section.games} locale={locale} />
                  )}
                </div>
              </div>
            ),
          )}
          {close < article.sections.length && (
            <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-8 px-gutter pt-16 text-center">
              {article.sections.slice(close).map((section, i) =>
                section.kind === "text" ? (
                  <Text key={section.key || i} section={section} locale={locale} />
                ) : section.kind === "media" ? (
                  <div key={section.key || i} className="w-full max-w-lg">
                    <Media section={section} locale={locale} inline />
                  </div>
                ) : section.kind === "contact" ? (
                  // In the close, the heading above it asks the question: the button alone
                  <NewsContact key={section.key || i} words={t.contact} bare />
                ) : (
                  <GamesClose key={section.key || i} games={section.games} locale={locale} />
                ),
              )}
            </div>
          )}
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-gutter">
            {rest.length > 0 && (
              <section aria-labelledby="news-games" className="flex flex-col items-center gap-4 border-t border-border pt-8 text-center">
                <h2 id="news-games" className="text-lg text-foreground">
                  {t.games}
                </h2>
                <GamesFoot games={rest} locale={locale} />
              </section>
            )}
            <div className="flex justify-center pt-4">
              <Button asChild variant="outline">
                <Link href={localizedPath("/news", locale)}>{t.all}</Link>
              </Button>
            </div>
          </div>
        </article>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
