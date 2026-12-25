import cardsSheet from "./title/cards.webp"
import cardsStill from "./title/cards-still.webp"
import coinSheet from "./title/coin.webp"
import coinStill from "./title/coin-still.webp"
import dieSheet from "./title/die.webp"
import dieStill from "./title/die-still.webp"
import suitsSheet from "./title/suits.webp"
import suitsStill from "./title/suits-still.webp"

// The four clips of the home's title, drawn in Blender (`scripts/visuals/title.py`, packed by `title.sh`). A clip is a sheet of pictures with a transparent ground, read from the left to the right and from the top to the
// bottom, and not a video file: no one format of video keeps its transparency in Chrome, Safari and Firefox alike, and a picture does in all of them.

type ClipName = "die" | "coin" | "suits" | "cards"

type Clip = {
  /** The first picture alone, which the page shows at once. */
  still: string
  sheet: string
  /** The size of a picture of the sheet, in pixels, and how many there are on a line. */
  width: number
  height: number
  columns: number
  frames: number
  /** The moves of the clip, played in turn, each starting on the pose the one before ends on: how many pictures each has. */
  moves: number
}

const FPS = 30
const COLUMNS = 8

const CLIPS: Record<ClipName, Clip> = {
  die: { still: dieStill.src, sheet: dieSheet.src, width: 324, height: 630, columns: COLUMNS, frames: 79, moves: 1 },
  coin: { still: coinStill.src, sheet: coinSheet.src, width: 304, height: 304, columns: COLUMNS, frames: 60, moves: 1 },
  suits: { still: suitsStill.src, sheet: suitsSheet.src, width: 256, height: 256, columns: COLUMNS, frames: 78, moves: 1 },
  cards: { still: cardsStill.src, sheet: cardsSheet.src, width: 256, height: 256, columns: COLUMNS, frames: 42, moves: 1 },
}

/** The picture to show `seconds` after a move began, and whether the move is over (it then stays on its last picture). */
function frameAt(clip: Pick<Clip, "frames" | "moves">, move: number, seconds: number): { frame: number; over: boolean } {
  const length = clip.frames / clip.moves
  const step = Math.max(0, Math.floor(seconds * FPS))
  return { frame: (move % clip.moves) * length + Math.min(step, length - 1), over: step >= length - 1 }
}

export { CLIPS, frameAt }
export type { Clip, ClipName }
