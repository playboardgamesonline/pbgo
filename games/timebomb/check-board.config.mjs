// What only TimeBomb knows about its board, for `pnpm check:board timebomb` (`docs/scripts.md`): how its seats play, the situations the windows are photographed in, what the viewer presses and where, and the cases the engine's debug commands rig.
// The tool does the rest (seats, windows, frames, reload, the start, an absent player). Plain JavaScript, read by Node: no import of the game's code, since the board's files are TypeScript for the bundler.

/** The state is the view the viewer reads; `who` is the seat the game waits for (-1: nobody). The game waits for the holder of the wire cutters, who cuts */
const viewerCuts = (state, who) => who === 0 && state.view.phase.kind === "cut"
/** Lets the announcement of a round or of the viewer's turn (about three seconds, over the board) go before the window is photographed */
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The cut the engine plays for an absent holder, as a move of the holder through the API: the first face-down wire of the first player after them clockwise who still has one. It is where the rigs of the debug panel put the wire they bring (the
 * bomb, a defusing wire), and a move posted by its player says what happened in the log, which the board paces (a wire that flies, a round dealt, the end turned over), where the engine's debug `turn` gives a state and no line
 */
async function holderCuts(table) {
  const { view } = await table.state(0)
  const seats = view.players.map((player) => player.id)
  const holder = seats.indexOf(view.holder)
  for (let step = 1; step < seats.length; step++) {
    const seat = (holder + step) % seats.length
    const position = view.players[seat].wires.findIndex((place) => !place.cut)
    if (position >= 0) return table.act(table.ids.indexOf(view.holder), { type: "cut", target: seats[seat], position })
  }
  throw new Error("nobody has a wire to cut")
}

/** What still lies face down in front of a player, by kind: each player knows how many wires of each kind they hold, never where (their own view, `me.left`) */
const leftOf = async (table, id) => (await table.state(table.ids.indexOf(id))).view.me.left

/** Whether a cut in a row that holds `left` could end the game: the bomb, or the last defusing wire to find (p. 12) */
const risky = (view, left) => left.bomb > 0 || (left.defusing > 0 && view.defused + 1 >= view.inPlay.defusing)

/**
 * A cut of the holder that cannot end the game, so that the cases recorded after it still have a game to play: the first face-down wire of the first player after the holder clockwise whose row holds neither the bomb nor the last defusing wire
 * to find, as their own view counts it; the engine's own pick when every row could end it
 */
async function harmlessCut(table) {
  const { view } = await table.state(0)
  const seats = view.players.map((player) => player.id)
  const holder = seats.indexOf(view.holder)
  for (let step = 1; step < seats.length; step++) {
    const seat = (holder + step) % seats.length
    const position = view.players[seat].wires.findIndex((place) => !place.cut)
    if (position >= 0 && !risky(view, await leftOf(table, seats[seat]))) return table.act(table.ids.indexOf(view.holder), { type: "cut", target: seats[seat], position })
  }
  return holderCuts(table)
}

/**
 * What a seat does when it holds the wire cutters: it cuts a wire of the viewer when it can, so that the wire cutters come to the viewer (p. 11) and the checks reach the viewer's cut soon, else the last player it can choose; the last face-down wire of
 * their row, which is not the engine's own pick for an absent player (the first wire of the first player after it), so that the rows empty from both ends. A cut of the bot never ends the game, so that a scene is reached every time: when that row
 * holds the bomb, `bombNext` sends it to the place the engine would cut next (the first face-down place of a row, never the last of a row of two wires or more), and a row of one wire that could end the game is left for another
 */
async function player({ state, table }) {
  const { view } = state
  const { phase, players } = view
  if (phase.kind !== "cut") return null
  const viewer = table.ids[0]
  const rowOf = (id) => players.find((seat) => seat.id === id).wires
  const faceDown = (id) => rowOf(id).filter((place) => !place.cut).length
  let target = phase.targets.includes(viewer) ? viewer : phase.targets.at(-1)
  const left = await leftOf(table, target)
  if (risky(view, left)) {
    const lastDefusing = left.defusing > 0 && view.defused + 1 >= view.inPlay.defusing
    if (!lastDefusing && faceDown(target) >= 2) await table.rig("bombNext")
    else {
      for (const other of [...phase.targets].reverse()) {
        if (!risky(view, await leftOf(table, other))) {
          target = other
          break
        }
      }
    }
  }
  return { type: "cut", target, position: rowOf(target).findLastIndex((place) => !place.cut) }
}

const config = {
  bot: player,
  // the platform logs `[missing: <key>]` for every word and picture the game's Sanity does not publish yet (the seed's drafts are not published)
  ignoreConsole: [/\[missing/],

  // The situations the windows are photographed in: the viewer holds the wire cutters in the first round (every row full, the middle empty), and later in the game, a round or two in, with wires cut in the middle and defusing wires found
  scenes: {
    async turn(table) {
      await table.advance({ until: viewerCuts, label: "the viewer holds the wire cutters" })
    },
    async later(table) {
      // two defusing wires come to cuts of the others while the game goes on, so that the row of those found has some, and never the last one, which would end the game
      for (let tries = 0; tries < 2; tries++) {
        const state = await table.advance({ until: (now, who) => who !== 0 && who >= 0, label: "another player holds the wire cutters" })
        if (state.view.defused >= state.view.inPlay.defusing - 2) break
        await table.rig("defusingNext")
        await table.rig("turn")
      }
      // the end of the first round is played out (safe wires only, `roundEnd`), so that the rows hold one wire fewer
      await table.rig("roundEnd")
      await table.advance({ until: viewerCuts, max: 80, label: "the viewer holds the wire cutters, a round in" })
      await pause(3000)
    },
  },

  // What the viewer presses: a face-down wire of another player, when they hold the wire cutters. Every cut is one press; everything else the viewer does is played through the API
  presses: {
    expect: ["cut"],
    max: 8,
    plan({ state, me }) {
      const { phase, holder } = state.view
      if (phase.kind === "cut" && holder === me) return { label: "cut" }
      return null
    },
    // Where the controls lie, from what the board offers: the face-down wires of the players the viewer can cut, which lie on the table (y under 0.1; the surface of the table, which takes a press of its own, lies under 0). The viewer's own row is never a control, nor is anything of the middle. One the pointer reaches
    // is pressed, once the wires have stopped coming in (a deal sends them from the middle)
    find({ label, pressables }) {
      if (label !== "cut") return undefined
      const wires = pressables.filter((pressable) => pressable.world && pressable.world[1] >= 0 && pressable.world[1] < 0.1)
      if (!still(wires)) return undefined
      return wires.find((pressable) => pressable.reachable)
    },
  },

  // The cases of the Rig the table folder of the debug panel, each recorded as frames, on one table in this order: a defusing wire cut (it joins the row of those found), the end of a round and the deal of the next, a plain cut by the engine, and the end
  // of the game by the bomb, with everything turned face up (p. 12). `turn` and `over` are the tool's own cases, given here so that the game ends last and the way the case says
  scenarios: {
    // the holder cuts a defusing wire: it flies to the row of those found, the count goes up, and the wire cutters go to its player
    async defusing({ table, record, settle }) {
      await table.rig("defusingNext")
      await settle()
      return record(() => holderCuts(table), { seconds: 5 })
    },
    // the last cut of a round: the wire flies to the middle, then the wires still face down are dealt again, one fewer each (p. 11); a cut that cannot end the game, so that the next round is dealt
    async roundend({ table, record, settle }) {
      await table.rig("roundEnd")
      await settle()
      return record(() => harmlessCut(table), { seconds: 9 })
    },
    // one cut of the holder, of a row that holds neither the bomb nor the last defusing wire to find: the engine's own pick could end the game, and `over` comes after it
    async turn({ table, record, settle }) {
      await settle()
      return record(() => harmlessCut(table), { seconds: 5 })
    },
    // the bomb is cut: the Moriarty team wins at once, everything is turned face up, the end is announced and the end screen comes (a frame every second and a half, to reach it)
    async over({ table, record, settle }) {
      await table.rig("bombNext")
      await settle()
      return record(() => holderCuts(table), { seconds: 14, step: 1.5 })
    },
  },
}

/** Where the controls lay at the last look of `find`, as a line of text (see `still`) */
let looked = ""

/** Whether the controls have not moved since the last look, to the nearest twentieth of a unit of the table; the look is kept for the next one: a wire still coming in from the deal is pressed where it no longer is */
function still(list) {
  const look = list.map((pressable) => pressable.world.map((value) => Math.round(value * 20)).join(",")).join(";")
  const quiet = look === looked
  looked = look
  return quiet
}

export default config
