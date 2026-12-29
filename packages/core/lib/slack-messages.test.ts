import { describe, expect, it } from "vitest"
import { gameMessage, signupMessage, slackText } from "./slack-messages"

const signup = { name: "Marly", email: "marly@example.com", method: "Google", page: "/game/skyjo", language: "Français", country: "France", playersUrl: "https://site.test/gamemaster/players" }
const game = { game: "Skyjo", players: 3, members: 2, ranked: false, visibility: "public" as const, rematch: false, watchUrl: "https://site.test/gamemaster/skyjo/watch/ABC123" }

describe("signupMessage", () => {
  it("says who joined, from which page and what they gave", () => {
    expect(signupMessage(signup).text).toBe(
      ":wave: *New member: Marly*\nE-mail: marly@example.com\nSigned up with: Google\nFrom the page: /game/skyjo\nLanguage: Français\nCountry: France\n<https://site.test/gamemaster/players|See the players>",
    )
  })

  it("leaves out what is not known, and says that a Steam account has no address", () => {
    const { text } = signupMessage({ ...signup, name: null, email: null, method: "Steam", page: null, language: null, country: null })
    expect(text).toBe(":wave: *New member*\nE-mail: none (Steam)\nSigned up with: Steam\nFrom the page: the login itself\n<https://site.test/gamemaster/players|See the players>")
  })

  it("never lets a name be a mention, a link or a second line", () => {
    expect(slackText("<!channel>\n& <https://evil.test|here>")).toBe("&lt;!channel&gt; &amp; &lt;https://evil.test|here&gt;")
    expect(signupMessage({ ...signup, name: "<!channel>" }).text).not.toContain("<!channel>")
  })
})

describe("gameMessage", () => {
  it("says the game, the players and where to watch", () => {
    expect(gameMessage(game).text).toBe(":game_die: *Skyjo*: game started\n3 players (2 members, 1 guest)\nNormal, public table\n<https://site.test/gamemaster/skyjo/watch/ABC123|Watch the game>")
  })

  it("tells a rematch, a ranked game and a table of one", () => {
    const { text } = gameMessage({ ...game, players: 1, members: 0, ranked: true, visibility: "private", rematch: true })
    expect(text).toContain("rematch\n1 player (1 guest)\nRanked, private table")
  })
})
