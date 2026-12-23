import { readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { GameOverEntry } from "../../lib/game-over"
import type { PublicPlayer } from "../../lib/game-types"
import { rematchOf } from "../../lib/rematch"
import { gameOverTheme, seatTheme } from "../../lib/ui-theme"
import { GameOverCard, type GameOverCardProps, type PodiumPlace } from "./game-over-card"
import type { HistoryTurn } from "./ticker"

const player =(id: string, nickname: string, left = false): PublicPlayer => ({ id, nickname, ...(left ? { left: true } : {}) })
const ann = player("a", "Ann")
const bob = player("b", "Bob")
const cy = player("c", "Cy")

const entry = (playerId: string, nickname: string, total: number, rank: number, detail: GameOverEntry["result"]["detail"] = []): GameOverEntry => ({
  result: { playerId, total, rank, detail },
  nickname,
  color: "#d94f4f",
})
const place = (rank: number, entries: GameOverEntry[], label?: string): PodiumPlace => ({ rank, entries, ...(label ? { label } : {}) })

const A = entry("a", "Ann", 9, 1, [
  { key: "cards", label: "Cards", points: 7 },
  { key: "bonus", label: "Bonus", points: 2 },
])
const C = entry("c", "Cy", 6, 2)
const B = entry("b", "Bob", 4, 3)
const THREE = [place(1, [A]), place(2, [C]), place(3, [B])]

/** A turn of the history as the board gives it to its ticker: its author and the lines of what they did. */
const turn = (key: number, playerId: string, ...moves: string[]): HistoryTurn => ({ key, playerId, entries: moves.map((node, index) => ({ key: `${key}:${index}`, node })) })
/** Played in this order, and listed the way the board lists it, the newest turn first: Ann a Spy, Bob a Guard then a Noble, Cy a draw, Ann an Assassin. */
const HISTORY = [turn(7, "a", "plays an Assassin"), turn(5, "c", "draws a card"), turn(2, "b", "plays a Guard", "plays a Noble"), turn(0, "a", "plays a Spy")]

/** The markup of the card on the server: what is on it once it is drawn, with no motion in the way. */
function markup(props: Partial<GameOverCardProps> = {}) {
  const all: GameOverCardProps = {
    theme: gameOverTheme(),
    seat: seatTheme(),
    crown: (size) => createElement("i", { className: size }),
    summary: { title: "You won", outcome: "win", place: 1, of: 3, points: 9 },
    places: THREE,
    winners: ["a"],
    meId: "a",
    rematch: rematchOf([ann, bob, cy], [], "a", 2),
    motion: "reduced",
    onRematch: () => {},
    onContinue: () => {},
    ...props,
  }
  return renderToStaticMarkup(createElement(GameOverCard, all))
}

/** A button by its word: written on it, or its name when it shows an icon alone. */
const button = (html: string, word: string) => new RegExp(`<button\\b[^>]*aria-label="${word}"[^>]*>.*?</button>|<button\\b[^>]*>(?:(?!</button>).)*${word}(?:(?!</button>).)*</button>`, "s").exec(html)?.[0]

/** Whether a button is switched off: its attribute, not the `disabled:` classes that a button may carry. */
const isOff = (tag: string | undefined) => / disabled=""/.test(tag ?? "")

/** The head of the card: the first place, with its crown and its pictures. */
const champion = (html: string) => /aria-label="First place"(.*?)<h2/s.exec(html)?.[1] ?? ""
/** The rows of the places after the first, in the order they are in the page. */
const standings = (html: string) => (/<ol aria-label="Other places"[^>]*>(.*?)<\/ol>/s.exec(html)?.[1] ?? "").split("<li ").slice(1)
const crowns = (html: string) => (html.match(/aria-label="Winner"/g) ?? []).length
/** The rows of the table of the scores, in the order they are in the page: each `<li>` of its list. */
const rows = (html: string) => (/aria-label="Final ranking"[^>]*><ol[^>]*>(.*?)<\/ol>/s.exec(html)?.[1] ?? "").split("<li ").slice(1)
/** The tabs of the card, as their opening tags. */
const tabs = (html: string) => [...html.matchAll(/<button\b[^>]*role="tab"[^>]*>/g)].map((match) => match[0])
/** The pictures on a step: the initial of each, as the seat label draws it. */
const faces = (step: string | undefined) => (step?.match(/<span aria-hidden="true" class="ph-mask[^"]*">/g) ?? []).length

const HERE = fileURLToPath(new URL(".", import.meta.url))

describe("the end screen", () => {
  it("wears the game's colours: the surface and ink of the theme, and its accent for the winner", () => {
    const html = markup({ theme: gameOverTheme({ surface: "#f4ecd8", border: "#14110d", ink: "#14110d", accent: "#c8321e" }) })
    expect(html).toContain("background:#f4ecd8")
    // The edge is a touch of white, not the theme's line
    expect(html).toContain("border-color:rgb(255 255 255 / 0.1)")
    expect(html).toContain("color:#14110d")
    expect(html).toContain("--go-accent:#c8321e")
    expect(html).toContain("color:var(--go-accent)")
  })

  it("is set in the platform's type and corners, whatever the game", () => {
    const html = markup({ seat: seatTheme({ font: "var(--font-accent)" }) })
    expect(html).toMatch(/<section[^>]*class="[^"]*\bbrand-type\b/)
    expect(html).not.toContain("--font-accent")
  })

  it("follows the tokens of the game's skin by default", () => {
    const html = markup()
    expect(html).toContain("background:color-mix(in oklab, var(--surface) 62%, black)")
    expect(html).toContain("--go-accent:var(--accent-game)")
  })

  it("holds nothing of the platform's look: no class of its own, no component of it", () => {
    const html = markup()
    expect(html).not.toMatch(/(?<![\w-])platform(?![\w-])/)
    expect(html).not.toContain("glass")
    for (const file of ["game-over-card.tsx", "game-over-panels.tsx", "game-over-parts.tsx", "game-over.tsx"]) {
      const code = readFileSync(join(HERE, file), "utf8")
      // but the emblem of a rank, the one picture of the platform that the card is handed: it is the same on every screen
      expect(code, `${file} draws a component of the platform`).not.toMatch(/@pbgo\/ui\/platform\/(?!rank-emblem")/)
      expect(code, `${file} wears the platform class`).not.toMatch(/(?<![\w-])platform(?![\w-])\s+[a-z]/)
    }
  })

  it("says how it ended for the visitor, in the accent for a win and in the ink of the card for a loss", () => {
    const html = markup()
    expect(html).toContain(">You won</h2>")
    expect(html).toMatch(/<h2[^>]*style="color:var\(--go-accent\)"/)
    const lost = markup({ summary: { title: "You lost", outcome: "loss", place: 2, of: 2, points: 1 } })
    expect(lost).toContain(">You lost</h2>")
    expect(lost).not.toMatch(/<h2[^>]*style=/)
  })

  it("sits the share, Rematch and Continue on the foot of the card, in that order: Rematch wide, Continue a round button with an arrow", () => {
    const html = markup()
    const share = html.indexOf('aria-label="Share the result"')
    const rematch = html.indexOf(">Rematch")
    const goOn = html.indexOf('aria-label="Continue"')
    expect(share).toBeLessThan(rematch)
    expect(rematch).toBeLessThan(goOn)
    expect(button(html, "Rematch")).toContain("min-w-56")
    expect(button(html, "Continue")).toContain("rounded-full")
    expect(html).toContain("translate-y-1/2")
  })

  it("invites a guest to sign up, and never a member", () => {
    expect(markup({ signUpHref: "/signup?next=%2Fgame%2Fskyjo" })).toContain('href="/signup?next=%2Fgame%2Fskyjo"')
    expect(markup({ signUpHref: "/signup" })).toContain("Sign up to track your progress")
    expect(markup()).not.toContain("Sign up")
  })

  it("has a Continue button and a Rematch button, and never a way back home worded as one", () => {
    const html = markup()
    expect(button(html, "Continue")).toBeTruthy()
    expect(button(html, "Rematch")).toBeTruthy()
    expect(html).not.toMatch(/back to home/i)
  })

  it("writes no score for a game that counts no points", () => {
    const html = markup({ summary: { title: "You won", outcome: "win", place: 1, of: 3, points: null } })
    expect(html).not.toContain(" pts<")
    expect(html).not.toContain(">Score<")
  })

  it("shares the result from the corner, once its picture is drawn", () => {
    const share = (html: string) => /<button\b[^>]*aria-label="Share the result"[^>]*>/.exec(html)?.[0]
    expect(isOff(share(markup()))).toBe(true)
    expect(isOff(share(markup({ onShare: () => {} })))).toBe(false)
  })
})

describe("the head and the places", () => {
  it("crowns the winner at the head of the card, and lists the other places in rows, in their order", () => {
    const html = markup()
    expect(crowns(champion(html))).toBe(1)
    expect(crowns(html)).toBe(1)
    const rows = standings(html)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatch(/>2<\/span>.*Cy.*6 pts/s)
    expect(rows[1]).toMatch(/>3<\/span>.*Bob.*4 pts/s)
    expect(rows.join("")).not.toContain("Ann")
  })

  it("keeps silver and bronze for the second and the third places, whatever the accent of the game", () => {
    const rows = standings(markup({ theme: gameOverTheme({ accent: "#ff0000" }) }))
    expect(rows[0]).toContain("#c3ccd6")
    expect(rows[1]).toContain("#cd8b5a")
  })

  it("names the game over the title, in the game's own fonts, and never says Game over", () => {
    const html = markup({ game: "Love Letter" })
    expect(html).toContain("Love Letter")
    expect(html).not.toContain("Geist")
    expect(html).not.toContain("Game over")
    expect(html).not.toContain("drop-shadow(")
  })

  it("draws the cover of the game in the place of its name", () => {
    const html = markup({ game: "Love Letter", cover: "/api/catalog/love-letter/cover" })
    expect(html).toMatch(/<img[^>]*src="\/api\/catalog\/love-letter\/cover"[^>]*alt="Love Letter"/)
    expect(html).not.toContain(">Love Letter<")
  })

  it("lies on the picture of the table, clear at the top and fading into its own colour, and on the skin's pattern when there is none", () => {
    const html = markup({ table: "data:image/jpeg;base64,AAAA", pattern: "/p.png" })
    expect(html).toMatch(/mask-image:linear-gradient\(to_bottom[^"]*"[^>]*style="background-image:url\(data:image\/jpeg;base64,AAAA\)/)
    expect(html).not.toContain("url(/p.png)")
    expect(markup({ pattern: "/p.png" })).toContain("url(/p.png)")
    expect(markup()).not.toContain("url(")
  })

  it("writes the rank points of a ranked game beside every player", () => {
    const html = markup({ pointsOf: { a: 18, c: 6, b: -11 } })
    expect(champion(html)).toContain(">+18<")
    expect(standings(html)[0]).toContain(">+6<")
    expect(standings(html)[1]).toContain(">−11<")
    expect(markup()).not.toContain("rank points\"")
  })

  it("puts the winner over the title, and the places under it", () => {
    const html = markup()
    expect(html.indexOf('aria-label="First place"')).toBeLessThan(html.indexOf("</h2>"))
    expect(html.indexOf("</h2>")).toBeLessThan(html.indexOf('aria-label="Other places"'))
  })

  it("has no rows when there is only the first place", () => {
    expect(markup({ places: [place(1, [A])] })).not.toContain('aria-label="Other places"')
  })

  it("puts a visitor who did not win at the head, and the winners first in the rows with their crown", () => {
    const D = entry("d", "Dee", 2, 4)
    const html = markup({ places: [...THREE, place(4, [D])], meId: "d", summary: { title: "4th place", outcome: "loss", place: 4, of: 4, points: 2 } })
    const head = /aria-label="Your place"(.*?)<h2/s.exec(html)?.[1] ?? ""
    expect(head).not.toBe("")
    expect(head).not.toContain('aria-label="Winner"')
    expect(html).not.toContain('aria-label="First place"')
    const rows = standings(html)
    expect(rows).toHaveLength(3)
    expect(rows[0]).toContain("Ann")
    expect(rows[0]).toContain('aria-label="Winner"')
    expect(rows[1]).not.toContain('aria-label="Winner"')
    expect(rows.join()).not.toContain("Dee")
  })

  it("draws the pictures of the players round, even for a game whose seats are square", () => {
    const html = markup({ seat: seatTheme({ shape: "square" }) })
    expect(champion(html)).toContain("rounded-full")
  })

  it("draws the crown the game gives it", () => {
    expect(markup({ crown: (size) => createElement("b", { className: size, "data-crown": "game" }) })).toContain('data-crown="game"')
  })
})

describe("a tie and a team", () => {
  it("puts the players who share the first place side by side at the head, and the place after them keeps its rank", () => {
    const tied = entry("c", "Cy", 9, 1)
    const html = markup({ places: [place(1, [A, tied]), place(3, [B])], winners: ["a", "c"] })
    expect(faces(champion(html))).toBe(2)
    expect(standings(html)[0]).toContain(">3</span>")
  })

  it("names the players of a team at the head, and the other teams by their label in the rows", () => {
    const html = markup({ places: [place(1, [A, C], "Red team"), place(2, [B], "Blue team")], winners: ["a", "c"] })
    expect(champion(html)).toContain("Ann (you) and Cy")
    expect(standings(html)[0]).toContain("Blue team")
  })
})

describe("a table that plays together", () => {
  const all = place(1, [entry("a", "Ann", 11, 1), entry("b", "Bob", 11, 1), entry("c", "Cy", 11, 1)])

  it("has no rows: everybody stands at the head, crowned when the table won", () => {
    const html = markup({ places: [all], winners: ["a", "b", "c"], together: "won", summary: { title: "Victory", outcome: "win", place: null, of: 3, points: 11 } })
    expect(html).not.toContain('aria-label="Other places"')
    expect(crowns(html)).toBe(1)
    expect(faces(champion(html))).toBe(3)
  })

  it("is not crowned when the table lost, and says defeat in the ink of the card", () => {
    const html = markup({ places: [all], winners: [], together: "lost", summary: { title: "Defeat", outcome: "loss", place: null, of: 3, points: 11 } })
    expect(crowns(html)).toBe(0)
    expect(html).toMatch(/<h2 class="[^"]*">Defeat<\/h2>/)
  })
})

describe("the line under the title", () => {
  it("names who won, with the score of a game that counts points", () => {
    expect(markup({ meId: "b", summary: { title: "3rd place", outcome: "loss", place: 3, of: 3, points: 4 } })).toContain("Ann wins with 9 pts")
    expect(markup({ meId: "b", summary: { title: "3rd place", outcome: "loss", place: 3, of: 3, points: null } })).toContain(">Ann wins<")
  })

  it("names the team that won by the name the game gives it", () => {
    expect(markup({ places: [place(1, [A, C], "Red team"), place(2, [B], "Blue team")], winners: ["a", "c"], meId: "b", summary: { title: "You lost", outcome: "loss", place: 2, of: 3, points: null } })).toContain(">Red team wins<")
  })

  it("says where the visitor who won alone came", () => {
    expect(markup()).toContain("First of 3 with 9 pts")
  })
})

describe("the views", () => {
  it("have no switch for a game that counts no points and gives no history: the result is all there is", () => {
    const html = markup({ summary: { title: "You won", outcome: "win", place: 1, of: 3, points: null } })
    expect(tabs(html)).toHaveLength(0)
    expect(html).toContain('aria-label="Other places"')
  })

  it("are the result, the scores of a game that counts points and the history of a game that gives it, the result open", () => {
    const html = markup({ history: HISTORY })
    const list = tabs(html)
    expect(list).toHaveLength(3)
    expect(list[0]).toContain('aria-selected="true"')
    expect(html).toMatch(/Result.*Scores.*History/s)
    expect(html).not.toContain("Stats")
    expect(tabs(markup())).toHaveLength(2)
    expect(tabs(markup({ history: HISTORY, summary: { title: "You won", outcome: "win", place: 1, of: 3, points: null } }))).toHaveLength(2)
  })

  it("open the view they are told to over the result, whose whole page, head included, keeps its room unseen so that the card keeps its size", () => {
    const hidden = /<div aria-hidden="true" inert="" class="[^"]*\binvisible\b[^"]*"[^>]*><header.*?<h2[^>]*>You won<\/h2>.*aria-label="Other places"/s
    const scores = markup({ defaultView: "scores" })
    expect(scores).toContain('aria-label="Final ranking"')
    expect(scores).toMatch(hidden)
    const history = markup({ history: HISTORY, defaultView: "history" })
    expect(history).toContain('aria-label="History of the game"')
    expect(history).toMatch(hidden)
    expect(markup()).not.toMatch(hidden)
  })

  it("each have their own head, which says who won in its own words", () => {
    const head = (html: string, label: string) => new RegExp(`aria-label="${label}"(.*?)</header>`, "s").exec(html)?.[1] ?? ""
    // The scores: the winning score, big, and by how much it won
    const scores = head(markup({ defaultView: "scores" }), "Winning score")
    expect(scores).toMatch(/<h2[^>]*>9 pts<\/h2>/)
    expect(scores).toContain("You win by 3 pts")
    expect(scores).toContain('aria-label="Winner"')
    expect(head(markup({ defaultView: "scores", meId: "b", summary: { title: "3rd place", outcome: "loss", place: 3, of: 3, points: 4 } }), "Winning score")).toContain("Ann wins by 3 pts")
    // The history: how long the game was, and who won it
    const history = head(markup({ history: HISTORY, defaultView: "history", meId: "b", summary: { title: "3rd place", outcome: "loss", place: 3, of: 3, points: 4 } }), "How the game went")
    expect(history).toMatch(/<h2[^>]*>4 turns<\/h2>/)
    expect(history).toContain("Ann won")
  })

  it("keep the rewards on the result, the visitor's own page", () => {
    const rank: GameOverCardProps["rank"] = { ranked: false, recorded: true, points: null, xp: 31 }
    expect(markup({ rank })).toMatch(/aria-label="Rewards"/)
    expect(markup({ rank, defaultView: "scores" })).toMatch(/<div aria-hidden="true" inert=""[^>]*>(?:(?!role="tabpanel").)*aria-label="Rewards"/s)
  })

  it("fall back to the result when the view asked for is not there", () => {
    expect(markup({ defaultView: "history" })).not.toContain(' invisible"')
    expect(markup({ history: [], defaultView: "history" })).not.toContain(' invisible"')
  })

  it("point the open view at its panel, and the panel back at the view", () => {
    const html = markup({ history: HISTORY })
    const open = tabs(html).find((tag) => tag.includes('aria-selected="true"'))!
    const panel = /aria-controls="([^"]+)"/.exec(open)![1]!
    const id = /\bid="([^"]+)"/.exec(open)![1]!
    expect(html).toContain(`role="tabpanel" id="${panel}" aria-labelledby="${id}"`)
  })
})

describe("the scores", () => {
  const scores = (props: Partial<GameOverCardProps> = {}) => markup({ defaultView: "scores", ...props })

  it("have a box for every player from the first place to the last, with their place, their name and their total", () => {
    const list = rows(scores())
    expect(list).toHaveLength(3)
    expect(list[0]).toMatch(/aria-label="Winner".*Ann.*>9<\/span>/s)
    expect(list[1]).toMatch(/>2<\/span>.*Cy.*>6<\/span>/s)
    expect(list[2]).toMatch(/>3<\/span>.*Bob.*>4<\/span>/s)
  })

  it("write the lines of a score under the player", () => {
    const list = rows(scores())
    expect(list[0]).toMatch(/Cards.*\+7.*Bonus.*\+2/s)
    expect(list[1]).not.toContain("Cards")
  })

  it("light the box of the visitor and mark it, and no other", () => {
    const list = rows(scores({ meId: "c" }))
    expect(list[1]).toContain("bg-current/[0.13]")
    expect(list[1]).toContain(">You</span>")
    expect(list[0]! + list[2]!).not.toContain(">You</span>")
  })

  it("show the lines the way the game draws them, when it gives its own rendering", () => {
    const html = scores({ renderDetail: (result) => createElement("em", { "data-own": result.playerId }, "own") })
    expect(html).toContain('data-own="a"')
    expect(html).not.toContain("Cards")
  })

  it("name the team a player is on, after their name", () => {
    const list = rows(scores({ places: [place(1, [A, C], "Red team"), place(2, [B], "Blue team")], winners: ["a", "c"] }))
    expect(list[0]).toContain("Red team")
    expect(list[2]).toContain("Blue team")
  })
})

describe("the history", () => {
  const history = (props: Partial<GameOverCardProps> = {}) => markup({ history: HISTORY, defaultView: "history", ...props })
  const region = (html: string) => /aria-label="History of the game".*?<\/ol><\/div>/s.exec(html)?.[0] ?? ""

  it("tells the game from its first turn to its last, whereas the board lists the newest turn first", () => {
    const html = region(history())
    expect(html.indexOf("plays a Spy")).toBeLessThan(html.indexOf("plays a Guard"))
    expect(html.indexOf("plays a Guard")).toBeLessThan(html.indexOf("draws a card"))
    expect(html.indexOf("draws a card")).toBeLessThan(html.indexOf("plays an Assassin"))
  })

  it("names who took each turn, and marks the turns of the visitor", () => {
    const html = region(history())
    expect(html).toMatch(/Ann.*\(you\).*plays a Spy/s)
    expect(html).toMatch(/Bob.*plays a Guard/s)
    expect((html.match(/\(you\)/g) ?? []).length).toBe(2)
  })

  it("hangs the moves of a turn of several on a thread under the name", () => {
    const html = region(history())
    expect(html).toMatch(/Bob<\/span><\/p><\/div><ul class="[^"]*border-l[^"]*"><li[^>]*>plays a Guard<\/li><li[^>]*>plays a Noble<\/li><\/ul>/)
  })

  it("has the picture of the player and no name before a line for a game whose lines say who did what themselves", () => {
    const html = region(history({ sentences: true }))
    expect(html).not.toContain(">Bob</span>")
    expect(html).toContain("plays a Guard")
  })

  it("draws what the game rendered, a node as well as a text", () => {
    const html = region(markup({ history: [{ key: 1, playerId: "a", entries: [{ key: "1:0", node: createElement("strong", null, "a Queen") }] }], defaultView: "history" }))
    expect(html).toContain("<strong>a Queen</strong>")
  })
})

describe("the experience", () => {
  it("shows what the game gave, in any mode: with the rank points of a ranked game and alone for a normal one", () => {
    const normal = markup({ rank: { recorded: true, ranked: false, points: null, xp: 24 } })
    expect(normal).toContain("+24 XP")
    expect(normal).not.toContain("Experience")
    expect(normal).not.toContain(">Ranked<")
    const ranked = markup({ rank: { recorded: true, ranked: true, points: 18, xp: 31 } })
    expect(ranked).toContain("+31 XP")
    expect(ranked).toContain("+18")
  })

  it("says nothing of it for a guest, while the game is not written down, where it is not known, or when the game gave none", () => {
    for (const rank of [undefined, null, { recorded: false, ranked: false, points: null, xp: 24 }, { recorded: true, ranked: false, points: null }, { recorded: true, ranked: false, points: null, xp: null }, { recorded: true, ranked: false, points: null, xp: 0 }]) {
      expect(markup({ rank })).not.toContain(" XP")
    }
  })
})

describe("the rank points", () => {
  it("shows what a ranked game gave, in the accent, once it is known", () => {
    const html = markup({ rank: { recorded: true, ranked: true, points: 18 } })
    expect(html).toMatch(/style="color:var\(--go-accent\)"><span class="tabular-nums">\+18<\/span><\/span><span[^>]*>Rank points</)
  })

  it("shows what it took, with a real minus and less of the ink", () => {
    const html = markup({ rank: { recorded: true, ranked: true, points: -11 } })
    expect(html).toMatch(/class="[^"]*opacity-80[^"]*"><span class="tabular-nums">−11<\/span><\/span><span[^>]*>Rank points</)
  })

  it("says nothing of the rank for a game that did not count, for a guest, or while it is not known", () => {
    for (const rank of [undefined, null, { recorded: false, ranked: false, points: null }, { recorded: true, ranked: false, points: null }]) {
      const html = markup({ rank })
      expect(html).not.toContain(">Ranked")
      expect(html).not.toContain("Rank points")
    }
  })

  it("says it was ranked even when the game gave no points to this player", () => {
    const html = markup({ rank: { recorded: true, ranked: true, points: null } })
    expect(html).toContain(">Ranked game<")
    expect(html).not.toContain("Rank points")
  })
})

describe("the rank", () => {
  it("draws the emblem of the rank the member has now beside the points, and names the rank", () => {
    const html = markup({ rank: { recorded: true, ranked: true, points: 18, rank: { tier: "Gold", division: 2 } }, emblem: (rank) => createElement("i", { "data-emblem": rank.tier }) })
    expect(html).toContain('data-emblem="Gold"')
    expect(html).toContain(">Gold II<")
    expect(html).not.toContain("Rank points")
  })
})

describe("closing the card", () => {
  it("has a close button when it can be closed, and none otherwise", () => {
    expect(markup({ onClose: () => {} })).toContain('aria-label="Close the result"')
    expect(markup()).not.toContain('aria-label="Close the result"')
  })
})

describe("the rematch", () => {
  it("is open to the visitor while nobody asked", () => {
    const html = markup()
    expect(isOff(button(html, "Rematch"))).toBe(false)
    expect(html).not.toContain('role="status"')
  })

  it("says who asked and how many of the players there agreed", () => {
    const html = markup({ rematch: rematchOf([ann, bob, cy], ["b"], "a", 2) })
    expect(html).toContain("Bob wants a rematch.")
    expect(html).toContain(">1/3<")
    expect(isOff(button(html, "Rematch"))).toBe(false)
  })

  it("is off once the visitor agreed, and says whom the table waits for", () => {
    const html = markup({ rematch: rematchOf([ann, bob, cy], ["a"], "a", 2) })
    expect(isOff(button(html, "Rematch"))).toBe(true)
    expect(html).toContain("Waiting for Bob and Cy.")
  })

  it("is off while the vote is being sent", () => {
    expect(isOff(button(markup({ voting: true }), "Rematch"))).toBe(true)
  })

  it("is off when too few players are left for another game, and says who left", () => {
    const html = markup({ rematch: rematchOf([ann, player("b", "Bob", true)], [], "a", 2) })
    expect(isOff(button(html, "Rematch"))).toBe(true)
    expect(html).toContain("Not enough players are left for another game. Bob left the table.")
    expect(html).not.toMatch(/>\d\/\d</)
  })

  it("does not count a player who left among those who answer", () => {
    const html = markup({ rematch: rematchOf([ann, player("b", "Bob", true), cy], ["c"], "a", 2) })
    expect(html).toContain(">1/2<")
  })

  it("has both buttons off where there is nothing to act on, as in a preview", () => {
    const html = markup({ onRematch: undefined, onContinue: undefined })
    expect(isOff(button(html, "Rematch"))).toBe(true)
    expect(isOff(button(html, "Continue"))).toBe(true)
  })
})
