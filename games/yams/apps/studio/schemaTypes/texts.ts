import { createTexts } from "@pbgo/studio-kit"
import { defineField } from "sanity"
import { BOARD_WORD_TITLES } from "./constants"

/**
 * Shared texts (interface labels, victory phrases, error messages, the words of the engine) and the words of the Yam's board: its announcements, what the ticker says, the names of the boxes of the sheet
 * and one sentence for each event of the history (`BOARD_WORD_TITLES`).
 */
export const texts = createTexts(
  BOARD_WORD_TITLES.map(([name, title]) => defineField({ name, title, type: "localeString", group: "board" })),
  [{ name: "board", title: "Board" }],
)
