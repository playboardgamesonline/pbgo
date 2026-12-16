# The e-mails of the site

Written by `packages/core/lib/mail-templates.ts` (`UPDATE_MAIL_TEMPLATES=1 pnpm --filter @pbgo/core test mail-templates` writes them again): never edit them by hand. Every e-mail is sent by Loops. docs/accounts.md, "The e-mails".

## The templates in Loops (`loops/`)

One transactional e-mail per row, its body `loops/<name>.lmx`, its sender `Play Board Games Online <no-reply@mail.playboardgamesonline.app>`, its reply-to `hey@playboardgamesonline.app`. `pnpm mail:push` (needs `LOOPS_API_KEY`) makes each one in Loops or updates it, publishes it and writes its id in `packages/core/lib/mail-template-ids.json`; run it again after any change of the words of an e-mail, then commit the ids and `emails/`.

| Name | In Loops | Sent by | Subject | Variables | Id |
| --- | --- | --- | --- | --- | --- |
| `account-closed` | Account closed | our code | `{data.subject}` | `subject`, `preheader`, `title`, `greeting`, `closed`, `chance`, `button`, `after`, `notYou`, `questions`, `link` | `cmxl9a6ts0min0kyro2cl8x3n` |
| `email-code` | Code to add an address | our code | `{data.subject}` | `subject`, `preheader`, `title`, `greeting`, `lead`, `notYou`, `questions`, `code` | `cmxl9a7bh0n0k0kyym8n4tlma` |
| `game-launch` | Game is live | our code | `{data.subject}` | `subject`, `preheader`, `title`, `greeting`, `news`, `button`, `why`, `others`, `questions`, `link` | `cmxl9a7ha0mk90lxn4tp8kilp` |
| `feedback-fixed` | Reported bug fixed | our code | `{data.subject}` | `subject`, `preheader`, `title`, `greeting`, `news`, `quote`, `button`, `why`, `questions`, `link` | `cmxlaufj00neh0ky6p2cfti7z` |
| `friend-request` | Friend request | our code | `{data.subject}` | `subject`, `preheader`, `title`, `greeting`, `news`, `button`, `why`, `questions`, `link` | `cmxqfalj400k80k2imr4sgk58` |
| `confirm-signup` | Confirm signup | Supabase Auth | `{data.subject}` | `subject`, `preheader`, `title`, `lead`, `code`, `orClick`, `button`, `link`, `notYou`, `questions` | `cmxl9a80k0mqo0kyk1lnmfx5m` |
| `change-email` | Change email address | Supabase Auth | `{data.subject}` | `subject`, `preheader`, `title`, `lead`, `button`, `link`, `notYou`, `questions` | `cmxl9a8g60msq0k0o4mcxkbm8` |

## The templates of Supabase Auth (`supabase/`)

In each Supabase project (`pbgo-preview`, then production): Authentication › Emails › SMTP Settings on Loops (host `smtp.loops.so`, port 587, user `loops`, password a key of Loops), then each file below pasted whole as the body of its template (one JSON per language: Supabase picks the account's). Its subject is not used.

- Confirm signup: `supabase/confirm-signup.tmpl`
- Magic Link: `supabase/magic-link.tmpl`
- Change Email Address: `supabase/change-email.tmpl`
