import { type CrewEvent, type Face, type LossReason, type TaskKey } from "@the-crew-the-quest-for-planet-nine/engine"
import { describe, expect, it } from "vitest"
import { namesOf } from "../components/board/names"
import { byColor } from "./catalog"
import { type HistoryContext, historyOf, reasonOf } from "./history"
import { type Vocabulary, WORD_FIELDS } from "./words"

// The history of the ticker: one line for each event of the log, in the words of the Board · history tab of `texts`, and who each is the doing of.

const words = {
  ...Object.fromEntries(WORD_FIELDS.map((field) => [field, field])),
  jarvis: "JARVIS",
  cardName: "{color} {number}",
  rocketName: "Rocket {number}",
  taskName: "Task {card}",
  taskHidden: "a face-down task",
  answerYes: "Yes",
  answerNo: "No",
  answerWell: "Well",
  answerIll: "Unwell",
  noDistress: "No distress signal",
  eventAttempt: "Commands attempt {number}",
  eventAttemptExtra: "Commands attempt {number}; {member} gets the 40th card",
  eventSeatPlayer: "Seats {member} after {player}",
  eventTake: "Takes {task}",
  eventTakeFor: "Takes {task} for {member}",
  eventAnswer: "Answers: {answer}",
  eventAssign: "Gives {task} to {member}",
  eventProposeDistressLeft: "Proposes the distress signal, to the left",
  eventProposeDistress: "Proposes the distress signal",
  eventAccept: "Accepts",
  eventDistressLeft: "Distress signal: a card to the left",
  eventDistress: "Distress signal sent",
  eventGive: "Gives {card} to {member}",
  eventGiveHidden: "Gives a card to {member}",
  eventPlay: "Plays {card}",
  eventPlayFor: "Plays {card} for {member}",
  eventTrick: "Wins trick {number} with {card}",
  eventTrickFor: "{member} wins trick {number} with {card}",
  eventFulfilled: "Fulfils {task}",
  eventLost: "Attempt lost at trick {number} · {reason}",
  eventWon: "Mission completed at attempt {number}",
  lostTask: "A task was won by another member",
} as Vocabulary

const NICKNAMES: Record<string, string> = { ana: "Ana", ben: "Ben", cy: "Cy" }
/** A table of `players` (two: Ana and Ben, with JARVIS as member 2), in the mission `mission` */
function contextOf(players: 2 | 3, mission = 1): HistoryContext {
  const members = players === 2 ? ["ana", "ben", null] : ["ana", "ben", "cy"]
  const view = { members: members.map((playerId) => ({ playerId })) }
  const colors = byColor((key) => ({ name: key[0]!.toUpperCase() + key.slice(1), pictogram: null }))
  return { words, names: namesOf(view, { words, colors }, (id) => NICKNAMES[id] ?? id), mission, players, playerOf: (member) => members[member] ?? null }
}
const face = (id: number, type: string): Face => ({ id, type: type as Face["type"] })
const lines = (events: CrewEvent[], context = contextOf(3)) => historyOf(events, context).map(({ actor, text }) => [actor, text])

describe("the history of the ticker", () => {
  it("heads an attempt with its commander and names a task by the card it asks for, in every attempt", () => {
    const tasks: TaskKey[] = ["pink-1", "blue-2"]
    expect(
      lines([
        { kind: "attempt", number: 1, commander: 1, extra: 2, tasks },
        { kind: "take", member: 1, task: 1 },
        { kind: "take", member: 2, task: 0 },
        { kind: "attempt", number: 2, commander: 0, extra: 0, tasks: ["green-3"] },
        { kind: "take", member: 0, task: 0 },
      ]),
    ).toEqual([
      ["ben", "Commands attempt 1; Cy gets the 40th card"],
      ["ben", "Takes Task Blue 2"],
      ["cy", "Takes Task Pink 1"],
      ["ana", "Commands attempt 2; Ana gets the 40th card"],
      ["ana", "Takes Task Green 3"],
    ])
  })

  it("names the task cards laid face down once they are given out, and a face-down task as such before", () => {
    expect(
      lines([
        { kind: "attempt", number: 1, commander: 0, extra: null, tasks: [null, null] },
        { kind: "answer", member: 1, yes: true },
        { kind: "assign", member: 2, tasks: [0, 1], cards: ["yellow-4", "pink-9"] },
        { kind: "fulfilled", member: 2, tasks: [1] },
      ]),
    ).toEqual([
      ["ana", "Commands attempt 1"],
      ["ben", "Answers: Yes"],
      ["ana", "Gives Task Yellow 4, Task Pink 9 to Cy"],
      ["cy", "Fulfils Task Pink 9"],
    ])
    expect(lines([{ kind: "attempt", number: 1, commander: 0, extra: null, tasks: [null] }, { kind: "fulfilled", member: 1, tasks: [0] }])[1]).toEqual(["ben", "Fulfils a face-down task"])
  })

  it("says an answer with the words of its button, well and unwell in mission 5", () => {
    const answer: CrewEvent = { kind: "answer", member: 1, yes: false }
    expect(lines([answer])[0]).toEqual(["ben", "Answers: No"])
    expect(lines([answer], contextOf(3, 5))[0]).toEqual(["ben", "Answers: Unwell"])
  })

  it("puts what JARVIS does in the turn of the commander who plays it, with its name, and a trick it wins after the line before", () => {
    expect(
      lines(
        [
          { kind: "attempt", number: 1, commander: 1, extra: null, tasks: [] },
          { kind: "seat", after: "player" },
          { kind: "play", member: 2, card: face(4, "yellow-3") },
          { kind: "play", member: 0, card: face(5, "yellow-1") },
          { kind: "play", member: 1, card: face(6, "yellow-2") },
          { kind: "trick", number: 1, winner: 2, card: face(4, "yellow-3") },
        ],
        contextOf(2),
      ),
    ).toEqual([
      ["ben", "Commands attempt 1"],
      ["ben", "Seats JARVIS after Ana"],
      ["ben", "Plays Yellow 3 for JARVIS"],
      ["ana", "Plays Yellow 1"],
      ["ben", "Plays Yellow 2"],
      ["ben", "JARVIS wins trick 1 with Yellow 3"],
    ])
  })

  it("gives what the table does by itself to the author of the line before, and says a decision once", () => {
    expect(
      lines([
        { kind: "proposal", about: "distress", by: 0, choice: { side: "left" } },
        { kind: "accepted", about: "distress", by: 1 },
        { kind: "accepted", about: "distress", by: 2 },
        { kind: "decided", about: "distress", choice: { side: "left" } },
        { kind: "distress", side: "left", sent: true },
        { kind: "trick", number: 4, winner: 1, card: face(9, "rocket-1") },
        { kind: "lost", reason: "task", trick: 4 },
      ]),
    ).toEqual([
      ["ana", "Proposes the distress signal, to the left"],
      ["ben", "Accepts"],
      ["cy", "Accepts"],
      ["cy", null],
      ["cy", "Distress signal: a card to the left"],
      ["ben", "Wins trick 4 with Rocket 1"],
      ["ben", "Attempt lost at trick 4 · A task was won by another member"],
    ])
  })

  it("tells no side of the distress signal at two players, where each player passes to the other", () => {
    const events: CrewEvent[] = [
      { kind: "proposal", about: "distress", by: 0, choice: { side: "left" } },
      { kind: "distress", side: "left", sent: true },
    ]
    expect(lines(events, contextOf(2)).map(([, text]) => text)).toEqual(["Proposes the distress signal", "Distress signal sent"])
  })

  it("names the card given or drawn to the two players it concerns only, and says the others that a card went", () => {
    expect(lines([{ kind: "give", from: 0, to: 1, card: face(3, "blue-5") }])[0]).toEqual(["ana", "Gives Blue 5 to Ben"])
    expect(lines([{ kind: "give", from: 0, to: 1 }])[0]).toEqual(["ana", "Gives a card to Ben"])
  })

  it("has a sentence for every kind of event, its placeholders all filled", () => {
    const every: CrewEvent[] = [
      { kind: "attempt", number: 1, commander: 0, extra: null, tasks: ["pink-1", "blue-2"] },
      { kind: "seat", after: "commander" },
      { kind: "tokens", move: "swap", from: 0, to: 1 },
      { kind: "tokens", move: "shift", from: 0, to: 1 },
      { kind: "tokens", move: "keep" },
      { kind: "take", member: 1, task: 0 },
      { kind: "answer", member: 2, yes: true },
      { kind: "turnUp", task: 1, card: "blue-2" },
      { kind: "assign", member: 1, tasks: [1], cards: ["blue-2"] },
      ...(["no-trick", "one-trick", "first-and-last", "silence"] as const).map((rule): CrewEvent => ({ kind: "named", member: 1, for: rule })),
      { kind: "proposal", about: "distress", by: 0, choice: { side: "right" } },
      { kind: "proposal", about: "handover", by: 0, choice: { task: 0, to: 2 } },
      { kind: "proposal", about: "roles", by: 0, choice: { first: 1, last: 2 } },
      { kind: "accepted", about: "roles", by: 1 },
      { kind: "refused", about: "roles", by: 2 },
      { kind: "decided", about: "roles", choice: { first: 1, last: 2 } },
      { kind: "passed", about: "distress" },
      { kind: "passed", about: "handover" },
      { kind: "handover", task: 0, from: 1, to: 2 },
      { kind: "distress", side: "right", sent: false },
      { kind: "give", from: 1, to: 2, card: face(1, "green-7") },
      { kind: "pinkNine", holder: 0, member: 1 },
      ...(["top", "middle", "bottom", null] as const).map((place): CrewEvent => ({ kind: "communicate", member: 1, card: face(2, "pink-3"), place })),
      { kind: "play", member: 1, card: face(2, "pink-3") },
      { kind: "trick", number: 1, winner: 1, card: face(2, "pink-3") },
      { kind: "turned", cards: [face(8, "yellow-8")] },
      { kind: "fulfilled", member: 1, tasks: [0] },
      { kind: "draw", from: 2, to: 1, card: face(7, "rocket-2") },
      { kind: "draw", from: 2, to: 1 },
      { kind: "lost", reason: "open", trick: 13 },
      { kind: "won", attempts: 3, distress: true },
    ]
    const told = historyOf(every, contextOf(3))
    const kinds = new Set(every.map((event) => event.kind))
    expect(kinds.size).toBe(25)
    told.forEach(({ actor, text }, i) => {
      expect(actor, every[i]!.kind).not.toBeNull()
      if (every[i]!.kind === "decided" && every[i]!.about !== "roles") return
      expect(text, every[i]!.kind).toBeTruthy()
      expect(text, every[i]!.kind).not.toMatch(/[{}]/)
    })
  })
})

describe("the reason an attempt was lost", () => {
  it("has a sentence of its own for every reason", () => {
    const reasons: LossReason[] = ["task", "order", "omega", "nine", "rockets", "balance", "commander", "named", "pink", "roles", "open"]
    const said = reasons.map((reason) => reasonOf(reason, contextOf(3).words))
    expect(new Set(said).size).toBe(reasons.length)
    expect(reasonOf("task", contextOf(3).words)).toBe("A task was won by another member")
  })
})
