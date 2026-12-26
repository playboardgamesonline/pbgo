import type { Ending, Party, Power, RoleKey, SecretHitlerEvent } from "@secret-hitler/engine"
import { fill, type Vocabulary } from "./words"

/** The name of a role, a party and a power in the board's words */
export const roleName = (words: Vocabulary, role: RoleKey) => ({ liberal: words.roleLiberal, fascist: words.roleFascist, hitler: words.roleHitler })[role]
export const partyName = (words: Vocabulary, party: Party) => (party === "liberal" ? words.partyLiberal : words.partyFascist)
export const teamName = (words: Vocabulary, party: Party) => (party === "liberal" ? words.teamLiberal : words.teamFascist)
export const powerName = (words: Vocabulary, power: Power) =>
  ({ investigate: words.powerInvestigate, specialElection: words.powerSpecialElection, peek: words.powerPeek, execution: words.powerExecution })[power]
export const winText = (words: Vocabulary, party: Party) => (party === "liberal" ? words.winLiberal : words.winFascist)
export const endingText = (words: Vocabulary, how: Ending) =>
  ({ liberalPolicies: words.endLiberalPolicies, hitlerExecuted: words.endHitlerExecuted, fascistPolicies: words.endFascistPolicies, hitlerElected: words.endHitlerElected })[how]

/**
 * Who a line of the history is about: the player who did it, or the President for what their government's election, session or power brought (the votes, the tracker, chaos, a reshuffle); `null`
 * for what is said elsewhere (the end, which the end screen says). Each event is said under the name of who it heads.
 */
export function actorsOf(events: readonly SecretHitlerEvent[]): (string | null)[] {
  let president: string | null = null
  return events.map((event) => {
    switch (event.kind) {
      case "role":
        return event.player
      case "candidate":
        president = event.president
        return event.president
      case "nominated":
      case "drew":
      case "handed":
      case "power":
      case "investigated":
      case "specialElection":
      case "peeked":
      case "executed":
      case "vetoAnswered":
        return event.president
      case "voted":
        return event.player
      case "discarded":
      case "enacted":
        return event.by
      case "vetoAsked":
        return event.chancellor
      case "election":
      case "notHitler":
      case "hitlerElected":
      case "tracker":
      case "chaos":
      case "reshuffled":
        return president
      case "over":
        return null
    }
  })
}

export type HistoryContext = { words: Vocabulary; nickname: (id: string) => string }

/** One sentence for an event of the log, in the board's words; `null` for one that is not told (a vote, whose ballot the election tells) */
export function sentenceOf(event: SecretHitlerEvent, { words, nickname }: HistoryContext): string | null {
  const policies = (list: readonly { type: Party }[]) => list.map((policy) => partyName(words, policy.type)).join(", ")
  switch (event.kind) {
    case "role":
      return words.eventRole
    case "candidate":
      return event.special ? words.eventSpecialCandidate : words.eventCandidate
    case "nominated":
      return fill(words.eventNominated, { player: nickname(event.chancellor) })
    case "voted":
      return null
    case "election": {
      const ja = event.ballots.filter((ballot) => ballot.ja).length
      return fill(event.elected ? words.eventElected : words.eventFailed, { ja, nein: event.ballots.length - ja })
    }
    case "notHitler":
      return fill(words.eventNotHitler, { player: nickname(event.chancellor) })
    case "hitlerElected":
      return fill(words.eventHitlerElected, { player: nickname(event.chancellor) })
    case "tracker":
      return fill(words.eventTracker, { count: event.count })
    case "chaos":
      return fill(words.eventChaos, { party: partyName(words, event.policy.type) })
    case "drew":
      return event.policies ? fill(words.eventDrewNamed, { policies: policies(event.policies) }) : words.eventDrew
    case "handed":
      return fill(event.policies ? words.eventHandedNamed : words.eventHanded, { player: nickname(event.chancellor), policies: event.policies ? policies(event.policies) : "" })
    case "discarded":
      return event.policy ? fill(words.eventDiscardedNamed, { party: partyName(words, event.policy.type) }) : words.eventDiscarded
    case "enacted":
      return fill(words.eventEnacted, { party: partyName(words, event.policy.type) })
    case "vetoAsked":
      return words.eventVetoAsked
    case "vetoAnswered":
      return event.agree ? words.eventVetoAgreed : words.eventVetoRefused
    case "reshuffled":
      return fill(words.eventReshuffled, { count: event.deck })
    case "power":
      return fill(words.eventPower, { power: powerName(words, event.power) })
    case "investigated":
      return event.party ? fill(words.eventInvestigatedNamed, { player: nickname(event.target), party: partyName(words, event.party) }) : fill(words.eventInvestigated, { player: nickname(event.target) })
    case "specialElection":
      return fill(words.eventSpecialElection, { player: nickname(event.target) })
    case "peeked":
      return event.policies ? fill(words.eventPeekedNamed, { policies: policies(event.policies) }) : words.eventPeeked
    case "executed":
      return fill(words.eventExecuted, { player: nickname(event.target) })
    case "over":
      return fill(words.eventOver, { team: teamName(words, event.winner) })
  }
}
