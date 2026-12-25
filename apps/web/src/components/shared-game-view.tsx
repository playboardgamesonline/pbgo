import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { playLine } from "@pbgo/catalog/seo"
import { SHARE_PICTURES, sharePath, sharePicturePath } from "@pbgo/core/lib/share-page"
import { hasSharePicture } from "@pbgo/core/server/share-pictures"
import { Button } from "@pbgo/ui/platform/button"
import { SiteFooter } from "@/components/site-footer"
import { getGamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { directionOf, hrefIn, type SiteLocale } from "@/lib/i18n/locales"
import { SITE_NAME } from "@/site"

// A finished game that a player shared on a social network: the picture they shared and a button to play the same game. The network draws the link of the post from the metadata, which name the game and never the players: their nicknames are in the picture alone.

export async function sharedGameMetadata(slug: string, id: string, locale: SiteLocale): Promise<Metadata> {
  const [game, kept] = await Promise.all([getGamePage(slug, locale), hasSharePicture(slug, id)])
  if (!game || !kept) return { robots: { index: false, follow: false } }
  const description = playLine({ name: game.name, players: game.seo.players, locale })
  const card = { url: sharePicturePath(slug, id, "card"), ...SHARE_PICTURES.card, type: "image/jpeg", alt: game.name }
  return {
    title: game.name,
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: SITE_NAME, title: `${game.name} · ${SITE_NAME}`, description, url: sharePath(slug, id, locale), locale, images: [card] },
    // The networks that read this card first would else draw the site's own picture
    twitter: { card: "summary_large_image", title: `${game.name} · ${SITE_NAME}`, description, images: [card] },
  }
}

export async function SharedGameView({ slug, id, locale }: { slug: string; id: string; locale: SiteLocale }) {
  const [game, kept] = await Promise.all([getGamePage(slug, locale), hasSharePicture(slug, id)])
  if (!game || !kept) notFound()
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main dir={directionOf(locale)} className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-gutter pt-28 pb-16">
        <h1 className="sr-only">{game.name}</h1>
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture of our own server, made at its size */}
        <img src={sharePicturePath(slug, id, "picture")} {...SHARE_PICTURES.picture} alt={game.name} className="ph-no-capture h-auto w-full rounded-3xl ring-1 ring-border" />
        <Button asChild size="lg">
          <Link href={hrefIn(`/game/${slug}`, locale)}>{GAME_PAGE_TEXTS[locale].playSection(game.name)}</Link>
        </Button>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
