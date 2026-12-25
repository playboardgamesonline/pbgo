import { gameRequest } from "@pbgo/core/lib/api"

// The browser's side of the newsletter (`/api/hub/newsletter`): whether the member gets it, the switch of the settings, and the box of the page that a new account sees first.

export type NewsletterState = { on: boolean; since: string | null }

/** Whether the member gets the newsletter. Throws `ApiClientError` with the platform's sentence. */
export const readNewsletter = (): Promise<NewsletterState> => gameRequest<NewsletterState>("/api/hub/newsletter")

/** Turns the newsletter on or off, from the settings or the first page of a new account (`signup`); `locale` is the language of the words the member read, which the server keeps its own copy of. Throws `ApiClientError` with the platform's sentence. */
export async function setNewsletter(on: boolean, locale: string, source: "settings" | "signup" = "settings"): Promise<void> {
  await gameRequest("/api/hub/newsletter", { method: "POST", body: JSON.stringify({ on, source, locale }) })
}
