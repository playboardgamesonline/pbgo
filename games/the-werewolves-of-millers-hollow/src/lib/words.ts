import type { Phase, RoleKey, Winner } from "@the-werewolves-of-millers-hollow/engine"

/**
 * The board's words, in English, until the game has its Sanity project: they move there at the step `game-sanity-create`
 * (a game's texts live in its Studio, in the four languages of the games), and this file goes. Nothing else of the board writes a word.
 */
export const ROLE_NAMES: Record<RoleKey, string> = {
  werewolf: "Werewolf",
  villager: "Villager",
  seer: "Seer",
  hunter: "Hunter",
  witch: "Witch",
  cupid: "Cupid",
  littleGirl: "Little Girl",
  thief: "Thief",
}

export const PHASE_NAMES: Record<Phase, string> = {
  thief: "The Thief wakes up",
  cupid: "Cupid wakes up",
  seer: "The Seer wakes up",
  wolves: "The Werewolves wake up",
  witch: "The Witch wakes up",
  election: "Elect the Sheriff",
  debate: "The village debates",
  vote: "The village votes",
  hunter: "The Hunter's last shot",
  succession: "The Sheriff names a successor",
  over: "The game is over",
}

export const WINNER_NAMES: Record<Winner, string> = {
  werewolves: "The Werewolves win",
  villagers: "The Villagers win",
  lovers: "The Lovers win",
  nobody: "Nobody wins",
}

export const WORDS = {
  night: (n: number) => `Night ${n}`,
  day: (n: number) => `Day ${n}`,
  start: "Night falls on the village",
  yourCard: "You are",
  dead: "Dead",
  sheriff: "Sheriff",
  lover: "Your lover",
  wolves: "Your pack",
  keep: "Keep my card",
  take: (name: string) => `Take the ${name}`,
  couple: "Make them lovers",
  see: "See their card",
  bite: "Devour",
  spy: "Spy on the Werewolves",
  spying: "The Little Girl is spying",
  peek: "The Werewolves point at",
  heal: "Heal",
  poison: "Poison",
  noPotion: "Do nothing",
  brew: "Confirm",
  victim: "Tonight's victim",
  ready: "Ready to vote",
  nobody: "Nobody",
  shoot: "Shoot",
  name: "Name",
  waitNight: "The village sleeps…",
  watching: "You are dead: you watch the village.",
} as const
