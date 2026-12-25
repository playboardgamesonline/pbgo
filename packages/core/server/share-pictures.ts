import "server-only"
import { createHash } from "node:crypto"
import sharp from "sharp"
import { sharePictureCutoff } from "../lib/retention"
import { SHARE_ID, SHARE_MAX_BYTES, SHARE_PICTURES, type SharePictureKind } from "../lib/share-page"
import { ApiError } from "./api"
import { isMissingTable } from "./db-error"
import { supabaseAdmin } from "./supabase"

/** The private bucket of the shared pictures (migration 0041): `<game>/<id>.jpg` */
export const SHARE_BUCKET = "shares"
/** A table keeps this many shared pictures at the most: a few for each of its players */
export const SHARES_PER_TABLE = 24
/** The clean-up takes this many pictures at a time */
const BATCH = 100
const MAX_BATCHES = 50

export type ShareRow = { id: string; game: string }
type Db = ReturnType<typeof supabaseAdmin>

const pathOf = ({ id, game }: ShareRow) => `${game}/${id}.jpg`

/** Which game a picture is of, as a hash: enough to count the pictures of a table, and nothing that leads back to it */
export const tableRef = (game: string, code: string, createdAt: string) => createHash("sha256").update(`${game}/${code}/${createdAt}`).digest("hex").slice(0, 32)

/** What was sent, decoded and drawn again as a JPEG of the size of a shared picture: a file that is not a picture of these proportions is refused, and nothing hidden in it is kept. */
export async function cleanSharePicture(input: Buffer): Promise<Buffer> {
  if (!input.length || input.length > SHARE_MAX_BYTES) throw new ApiError("FILE_TOO_BIG", 413)
  const { width, height } = SHARE_PICTURES.picture
  try {
    const image = sharp(input, { limitInputPixels: 4_000_000, failOn: "error" })
    const meta = await image.metadata()
    if (meta.format !== "jpeg" || !meta.width || !meta.height || Math.abs(meta.width / meta.height - width / height) > 0.01) throw new Error("format")
    return await image.resize(width, height).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
  } catch {
    throw new ApiError("INVALID_IMAGE")
  }
}

/** Keeps a picture of a finished table and gives its id. `SHARE_UNAVAILABLE` (503) where migration 0041 is not applied. */
export async function saveSharePicture(game: string, ref: string, input: Buffer): Promise<string> {
  const picture = await cleanSharePicture(input)
  const db = supabaseAdmin()
  const { count, error: counted } = await db.from("share_pictures").select("id", { count: "exact", head: true }).eq("table_ref", ref)
  if (counted) throw isMissingTable(counted) ? new ApiError("SHARE_UNAVAILABLE", 503) : counted
  if ((count ?? 0) >= SHARES_PER_TABLE) throw new ApiError("SHARE_LIMIT", 409)
  const row = { id: crypto.randomUUID(), game }
  // The row first: a row with no file is found by the clean-up, a file with no row never would be
  const { error } = await db.from("share_pictures").insert({ ...row, table_ref: ref })
  if (error) throw isMissingTable(error) ? new ApiError("SHARE_UNAVAILABLE", 503) : error
  const { error: refused } = await db.storage.from(SHARE_BUCKET).upload(pathOf(row), picture, { contentType: "image/jpeg", upsert: false })
  if (refused) {
    await db.from("share_pictures").delete().eq("id", row.id)
    throw refused
  }
  return row.id
}

/** Whether this picture of this game is still kept: its page exists for as long. */
export async function hasSharePicture(game: string, id: string): Promise<boolean> {
  if (!SHARE_ID.test(id)) return false
  const { data, error } = await supabaseAdmin().from("share_pictures").select("id").eq("id", id).eq("game", game).gte("created_at", sharePictureCutoff().toISOString()).maybeSingle()
  if (error && !isMissingTable(error)) throw error
  return !!data
}

/** A shared picture as a JPEG, or null when there is none: as the player saw it, or whole in the proportions of a link's preview, which would else cut the names off. */
export async function readSharePicture(game: string, id: string, kind: SharePictureKind): Promise<Buffer | null> {
  if (!(await hasSharePicture(game, id))) return null
  const { data, error } = await supabaseAdmin().storage.from(SHARE_BUCKET).download(pathOf({ id, game }))
  if (error || !data) return null
  const picture = Buffer.from(await data.arrayBuffer())
  if (kind === "picture") return picture
  const { width, height } = SHARE_PICTURES.card
  const [ground, whole] = await Promise.all([
    sharp(picture).resize(width, height, { fit: "cover" }).blur(40).modulate({ brightness: 0.6 }).toBuffer(),
    sharp(picture).resize({ height }).toBuffer(),
  ])
  return sharp(ground).composite([{ input: whole, gravity: "centre" }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
}

/** Deletes the pictures that came before `cutoff`, the files before their rows, and says how many went (or would go, with `dryRun`). */
export async function purgeSharePictures(cutoff: string, dryRun: boolean, db: Db = supabaseAdmin()): Promise<number> {
  if (dryRun) {
    const { count, error } = await db.from("share_pictures").select("id", { count: "exact", head: true }).lt("created_at", cutoff)
    if (error && !isMissingTable(error)) throw error
    return count ?? 0
  }
  let gone = 0
  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const { data, error } = await db.from("share_pictures").select("id, game").lt("created_at", cutoff).order("created_at").limit(BATCH)
    if (error) {
      if (isMissingTable(error)) return gone
      throw error
    }
    const rows = (data ?? []) as ShareRow[]
    if (!rows.length) return gone
    const { error: kept } = await db.storage.from(SHARE_BUCKET).remove(rows.map(pathOf))
    if (kept) throw kept
    const { error: refused } = await db.from("share_pictures").delete().in(
      "id",
      rows.map((row) => row.id),
    )
    if (refused) throw refused
    gone += rows.length
    if (rows.length < BATCH) return gone
  }
  return gone
}
