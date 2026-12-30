import { readFile } from "node:fs/promises"
import path from "node:path"
import { AVATARS, isAvatar } from "@pbgo/accounts"

// The pictures of the characters a member can wear (`AVATARS`), at an address that never changes, since the profiles and the seats of the tables keep it. The files are read when the site is built; any other name is a 404.
export const dynamic = "force-static"
export const dynamicParams = false

export const generateStaticParams = () => AVATARS.map((avatar) => ({ avatar }))

export async function GET(_request: Request, { params }: { params: Promise<{ avatar: string }> }) {
  const { avatar } = await params
  if (!isAvatar(avatar)) return new Response(null, { status: 404 })
  const picture = await readFile(path.join(process.cwd(), "src/avatars", `${avatar}.webp`))
  // The board of a game draws it on a canvas, from a preview of the site too
  return new Response(new Uint8Array(picture), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=2592000, s-maxage=31536000", "Access-Control-Allow-Origin": "*" } })
}
