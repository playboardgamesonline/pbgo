import { requireAdmin } from "../../../server/admin"
import { assertSameOrigin, ApiError, handle, readJson } from "../../../server/api"
import { deleteNews, publishNews, saveNews, setNewsCover, unpublishNews } from "../../../server/news"

/*
 * The gamemaster's News (`server/news.ts`): `POST /gamemaster/api/news` saves an article's draft (a new one without `id`),
 * `POST /gamemaster/api/news/<id>` publishes or takes it down (`{ action }`), `DELETE` deletes it, and `POST …/<id>/cover` sets its cover.
 * The gamemaster's session only, from this site.
 */

type Ctx = { params: Promise<{ id?: string }> }
const idOf = async (ctx: Ctx) => {
  const id = (await ctx.params).id ?? ""
  if (!/^[A-Za-z0-9._-]{1,80}$/.test(id)) throw new ApiError("NEWS_NOT_FOUND", 404)
  return id
}

export const save = handle(async (request: Request) => {
  assertSameOrigin(request)
  await requireAdmin()
  const body = await readJson<{ id?: unknown }>(request)
  return saveNews(typeof body.id === "string" && body.id ? body.id : null, body)
})

export const act = handle(async (request: Request, ctx: Ctx) => {
  assertSameOrigin(request)
  await requireAdmin()
  const id = await idOf(ctx)
  const { action } = await readJson<{ action?: unknown }>(request)
  if (action === "publish") return publishNews(id)
  if (action === "unpublish") return unpublishNews(id)
  throw new ApiError("INVALID_REQUEST")
})

export const remove = handle(async (request: Request, ctx: Ctx) => {
  assertSameOrigin(request)
  await requireAdmin()
  return deleteNews(await idOf(ctx))
})

export const cover = handle(async (request: Request, ctx: Ctx) => {
  assertSameOrigin(request)
  await requireAdmin()
  const file = (await request.formData().catch(() => null))?.get("file")
  if (!(file instanceof File)) throw new ApiError("INVALID_FILE")
  return setNewsCover(await idOf(ctx), file)
})
