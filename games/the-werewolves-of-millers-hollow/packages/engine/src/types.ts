import type { CardFace, RngPosition, OptionValues, Results, Step, Submissions, Timer } from "@pbgo/engine-kit"
import type { Double, RoleKey, Special, Variant, Winner } from "./roles"

/**
 * The Werewolves of Miller's Hollow: the types the engine and the board share.
 *
 * A card is an index of the deck of the game (`cards`), which says the character it shows, and holds an opaque id (`ids`) the views name it by: a view shows the id and the character of a card only to who may know
 * it. A seat holds one card (`held`); with the Thief, two cards lie in the middle (`middle`); with the Actor, three more lie aside (`aside`).
 *
 * Hidden: the cards of the living (but to the dead, who see everything, and the Trusted Villager's and the revealed Village Idiot's, which are public), the cards of the middle and aside, who the lovers are,
 * who is charmed, what the night's characters chose, what the Werewolves point at (but to them, and to the Little Girl who spies), the Witch's potions and the votes until they are counted. Public: who is alive,
 * the cards of the dead, the Sheriff and the Captain, the buildings, the Raven's poster, the groups of the Prejudiced Manipulator, the step the game is on and the votes once counted.
 */

/** A card a viewer knows: its id and its character. */
export type Face = CardFace<RoleKey>

/** The buildings of The Village (The Village pp. 6–14), the Bakery left out (reading "The Baker"). A seat with no building is a Vagabond's (p. 15). */
export const BUILDINGS = ["farm", "church", "hovel", "school", "barber", "tavern", "bailiff", "manor"] as const
export type Building = (typeof BUILDINGS)[number]
/** No building: a Vagabond. */
export const VAGABOND = -1

/**
 * Where the game stands.
 * - The night, in the order of the three rulebooks merged (rules spec of the expansions, "How a game goes"); a step of a character the table plays with is called every night it may act, whether its card is
 *   dealt, alive or not, so that nobody learns it from the time (reading "Hiding who is still alive at night").
 * - The day: `election` of the Sheriff on the first morning, `captain` of the Farmers from the second, `bailiff` who lodges the Vagabonds, `debate`, `vote`, then what a condemned player sets off: `pardon` (the
 *   Lord), `servant` (the Devoted Servant's moment); and the choices the dead make: `hunter`, `succession` and `captainSuccession`, `scapegoat`.
 * - New Moon's variants: `chain`, the vote of "It surely isn't him!" (New Moon p. 9), in place of `vote`; `wall`, the Writing on the Wall before the night (p. 10).
 * - `over`.
 */
export type Phase =
  | "thief"
  | "cupid"
  | "sisters"
  | "brothers"
  | "wildChild"
  | "wolfHound"
  | "actor"
  | "seer"
  | "fox"
  | "defender"
  | "wolves"
  | "bigBadWolf"
  | "infect"
  | "whiteWolf"
  | "witch"
  | "raven"
  | "pyromaniac"
  | "piper"
  | "election"
  | "captain"
  | "bailiff"
  | "debate"
  | "vote"
  | "chain"
  | "pardon"
  | "servant"
  | "hunter"
  | "succession"
  | "captainSuccession"
  | "scapegoat"
  | "wall"
  | "over"

/** The steps of the night, in order. */
export const NIGHT_STEPS = [
  "thief",
  "cupid",
  "sisters",
  "brothers",
  "wildChild",
  "wolfHound",
  "actor",
  "seer",
  "fox",
  "defender",
  "wolves",
  "bigBadWolf",
  "infect",
  "whiteWolf",
  "witch",
  "raven",
  "pyromaniac",
  "piper",
] as const satisfies readonly Phase[]
export type NightStep = (typeof NIGHT_STEPS)[number]

/** The steps of the day, in which the living may speak at the table. */
export const DAY_STEPS = ["election", "captain", "bailiff", "debate", "vote", "chain", "pardon", "servant", "hunter", "succession", "captainSuccession", "scapegoat", "wall"] as const satisfies readonly Phase[]

/** Where the game goes once the deaths of a moment are settled: the morning goes to the election or the debate, the vote to the night, a death by the Barber back to the debate. */
export type After = "morning" | "night" | "debate"

/** A vote given for nobody (an abstention, or a Hunter who shoots nobody). */
export const NOBODY = -1

/**
 * The state holds ids and numbers only. Every order comes from an array in seat order; the `Submissions` are lookups by player id, read in seat order. A list "by seat" has one entry per seat.
 */
export type State = {
  /** The options of the table, resolved. */
  options: OptionValues
  /** The special characters dealt (some may lie in the middle), which every player knows. */
  specials: Special[]
  /** Player ids in seat order. */
  seats: string[]
  /** Saved position of the stream of the game. */
  rng: RngPosition
  /** `cards[card]` is the character of the card at index `card` of the deck (an index of `ROLE_KEYS`). */
  cards: number[]
  /** `ids[card]` is the opaque id the card holds, from a side stream: it says nothing of the character. */
  ids: number[]
  /** By seat: the card the player holds. */
  held: number[]
  /** Double You (New Moon p. 11), by seat: the player's second card, the side card of the small complication or the second hidden card of the great one; empty without the variant. */
  duo: number[]
  /** The cards in the middle, with the Thief (p. 9); empty without. */
  middle: number[]
  /** The Actor's cards not used yet (Characters p. 10); empty without. */
  aside: number[]
  /** The seat the Thief was dealt to, who saw the middle; `null` when nobody was dealt the Thief. */
  thief: number | null
  /** By seat: alive. */
  alive: boolean[]
  /** By seat: a Werewolf who was not dealt one: the Wild Child whose model died, the Wolf-Hound who chose them, the infected (Characters pp. 16–20). */
  turned: boolean[]
  /** By seat: infected by the Cursed Wolf-Father (Characters p. 20). */
  infected: boolean[]
  /** By seat: charmed by the Piper (New Moon p. 28). */
  charmed: boolean[]
  /** The two lovers, as seats, once Cupid has chosen; empty before and without Cupid. */
  lovers: number[]
  /** The Harvest Festival (New Moon p. 16): the true lover Cupid made the Deceitful Lover, and the Secret Lover; `null` before, and without the variant. */
  deceitful: number | null
  secret: number | null
  /** The seat of the Sheriff, or `null`; `sheriffGone` once a Sheriff Village Idiot lost it for good (New Moon p. 24); `elected` once the village has voted for one. */
  sheriff: number | null
  sheriffGone: boolean
  elected: boolean
  /** The Witch's potions still to use (p. 7). */
  heal: boolean
  poison: boolean
  /** The night going on, or the last one, from 1; 0 before the first. */
  night: number
  /** The day going on, or the last one; 0 before the first. */
  day: number
  phase: Phase
  /** The clock of the step, from the time the step began; `null` when the time is not known (before the game goes live, in a test). */
  timer: Timer | null
  /** The Werewolves' step: the seat each living Werewolf points at, until the step ends. */
  picks: Submissions<number>
  /** The Werewolves' step: the Little Girl spies this night. */
  spied: boolean
  /** The night's victim once the Werewolves have chosen (the Little Girl, when caught), or `null`; `caught` when it is the Little Girl, whom nothing protects. */
  victim: number | null
  caught: boolean
  /** The Big Bad Wolf's victim and the White Werewolf's this night, or `null` (Characters p. 19). */
  second: number | null
  betrayed: number | null
  /** The Witch healed the victim this night; the player she poisoned this night, or `null`. */
  healed: boolean
  poisoned: number | null
  /** The player the Defender protects this night, and the one they protected the night before (New Moon p. 27). */
  shielded: number | null
  lastShielded: number | null
  /** The Elder survived the Werewolves once (New Moon p. 25); the village killed the Elder and the Villagers have lost their powers. */
  elderHit: boolean
  disgrace: boolean
  /** The revealed Village Idiot, who has no vote any more, or `null` (New Moon p. 24). */
  idiot: number | null
  /** The players the dead Scapegoat let vote today (New Moon p. 26), or `null`: everybody. `scapegoat` is the dead Scapegoat who has to choose them. */
  voters: number[] | null
  scapegoat: number | null
  /** The Wandering Judge has called their second vote, which comes after this one; and has used it (Characters p. 8). */
  judgeCalled: boolean
  judgeUsed: boolean
  /** The Werewolf the Knight's sword wounded, who dies at the next dawn (Characters p. 9), or `null`. */
  wounded: number | null
  /** The Actor's card this night and day (an index of the deck), or `null` (Characters p. 10). */
  acting: number | null
  /** The Fox lost their power (Characters p. 13). */
  foxLost: boolean
  /** By seat: the Prejudiced Manipulator's group, 0 or 1; empty without them (Characters p. 15). */
  groups: number[]
  /** The Wild Child's model, or `null` (Characters p. 16); the Wolf-Hound has chosen (p. 18). */
  model: number | null
  houndChose: boolean
  /** A Werewolf, the Wild Child or the Wolf-Hound has died: the Big Bad Wolf eats no more (Characters p. 19). */
  wolfFallen: boolean
  /** The Cursed Wolf-Father has infected, and the player they infect this night (Characters p. 20). */
  cursedUsed: boolean
  infecting: number | null
  /** The player the Raven names for the next vote (The Village p. 17), or `null`. */
  raven: number | null
  /** The Pyromaniac has burnt a building, and the seat whose building burns at dawn (The Village p. 16). */
  pyroUsed: boolean
  burning: number | null
  /** The Angel was eliminated by the first vote or the first night: they win alone (Characters p. 7). */
  angelWon: boolean
  /** The seats that won alone during the game and left it: the Prejudiced Manipulator (Characters p. 15). */
  solo: number[]
  /** By seat: the building the player lives in (an index of `BUILDINGS`), or `VAGABOND`; empty without The Village. */
  homes: number[]
  /** By seat: the building's power used once (The Village p. 5). */
  used: boolean[]
  /** The buildings whose occupant died, which the Bailiff may give a Vagabond, in order. */
  vacant: number[]
  /** The Innkeeper keeps the Tavern's protection (The Village p. 12). */
  immune: boolean
  /** The players the Schoolteacher forbids to vote today (The Village p. 9). */
  forbidden: number[]
  /** The Farmers' Captain, or `null`, and the dead Captain who has to name a Farmer (The Village p. 6). */
  captain: number | null
  captainSuccessor: number | null
  captainElected: boolean
  /** The player the vote condemned, while the Lord and the Devoted Servant may still change it, or `null`; `pleaded` once they asked the Lord. */
  condemned: number | null
  pleaded: boolean
  /** The election, the votes: the seat each voter votes for (`NOBODY` for none), until the vote is counted. */
  votes: Submissions<number>
  /** The debate: the living players who are ready to vote. */
  ready: Submissions<boolean>
  /** The dead Hunters who still have to shoot, in order of death. */
  shooters: number[]
  /** The dead Sheriff who still has to name a successor, or `null`. */
  successor: number | null
  /** Where the game goes once the deaths of the moment are settled. */
  after: After
  /** The last player who died, whose left neighbour opens the chain of "It surely isn't him!" (New Moon p. 9), or `null`. */
  lastDead: number | null
  /** "It surely isn't him!": the players still standing, in seat order, and the player who clears one of them now. */
  standing: number[]
  chooser: number | null
  /** The Writing on the Wall: the line each living player writes (`""`: none), and the last day it was written (New Moon p. 10). */
  lines: Submissions<string>
  wallDay: number
  /** Lycanthropic Trance: by seat, mesmerized by the Werewolves, alive with no power (New Moon p. 20); empty without the variant. */
  mesmerized: boolean[]
  /** Who won, once the game is over. */
  winner: Winner | null
}

/**
 * What a player can do. A target is a player id; `null` gives up the power for the step.
 * - `steal` (Thief), `couple` (Cupid), `see` (Seer), `bite` (a Werewolf), `spy` (Little Girl), `potion` (Witch): the base game.
 * - `model` (Wild Child), `side` (Wolf-Hound: `wolf`), `play` (Actor: the id of a card aside), `sniff` (Fox), `shield` (Defender), `devour` (Big Bad Wolf), `infect` (Cursed Wolf-Father), `betray` (White
 *   Werewolf), `post` (Raven), `burn` (Pyromaniac), `charm` (Piper): the night of the expansions.
 * - `ready`, `vote` (and the election, and the Farmers' Captain), `judge` (the second vote), `plead` and `pardon` (the Lord), `serve` (the Devoted Servant), `forbid` (Schoolteacher), `confess` (Confessor), `mend`
 *   (Bonesetter), `shave` (Barber), `lodge` (Bailiff): the day.
 * - `shoot` (the dead Hunter), `name` (the dead Sheriff or Captain), `choose` (the dead Scapegoat).
 * - `write`: a line on the wall (`null`: none). In the chain of "It surely isn't him!", `vote` clears a player who is still standing.
 * - `timeout`: the clock's, at the end of a step; no player sends it.
 */
export type Action =
  | { type: "swap"; playerId: string; target: string; at?: number }
  | { type: "steal"; playerId: string; card: number | null; at?: number }
  | { type: "couple"; playerId: string; targets: string[]; at?: number }
  | { type: "see"; playerId: string; target: string; at?: number }
  | { type: "bite"; playerId: string; target: string; at?: number }
  | { type: "spy"; playerId: string; at?: number }
  | { type: "potion"; playerId: string; heal: boolean; poison: string | null; at?: number }
  | { type: "model"; playerId: string; target: string; at?: number }
  | { type: "side"; playerId: string; wolf: boolean; at?: number }
  | { type: "play"; playerId: string; card: number | null; at?: number }
  | { type: "sniff"; playerId: string; target: string | null; at?: number }
  | { type: "shield"; playerId: string; target: string | null; at?: number }
  | { type: "devour"; playerId: string; target: string | null; at?: number }
  | { type: "infect"; playerId: string; infect: boolean; at?: number }
  | { type: "betray"; playerId: string; target: string | null; at?: number }
  | { type: "post"; playerId: string; target: string | null; at?: number }
  | { type: "burn"; playerId: string; target: string | null; at?: number }
  | { type: "charm"; playerId: string; targets: string[]; at?: number }
  | { type: "ready"; playerId: string; at?: number }
  | { type: "vote"; playerId: string; target: string | null; at?: number }
  | { type: "judge"; playerId: string; at?: number }
  | { type: "plead"; playerId: string; at?: number }
  | { type: "pardon"; playerId: string; pardon: boolean; at?: number }
  | { type: "serve"; playerId: string; at?: number }
  | { type: "forbid"; playerId: string; targets: string[]; at?: number }
  | { type: "confess"; playerId: string; target: string; at?: number }
  | { type: "mend"; playerId: string; target: string; at?: number }
  | { type: "shave"; playerId: string; target: string; at?: number }
  | { type: "lodge"; playerId: string; target: string | null; at?: number }
  | { type: "shoot"; playerId: string; target: string | null; at?: number }
  | { type: "name"; playerId: string; target: string; at?: number }
  | { type: "choose"; playerId: string; targets: string[]; at?: number }
  | { type: "write"; playerId: string; text: string | null; at?: number }
  | { type: "timeout"; playerId: "system"; at: number }

export const CLIENT_ACTIONS = [
  "steal",
  "couple",
  "see",
  "bite",
  "spy",
  "swap",
  "potion",
  "model",
  "side",
  "play",
  "sniff",
  "shield",
  "devour",
  "infect",
  "betray",
  "post",
  "burn",
  "charm",
  "ready",
  "vote",
  "judge",
  "plead",
  "pardon",
  "serve",
  "forbid",
  "confess",
  "mend",
  "shave",
  "lodge",
  "shoot",
  "name",
  "choose",
  "write",
] as const satisfies readonly Action["type"][]

/** The action of the clock. */
export const TIMEOUT = "timeout"

/**
 * How a player died: at night (the Werewolves, the poison and the Little Girl's fright look the same in the morning, p. 15), of grief, by the vote, by the Hunter's shot, of the Knight's wound, in the
 * Pyromaniac's fire, by the Barber's razor (theirs, or the Barber's own when they were wrong), `left`: the Prejudiced Manipulator won and left the game, or `trance`: a mesmerized player was lynched and
 * the others die with them (New Moon p. 20).
 */
export type Cause = "night" | "grief" | "lynch" | "shot" | "disease" | "fire" | "razor" | "left" | "trance"

/**
 * What happened, for the log of the table: ids and numbers, never words. A seat is an index of the table.
 * - `night`, `day`: a night or a day begins.
 * - `stole`, `lovers`, `seen`, `victim`, `caught`, `potions`: the base game's night, to who may know.
 * - `family`: the Sisters or the Brothers, to them. `model`: the Wild Child's model, to them. `hound`: the Wolf-Hound's side, to them. `acted`: the Actor's card, to them. `sniffed`: the Fox's answer, to them.
 *   `charmed`: who is charmed, to the charmed and the Piper. `infected`: the Werewolves' victim is infected, to them and to the Werewolves. `turned`: a player is a Werewolf now, to them and to the Werewolves.
 * - `death`: a player dies and their card is revealed. `calm`: a morning with no death.
 * - `growl`: the bear growls. `poster`: the Raven's poster. `fire`: a building burnt, its occupant a Vagabond now. `lodged`: the Bailiff gives a building to a Vagabond.
 * - `sheriff`, `captain`: a Sheriff or a Captain is elected or named. `forbidden`: the players the Schoolteacher forbids to vote. `voters`: the players the dead Scapegoat lets vote.
 * - `votes`: the votes once counted, by seat (`NOBODY` for none and for who may not vote), and who they chose (`null` for nobody). `judge`: a second vote is called.
 * - `idiot`: the Village Idiot is revealed and spared. `pardoned`: the Lord pardons. `served`: the Devoted Servant takes the condemned player's card. `confessed`: a card, to the Confessor. `mended`: a power given
 *   back. `shot`: the Hunter's shot.
 * - `cleared`: in the chain, a player declares another innocent. `wall`: the lines of the wall, in a random order, nobody's name. `mesmerized`: the Werewolves' victim, to them and to the victim.
 * - `disgrace`: the Villagers lose their powers. `solo`: a loner won and left. `end`: who won.
 */
export type WerewolfEvent =
  | { type: "night"; night: number }
  | { type: "day"; day: number }
  | { type: "stole"; card: Face | null }
  | { type: "lovers"; seats: number[] }
  | { type: "seen"; seat: number; card: Face; second?: Face }
  | { type: "visions"; cards: Face[] }
  | { type: "swapped"; seat: number; card: Face }
  | { type: "secretLovers"; seats: number[] }
  | { type: "witchSpied"; seat: number | null }
  | { type: "drunk"; result: Drunk; seat: number | null }
  | { type: "victim"; seat: number | null }
  | { type: "caught"; seat: number }
  | { type: "potions"; healed: number | null; poisoned: number | null }
  | { type: "family"; seats: number[] }
  | { type: "model"; seat: number }
  | { type: "hound"; wolf: boolean }
  | { type: "acted"; card: Face | null }
  | { type: "sniffed"; seat: number; wolf: boolean }
  | { type: "charmed"; seats: number[] }
  | { type: "infected"; seat: number }
  | { type: "turned"; seat: number }
  | { type: "death"; seat: number; card: Face; second?: Face; cause: Cause }
  | { type: "calm" }
  | { type: "growl" }
  | { type: "poster"; seat: number }
  | { type: "fire"; seat: number; building: number }
  | { type: "lodged"; seat: number; building: number }
  | { type: "sheriff"; seat: number; by: "election" | "succession" }
  | { type: "captain"; seat: number; by: "election" | "succession" }
  | { type: "forbidden"; seats: number[] }
  | { type: "voters"; seats: number[] }
  | { type: "votes"; kind: "election" | "captain" | "lynch"; votes: number[]; chosen: number | null }
  | { type: "judge" }
  | { type: "idiot"; seat: number; card: Face }
  | { type: "pardoned"; seat: number }
  | { type: "served"; seat: number; card: Face }
  | { type: "confessed"; seat: number; card: Face; second?: Face }
  | { type: "mended"; seat: number }
  | { type: "shot"; seat: number; target: number | null }
  | { type: "cleared"; seat: number; by: number }
  | { type: "wall"; lines: string[] }
  | { type: "mesmerized"; seat: number }
  | { type: "disgrace" }
  | { type: "solo"; seat: number }
  | { type: "end"; winner: Winner }

export type WerewolfStep = Step<State, WerewolfEvent>

/** What the drunken Witch's potion did, one chance in four each (New Moon p. 15, reading "The Harvest Festival's potion and the box"). */
export const DRUNK_RESULTS = ["healed", "villager", "werewolf", "eliminated"] as const
export type Drunk = (typeof DRUNK_RESULTS)[number]

/** A seat as a viewer sees it. */
export type SeatView = {
  id: string
  alive: boolean
  /** The card, when the viewer may know it; with Double You, the second card too (the side card of the small complication). */
  card: Face | null
  second: Face | null
  sheriff: boolean
  captain: boolean
  /** The building the player lives in, or `null` for a Vagabond or without The Village. */
  home: Building | null
  /** The building's single power was used. */
  used: boolean
  /** The Manipulator's group, 0 or 1, or `null`. */
  group: number | null
  /** The Raven's poster stands before the player. */
  poster: boolean
  /** The player may not vote today: the revealed Idiot, a player the Schoolteacher forbids, one the Scapegoat did not choose, the Schoolteacher. */
  silenced: boolean
  /** In the votes and the debate: the player has voted, or is ready. */
  done: boolean
}

/** What the viewer knows of their own place in the game. */
export type MeView = {
  seat: number
  /** The Harvest Festival: the players the viewer may choose in this step, where the variant keeps them to their neighbours (New Moon pp. 13–17); `null` without a limit. */
  reach: string[] | null
  /** The Harvest Festival: the Secret Lover, to the Deceitful Lover. */
  secret: string | null
  card: Face
  /** Double You: the viewer's second card. */
  second: Face | null
  /** The other lover, when the viewer is one. */
  lover: string | null
  /** The lovers, to Cupid. */
  lovers: string[]
  /** The other Werewolves, to a Werewolf: who they are, not their card. */
  wolves: string[]
  /** The other Sisters or Brothers. */
  family: string[]
  /** The charmed players, to the Piper and to the charmed. */
  charmed: string[]
  /** The Wild Child's model. */
  model: string | null
  /** The cards of the middle, to the Thief; the Actor's cards and the one they play. */
  middle: Face[]
  aside: Face[]
  acting: Face | null
  /** It is the viewer's step: they have something to choose now. */
  turn: boolean
  /** The Werewolves' step, to a Werewolf: what each living Werewolf points at (`null`: nothing yet). */
  picks: { playerId: string; target: string | null }[]
  /** The Werewolves' step, to the Little Girl who spies: what the Werewolves point at, without who. */
  peek: string[]
  /** The Werewolves' step, to a Werewolf: the Little Girl spies. */
  spying: boolean
  /** The Werewolves' victim, to the Witch while she has her healing potion, and to the Werewolves in the steps that follow theirs. */
  victim: string | null
  /** The Witch's potions, to the Witch. */
  potions: { heal: boolean; poison: boolean } | null
  /** The player the Defender may not protect tonight. */
  shieldedLast: string | null
  /** The single powers still to use: the Fox, the Cursed Wolf-Father, the Pyromaniac, the Wandering Judge. */
  powers: { fox: boolean; infect: boolean; burn: boolean; judge: boolean }
  /** The viewer's own vote while it is open (`null`: none). */
  vote: string | null
  /** The viewer may vote in this vote; in the chain, it is the viewer who clears a player now. */
  canVote: boolean
  /** Lycanthropic Trance: the mesmerized players, to the Werewolves; the viewer alone, to a mesmerized viewer. */
  mesmerized: string[]
  /** The Writing on the Wall: the viewer has written their line. */
  wrote: boolean
}

export type PlayerView = {
  phase: Phase
  night: number
  day: number
  /** What the table plays with, which every player knows: the Werewolves, the special characters dealt, the Sheriff, the buildings. */
  mix: { wolves: number; specials: Special[]; sheriff: boolean; thief: boolean; village: boolean; variants: Variant[]; double: Double }
  players: SeatView[]
  /** The viewer at the table, or `null` for anybody outside it. */
  me: MeView | null
  /** The player the vote condemned, while the Lord or the Devoted Servant may still act, and whether they asked the Lord. */
  condemned: string | null
  pleaded: boolean
  /** The Innkeeper's vote, which everybody sees as soon as it is cast (reading "The Innkeeper's vote"). */
  innkeeperVote: string | null
  /** The Harvest Festival: the Sheriff's vote, cast before the others' and seen by everybody (New Moon p. 14). */
  sheriffVote: string | null
  /** The Villagers have lost their powers (New Moon p. 25). */
  disgrace: boolean
  /** "It surely isn't him!": the players still standing, and who clears one now. */
  standing: string[]
  chooser: string | null
  /** The viewer may write in the table's chat now: alive, and in a step of the day (reading "Speaking online"). */
  canSpeak: boolean
  timer: { seconds: number } | null
  results: Results | null
}

/** The rooms of the chat (reading "The rooms of the night"): what a player may read and write besides the table. */
export type Room = "wolves" | "sisters" | "brothers" | "dead"
