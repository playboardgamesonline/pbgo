// A new board next to a live one (`--beside <slug>`): the same windows, the same number of players and the same moments of a game, the live board at the left and the new one at the right, so that what the live one has and the new one has not is seen
// and not remembered. A machine cannot say that a board looks as good as another: the check fails when a picture cannot be taken, and whoever wrote the board goes down the pairs, line by line (`.claude/skills/engine-board`, "Next to a live board").
import { loadConfig, registryEntry } from "../config.mjs"
import { runCheck, settle } from "../run.mjs"
import { sleep } from "../util.mjs"

/** A laptop, and a phone held sideways: the two windows a board is looked at in the most */
const WINDOWS = [
  [1440, 900],
  [844, 390],
]

const viewersMove = (table, label) => table.advance({ until: (_state, who) => who === 0, label })

/** The moments of a game, the same for the two boards */
const MOMENTS = [
  ["the first move", (table) => viewersMove(table, "the viewer's first move")],
  [
    "a game under way",
    async (table, warm) => {
      // the viewer's own move is played too, else the table stands where it is
      for (let move = 0; move < warm; move++) {
        const state = await table.state(0)
        const who = table.waitedFor(state)
        if (state.status !== "playing") return
        if (who >= 0) await table.play(who)
        else await sleep(300)
      }
      await viewersMove(table, "the viewer's move in a game under way")
    },
  ],
  ["the end screen", (table) => table.rig("over")],
]

/** The pictures of one board, a list per moment in the order of the windows */
async function picturesOf(ctx, seats, lenient) {
  const shots = []
  const result = await runCheck(ctx, { check: `beside (${ctx.slug})`, seats, lenient }, async (env) => {
    const table = await env.table()
    await table.start()
    let page = null
    for (const [name, reach] of MOMENTS) {
      await reach(table, Math.max(ctx.config.warm ?? 6, seats * 2))
      if (page === null) page = await env.board(table, { viewport: WINDOWS[0] })
      else {
        await page.setViewport(...WINDOWS[0])
        await page.knows((await table.state(0)).version)
        // what the platform announces lies over the table for some seconds, and the end of a game counts its points before its screen comes
        await sleep(name === "the end screen" ? 14_000 : 4000)
      }
      const pair = []
      for (const [width, height] of WINDOWS) {
        await page.setViewport(width, height)
        await settle(page, { minMs: 800 })
        pair.push(await page.screenshot({ quality: 90 }))
      }
      shots.push(pair)
    }
  })
  return { shots, result }
}

export async function beside(ctx, seats) {
  const model = ctx.args.beside
  const { config, shown, problems } = await loadConfig(ctx.root, model)
  const entry = registryEntry(ctx.root, model)
  const modelSeats = Math.max(entry.min, Math.min(entry.max, seats))
  // the live board first: when it cannot be drawn there is nothing to compare with, and that is not the new board's fault
  const live = await picturesOf({ ...ctx, slug: model, config, configName: shown }, modelSeats, true)
  const own = await picturesOf(ctx, seats, false)
  return runCheck(ctx, { check: "beside", seats }, async (env) => {
    for (const problem of [...problems, ...live.result.problems]) env.fail(`${model}: ${problem}`)
    for (const problem of own.result.problems) env.fail(problem)
    env.result.data = { model, modelSeats, moments: MOMENTS.map(([name]) => name), windows: WINDOWS.map(([w, h]) => `${w}x${h}`) }
    if (modelSeats !== seats) env.warn(`${model} has no table of ${seats}: it is shown with ${modelSeats}`)
    const moments = Math.min(live.shots.length, own.shots.length)
    if (moments === 0) return
    for (const [at, [width, height]] of WINDOWS.entries()) {
      const pairs = Array.from({ length: moments }, (_, moment) => [live.shots[moment][at], own.shots[moment][at]]).flat()
      // two to a row, large enough to read a plate and a card
      await env.sheet(`beside-${model}-${seats}p-${width}x${height}`, pairs, { columns: 2, cell: [960, Math.round((960 * height) / width / 2) * 2] })
    }
    env.say(`${model} at the left, ${ctx.slug} at the right, a row for each of: ${MOMENTS.slice(0, moments).map(([name]) => name).join(", ")}`)
  })
}
