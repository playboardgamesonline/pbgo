import { appSplashPng } from "@pbgo/core/server/mail-logo"
import { APP_SPLASH_SIZES } from "@/lib/app-splash"

// The launch screen of the web app on an iPhone or an iPad, at the exact size of the screen (`@/lib/app-splash`): the page's black with the white mark in the middle. Static, made at build.
export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return [...new Set(APP_SPLASH_SIZES)].map((size) => ({ size }))
}

export async function GET(_request: Request, { params }: RouteContext<"/api/hub/app-splash/[size]">) {
  const { size } = await params
  if (!APP_SPLASH_SIZES.includes(size)) return new Response(null, { status: 404 })
  const [width, height] = size.split("x").map(Number) as [number, number]
  const png = await appSplashPng(width, height)
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" } })
}
