import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { Token } from "./catalogue"
import { FIRST_MISSION, LAST_MISSION, MISSIONS, type Mission, allowsHandover, isLimitMission, missionOf } from "./missions"

/**
 * The 50 missions are data: they are held here to the table of the rules spec itself ("The 50 missions"), read from the page. Its first four columns and the keywords of its last one (the dead zone, the
 * disruption, the commander's decision and distribution) are read; the special rules the table states in sentences are named mission by mission below, with the sentence.
 */

const SPEC = readFileSync(new URL("../../../../../docs/games/the-crew-the-quest-for-planet-nine/rules.md", import.meta.url), "utf8")

type Row = { number: number; tasks: string; tokens: string; gold: string; special: string }

/** The rows of the table of "The 50 missions", as the spec prints them. */
function specRows(): Row[] {
  const section = SPEC.slice(SPEC.indexOf("### The 50 missions"), SPEC.indexOf("## End and scoring"))
  return section.split("\n").flatMap((line) => {
    const cells = /^\| (\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/.exec(line)
    return cells ? [{ number: Number(cells[1]), tasks: cells[2]!.trim(), tokens: cells[3]!.trim(), gold: cells[4]!.trim(), special: cells[5]!.trim() }] : []
  })
}

/** The tokens of a row: `1, 2` are number tokens, `Arrows 1–3` the first arrows, `Ω` the Ω token. */
function tokensOf(cell: string): Token[] {
  if (cell === "–") return []
  const arrows = /^Arrows 1–(\d)$/.exec(cell)
  if (arrows) return Array.from({ length: Number(arrows[1]) }, (_, at) => `arrow-${at + 1}` as Token)
  return cell.split(", ").map((part) => (part === "Ω" ? "omega" : (`number-${part}` as Token)))
}

describe("the 50 missions", () => {
  const rows = specRows()

  it("are the 50 rows of the spec, numbered 1 to 50, in order", () => {
    expect(rows.map((row) => row.number)).toEqual(Array.from({ length: 50 }, (_, at) => at + 1))
    expect(MISSIONS.map((m) => m.number)).toEqual(rows.map((row) => row.number))
    expect([FIRST_MISSION, LAST_MISSION]).toEqual([1, 50])
  })

  it.each(specRows())("mission $number: its task cards, its tokens, its golden border, its dead zone, its disruption and how its tasks are given out", (row) => {
    const m = missionOf(row.number)
    expect(m.tasks).toBe(row.tasks === "–" ? 0 : Number.parseInt(row.tasks, 10))
    expect(m.tokens).toEqual(tokensOf(row.tokens))
    expect(m.gold).toBe(row.gold === "gold")
    expect(m.deadZone).toBe(row.special.includes("Dead zone"))
    expect(m.radioFrom).toBe(Number(/Disruption (\d)/.exec(row.special)?.[1] ?? 1))
    const deal = row.tasks.includes("face down") ? "decision" : row.special.includes("Commander's distribution") ? "distribution" : "take"
    expect(m.deal).toBe(deal)
    if (deal === "decision") expect(row.special).toContain("Commander's decision")
  })

  it("lay no more tokens than task cards, one token a card (p. 15)", () => {
    for (const m of MISSIONS) expect(m.tokens.length, String(m.number)).toBeLessThanOrEqual(m.tasks)
  })

  /** The missions that have each special rule, with the sentence of the spec's table. */
  const SPECIALS: [string, (m: Mission) => unknown, number[], string][] = [
    ["the commander names a member after a round of answers, who takes no trick", (m) => m.named === "no-trick", [5], "who takes no trick at all"],
    ["…who takes exactly one trick, not with a rocket", (m) => m.named === "one-trick", [33], "takes exactly one trick, and not with a rocket"],
    ["…who takes the first and the last trick and no other", (m) => m.named === "first-and-last", [41], "takes the first trick and the last trick and no other"],
    ["a trick is won by a 1 of a color", (m) => m.goal === "one-one", [9], "At least one trick is won by a 1 of a color"],
    ["two tricks are won by 1s", (m) => m.goal === "two-ones", [26], "Two tricks are won by 1s of a color"],
    ["each rocket wins a trick", (m) => m.goal === "rockets", [13], "Each of the four rockets wins a trick of its own"],
    ["each rocket wins a trick, in the order 1 to 4", (m) => m.goal === "rockets-in-order", [44], "in the order 1, 2, 3, 4"],
    ["the commander names a member with no radio", (m) => m.silence, [11], "has no radio for the whole attempt"],
    ["every member draws a card from their right after the first trick", (m) => m.draws, [12], "draws one card at random"],
    ["no 9 wins a trick", (m) => m.noNine, [16, 17], "A card of value 9 may never be the card that wins a trick"],
    ["two tokens may swap their cards", (m) => m.tokenMove === "swap", [23], "Two of the task tokens may exchange their cards"],
    ["a token may be shifted onto a task card that has none", (m) => m.tokenMove === "shift", [40], "one token may be shifted onto a task card that has no token"],
    ["no member is ever two tricks ahead of another", (m) => m.balance, [29, 34], "no crew member may ever be two tricks ahead of another"],
    ["the commander wins the first and the last trick", (m) => m.commanderFirstLast, [34], "the commander wins the first and the last trick"],
    ["the pink cards go to the left of the holder of the pink 9", (m) => m.pinkNine, [46], "to the left of whoever holds the pink 9"],
    ["the Ω task is won in the last trick", (m) => m.omegaLast, [48], "The Ω task is won in the last trick"],
    ["one member wins the first four tricks, another the last", (m) => m.roles, [50], "wins only the first four tricks and another only the last"],
  ]

  it.each(SPECIALS)("%s: the missions of the spec's sentence, and no other", (_, has, numbers, sentence) => {
    expect(MISSIONS.filter((m) => has(m)).map((m) => m.number)).toEqual(numbers)
    for (const number of numbers) expect(rows[number - 1]!.special.toLowerCase(), String(number)).toContain(sentence.toLowerCase())
  })

  it("leave no special rule of the spec's table unread: a mission with a sentence has a rule in the data", () => {
    const read = (m: Mission) =>
      m.deadZone || m.radioFrom > 1 || m.deal !== "take" || m.named || m.goal || m.silence || m.draws || m.noNine || m.tokenMove || m.balance || m.commanderFirstLast || m.pinkNine || m.omegaLast || m.roles
    for (const row of rows) expect(Boolean(read(missionOf(row.number))), String(row.number)).toBe(row.special !== "–")
  })

  it("are completed by their limits alone when they have no task and no goal (open point \"when an attempt ends\")", () => {
    expect(MISSIONS.filter(isLimitMission).map((m) => m.number)).toEqual([5, 16, 29, 33, 34, 41, 46, 50])
  })

  it("let one task be handed over at five players only, in a gold mission with task cards (pp. 18–19)", () => {
    expect(MISSIONS.filter((m) => allowsHandover(m, 5)).map((m) => m.number)).toEqual(MISSIONS.filter((m) => m.gold).map((m) => m.number))
    for (const players of [2, 3, 4]) expect(MISSIONS.some((m) => allowsHandover(m, players))).toBe(false)
  })

  it("have no mission outside 1 to 50: asking for one is a bug", () => {
    expect(() => missionOf(0)).toThrow(RangeError)
    expect(() => missionOf(51)).toThrow(RangeError)
  })
})
