import { handle } from "../../../../server/api"
import { PLATFORM_FEEDBACK, receiveFeedback } from "../../feedback/route"

/**
 * The contact form of a news (`newsContact`): an address and a message, sent to the platform. It goes through the checks and limits of a game's
 * feedback (same origin, a honeypot, per IP and per hour) and is kept in the same table with the game `platform`, where the gamemaster's
 * Feedback page reads it, under the same retention.
 */
export const POST = handle(async (request: Request) => receiveFeedback(request, PLATFORM_FEEDBACK))
