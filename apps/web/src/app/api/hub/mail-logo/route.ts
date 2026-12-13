import { mailLogoPng } from "@pbgo/core/server/mail-logo"

// The logo of the e-mails (`@pbgo/core/lib/mail-layout`): a PNG made at build from the mark of the navbar, the same for everyone, cached for good.
export const dynamic = "force-static"

export async function GET() {
  const png = await mailLogoPng(120)
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" } })
}
