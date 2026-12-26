import "server-only"
import type { Account, AnyProvider } from "@pbgo/accounts"
import { supabaseAuthConfig } from "@pbgo/accounts/config"
import { signInProviders } from "@pbgo/accounts/server"

/** What the window that offers an account to a guest who opens or joins a table can offer (`useAccountAsk`): the providers of the sign-in, or null for a member, and where there are no accounts, since nobody is asked then. */
export const accountOffer = async (account: Account | null): Promise<AnyProvider[] | null> => (account || supabaseAuthConfig() === null ? null : signInProviders())
