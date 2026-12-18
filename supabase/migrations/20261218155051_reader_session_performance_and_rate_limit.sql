begin;
create index reader_messages_by_member on reader_online.messages (session_id, user_id);
alter table reader_online.sessions add column created_at timestamptz not null default clock_timestamp();
create index reader_sessions_host_created on reader_online.sessions (host_id, created_at desc);
create or replace function reader_online.create_session(
  session uuid, book_name text, reading_text text, start_time timestamptz, material_link text
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare actor uuid := auth.uid();
  profile_name text := reader_online.require_profile();
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 741087));
  if exists (select 1 from reader_online.sessions s where s.id = session and s.host_id = actor) then return session; end if;
  if not isfinite(start_time) or start_time <= now() then
    raise exception 'Choose a future start time.' using errcode = '22023';
  end if;
  if (select count(*) from reader_online.sessions s where s.host_id = actor
      and s.created_at > clock_timestamp() - interval '1 day') >= 20 then
    raise exception 'Daily session creation limit reached.' using errcode = 'P0001';
  end if;
  insert into reader_online.sessions(id, host_id, book, reading, starts_at, link)
  values (session, actor, btrim(book_name), btrim(reading_text), start_time, nullif(btrim(material_link), ''))
  on conflict (id) do nothing;
  if not exists (select 1 from reader_online.sessions s where s.id = session and s.host_id = actor) then
    raise exception 'Could not create this reading session.' using errcode = '42501';
  end if;
  insert into reader_online.members(session_id, user_id, name)
  values (session, actor, profile_name) on conflict do nothing;
  return session;
end;
$$;
commit;
