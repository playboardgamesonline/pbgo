import "server-only"
import { BGG_QUERY_MIN, BGG_RESULTS, searchWords, type BggGame } from "../lib/game-wishes"

// The games of BoardGameGeek that the search of the hub lists under the platform's own. Our server asks its XML API with the key it holds (`BGG_API_TOKEN`, the switch of it all: `bggAvailable`), so BoardGameGeek gets the words of a search and our
// server's address, never a visitor. Its terms ask for its logo beside what it gives (the list has it) and for a licence before a commercial use (`docs/platform-sanity.md`). The answers are kept in the data cache of Next, which every instance shares.

const API = "https://boardgamegeek.com/xmlapi2"
const PICTURES = "https://cf.geekdo-images.com/"
const TIMEOUT_MS = 5000
/** How long an answer is kept, in seconds: a day for a search, a week for a game. */
const SEARCH_KEPT = 86_400
const GAME_KEPT = 604_800
/** Ids in one request (BoardGameGeek's most), and how many requests a search may take: its search is in no order, so the games it names are read to put the best known first. */
const IDS_A_REQUEST = 20
const REQUESTS = 3
/** What the number of people who rated a game counts for, by how close its name is to the words (`closeness`): "azul" is Azul's other games before "Edición azul profundo", and "imperium" is still Dune: Imperium. */
const WEIGHTS = [1, 0.1, 0.001]

/** BoardGameGeek cannot answer: no key, a refusal, too many requests, too slow, or a reply that is not one. */
export class BggUnavailable extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = "BggUnavailable"
  }
}

export const bggAvailable = (): boolean => Boolean(process.env.BGG_API_TOKEN)

/** A board game as BoardGameGeek has it: what the search lists, how many people rated it (how well it is known) and the address of its small picture. */
export type BggEntry = Omit<BggGame, "picture"> & { raters: number; picture: string | null }

async function ask(path: string, kept: number): Promise<string> {
  const token = process.env.BGG_API_TOKEN
  if (!token) throw new BggUnavailable("no key")
  try {
    // `User-Agent`: BoardGameGeek asks a client to say what it is
    const response = await fetch(`${API}/${path}`, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "pbgo-search/1.0" }, signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: kept } } as RequestInit)
    if (!response.ok || response.status === 202) throw new BggUnavailable(`BoardGameGeek answered ${response.status}`)
    const body = await response.text()
    if (!/<items\b/.test(body)) throw new BggUnavailable("BoardGameGeek answered with something else than a list")
    return body
  } catch (error) {
    throw error instanceof BggUnavailable ? error : new BggUnavailable("BoardGameGeek could not be reached")
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }
const decode = (text: string) =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (whole, hex?: string, decimal?: string, name?: string) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? whole
    const code = hex ? Number.parseInt(hex, 16) : Number(decimal)
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole
  })

/** The `value` of the first `tag` of an item, as a number above zero. */
function figure(item: string, tag: string): number | null {
  const value = Number(item.match(new RegExp(`<${tag}\\s[^>]*?value="([^"]*)"`))?.[1])
  return Number.isFinite(value) && value > 0 ? value : null
}

const itemsOf = (xml: string) => [...xml.matchAll(/<item\s([^>]*)>([^]*?)<\/item>/g)].map(([, attributes = "", body = ""]) => ({ type: attributes.match(/type="([^"]*)"/)?.[1], id: Number(attributes.match(/\bid="(\d+)"/)?.[1]), body }))

/** The ids and the names of an answer of the search, each game once, with the name that the words found (a game has others: "Loups-Garous" is one of Werewolves'). */
export function candidatesOf(xml: string): { id: number; name: string }[] {
  const seen = new Map<number, string>()
  for (const { id, body } of itemsOf(xml)) {
    const name = body.match(/<name\s[^>]*?value="([^"]*)"/)?.[1]
    if (id > 0 && name && !seen.has(id)) seen.set(id, decode(name))
  }
  return [...seen].map(([id, name]) => ({ id, name }))
}

/** The board games of an answer about some ids. The expansions, which the search takes for games, are left out. */
export function entriesOf(xml: string): BggEntry[] {
  return itemsOf(xml).flatMap(({ type, id, body }) => {
    const name = body.match(/<name\s[^>]*?type="primary"[^>]*?value="([^"]*)"/)?.[1]
    if (type !== "boardgame" || !(id > 0) || !name) return []
    const min = figure(body, "minplayers")
    const max = figure(body, "maxplayers")
    const picture = decode(body.match(/<thumbnail>\s*([^<]*?)\s*<\/thumbnail>/)?.[1] ?? "")
    return [{ id, name: decode(name).slice(0, 200), year: figure(body, "yearpublished"), players: min === null ? null : { min, max: max === null || max < min ? null : max }, duration: figure(body, "playingtime"), raters: figure(body, "usersrated") ?? 0, picture: picture.startsWith(PICTURES) ? picture : null }]
  })
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase()
/** How close a name is to the words: it starts with them, a word of it does, or they are somewhere in it. */
function closeness(name: string, words: string): number {
  const folded = fold(name).replace(/^(the|les?|la|l['’]|das|der|die|el|los) ?/, "")
  const wanted = fold(words)
  if (folded.startsWith(wanted) || fold(name).startsWith(wanted)) return 0
  return new RegExp(`[^\\p{L}\\p{N}]${wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(folded) ? 1 : 2
}

/**
 * The games of BoardGameGeek that some words find, the best known first, `BGG_RESULTS` at most, without the ones of `except` (the games of the platform, by their id there). A game is called by the name the words found when its main name does not have them.
 * Throws `BggUnavailable` when BoardGameGeek cannot answer.
 */
export async function searchBgg(text: string, except: ReadonlySet<number> = new Set()): Promise<BggGame[]> {
  const words = searchWords(text)
  if (Array.from(words).length < BGG_QUERY_MIN) return []
  const found = candidatesOf(await ask(`search?type=boardgame&query=${encodeURIComponent(words)}`, SEARCH_KEPT))
    .filter(({ id }) => !except.has(id))
    .map((each) => ({ ...each, close: closeness(each.name, words) }))
    .sort((a, b) => a.close - b.close)
    .slice(0, IDS_A_REQUEST * REQUESTS)
  if (found.length === 0) return []
  const batches = Array.from({ length: Math.ceil(found.length / IDS_A_REQUEST) }, (_, batch) => found.slice(batch * IDS_A_REQUEST, (batch + 1) * IDS_A_REQUEST))
  const entries = (await Promise.all(batches.map((batch) => ask(`thing?stats=1&id=${batch.map(({ id }) => id).join(",")}`, SEARCH_KEPT)))).flatMap(entriesOf)
  const named = new Map(found.map((each) => [each.id, each]))
  return entries
    .map((entry) => ({ entry, match: named.get(entry.id)! }))
    .filter(({ match }) => match !== undefined)
    .sort((a, b) => b.entry.raters * WEIGHTS[b.match.close]! - a.entry.raters * WEIGHTS[a.match.close]!)
    .slice(0, BGG_RESULTS)
    .map(({ entry: { id, name, year, players, duration, picture }, match }) => ({ id, name: fold(name).includes(fold(words)) ? name : match.name.slice(0, 200), year, players, duration, picture: picture !== null }))
}

/** One board game of BoardGameGeek, null when that id is none. Throws `BggUnavailable`. */
export async function bggEntry(id: number): Promise<BggEntry | null> {
  return entriesOf(await ask(`thing?stats=1&id=${id}`, GAME_KEPT)).find((entry) => entry.id === id) ?? null
}

/** The small picture of a game, as BoardGameGeek has it: null when it has none or does not answer. */
export async function bggPicture(id: number): Promise<{ type: string; body: ArrayBuffer } | null> {
  const address = (await bggEntry(id))?.picture
  if (!address) return null
  const response = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "error", cache: "no-store" }).catch(() => null)
  const type = response?.headers.get("content-type")?.split(";")[0] ?? ""
  return response?.ok && /^image\/(jpeg|png|webp)$/.test(type) ? { type, body: await response.arrayBuffer() } : null
}
