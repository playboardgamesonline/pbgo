/** The foot of a bet (`BetMoment`: its sentence and its row of numbers), in pixels from the top of the window, with the air under it: in a window, and in the short window of a phone held sideways, whose row is smaller */
export const BET_ROW = { foot: 125, shortFoot: 80, short: 480 }

/** The band at the top of a window `height` pixels tall that the row of a bet needs, as a share of the height: what a board that mounts `BetMoment` gives `fitCamera` as `headroom`, so that the numbers never cover the players across the table */
export const betRoom = (height: number) => (height <= BET_ROW.short ? BET_ROW.shortFoot : BET_ROW.foot) / height
