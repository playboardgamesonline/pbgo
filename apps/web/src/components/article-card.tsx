"use client"

import { HoverLink as Link } from "@/components/hover-link"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { cn } from "@pbgo/ui/utils"
import { ARTICLE_LINES, type HomeArticle } from "@/lib/home-aside"
import { useHomeTexts, useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The article: its cover, when it has one, at the top of the card, then its day, its title and its summary, three lines of it fading out (`ARTICLE_LINES`), and the button that opens it laid over the last of them, so that the card is no taller than two lines of text and its button.
 * The room is the card's own rhythm: 24px under the cover and at the foot, 12px between the title and the summary.
 */
export function ArticleCard({ article }: { article: HomeArticle }) {
  const locale = useSiteLocale()
  const t = useHomeTexts().aside
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" })
  return (
    <Card className="gap-3">
      {article.picture && (
        // eslint-disable-next-line @next/next/no-img-element -- the cover is a URL of the platform's image CDN, drawn as the game cards draw theirs
        <img src={article.picture} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-cover lg:[@media(max-height:56rem)]:aspect-5/2" />
      )}
      <CardHeader className={cn(article.picture && "pt-3")}>
        <CardDescription>
          <time dateTime={article.date}>{day.format(new Date(`${article.date}T00:00:00Z`))}</time>
        </CardDescription>
        <CardTitle className="text-lg leading-snug">{article.title}</CardTitle>
      </CardHeader>
      <CardContent className="relative flex flex-col items-start">
        <p data-slot="article-summary" className="text-muted-foreground" style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: ARTICLE_LINES, overflow: "hidden" }}>
          {article.summary}
        </p>
        {/* One fade over the summary, from just under the title (the gap of the card above it) down to the foot of the card (its padding under it), the button laid over it */}
        <div aria-hidden="true" data-slot="article-fade" className="pointer-events-none absolute inset-x-0 -top-3 -bottom-(--card-spacing) bg-linear-to-b from-card/0 via-card/85 via-45% to-card to-70%" />
        <Button asChild variant="secondary" size="lg" className="relative -mt-5">
          <Link href={article.href}>
            {t.readMore}
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
