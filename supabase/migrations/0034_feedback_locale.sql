-- The language of the "It's fixed" e-mail (docs/accounts.md, "The e-mails"): kept with a bug report only when the player ticked "Tell me when it's fixed", so that the e-mail is written in the language of the device they reported from.
-- One of the platform's languages (`MAIL_LANGUAGES` of core), else nothing (English).

alter table public.feedback add column if not exists locale text;
