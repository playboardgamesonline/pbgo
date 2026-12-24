-- The chat of a table is a private Realtime channel (`chat:<game>:<code>`): a browser may read it, and only the server, with its service key, writes to it. There is a policy to read and none to write, so nobody can speak in the name of
-- another player. The other channels stay public: the ping that says a table changed carries its version alone, and the loading bar is what each browser says of itself. Row level security is on for `realtime.messages` in every project.
drop policy if exists "The chat of a table is read by anybody who has its code" on realtime.messages;
create policy "The chat of a table is read by anybody who has its code" on realtime.messages
  for select to anon, authenticated
  using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) like 'chat:%');
