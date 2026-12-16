import { postFriend } from "@pbgo/core/routes/api/hub/friends/route"
import { friendRequestMail } from "@/lib/friend-request-mail"

// A change of the friends of the signed-in member (PLT-23): it reads the visitor's session and writes the database, so never static. A request that waits e-mails the other member, unless they switched it off (`friendRequestMail`)
export const dynamic = "force-dynamic"

export const POST = postFriend("request", friendRequestMail)
