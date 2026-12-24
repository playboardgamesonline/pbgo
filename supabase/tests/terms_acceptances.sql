-- The versions of the terms a member accepted (migration 0038): what the table accepts and refuses, who may read it, that it goes with the account, and that a consent to the newsletter can come from the window of the terms.
--
-- Run it on `pbgo-preview` once the migrations are applied (the Supabase MCP's `execute_sql`, or the SQL editor). It is one `DO` block that ends with `RAISE EXCEPTION 'RESULT …'`: everything it writes is rolled back with the block, and the message is the answer. Every check prints `ok` or `FAIL`. Never on production.

DO $do$
declare
  ua uuid := '00000000-0000-4000-8000-0000000000f8';
  r text := '';
  n integer;
begin
  create function pg_temp.check_that(p_name text, p_ok boolean) returns text language sql as $f$
    select case when coalesce(p_ok, false) then 'ok ' else 'FAIL ' end || p_name || '; '
  $f$;
  create function pg_temp.refused_with(p_sql text, p_state text) returns boolean language plpgsql as $f$
  begin
    execute p_sql;
    return false;
  exception when others then
    return sqlstate = p_state;
  end
  $f$;

  insert into auth.users (id, email, created_at, last_sign_in_at) values (ua, 'terms-a@example.test', now(), now());

  insert into public.terms_acceptances (user_id, version, locale) values (ua, '2026-12-28', 'fr'), (ua, '2027-06-01', 'fr');
  select count(*) into n from public.terms_acceptances where user_id = ua;
  r := r || pg_temp.check_that('each version keeps its row', n = 2);
  r := r || pg_temp.check_that('a version is accepted once', pg_temp.refused_with(format('insert into public.terms_acceptances (user_id, version, locale) values (%L, ''2026-12-28'', ''fr'')', ua), '23505'));
  r := r || pg_temp.check_that('a version is a day', pg_temp.refused_with(format('insert into public.terms_acceptances (user_id, version, locale) values (%L, ''new'', ''fr'')', ua), '23514'));

  insert into public.marketing_consents (user_id, source, consent_text) values (ua, 'terms', 'Yes');
  r := r || pg_temp.check_that('the newsletter can be agreed to in the window of the terms', exists (select 1 from public.marketing_consents where user_id = ua and source = 'terms'));
  r := r || pg_temp.check_that('no other place', pg_temp.refused_with(format('update public.marketing_consents set source = ''elsewhere'' where user_id = %L', ua), '23514'));

  r := r || pg_temp.check_that('a browser reads nothing', not has_table_privilege('anon', 'public.terms_acceptances', 'select') and not has_table_privilege('authenticated', 'public.terms_acceptances', 'select'));

  delete from auth.users where id = ua;
  r := r || pg_temp.check_that('it goes with the account', not exists (select 1 from public.terms_acceptances where user_id = ua));

  raise exception 'RESULT %', r;
end
$do$;
