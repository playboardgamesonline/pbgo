# The e-mails of the site

Written by `packages/core/lib/mail-templates.ts` (`UPDATE_MAIL_TEMPLATES=1 pnpm --filter @pbgo/core test mail-templates` writes them again): never edit them by hand. Every e-mail is sent by Loops. docs/accounts.md, "The e-mails".

## The templates in Loops (`loops/`)

One transactional e-mail per row, in Loops (Transactional › New): its content is `loops/<name>/index.mjml` uploaded as a ZIP in the editor ("Code"), its subject the one below, its sender `Play Board Games Online <no-reply@mail.playboardgamesonline.app>`, its reply-to `hey@playboardgamesonline.app`, every variable required. Once published, its id goes into `MAIL_TEMPLATE_IDS`.

| Name | In Loops | Sent by | Subject | Variables | Id |
| --- | --- | --- | --- | --- | --- |
| `account-closed` | Account closed | our code | `Your Play Board Games Online account is closed` | `greeting`, `link`, `until` | not made yet |
| `email-code` | Code to add an address | our code | `{DATA_VARIABLE:code} is your Play Board Games Online code` | `greeting`, `code` | not made yet |
| `game-launch` | Game is live | our code | `{DATA_VARIABLE:game} is live on Play Board Games Online` | `greeting`, `game`, `link` | not made yet |
| `confirm-signup` | Confirm signup | Supabase Auth | `{DATA_VARIABLE:code} is your Play Board Games Online code` | `code`, `link` | not made yet |
| `change-email` | Change email address | Supabase Auth | `Confirm your new Play Board Games Online address` | `email`, `newEmail`, `link` | not made yet |

## The templates of Supabase Auth (`supabase/`)

In each Supabase project (`pbgo-preview`, then production): Authentication › Emails › SMTP Settings on Loops (host `smtp.loops.so`, port 587, user `loops`, password a key of Loops), then each file below pasted as the body of its template. Its subject is not used.

- Confirm signup: `supabase/confirm-signup.json`
- Magic Link: `supabase/magic-link.json`
- Change Email Address: `supabase/change-email.json`
