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
  modeHints: Record<QueueMode | "custom", string>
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
    modes: string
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
  social: SocialWords
}

/** The words of the social panel, the friends' bar, the chat, the invitations and the toasts about a person. */
export type SocialWords = {
  social: string
  friends: string
  messages: string
  messagesUnread: (n: number) => string
  unread: string
  addFriend: string
  addFriendRequests: (n: number) => string
  openPanel: string
  closePanel: string
  inviteFriend: string
  linkCopied: string
  noMessagesTitle: string
  noMessagesText: string
  noRequestsTitle: string
  noRequestsText: string
  incoming: string
  outgoing: string
  accept: string
  decline: string
  acceptName: (name: string) => string
  declineName: (name: string) => string
  cancel: string
  cancelRequest: string
  cancelRequestTo: (name: string) => string
  /** How long ago a message was written. */
  now: string
  ago: (n: number, unit: "m" | "h" | "d") => string
  /** The presence of a friend, and the sections of the list. */
  online: string
  playing: string
  inGame: string
  inactive: string
  dnd: string
  offline: string
  inYourGroup: string
  inAGroup: string
  /** What can be done about groups with a friend. */
  invite: string
  invited: string
  join: string
  requested: string
  waitingAnswer: string
  askToJoin: string
  inviteToGroup: string
  waitingAnswerOf: (name: string) => string
  inviteNameToGroup: (name: string) => string
  askToJoinGroupOf: (name: string) => string
  /** The menu of a friend. */
  more: string
  moreAbout: (name: string) => string
  removeFriend: string
  block: string
  addNote: string
  messageName: (name: string) => string
  search: string
  searchFriends: string
  noFriendsTitle: string
  noFriendsText: string
  noFriendMatches: string
  /** The friends' bar of the navbar. */
  barLabel: string
  moreOnline: (n: number) => string
  friendsCount: (game: string, n: number) => string
  /** How many friends a capsule of the phone's row of friends stands for: "3 friends". */
  friendsShort: (n: number) => string
  friendsIn: (game: string) => string
  tableLine: (code: string, size: number, max: number) => string
  /** The chat. */
  chatWith: (name: string) => string
  closeChat: string
  sayHello: (name: string) => string
  message: string
  send: string
  /** The form that adds a friend. */
  username: string
  usernameOfFriend: string
  tag: string
  tagOfFriend: string
  addFriendButton: string
  /** The invitations that wait, in the panel's card: what follows the name of who sends one. */
  invitations: string
  invitesYou: string
  asksToJoinName: string
  toJoinTheirGroup: string
  yourGroup: string
  acceptJoinTable: string
  acceptJoinGroup: string
  letThemJoin: string
  acceptTableOf: (name: string, game: string) => string
  declineTableOf: (name: string, game: string) => string
  declineInvitationOf: (name: string) => string
  acceptGroupOf: (name: string) => string
  declineGroupOf: (name: string) => string
  letJoin: (name: string) => string
  declineJoinOf: (name: string) => string
  expired: string
  underMinute: string
  minutesLeft: (n: number) => string
  /** The toasts about a person: what is said under their name. */
  dismiss: string
  requestSent: string
  wantsFriend: string
  invitedToPlay: string
  invitedToGroup: string
  asksToJoin: string
}

/** The English words, the platform's own and the fallback of every other language. */
export const UI_WORDS: UiWords = {
  paces: { none: "No timer", slow: "Slow", normal: "Normal", fast: "Fast", async: "Async" },
  modes: { ranked: "Ranked", normal: "Normal" },
  modeHints: { ranked: "Compete and level up your rank.", normal: "Play casual games for fun.", custom: "Set your own table and rules." },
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
    modes: "Game modes",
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
  social: {
    social: "Social",
    friends: "Friends",
    messages: "Messages",
    messagesUnread: (n) => `Messages, ${n} unread`,
    unread: "unread",
    addFriend: "Add a friend",
    addFriendRequests: (n) => `Add a friend, ${n} requests`,
    openPanel: "Open the social panel",
    closePanel: "Close the social panel",
    inviteFriend: "Invite a friend",
    linkCopied: "Link copied",
    noMessagesTitle: "No messages yet",
    noMessagesText: "Your conversations with your friends are here.",
    noRequestsTitle: "No requests",
    noRequestsText: "The friend requests you send and receive wait here for an answer.",
    incoming: "Incoming",
    outgoing: "Outgoing",
    accept: "Accept",
    decline: "Decline",
    acceptName: (name) => `Accept ${name}`,
    declineName: (name) => `Decline ${name}`,
    cancel: "Cancel",
    cancelRequest: "Cancel the request",
    cancelRequestTo: (name) => `Cancel the request to ${name}`,
    now: "now",
    ago: (n, unit) => `${n}${unit} ago`,
    online: "Online",
    playing: "Playing",
    inGame: "In a game",
    inactive: "Inactive",
    dnd: "Do not disturb",
    offline: "Offline",
    inYourGroup: "In your group",
    inAGroup: "In a group",
    invite: "Invite",
    invited: "Invited",
    join: "Join",
    requested: "Requested",
    waitingAnswer: "Waiting for their answer",
    askToJoin: "Ask to join their group",
    inviteToGroup: "Invite to your group",
    waitingAnswerOf: (name) => `Waiting for the answer of ${name}`,
    inviteNameToGroup: (name) => `Invite ${name} to your group`,
    askToJoinGroupOf: (name) => `Ask to join the group of ${name}`,
    more: "More",
    moreAbout: (name) => `More about ${name}`,
    removeFriend: "Remove friend",
    block: "Block",
    addNote: "Add a note",
    messageName: (name) => `Message ${name}`,
    search: "Search",
    searchFriends: "Search friends",
    noFriendsTitle: "No friends yet",
    noFriendsText: "Add friends to see when they are online and to invite them to your table.",
    noFriendMatches: "No friend matches.",
    barLabel: "Friends online and in a game",
    moreOnline: (n) => `${n} more ${n === 1 ? "friend" : "friends"} online`,
    friendsCount: (game, n) => `${game}: ${n} ${n === 1 ? "friend" : "friends"}`,
    friendsShort: (n) => `${n} ${n === 1 ? "friend" : "friends"}`,
    friendsIn: (game) => `Friends in ${game}`,
    tableLine: (code, size, max) => `Table ${code} · ${size}/${max}`,
    chatWith: (name) => `Chat with ${name}`,
    closeChat: "Close the chat",
    sayHello: (name) => `Say hello to ${name}.`,
    message: "Message",
    send: "Send",
    username: "Username",
    usernameOfFriend: "Username of the friend",
    tag: "Tag",
    tagOfFriend: "Tag of the friend",
    addFriendButton: "Add friend",
    invitations: "Invitations",
    invitesYou: "invites you",
    asksToJoinName: "asks to join",
    toJoinTheirGroup: "To join their group",
    yourGroup: "Your group",
    acceptJoinTable: "Accept and join the table",
    acceptJoinGroup: "Accept and join the group",
    letThemJoin: "Let them join",
    acceptTableOf: (name, game) => `Accept the invitation of ${name} to ${game}`,
    declineTableOf: (name, game) => `Decline the invitation of ${name} to ${game}`,
    declineInvitationOf: (name) => `Decline the invitation of ${name}`,
    acceptGroupOf: (name) => `Accept the invitation of ${name} to join their group`,
    declineGroupOf: (name) => `Decline the invitation of ${name} to join their group`,
    letJoin: (name) => `Let ${name} join your group`,
    declineJoinOf: (name) => `Decline the request of ${name} to join your group`,
    expired: "expired",
    underMinute: "under a minute left",
    minutesLeft: (n) => `${n} min left`,
    dismiss: "Dismiss",
    requestSent: "Friend request sent",
    wantsFriend: "Wants to be your friend",
    invitedToPlay: "Invited you to play",
    invitedToGroup: "Invited you to join their group",
    asksToJoin: "Asks to join your group",
  },
}

/** A list in a sentence, in `words`: "A", "A and B", "A, B and C". */
export const listOf = (items: readonly string[], words: Pick<UiWords, "and"> = UI_WORDS): string =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} ${words.and} ${items.at(-1)}` : (items[0] ?? "")
