// The words that the platform's components write themselves (a lobby, a row of the open tables, a player's card, the leaderboard…), in English. A page in another language hands its own to
// `UiWordsProvider` (`./platform/ui-words`), and the components read them with `useUiWords()`; a page that hands none reads these. No React in this file: the helpers that word a table on the
// server (`ageOf`, `PACES`) take the same words as a parameter.
import type { QueueMode } from "./queue"
import type { Pace } from "./tables"

export type UiWords = {
  /** The speeds of a table, as a setting names them. */
  paces: Record<Pace, string>
  /** The two kinds of play, and what each does. */
  modes: Record<QueueMode, string>
  modeHints: Record<QueueMode, string>
  /** A stretch of time in the unit that fits ("4 min", "2 h 05", "3 d"). */
  minutes: (n: number) => string
  hoursMinutes: (h: number, m: string) => string
  days: (n: number) => string
  /** How old a table is. */
  openedNow: string
  openedAgo: (time: string) => string
  justStarted: string
  playingFor: (time: string) => string
  /** A list in a sentence: "A, B and C". */
  and: string
  deletedPlayer: string
  /** The close button of a window, for a screen reader. */
  close: string
  /** "14 wins in 24 games". */
  record: (wins: number, played: number) => string
  settings: {
    speed: string
    speedLabel: string
    expansions: string
    playedWith: string
    helpers: string
    settingsOf: (name: string) => string
    players: string
    numberOfPlayers: string
  }
  lobby: {
    /** "Table created by {name}": the name is drawn in its own colour where `{name}` stands. */
    createdBy: string
    closeDetails: string
    asks: string
    invite: string
    join: string
    open: string
    players: string
    host: string
    joinTable: string
    inviteToTable: string
    inviteFriend: string
    copyLink: string
    linkCopied: string
  }
  access: {
    whoCanJoin: string
    state: (isPublic: boolean, restricted: boolean) => string
    whoFinds: string
    public: string
    private: string
    publicHint: string
    privateHint: string
    minRank: string
    anyRank: string
    tierAndAbove: (tier: string) => string
    language: string
    anyLanguage: string
  }
  entry: {
    you: string
    leftPlayer: string
    summary: (host: string, taken: number, total: number) => string
    hostedBy: string
    full: string
    join: string
    joinHostedBy: (host: string) => string
  }
  card: {
    guest: string
    host: string
    rank: string
    record: string
    notRanked: string
    viewProfile: string
  }
  leaderboard: {
    label: string
    emptyTitle: string
    emptyDescription: string
    notOnBoard: string
    place: string
    player: string
    rank: string
  }
  achievements: {
    label: string
    noneYet: string
    count: (earned: number, total: number) => string
    seeAll: string
    yours: string
    earned: (earned: number, total: number) => string
    more: (n: number) => string
  }
  invite: {
    search: string
    online: string
    offline: string
    noFriends: string
    noMatch: string
    title: string
    description: string
    sending: string
    invited: string
    invite: string
    isInvited: (name: string) => string
    inviteName: (name: string) => string
    copyLink: string
    linkCopied: string
    searchMore: (n: number) => string
  }
  /** The words of a table that the pages put together on the server (`apps/web/src/lib/game-activity-props.ts`). */
  table: {
    yourLobby: string
    yourGame: string
    tableOf: (host: string) => string
    tableCode: (code: string) => string
    shareLink: (code: string) => string
    rejoin: string
    waitingToStart: (taken: number, total: number) => string
    requires: (what: string) => string
    tooFar: string
    slowTurns: string
    fastTurns: string
    complexity: (value: string) => string
    ages: (age: number) => string
  }
  /** A place in a game: "1st", "2nd". */
  ordinal: (place: number) => string
  queue: {
    searching: string
    searchingFor: (game: string, mode: string | null) => string
    stop: string
    cancelGame: string
  }
  /** The play zone of the home and the search (the platform's one search, `queue.tsx`): the kind of play of one's own, the places of the players, the long wait, a wait's estimate (`waitLabel`). */
  play: {
    custom: string
    you: string
    leader: string
    invited: string
    takeOut: (name: string) => string
    longWait: (game: string) => string
    linkCopied: string
    copyInvite: string
    waitingGroup: string
    lookingFor: (game: string, mode: string | null, seated: string | null) => string
    whatToPlay: string
    unranked: string
    lookingTitle: string
    estimated: (wait: string) => string
    longWaitTitle: string
    wait: { unknown: string; underMinute: string; minutes: (n: number) => string; hours: (n: number) => string; moreThanDay: string }
  }
}

/** The English words, the platform's own and the fallback of every other language. */
export const UI_WORDS: UiWords = {
  paces: { none: "No timer", slow: "Slow", normal: "Normal", fast: "Fast", async: "Async" },
  modes: { ranked: "Ranked", normal: "Normal" },
  modeHints: { ranked: "Counts for your rank. No helpers.", normal: "Doesn't change your rank." },
  minutes: (n) => `${n} min`,
  hoursMinutes: (h, m) => `${h} h ${m}`,
  days: (n) => `${n} d`,
  openedNow: "Opened just now",
  openedAgo: (time) => `Opened ${time} ago`,
  justStarted: "Just started",
  playingFor: (time) => `Playing for ${time}`,
  and: "and",
  deletedPlayer: "Deleted player",
  close: "Close",
  record: (wins, played) => `${wins} ${wins === 1 ? "win" : "wins"} in ${played} ${played === 1 ? "game" : "games"}`,
  settings: {
    speed: "Speed",
    speedLabel: "Speed of the game",
    expansions: "Expansions",
    playedWith: "Played with",
    helpers: "Helpers",
    settingsOf: (name) => `Settings of ${name}`,
    players: "Players",
    numberOfPlayers: "Number of players",
  },
  lobby: {
    createdBy: "Table created by {name}",
    closeDetails: "Close the details",
    asks: "What the table asks",
    invite: "Invite",
    join: "Join",
    open: "Open",
    players: "Players",
    host: "Host: ",
    joinTable: "Join this table",
    inviteToTable: "Invite to this table",
    inviteFriend: "Invite a friend",
    copyLink: "Copy link",
    linkCopied: "Link copied",
  },
  access: {
    whoCanJoin: "Who can join",
    state: (isPublic, restricted) => `Who can join: ${isPublic ? "public" : "private"}${restricted ? ", with criteria" : ""}`,
    whoFinds: "Who can find the table",
    public: "Public",
    private: "Private",
    publicHint: "Listed with the open tables. Anybody who meets what it asks may sit at it.",
    privateHint: "Reached by its link alone.",
    minRank: "Minimum rank",
    anyRank: "Any rank",
    tierAndAbove: (tier) => `${tier} and above`,
    language: "Language",
    anyLanguage: "Any language",
  },
  entry: {
    you: "you",
    leftPlayer: "a player who left",
    summary: (host, taken, total) => `Table hosted by ${host}, ${taken} of ${total} seats taken`,
    hostedBy: "Hosted by ",
    full: "Full",
    join: "Join",
    joinHostedBy: (host) => `Join the table hosted by ${host}`,
  },
  card: { guest: "Guest", host: "Host of the table", rank: "Rank", record: "Record", notRanked: "Not ranked yet", viewProfile: "View profile" },
  leaderboard: {
    label: "Leaderboard",
    emptyTitle: "No ranked game yet",
    emptyDescription: "The best players of this game will be listed here.",
    notOnBoard: "Not on the board yet",
    place: "Place",
    player: "Player",
    rank: "Rank",
  },
  achievements: {
    label: "Achievements",
    noneYet: "None yet",
    count: (earned, total) => (total >= earned && total > 0 ? `Achievements (${earned}/${total})` : `Achievements (${earned})`),
    seeAll: "See all",
    yours: "Your achievements",
    earned: (earned, total) => `${total >= earned ? `${earned} of ${total} earned` : `${earned} earned`}, the latest first.`,
    more: (n) => `Show all ${n} achievements`,
  },
  invite: {
    search: "Search your friends",
    online: "Online",
    offline: "Offline",
    noFriends: "You have no friends yet. Add one from the friends tab of the panel.",
    noMatch: "No friend matches this search.",
    title: "Invite a friend",
    description: "Friends who are online come first. One press sends the invitation.",
    sending: "Sending…",
    invited: "Invited",
    invite: "Invite",
    isInvited: (name) => `${name} is invited`,
    inviteName: (name) => `Invite ${name}`,
    copyLink: "Copy link",
    linkCopied: "Link copied",
    searchMore: (n) => `Search to see ${n} more.`,
  },
  table: {
    yourLobby: "Your lobby",
    yourGame: "Your game",
    tableOf: (host) => `${host}'s table`,
    tableCode: (code) => `Table ${code}`,
    shareLink: (code) => `Table ${code}. Share its link to fill the seats.`,
    rejoin: "Rejoin your game",
    waitingToStart: (taken, total) => `Waiting to start · ${taken}/${total}`,
    requires: (what) => `Requires ${what}`,
    tooFar: "Too far from this table's rank",
    slowTurns: "Slow turns",
    fastTurns: "Fast turns",
    complexity: (value) => `Complexity ${value}/5`,
    ages: (age) => `Ages ${age}+`,
  },
  ordinal: (place) => {
    const tens = place % 100
    const suffix = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][place % 10] ?? "th")
    return `${place}${suffix}`
  },
  queue: {
    searching: "Searching for a table",
    searchingFor: (game, mode) => `Searching for a table of ${game}${mode ? ` (${mode.toLowerCase()})` : ""}`,
    stop: "Stop searching",
    cancelGame: "Cancel the game",
  },
  play: {
    custom: "Custom",
    you: "You",
    leader: "leader",
    invited: "invited",
    takeOut: (name) => `Take ${name} out`,
    longWait: (game) => `Few players are looking for ${game} right now. Send a friend the link to your table: the game starts as soon as they sit down.`,
    linkCopied: "Link copied",
    copyInvite: "Copy invite link",
    waitingGroup: "Waiting for the group",
    lookingFor: (game, mode, seated) => `Looking for a table of ${game}${mode ? ` (${mode.toLowerCase()})` : ""}${seated ? `, ${seated} seated` : ""}`,
    whatToPlay: "What to play",
    unranked: "Unranked",
    lookingTitle: "Looking for a table",
    estimated: (wait) => `Estimated wait: ${wait}`,
    longWaitTitle: "Long wait",
    wait: {
      unknown: "unknown",
      underMinute: "under a minute",
      minutes: (n) => `about ${n} min`,
      hours: (n) => `about ${n} h`,
      moreThanDay: "more than a day",
    },
  },
}

/** A list in a sentence, in `words`: "A", "A and B", "A, B and C". */
export const listOf = (items: readonly string[], words: Pick<UiWords, "and"> = UI_WORDS): string =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} ${words.and} ${items.at(-1)}` : (items[0] ?? "")
