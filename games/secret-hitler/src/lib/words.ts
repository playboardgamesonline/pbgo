// The words of Secret Hitler's board, plain data and the Studio kit's `fill`: read by the board through the catalog (`catalog.ts`).

/**
 * The fields of the "Board" tab of the game's `texts` document in Sanity, under the same names: the names of the roles, parties and offices, the marks of a seat, the words on the spaces of the Fascist
 * track, the status lines of the ticker, what the viewer has to do (said to screen readers, never drawn), the spoken names of what can be pressed, the announcements, the moments of information and one
 * sentence for each event of the log, for the history of the ticker.
 *
 * The game has no Sanity project yet (the step `game-sanity-create` makes it), so the board reads `DEFAULT_WORDS`, English only, through `DEFAULT_CATALOG`: the binding's fallback until
 * `loadGameData` reads these fields from Sanity, in the language asked, English first, and a word Sanity does not have reads `[missing: <key>]`. Nothing here is the game's final copy: it is the
 * list of keys the Sanity step writes, each with a first English draft.
 */
export const DEFAULT_WORDS = {
  // roles, parties, teams, offices
  roleLiberal: "Liberal",
  roleFascist: "Fascist",
  roleHitler: "Hitler",
  partyLiberal: "Liberal",
  partyFascist: "Fascist",
  teamLiberal: "Liberals",
  teamFascist: "Fascists",
  president: "President",
  chancellor: "Chancellor",
  presidentCandidate: "Presidential Candidate",
  chancellorCandidate: "Chancellor Candidate",
  // the marks of a seat (the line under the name)
  termLimited: "Term-limited",
  executed: "Executed",
  notHitler: "Not Hitler",
  investigated: "Investigated",
  voted: "Voted",
  // the words on the spaces of the tracks
  powerInvestigate: "Investigate",
  powerSpecialElection: "Special Election",
  powerPeek: "Policy Peek",
  powerExecution: "Execution",
  powerVeto: "Veto",
  trackLiberalWin: "Liberals win",
  trackFascistWin: "Fascists win",
  trackerChaos: "Chaos",
  // the ticker, under whose turn it is
  liberalCount: "Liberal Policies {count} / 5",
  fascistCount: "Fascist Policies {count} / 6",
  trackerCount: "Election Tracker {count} / 3",
  yourRole: "You are {role}",
  // what the viewer has to do: read out to screen readers, never drawn (the light of what can be pressed says it)
  promptNominate: "Nominate a Chancellor",
  promptVote: "Vote on the government",
  promptDiscard: "Discard one Policy",
  promptEnact: "Enact one Policy",
  promptVeto: "Agree to the veto or refuse it",
  promptInvestigate: "Investigate a player",
  promptSpecialElection: "Choose the next Presidential Candidate",
  promptPeek: "Look at the next three Policies",
  promptExecution: "Execute a player",
  // the spoken names of what can be pressed (keyboard and screen readers)
  ballotJa: "Ja!",
  ballotNein: "Nein",
  castBallot: "Vote {ballot}",
  castHere: "Cast the ballot",
  nominateNamed: "Nominate {player} as Chancellor",
  investigateNamed: "Investigate {player}",
  specialElectionNamed: "Make {player} the next Presidential Candidate",
  executeNamed: "Execute {player}",
  pickPolicy: "Pick the {party} Policy",
  discardHere: "Discard the Policy picked",
  enactHere: "Enact the Policy picked",
  vetoAsk: "Veto this agenda",
  vetoAgree: "Agree to the veto",
  vetoRefuse: "Refuse the veto",
  peekDone: "Done",
  readCard: "Read the card",
  // announcements: one short fixed phrase each
  start: "The game begins",
  elected: "Government elected",
  failed: "The vote fails",
  enactedLiberal: "A Liberal Policy is enacted",
  enactedFascist: "A Fascist Policy is enacted",
  chaos: "The country is thrown into chaos",
  vetoed: "The agenda is vetoed",
  executedNamed: "{player} is executed",
  winLiberal: "The Liberals win",
  winFascist: "The Fascists win",
  endLiberalPolicies: "Five Liberal Policies were enacted",
  endHitlerExecuted: "Hitler was executed",
  endFascistPolicies: "Six Fascist Policies were enacted",
  endHitlerElected: "Hitler was elected Chancellor",
  // moments of information: what the viewer alone is told
  momentRole: "You are {role}",
  momentKnows: "{player} is {role}",
  momentInvestigation: "{player} is a {party}",
  momentInvestigatedYou: "{player} investigated you",
  momentNominatedYou: "{player} nominates you Chancellor",
  // the history: one sentence for each event of the log
  eventRole: "Looked at their Secret Role",
  eventCandidate: "Is the Presidential Candidate",
  eventSpecialCandidate: "Is the Presidential Candidate of a Special Election",
  eventNominated: "Nominates {player} as Chancellor",
  eventVoted: "Has voted",
  eventElected: "The government is elected: {ja} Ja!, {nein} Nein",
  eventFailed: "The government is not elected: {ja} Ja!, {nein} Nein",
  eventNotHitler: "{player} is not Hitler",
  eventHitlerElected: "{player} is Hitler, elected Chancellor",
  eventTracker: "The Election Tracker moves to {count}",
  eventChaos: "Chaos: the top Policy, {party}, is enacted",
  eventDrew: "Draws three Policies",
  eventDrewNamed: "Draws three Policies: {policies}",
  eventHanded: "Hands two Policies to {player}",
  eventHandedNamed: "Hands two Policies to {player}: {policies}",
  eventDiscarded: "Discards a Policy",
  eventDiscardedNamed: "Discards a {party} Policy",
  eventEnacted: "Enacts a {party} Policy",
  eventVetoAsked: "Asks for a veto",
  eventVetoAgreed: "Agrees to the veto",
  eventVetoRefused: "Refuses the veto",
  eventReshuffled: "The deck is reshuffled: {count} Policies",
  eventPower: "Gains a power: {power}",
  eventInvestigated: "Investigates {player}",
  eventInvestigatedNamed: "Investigates {player}: {party}",
  eventSpecialElection: "Calls a Special Election: {player}",
  eventPeeked: "Looks at the next three Policies",
  eventPeekedNamed: "Looks at the next three Policies: {policies}",
  eventExecuted: "Executes {player}",
  eventOver: "{team} win",
} as const

export type WordField = keyof typeof DEFAULT_WORDS
export type Vocabulary = Record<WordField, string>

/** The keys, in order: what the Sanity step writes as the fields of the "Board" tab */
export const WORD_FIELDS = Object.keys(DEFAULT_WORDS) as WordField[]

/** A word with its placeholders filled in: the Studio kit's, the one function that the board and the Node-only content project of a game both read */
export { fill, type Values } from "@pbgo/studio-kit/fill"
