-- The picture a member chose among the platform's characters (`user_metadata.pbgo_avatar`, one word: `packages/accounts/src/avatars.ts`) is the picture of their profile, before the one of their provider.
-- The profile follows the account by itself (`profile_follow_user`, 0015): choosing a character, or going back to the provider's picture, reaches it with no other change. The function only makes an address from a word of small letters, so what a member
-- writes in their own metadata can name nothing but a picture of this site, and a word that is no character shows the first letters of the name.
create or replace function public.profile_picture_of(p_meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when (p_meta ->> 'pbgo_avatar') ~ '^[a-z]{1,20}$' then 'https://playboardgamesonline.app/api/hub/avatar/' || (p_meta ->> 'pbgo_avatar')
    when s.c ~ '^https://' and char_length(s.c) <= 2048 then s.c
  end
  from (select coalesce(nullif(btrim(p_meta ->> 'avatar_url'), ''), nullif(btrim(p_meta ->> 'picture'), '')) as c) s
$$;
