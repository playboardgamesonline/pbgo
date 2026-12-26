// The demo account of development: a way to see the pages of a signed-in visitor on a machine where no provider is set up (docs/accounts.md). It is
// a cookie that a development server alone honours (`/auth/demo` sets it, and answers 404 in a build), and the account it stands for is not in any
// database. Pure, so that the server, the browser and the tests read it the same way.

import type { Account } from "./account"
import { avatarPath } from "./avatars"
import { DEFAULT_PREFERENCES } from "./preferences"

/** The cookie that says the visitor is the demo account. Readable by the browser, since it holds nothing. */
export const DEMO_COOKIE = "pbgo_demo_account"

/** The demo account: a name, one of the platform's characters, a made-up address, a country and a date of birth that are made up too, a way in by e-mail and another through Google, and the default preferences, so that the pages of the settings can be seen with something in them. */
export const DEMO_ACCOUNT: Account = {
  id: "demo",
  nickname: "Oré",
  email: "ore@example.com",
  // From the site it is on and not from production, so that it is there offline
  avatarUrl: avatarPath("fox"),
  avatar: "fox",
  providerAvatarUrl: null,
  provider: null,
  createdAt: "2026-10-01T09:00:00.000Z",
  language: null,
  preferences: DEFAULT_PREFERENCES,
  aidsOff: null,
  country: "FR",
  linked: [
    { provider: "email", detail: "ore@example.com" },
    { provider: "google", detail: "ore@example.com" },
  ],
  secondStep: [],
}

/** The tag of the demo account, which is in no database. */
export const DEMO_TAG = 1

/** The games the demo account starred, made up like the rest: games of the hub's catalog, some of them on its profile and some not, so that the marks and the suggestions of the Edit profile window can be seen. */
export const DEMO_STARRED: readonly string[] = ["trio", "hanabi", "odin", "skull-king"]

/** Whether an account is the demo account of development: its id is not a UUID, which is what every id of Supabase Auth is, so no real account can have it. */
export const isDemoAccount = (account: Pick<Account, "id">): boolean => account.id === DEMO_ACCOUNT.id

/** Whether this code runs in development: the one case where the demo account exists. Inlined by the build, so a production bundle holds none of it. */
export const demoAllowed = (): boolean => process.env.NODE_ENV !== "production"
