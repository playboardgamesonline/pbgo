/** The pages nothing of the site's own comes up on (the survey, the window of the new terms): the sign-in and its steps, the first page of a new account, the legal pages and the docs (read, not used), the settings (a window of their own). The path is without its language. */
const QUIET_PAGES = ["/login", "/signup", "/auth", "/logout", "/legal", "/privacy", "/terms", "/docs", "/me/welcome", "/me/settings", "/me/space/settings", "/settings"]

export const quietPage = (path: string) => QUIET_PAGES.some((page) => path === page || path.startsWith(`${page}/`))
