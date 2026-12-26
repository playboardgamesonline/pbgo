/** Where a page asks what the public tables are now: an answer that the edge keeps a few seconds for everybody, so that it costs almost nothing however many pages ask. */
const PROBE_PATH = "/api/hub/tables"

/** How many looks in a row may find nothing new before the page is drawn again all the same: the row that is read holds the newest tables of every game, not all of them, nor the tournaments and the ranks of a game's page. */
export const QUIET_LOOKS = 6

/**
 * Says when a page that lists the public tables must be drawn again: when what `read` gives is not what it gave the look before, or after `QUIET_LOOKS` looks that found nothing. The first look only takes note of
 * what there is, and one that could not read (null) counts as a look that found nothing.
 */
export function tablesProbe(read: () => Promise<string | null> = readTables): () => Promise<boolean> {
  let known: string | null = null
  let quiet = 0
  return async () => {
    const now = await read()
    const changed = now !== null && known !== null && now !== known
    if (now !== null) known = now
    quiet = changed ? 0 : quiet + 1
    if (!changed && quiet < QUIET_LOOKS) return false
    quiet = 0
    return true
  }
}

async function readTables(): Promise<string | null> {
  try {
    const response = await fetch(PROBE_PATH, { cache: "no-store" })
    return response.ok ? await response.text() : null
  } catch {
    return null
  }
}
