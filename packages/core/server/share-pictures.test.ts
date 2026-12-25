import sharp from "sharp"
import { beforeEach, describe, expect, it, vi } from "vitest"

/** The shared pictures against an in-memory table and bucket. */
type Row = { id: string; game: string; table_ref: string; created_at: string }
type Failure = { code?: string; message: string }
const h = vi.hoisted(() => ({ rows: [] as unknown[], files: new Map<string, Buffer>(), log: [] as string[], fail: { table: null as unknown, upload: null as unknown, remove: null as unknown } }))
const rows = () => h.rows as Row[]

vi.mock("server-only", () => ({}))
vi.mock("./supabase", () => {
  class Query {
    private kept: Array<(row: Row) => boolean> = []
    private max = Infinity
    private action: "read" | "delete" = "read"
    private one = false
    select() {
      return this
    }
    delete() {
      this.action = "delete"
      return this
    }
    eq(column: keyof Row, value: string) {
      this.kept.push((row) => row[column] === value)
      return this
    }
    in(column: keyof Row, values: string[]) {
      this.kept.push((row) => values.includes(row[column]))
      return this
    }
    lt(column: keyof Row, value: string) {
      this.kept.push((row) => row[column] < value)
      return this
    }
    gte(column: keyof Row, value: string) {
      this.kept.push((row) => row[column] >= value)
      return this
    }
    order() {
      return this
    }
    limit(max: number) {
      this.max = max
      return this
    }
    maybeSingle() {
      this.one = true
      return this
    }
    async insert(row: Omit<Row, "created_at">) {
      if (h.fail.table) return { error: h.fail.table as Failure }
      h.rows.push({ ...row, created_at: new Date().toISOString() })
      return { error: null }
    }
    then<T>(resolve: (value: unknown) => T) {
      if (h.fail.table) return Promise.resolve({ data: null, count: null, error: h.fail.table }).then(resolve)
      const found = (h.rows as Row[]).filter((row) => this.kept.every((keep) => keep(row))).slice(0, this.max)
      if (this.action === "delete") {
        h.log.push(`rows ${found.length}`)
        h.rows = h.rows.filter((row) => !found.includes(row as Row))
      }
      return Promise.resolve({ data: this.one ? (found[0] ?? null) : found, count: found.length, error: null }).then(resolve)
    }
  }
  const bucket = {
    upload: async (path: string, file: Buffer) => {
      if (h.fail.upload) return { error: h.fail.upload }
      h.files.set(path, file)
      return { error: null }
    },
    download: async (path: string) => (h.files.has(path) ? { data: new Blob([new Uint8Array(h.files.get(path)!)]), error: null } : { data: null, error: new Error("missing") }),
    remove: async (paths: string[]) => {
      if (h.fail.remove) return { error: h.fail.remove }
      h.log.push(`files ${paths.length}`)
      for (const path of paths) h.files.delete(path)
      return { error: null }
    },
  }
  return { supabaseAdmin: () => ({ from: () => new Query(), storage: { from: () => bucket } }) }
})

import { SHARE_ID } from "../lib/share-page"
import { hasSharePicture, purgeSharePictures, readSharePicture, saveSharePicture, SHARES_PER_TABLE, tableRef } from "./share-pictures"

const DAY = 86_400_000
const REF = tableRef("odin", "ABC234", "2026-12-25T10:00:00Z")
const jpeg = (width = 1200, height = 900) => sharp({ create: { width, height, channels: 3, background: "#204060" } }).jpeg().withExif({ IFD0: { Copyright: "hidden" } }).toBuffer()
const codeOf = (promise: Promise<unknown>) => promise.then(() => null, (error: { code?: string }) => error.code)

beforeEach(() => {
  h.rows = []
  h.files.clear()
  h.log = []
  h.fail = { table: null, upload: null, remove: null }
})

describe("saveSharePicture", () => {
  it("keeps the picture drawn again, with nothing hidden in it, behind an id nobody can guess", async () => {
    const id = await saveSharePicture("odin", REF, await jpeg(1600, 1200))
    expect(id).toMatch(SHARE_ID)
    const kept = await sharp(h.files.get(`odin/${id}.jpg`)!).metadata()
    expect([kept.format, kept.width, kept.height, kept.exif]).toEqual(["jpeg", 1200, 900, undefined])
    expect(rows()[0]!.table_ref).toBe(REF)
  })

  it("refuses what is not a JPEG of these proportions, and keeps nothing", async () => {
    expect(await codeOf(saveSharePicture("odin", REF, Buffer.from("<svg/>")))).toBe("INVALID_IMAGE")
    expect(await codeOf(saveSharePicture("odin", REF, await jpeg(900, 900)))).toBe("INVALID_IMAGE")
    expect(await codeOf(saveSharePicture("odin", REF, await sharp(await jpeg()).png().toBuffer()))).toBe("INVALID_IMAGE")
    expect(await codeOf(saveSharePicture("odin", REF, Buffer.alloc(3 * 1024 * 1024)))).toBe("FILE_TOO_BIG")
    expect(rows()).toHaveLength(0)
  })

  it("keeps a few pictures of a table at the most", async () => {
    h.rows = Array.from({ length: SHARES_PER_TABLE }, (_, i) => ({ id: String(i), game: "odin", table_ref: REF, created_at: new Date().toISOString() }))
    expect(await codeOf(saveSharePicture("odin", REF, await jpeg()))).toBe("SHARE_LIMIT")
    expect(await codeOf(saveSharePicture("odin", tableRef("odin", "ABC234", "2026-12-26T10:00:00Z"), await jpeg()))).toBeNull()
  })

  it("leaves no row behind when the file is refused, and is unavailable where the migration is not applied", async () => {
    h.fail.upload = new Error("bucket")
    await expect(saveSharePicture("odin", REF, await jpeg())).rejects.toThrow("bucket")
    expect(rows()).toHaveLength(0)
    h.fail.table = { code: "PGRST205", message: "no table" }
    expect(await codeOf(saveSharePicture("odin", REF, await jpeg()))).toBe("SHARE_UNAVAILABLE")
  })
})

describe("readSharePicture", () => {
  it("gives the picture, or the whole of it in the proportions of a link's preview", async () => {
    const id = await saveSharePicture("odin", REF, await jpeg())
    const sizeOf = async (kind: "picture" | "card") => {
      const { width, height } = await sharp((await readSharePicture("odin", id, kind))!).metadata()
      return [width, height]
    }
    expect(await sizeOf("picture")).toEqual([1200, 900])
    expect(await sizeOf("card")).toEqual([1200, 630])
  })

  it("knows no other game's picture, no other shape of id, and nothing past the 30 days", async () => {
    const id = await saveSharePicture("odin", REF, await jpeg())
    expect(await hasSharePicture("odin", id)).toBe(true)
    expect(await hasSharePicture("hanabi", id)).toBe(false)
    expect(await hasSharePicture("odin", "../secret")).toBe(false)
    rows()[0]!.created_at = new Date(Date.now() - 31 * DAY).toISOString()
    expect(await readSharePicture("odin", id, "picture")).toBeNull()
  })
})

describe("purgeSharePictures", () => {
  const cutoff = new Date(Date.now() - 30 * DAY).toISOString()
  const old = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `old-${i}`, game: "odin", table_ref: REF, created_at: new Date(Date.now() - 40 * DAY).toISOString() }))

  it("deletes the files before their rows, in batches, and keeps what is recent", async () => {
    h.rows = [...old(150), { ...old(1)[0]!, id: "new", created_at: new Date().toISOString() }]
    expect(await purgeSharePictures(cutoff, true)).toBe(150)
    expect(h.log).toEqual([])
    expect(await purgeSharePictures(cutoff, false)).toBe(150)
    expect(h.log).toEqual(["files 100", "rows 100", "files 50", "rows 50"])
    expect(rows().map((row) => row.id)).toEqual(["new"])
  })

  it("keeps the rows whose files could not be deleted, and has nothing to do before the migration", async () => {
    h.rows = old(1)
    h.fail.remove = new Error("bucket")
    await expect(purgeSharePictures(cutoff, false)).rejects.toThrow("bucket")
    expect(rows()).toHaveLength(1)
    h.fail.table = { code: "PGRST205", message: "no table" }
    expect(await purgeSharePictures(cutoff, false)).toBe(0)
  })
})
