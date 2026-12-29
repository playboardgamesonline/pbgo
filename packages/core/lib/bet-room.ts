/** The foot of a bet (`BetMoment`: its sentence and its row of numbers; `airyFoot` when it is drawn `airy`), in pixels from the top of the window, with the air under it: in a window, and in the short window of a phone held sideways, whose row is smaller */
export const BET_ROW = { foot: 128, airyFoot: 165, shortFoot: 84, short: 480 }

/** The band at the top of a window `height` pixels tall that the row of a bet needs, as a share of the height: what a board that mounts `BetMoment` gives `fitCamera` as `headroom`, so that the numbers never cover the players across the table; `airy` as the game mounts it */
export const betRoom = (height: number, airy = false) => (height <= BET_ROW.short ? BET_ROW.shortFoot : airy ? BET_ROW.airyFoot : BET_ROW.foot) / height
