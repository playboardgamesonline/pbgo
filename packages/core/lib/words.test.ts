import { describe, expect, it } from "vitest"
import type { GameBinding } from "./binding"
import { resultLine, summaryOf, winnersLine } from "./game-over"
import { checkWords } from "./ready-curtain"
import { rematchLine } from "./rematch"
import { baseSkin } from "./skin"
import { ENGLISH_WORDS, nameList, ordinalIn, wordsOf } from "./words"

const fr = wordsOf(baseSkin({} as GameBinding, "fr"))
const de = wordsOf(baseSkin({} as GameBinding, "de"))
const player = (id: string, nickname: string) => ({ id, nickname }) as never

describe("ordinalIn", () => {
  it("writes a place as each language does", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 112].map((n) => ordinalIn(n, "en"))).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "112th"])
    expect([1, 2, 5].map((n) => ordinalIn(n, "fr"))).toEqual(["1re", "2e", "5e"])
    expect(ordinalIn(3, "es")).toBe("3.º")
    expect(ordinalIn(3, "de")).toBe("3.")
  })
})

describe("nameList", () => {
  it("joins the last name with the language's and", () => {
    expect(nameList(["Ann"])).toBe("Ann")
    expect(nameList(["Ann", "Bob", "Cy"])).toBe("Ann, Bob and Cy")
    expect(nameList(["Ann", "Bob"], fr)).toBe("Ann et Bob")
    expect(nameList(["Ann", "Bob"], de)).toBe("Ann und Bob")
  })
})

describe("the sentences of a game's screens, in the visitor's language", () => {
  it("asks if the player is there on the start screen", () => {
    expect(checkWords("confirm").button).toBe("I'm here")
    expect(checkWords("confirm", fr)).toEqual({ title: "Vous êtes là ?", subtitle: "La partie commence quand chaque joueur a confirmé.", button: "Je suis là" })
    expect(checkWords("waiting", de).button).toBe("Warten auf die anderen")
  })

  it("says how the game ended, with the place in the language", () => {
    const results = { winners: ["a"], players: [{ playerId: "a", total: 9, rank: 1, detail: [] }, { playerId: "b", total: 4, rank: 2, detail: [] }, { playerId: "c", total: 2, rank: 3, detail: [] }] }
    expect(summaryOf(results, "b").title).toBe("2nd place")
    expect(summaryOf(results, "b", fr).title).toBe("2e place")
    expect(summaryOf(results, "b", de).title).toBe("2. Platz")
    expect(summaryOf(results, "a", fr).title).toBe("Vous avez gagné")
    expect(summaryOf(results, null, fr).title).toBe("Fin de la partie")
  })

  it("names who won, the verb agreeing with the winners and the visitor", () => {
    const at = (playerId: string, nickname: string, total: number, rank: number) => ({ nickname, result: { playerId, total, rank, detail: [] } })
    const places = [{ entries: [at("a", "Ann", 9, 1), at("b", "Bob", 9, 1)] }, { entries: [at("c", "Cy", 2, 3)] }]
    const summary = { title: "", outcome: "loss" as const, place: 3, of: 3, points: 2 }
    expect(resultLine(summary, places, ["a", "b"], "c", fr)).toBe("Ann et Bob gagnent avec 9 pts")
    expect(winnersLine(places, ["a", "b"], "a", "present", undefined, fr)).toBe("Vous et Bob gagnez")
    expect(winnersLine(places, ["a", "b"], "a", "past", undefined, de)).toBe("Du und Bob habt gewonnen")
    expect(winnersLine(places, ["a", "b"], "c", "past", undefined, ENGLISH_WORDS)).toBe("Ann and Bob won")
  })

  it("says who wants a rematch and who left", () => {
    const rematch = { agreed: [player("a", "Ann")], waiting: [], left: [player("c", "Cy"), player("d", "Dee")], mine: false, enough: true }
    expect(rematchLine(rematch)).toBe("Ann wants a rematch. Cy and Dee left the table.")
    expect(rematchLine(rematch, fr)).toBe("Ann veut une revanche. Cy et Dee ont quitté la table.")
  })
})
