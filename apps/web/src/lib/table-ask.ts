import type { AccessChoice } from "@pbgo/core/lib/table-settings"
import type { LobbySettingsValue } from "@pbgo/ui/platform/lobby-settings"

// What the window that offers an account to a guest who opens a table (`CreateAccountDialog`) has to remember while the visitor is away at the sign-in: the table they were opening, so that it opens as they set it when they come back signed in, and
// whether they chose to go on as a guest, so that they are asked once. Kept in the session storage: this tab alone, and gone with it. Nothing of it is sent.

const KEY = "pbgo:table-ask"

/** How long a table waits for the visitor to come back signed in, in milliseconds: past it, a table that opened by itself would be a surprise. */
export const DRAFT_TTL_MS = 15 * 60 * 1000

/** A table as the visitor had set it: what `TableCreator` holds when its button is pressed. */
export type TableDraft = { slug: string; access: AccessChoice; seats: number | null; settings: LobbySettingsValue | null }

type Kept = { guest?: boolean; draft?: TableDraft & { at: number } }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

function read(): Kept {
  try {
    const kept: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}")
    return isRecord(kept) ? (kept as Kept) : {}
  } catch {
    // Storage that is blocked, or text that is not JSON: nothing was kept
    return {}
  }
}

function write(kept: Kept) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(kept))
  } catch {
    // Without storage the visitor is asked again, and sets their table again
  }
}

/** Whether the visitor chose to go on as a guest in this tab. */
export const wentOnAsGuest = (): boolean => read().guest === true

/** The visitor goes on as a guest: they are not asked again in this tab, and no table waits for an account. */
export const goOnAsGuest = () => write({ guest: true })

/** Keeps the table that the visitor was opening while they sign in or make their account. */
export const keepDraft = (draft: TableDraft, now = Date.now()) => write({ ...read(), draft: { ...draft, at: now } })

/** The table of this game that was waiting for the visitor to come back, given once: null when there is none, when it is another game's or when it has waited too long. */
export function takeDraft(slug: string, now = Date.now()): TableDraft | null {
  const { draft, ...rest } = read()
  if (!isRecord(draft) || draft.slug !== slug) return null
  write(rest)
  if (typeof draft.at !== "number" || now - draft.at > DRAFT_TTL_MS || !isRecord(draft.access)) return null
  return { slug, access: draft.access, seats: typeof draft.seats === "number" ? draft.seats : null, settings: isRecord(draft.settings) ? draft.settings : null }
}
