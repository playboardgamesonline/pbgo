import { addEmailRoute } from "@pbgo/core/routes/api/hub/account/email/route"
import { emailCodeMail } from "@/lib/email-code-mail"

// A member with no e-mail address (Steam) adds one and a password to their account: it reads the session, sends an e-mail and writes the account, so never static
export const dynamic = "force-dynamic"

export const POST = addEmailRoute(emailCodeMail)
