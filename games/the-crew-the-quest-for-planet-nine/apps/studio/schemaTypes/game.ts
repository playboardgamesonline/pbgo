import { ThLargeIcon } from "@sanity/icons/ThLarge"
import { defineField, defineType } from "sanity"

// The pictures that are not on a card of a list or on a task token, one tab per family (p. 2): the mat the cards are laid on (optional: the box has none), the back the 40 large playing cards share and the back of
// the small task cards, the reminder card a crew member takes into their hand after communicating (p. 7: it looks different from every other card), and the tokens that are not task tokens, each side a picture
// of its own where the side tells something: the radio communication token (green, then red once used, pp. 6–7), the distress signal token (active, inactive, p. 13) and the commander token (p. 8). The logbook
// is not a picture of the table: the missions are the engine's.
export const game = defineType({
  name: "game",
  title: "Game",
  type: "document",
  icon: ThLargeIcon,
  groups: [
    { name: "board", title: "Board", default: true },
    { name: "backs", title: "Card backs" },
    { name: "reminders", title: "Reminder cards" },
    { name: "tokens", title: "Tokens" },
  ],
  fields: [
    defineField({ name: "mat", title: "Game mat", type: "image", group: "board" }),
    defineField({ name: "cardBack", title: "Card back", type: "image", group: "backs" }),
    defineField({ name: "taskCardBack", title: "Task card back", type: "image", group: "backs" }),
    defineField({ name: "reminderCard", title: "Reminder card", type: "image", group: "reminders" }),
    defineField({ name: "radioTokenGreen", title: "Radio communication token, green side", type: "image", group: "tokens" }),
    defineField({ name: "radioTokenRed", title: "Radio communication token, red side", type: "image", group: "tokens" }),
    defineField({ name: "distressTokenActive", title: "Distress signal token, active side", type: "image", group: "tokens" }),
    defineField({ name: "distressTokenInactive", title: "Distress signal token, inactive side", type: "image", group: "tokens" }),
    defineField({ name: "commanderToken", title: "Commander token", type: "image", group: "tokens" }),
  ],
  preview: { prepare: () => ({ title: "Game" }) },
})
