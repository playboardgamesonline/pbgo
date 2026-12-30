import { mailLogoPng } from "@pbgo/core/server/mail-logo"

// The icon of the platform's web app (`/api/hub/app-manifest`) and of the home screen of a phone: the white mark of the navbar on the page's black, square and opaque (the picture of the e-mails, `@pbgo/core/server/mail-logo`), at the
// sizes the manifest and Apple ask for. The mark covers 60% of the square, inside the safe zone of a maskable icon.
export const dynamic = "force-static"

const SIZES = ["180", "192", "512"] as const

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }))
}

export async function GET(_request: Request, { params }: RouteContext<"/api/hub/app-icon/[size]">) {
  const { size } = await params
  if (!(SIZES as readonly string[]).includes(size)) return new Response(null, { status: 404 })
  const png = await mailLogoPng(Number(size))
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=2592000, s-maxage=31536000, immutable" } })
}
