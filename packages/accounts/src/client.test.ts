import { AuthApiError, AuthRetryableFetchError, AuthWeakPasswordError } from "@supabase/supabase-js"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// The browser's Supabase client is a stub: what is under test is what this module asks of it, and what it does with the answer
const { createBrowserClient } = vi.hoisted(() => ({ createBrowserClient: vi.fn() }))
vi.mock("@supabase/ssr", () => ({ createBrowserClient }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
// Whether a change of language is on its way is the setter's to say: here it is a switch
const flags = vi.hoisted(() => ({ changing: false }))
vi.mock("./set-language", async (importOriginal) => ({ ...(await importOriginal<typeof import("./set-language")>()), isChangingLanguage: () => flags.changing }))

const session = { access_token: "token", user: { id: "u-1" } }

type Stub = {
  session?: unknown
  updateError?: unknown
  signIn?: { data: { user: unknown }; error: unknown }
  /** What the Auth server answers when it is asked for the user. */
  fresh?: unknown
  refreshError?: unknown
  /** The error the Auth server answers a sign-up, a code or a new code with. */
  verifyError?: unknown
  /** What the sign-up calls throw instead of answering. */
  throws?: unknown
  /** The identities the Auth server lists for the user, and the errors it answers the linking, the unlinking and the sign-out of other devices with. */
  identities?: { provider: string; id: string }[]
  identitiesError?: unknown
  linkError?: unknown
  unlinkError?: unknown
  signOutError?: unknown
}

/** A client that answers like Supabase Auth would; `auth` records the calls. */
function stubClient({
  session: current = session,
  updateError = null,
  signIn = { data: { user: null }, error: null },
  fresh = null,
  refreshError = null,
  verifyError = null,
  throws,
  identities = [],
  identitiesError = null,
  linkError = null,
  unlinkError = null,
  signOutError = null,
}: Stub = {}) {
  const answer = async <T>(value: T): Promise<T> => {
    if (throws !== undefined) throw throws
    return value
  }
  const auth = {
    getSession: vi.fn(async () => ({ data: { session: current } })),
    getUser: vi.fn(async () => ({ data: { user: fresh } })),
    refreshSession: vi.fn(async () => ({ data: {}, error: refreshError })),
    updateUser: vi.fn(async () => ({ data: {}, error: updateError })),
    signInWithPassword: vi.fn(async () => signIn),
    verifyOtp: vi.fn((_params: unknown) => answer({ data: { user: { id: "u-new" }, session: { access_token: "token" } }, error: verifyError })),
    getUserIdentities: vi.fn(async () => ({ data: identitiesError ? null : { identities }, error: identitiesError })),
    linkIdentity: vi.fn((_credentials: unknown) => answer({ data: {}, error: linkError })),
    unlinkIdentity: vi.fn((_identity: unknown) => answer({ data: {}, error: unlinkError })),
    signOut: vi.fn((_options: unknown) => answer({ error: signOutError })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
  }
  createBrowserClient.mockReturnValue({ auth })
  return auth
}

/** A fresh copy of the module: it keeps the client it made in a variable of its own. */
async function client() {
  vi.resetModules()
  return import("./client")
}

const cookieWrites: string[] = []

beforeEach(() => {
  createBrowserClient.mockReset()
  flags.changing = false
  cookieWrites.length = 0
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdef.supabase.co")
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
  vi.stubGlobal("document", {
    get cookie() {
      return ""
    },
    set cookie(line: string) {
      cookieWrites.push(line)
    },
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("saveLanguage", () => {
  it("merges the language into the account's metadata under the key that is ours, and nothing else", async () => {
    const auth = stubClient()
    const { saveLanguage } = await client()
    expect(await saveLanguage("fr")).toBe("saved")
    expect(auth.updateUser).toHaveBeenCalledTimes(1)
    // `data` is what Supabase Auth merges, key by key, into `user_metadata`: the name and the picture of the provider are not in it, so they are not touched
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { pbgo_locale: "fr" } })
  })

  it("keeps nothing when nobody is signed in, and does not ask the account", async () => {
    const auth = stubClient({ session: null })
    const { saveLanguage } = await client()
    expect(await saveLanguage("fr")).toBe("no-session")
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it("keeps nothing when the hub has no Supabase project", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
    const { saveLanguage } = await client()
    expect(await saveLanguage("fr")).toBe("no-session")
    expect(createBrowserClient).not.toHaveBeenCalled()
  })

  it("says so when the account could not be written", async () => {
    stubClient({ updateError: { message: "boom" } })
    const { saveLanguage } = await client()
    expect(await saveLanguage("fr")).toBe("failed")
  })
})

describe("signInWithPassword", () => {
  const signedIn = (metadata: Record<string, unknown>) => ({ data: { user: { id: "u-1", user_metadata: metadata } }, error: null })

  it("puts the language of the account in the cookie of this device, so that the first page it opens is drawn in it", async () => {
    stubClient({ signIn: signedIn({ full_name: "Oré", pbgo_locale: "ja" }) })
    const { signInWithPassword } = await client()
    expect(await signInWithPassword("ore@example.com", "secret")).toBeNull()
    expect(cookieWrites).toEqual(["pbgo-locale=ja; path=/; max-age=31536000; samesite=lax"])
  })

  it("leaves the cookie as it is when the account keeps no language yet (the sync claims one once the page is there)", async () => {
    stubClient({ signIn: signedIn({ full_name: "Oré", locale: "fr" }) })
    const { signInWithPassword } = await client()
    expect(await signInWithPassword("ore@example.com", "secret")).toBeNull()
    expect(cookieWrites).toEqual([])
  })

  it("writes no cookie when the sign-in fails", async () => {
    stubClient({ signIn: { data: { user: null }, error: { code: "invalid_credentials" } } })
    const { signInWithPassword } = await client()
    expect(await signInWithPassword("ore@example.com", "wrong")).toBe("That e-mail and that password do not go together.")
    expect(cookieWrites).toEqual([])
  })

  it("tells a closed account (the member deleted it, PLT-36: it is banned) like a wrong password, since the Auth server says it before it looks at the password, to anyone who knows the address", async () => {
    stubClient({ signIn: { data: { user: null }, error: { code: "user_banned" } } })
    const { signInWithPassword } = await client()
    expect(await signInWithPassword("ore@example.com", "secret")).toBe("That e-mail and that password do not go together.")
    expect(cookieWrites).toEqual([])
  })

  it("does not ask Supabase for a username it cannot look up", async () => {
    const auth = stubClient()
    const { signInWithPassword } = await client()
    expect(await signInWithPassword("ore", "secret")).toBe("Use your e-mail address for now: usernames are coming.")
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it("tells an account that was made and never confirmed to use its code, which only someone who knows its password hears", async () => {
    stubClient({ signIn: { data: { user: null }, error: { code: "email_not_confirmed" } } })
    const { signInWithPassword } = await client()
    expect(await signInWithPassword("ore@example.com", "right password")).toBe("Your e-mail address is not confirmed yet. Continue with your e-mail alone to get a new code.")
    expect(cookieWrites).toEqual([])
  })
})

describe("sendEmailCode and verifyEmailCode", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { location: { origin: "https://pbgo.test" } })
    vi.stubGlobal("document", { cookie: "" })
  })

  it("asks for a code for any address, making the account when there is none", async () => {
    const signInWithOtp = vi.fn(async (_asked: unknown) => ({ error: null }))
    vi.mocked(createBrowserClient).mockReturnValue({ auth: { signInWithOtp } } as never)
    expect(await (await client()).sendEmailCode("ana@example.com", "/game/trio", "fr")).toEqual({ status: "sent" })
    expect(signInWithOtp).toHaveBeenCalledWith({ email: "ana@example.com", options: { shouldCreateUser: true, data: { pbgo_locale: "fr" }, emailRedirectTo: "https://pbgo.test/game/trio" } })
  })

  it("tells a new account from a member, and a closed account from a wrong code", async () => {
    const verifyOtp = vi.fn()
    vi.mocked(createBrowserClient).mockReturnValue({ auth: { verifyOtp } } as never)
    const { verifyEmailCode } = await client()
    const now = "2026-12-25T12:00:00Z"
    verifyOtp.mockResolvedValueOnce({ data: { user: { email_confirmed_at: now, last_sign_in_at: now } }, error: null })
    expect(await verifyEmailCode("ana@example.com", "123456")).toEqual({ status: "signed-in", newAccount: true })
    verifyOtp.mockResolvedValueOnce({ data: { user: { email_confirmed_at: "2026-11-01T12:00:00Z", last_sign_in_at: now } }, error: null })
    expect(await verifyEmailCode("ana@example.com", "123456")).toEqual({ status: "signed-in", newAccount: false })
    verifyOtp.mockResolvedValueOnce({ data: {}, error: new AuthApiError("User is banned", 403, "user_banned") })
    expect(await verifyEmailCode("ana@example.com", "123456")).toEqual({ status: "closed" })
    verifyOtp.mockResolvedValueOnce({ data: {}, error: new AuthApiError("expired", 403, "otp_expired") })
    expect(await verifyEmailCode("ana@example.com", "123456")).toMatchObject({ status: "failed" })
  })
})

describe("renewIfLanguageChanged", () => {
  const user = (language?: string) => ({ id: "u-1", user_metadata: language ? { full_name: "Oré", pbgo_locale: language } : { full_name: "Oré" } })
  const held = (language?: string) => ({ access_token: "token", user: user(language) })

  it("renews the session when the account holds another language than the session does: a change made on another device", async () => {
    const auth = stubClient({ fresh: user("ja"), session: held("fr") })
    const { renewIfLanguageChanged } = await client()
    expect(await renewIfLanguageChanged()).toBe(true)
    expect(auth.getUser).toHaveBeenCalledTimes(1)
    expect(auth.refreshSession).toHaveBeenCalledTimes(1)
  })

  it("renews it when the account has lost its language, or got one, that the session does not hold", async () => {
    const lost = stubClient({ fresh: user(), session: held("fr") })
    expect(await (await client()).renewIfLanguageChanged()).toBe(true)
    expect(lost.refreshSession).toHaveBeenCalledTimes(1)
    const got = stubClient({ fresh: user("de"), session: held() })
    expect(await (await client()).renewIfLanguageChanged()).toBe(true)
    expect(got.refreshSession).toHaveBeenCalledTimes(1)
  })

  it("does nothing when the account and the session agree, which is nearly always: one request, no renewal", async () => {
    for (const language of ["ja", undefined]) {
      const auth = stubClient({ fresh: user(language), session: held(language) })
      expect(await (await client()).renewIfLanguageChanged()).toBe(false)
      expect(auth.getUser).toHaveBeenCalledTimes(1)
      expect(auth.refreshSession).not.toHaveBeenCalled()
    }
  })

  it("does nothing when the Auth server does not answer with a user, or nobody is signed in", async () => {
    const offline = stubClient({ fresh: null, session: held("fr") })
    expect(await (await client()).renewIfLanguageChanged()).toBe(false)
    expect(offline.refreshSession).not.toHaveBeenCalled()
    const nobody = stubClient({ fresh: user("ja"), session: null })
    expect(await (await client()).renewIfLanguageChanged()).toBe(false)
    expect(nobody.refreshSession).not.toHaveBeenCalled()
  })

  it("waits while a change of language is on its way: the account is being written, the session is not behind", async () => {
    const auth = stubClient({ fresh: user("ja"), session: held("fr") })
    flags.changing = true
    expect(await (await client()).renewIfLanguageChanged()).toBe(false)
    expect(auth.refreshSession).not.toHaveBeenCalled()
  })

  it("says so when the session could not be renewed", async () => {
    stubClient({ fresh: user("ja"), session: held("fr"), refreshError: { message: "boom" } })
    expect(await (await client()).renewIfLanguageChanged()).toBe(false)
  })

  it("does nothing without a Supabase project", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
    expect(await (await client()).renewIfLanguageChanged()).toBe(false)
    expect(createBrowserClient).not.toHaveBeenCalled()
  })
})

describe("the changes of an account (PLT-111)", () => {
  it("keeps the nickname under the key that is ours, and takes it away with null", async () => {
    const auth = stubClient()
    const { saveNickname } = await client()
    expect(await saveNickname("Marly")).toEqual({ status: "done" })
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_nickname: "Marly" } })
    expect(await saveNickname(null)).toEqual({ status: "done" })
    // `null` is how Supabase Auth deletes a key of `user_metadata`
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_nickname: null } })
  })

  it("keeps one preference under its own key and leaves the others to the merge", async () => {
    const auth = stubClient()
    const { savePreference } = await client()
    expect(await savePreference("hideHistory", true)).toEqual({ status: "done" })
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_hide_history: true } })
    await savePreference("notifyTurn", false)
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_notify_turn: false } })
  })

  it("keeps a choice of words under its own key as well: how the time is written and whether the motion is reduced", async () => {
    const auth = stubClient()
    const { savePreference } = await client()
    await savePreference("timeFormat", "24h")
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_time_format: "24h" } })
    await savePreference("reduceMotion", "always")
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_reduce_motion: "always" } })
    await savePreference("reduceTransparency", "never")
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_reduce_transparency: "never" } })
  })

  it("keeps the country under the key that is ours, and takes it away with null", async () => {
    const auth = stubClient()
    const { saveCountry } = await client()
    expect(await saveCountry("FR")).toEqual({ status: "done" })
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_country: "FR" } })
    await saveCountry(null)
    expect(auth.updateUser).toHaveBeenLastCalledWith({ data: { pbgo_country: null } })
  })

  it("has no writer of the date of birth: it is declared to the server and kept where the member cannot write (PLT-125)", async () => {
    expect(await client()).not.toHaveProperty("saveBirthdate")
  })

  it("asks for a new address with a link that comes back through the callback, which sends the member on to the settings", async () => {
    const auth = stubClient()
    vi.stubGlobal("window", { location: { origin: "https://playboardgamesonline.app" } })
    const { changeEmail } = await client()
    expect(await changeEmail("new@example.com")).toEqual({ status: "done" })
    // The link carries a one-time code (the call is a PKCE one), which only `/auth/callback` exchanges for the session
    expect(auth.updateUser).toHaveBeenCalledWith({ email: "new@example.com" }, { emailRedirectTo: "https://playboardgamesonline.app/auth/callback?next=%2Fme%2Fsettings%2Faccount" })
  })

  it("sets the password", async () => {
    const auth = stubClient()
    const { changePassword } = await client()
    expect(await changePassword("a long enough password")).toEqual({ status: "done" })
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "a long enough password" })
  })

  it("asks nothing of the account when nobody is signed in, whatever the change", async () => {
    const auth = stubClient({ session: null })
    const { saveNickname, savePreference, saveCountry, changeEmail, changePassword, linkProvider, unlinkProvider, signOutOtherDevices } = await client()
    vi.stubGlobal("window", { location: { origin: "https://playboardgamesonline.app" } })
    const outcomes = await Promise.all([saveNickname("Marly"), savePreference("hideHistory", true), savePreference("reduceMotion", "never"), saveCountry("FR"), changeEmail("a@example.com"), changePassword("long enough password"), linkProvider("google"), unlinkProvider("google"), signOutOtherDevices()])
    for (const outcome of outcomes) expect(outcome).toEqual({ status: "no-session" })
    expect(auth.updateUser).not.toHaveBeenCalled()
    expect(auth.linkIdentity).not.toHaveBeenCalled()
    expect(auth.unlinkIdentity).not.toHaveBeenCalled()
    expect(auth.signOut).not.toHaveBeenCalled()
  })

  it("says it is not available when the hub has no Supabase project", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
    const { saveNickname } = await client()
    expect(await saveNickname("Marly")).toEqual({ status: "failed", message: "This is not available here." })
    expect(createBrowserClient).not.toHaveBeenCalled()
  })

  it("tells a refusal in plain words, never in Supabase's", async () => {
    stubClient({ updateError: new AuthApiError("New password should be different from the old password.", 422, "same_password") })
    const { changePassword } = await client()
    expect(await changePassword("a long enough password")).toEqual({ status: "failed", message: "Choose a password that is different from the one you have." })
  })

  it("tells a network that is down, and a call that throws, as outcomes and not as exceptions", async () => {
    stubClient({ updateError: new AuthRetryableFetchError("Failed to fetch", 0) })
    expect(await (await client()).saveNickname("Marly")).toEqual({ status: "failed", message: "We could not reach the server. Check your connection and try again." })
    stubClient({ throws: new AuthRetryableFetchError("Failed to fetch", 0) })
    vi.stubGlobal("window", { location: { origin: "https://playboardgamesonline.app" } })
    expect(await (await client()).linkProvider("discord")).toEqual({ status: "failed", message: "We could not reach the server. Check your connection and try again." })
  })

  it("links a provider with a way back through the callback to the settings", async () => {
    const auth = stubClient()
    vi.stubGlobal("window", { location: { origin: "https://playboardgamesonline.app" } })
    const { linkProvider } = await client()
    expect(await linkProvider("discord")).toEqual({ status: "done" })
    expect(auth.linkIdentity).toHaveBeenCalledWith({ provider: "discord", options: { redirectTo: "https://playboardgamesonline.app/auth/callback?next=%2Fme%2Fsettings%2Faccount" } })
  })

  it("tells that linking is off in the project, in its own words", async () => {
    stubClient({ linkError: new AuthApiError("Manual linking is disabled", 400, "manual_linking_disabled") })
    vi.stubGlobal("window", { location: { origin: "https://playboardgamesonline.app" } })
    expect(await (await client()).linkProvider("google")).toEqual({ status: "failed", message: "Linking another service is not available right now." })
  })

  it("unlinks the identity of the provider that the account holds, and that one alone", async () => {
    const auth = stubClient({
      identities: [
        { provider: "email", id: "i-1" },
        { provider: "google", id: "i-2" },
      ],
    })
    const { unlinkProvider } = await client()
    expect(await unlinkProvider("google")).toEqual({ status: "done" })
    expect(auth.unlinkIdentity).toHaveBeenCalledWith({ provider: "google", id: "i-2" })
  })

  it("does not unlink a provider that is not linked", async () => {
    const auth = stubClient({ identities: [{ provider: "email", id: "i-1" }] })
    const { unlinkProvider } = await client()
    const outcome = await unlinkProvider("twitch")
    expect(outcome.status).toBe("failed")
    expect(auth.unlinkIdentity).not.toHaveBeenCalled()
  })

  it("tells that the last way in cannot be taken away", async () => {
    stubClient({ identities: [{ provider: "google", id: "i-2" }], unlinkError: new AuthApiError("Single identity cannot be deleted", 400, "single_identity_not_deletable") })
    expect(await (await client()).unlinkProvider("google")).toEqual({ status: "failed", message: "You need at least one way to sign in. Add another one first." })
  })

  it("signs the other devices out, and keeps this one", async () => {
    const auth = stubClient()
    const { signOutOtherDevices } = await client()
    expect(await signOutOtherDevices()).toEqual({ status: "done" })
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" })
  })

  it("keeps the strings of a weak password to the words of the settings", async () => {
    stubClient({ updateError: new AuthWeakPasswordError("Password is too weak", 422, ["length"]) })
    expect(await (await client()).changePassword("short")).toEqual({ status: "failed", message: "That password is too weak. Choose a longer one." })
  })
})
