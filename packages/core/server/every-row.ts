import "server-only"

/** How many rows the database's API gives at once (Supabase's "Max rows"): past them it cuts the answer and says nothing, whatever `limit` asks for. */
const PAGE = 1000

/**
 * Every row of a query, a page after the other. `page` is the query over the rows `from` to `to` (`range`), in an order that no two rows
 * share (its key last), or a row could be read twice and another never.
 */
export async function everyRow<Row>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<Row[]> {
  const rows: Row[] = []
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE - 1)
    if (error) throw error
    const got = (data ?? []) as Row[]
    rows.push(...got)
    if (got.length < PAGE) return rows
  }
}
