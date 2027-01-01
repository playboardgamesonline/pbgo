import "server-only"
import { type MemberIn, signInOf } from "../lib/audience"
import { hiddenMembers } from "./dashboard"
import { everyRow } from "./every-row"
import { supabaseAdmin } from "./supabase"

/** How many accounts Supabase Auth gives at once, and the pages read at the most. */
const PER_PAGE = 1000
const MAX_PAGES = 20

type ProfileRow = { user_id: string; pronouns: string | null; country: string | null; city_country: string | null; languages: string[] | null; bio: string | null; favorite_games: string[] | null; private_profile: boolean }

async function loadAccounts() {
  const accounts = new Map<string, { app: Record<string, unknown>; meta: Record<string, unknown> }>()
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await supabaseAdmin().auth.admin.listUsers({ page, perPage: PER_PAGE })
    if (error) throw error
    for (const u of data.users) accounts.set(u.id, { app: u.app_metadata ?? {}, meta: u.user_metadata ?? {} })
    if (data.users.length < PER_PAGE) break
  }
  return accounts
}

/** Every member, for the counts of the Audience page (`lib/audience.ts`), without the owner's test accounts and with nothing that says who they are. */
export async function loadMembersAudience(): Promise<MemberIn[]> {
  const db = supabaseAdmin()
  const [accounts, profiles, seats, friendships, consents] = await Promise.all([
    loadAccounts(),
    everyRow<ProfileRow>((from, to) => db.from("profiles").select("user_id, pronouns, country, city_country, languages, bio, favorite_games, private_profile").order("user_id").range(from, to)),
    everyRow<{ user_id: string }>((from, to) => db.from("game_participants").select("user_id").not("user_id", "is", null).neq("outcome", "abandoned").order("game_result_id").order("seat").range(from, to)),
    everyRow<{ user_a: string; user_b: string }>((from, to) => db.from("friendships").select("user_a, user_b").order("user_a").order("user_b").range(from, to)),
    everyRow<{ user_id: string }>((from, to) => db.from("marketing_consents").select("user_id").is("withdrawn_at", null).order("user_id").range(from, to)),
  ])
  const played = new Set(seats.map((s) => s.user_id))
  const newsletter = new Set(consents.map((c) => c.user_id))
  const friends = new Map<string, number>()
  for (const f of friendships) for (const id of [f.user_a, f.user_b]) friends.set(id, (friends.get(id) ?? 0) + 1)
  const hidden = hiddenMembers()
  return profiles
    .filter((p) => !hidden.has(p.user_id.toLowerCase()))
    .map((p): MemberIn => {
      const account = accounts.get(p.user_id)
      const locale = account?.meta.pbgo_locale
      return {
        pronouns: p.pronouns,
        country: p.city_country ?? p.country,
        languages: p.languages ?? [],
        bio: Boolean(p.bio),
        favorites: Boolean(p.favorite_games?.length),
        privateProfile: p.private_profile,
        privateActivity: account?.meta.pbgo_hide_history === true,
        siteLanguage: typeof locale === "string" && locale ? locale : null,
        signIn: account ? signInOf(account.app) : [],
        played: played.has(p.user_id),
        friends: friends.get(p.user_id) ?? 0,
        newsletter: newsletter.has(p.user_id),
      }
    })
}
