import { gameRequest } from "@pbgo/core/lib/api"

// The browser's side of the newsletter (`/api/hub/newsletter`): whether the member gets it, the switch of the settings, and the box of the sign-up claimed once the address is confirmed.

export type NewsletterState = { on: boolean; since: string | null }

/** Whether the member gets the newsletter. Throws `ApiClientError` with the platform's sentence. */
export const readNewsletter = (): Promise<NewsletterState> => gameRequest<NewsletterState>("/api/hub/newsletter")

/** Turns the newsletter on or off from the settings; `locale` is the language of the words the member read, which the server keeps its own copy of. Throws `ApiClientError` with the platform's sentence. */
export async function setNewsletter(on: boolean, locale: string): Promise<void> {
  await gameRequest("/api/hub/newsletter", { method: "POST", body: JSON.stringify({ on, source: "settings", locale }) })
}

/** The box ticked at sign-up, claimed once the code confirmed the address: a failure is not the visitor's to see (the settings let them turn it on), so it resolves whatever happens. */
export async function claimNewsletterAtSignup(): Promise<void> {
  try {
    await gameRequest("/api/hub/newsletter", { method: "POST", body: JSON.stringify({ on: true, source: "signup" }) })
  } catch {
    // Nothing: the sign-in goes on
  }
}
