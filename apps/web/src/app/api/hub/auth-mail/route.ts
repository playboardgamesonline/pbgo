import { authMailRoute } from "@pbgo/core/routes/api/hub/auth-mail/route"
import { CONTACT, MAIL_FROM, SITE_NAME, SITE_URL } from "@/site"

// Supabase Auth's Send Email hook (the sign-up's code, the change of address): signed, read per request
export const dynamic = "force-dynamic"

export const POST = authMailRoute({
  siteName: SITE_NAME,
  contact: CONTACT,
  from: MAIL_FROM,
  origin: SITE_URL,
  supabaseUrl: process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
})
