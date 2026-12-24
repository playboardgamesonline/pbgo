import { NextResponse, type NextRequest } from "next/server"
import { DEMO_COOKIE, demoAllowed } from "@pbgo/accounts/demo"
import { hasSessionCookie, updateSession } from "@pbgo/accounts/proxy"
import { localeOfPath } from "@/lib/i18n/locales"

// Runs before the pages of a signed-in visitor: it renews their session (`@pbgo/accounts/proxy`) and sends a visitor who is not signed in to the sign-in,
// which brings them back to the page they asked for. Only the pages of an account, the sign-in and sign-up themselves and the front page: the hub's other public pages and every game stay
// static, and no request to them touches the accounts. (Each page checks again: `requireAccount`.) The settings window over a game's screen (`/settings/**`, `GAME_SETTINGS_PATH`) is a request of a signed-in visitor
// too, made from a page that never went through here: it renews the session like the rest of the account, and a visitor who is not signed in is sent to the sign-in by its own page.
// The visitor's language is not synced here: the claims of the token keep the account's metadata as it was when the token was issued, up to an hour ago, so rewriting the cookie
// from them would undo a choice made a minute before; the pages that would need it are not matched; and a device meets an account at its sign-in (`/auth/callback`,
// `signInWithPassword`) and in the browser afterwards (`LanguageSync`). See "The visitor's language" in docs/accounts.md.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const demo = demoAllowed() && request.cookies.get(DEMO_COOKIE)?.value === "1"
  // The front page in any language (`/`, `/fr`, `/ja`…): the logo of a page in French leads to `/fr`, which must take a member home as `/` does
  if (localeOfPath(pathname).path === "/") return frontPage(request, demo)

  const { response, signedIn } = await updateSession(request)
  if (!signedIn && !demo && (pathname.startsWith("/me") || pathname === "/career")) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname + search)}`, request.url))
  }
  return response
}

/**
 * The front page: a member is sent to their home (`/play`), anybody else gets the public home, which stays the static page. A visitor with no session cookie, the crawlers included, goes straight through without
 * a call to anything. One with a session cookie has it renewed (the redirect carries the new cookies) and, if it holds, goes to the member home: "holds" means that the Auth server still knows the session (`confirm`), since the member home sends a visitor it
 * does not know back here, and a session that was ended elsewhere (the second step was turned on, the other devices were signed out) would otherwise bounce between the two for as long as its token lives; a session it does not know has its cookies
 * taken off and sees the public home. It is a redirect and not a rewrite that would show the member home at `/`: in
 * development the page of `/` is tracked by the hot reload as the public home, so a different page served at that address made the browser reload for ever.
 */
async function frontPage(request: NextRequest, demo: boolean) {
  if (!demo && !hasSessionCookie(request.cookies.getAll().map((cookie) => cookie.name))) return NextResponse.next()
  const { response, signedIn } = await updateSession(request, { confirm: true })
  if (!signedIn && !demo) return response
  const toHome = NextResponse.redirect(new URL("/play", request.url))
  for (const cookie of response.cookies.getAll()) toHome.cookies.set(cookie)
  // The answer depends on who asks: nothing may keep it for somebody else
  toHome.headers.set("Cache-Control", "private, no-store")
  return toHome
}

export const config = { matcher: ["/", "/:lang(fr|es|de|zh|ja|ru|ar|bn|hi|pt|ko)", "/me/:path*", "/career", "/settings/:path*", "/login", "/signup", "/:lang(fr|es|de|zh|ja|ru|ar|bn|hi|pt|ko)/login", "/:lang(fr|es|de|zh|ja|ru|ar|bn|hi|pt|ko)/signup"] }
