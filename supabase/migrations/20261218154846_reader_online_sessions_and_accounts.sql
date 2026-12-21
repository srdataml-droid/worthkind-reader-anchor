begin;

create schema reader_online;
revoke all on schema reader_online from public, anon, authenticated;
grant usage on schema reader_online to authenticated;

-- A profile is claimed only by an authenticated, email-confirmed user.
create table reader_online.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 80 and full_name = btrim(full_name)),
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$')
);
alter table reader_online.profiles enable row level security;

create table reader_online.sessions (
  id uuid primary key,
  host_id uuid not null references auth.users(id) on delete cascade,
  book text not null check (char_length(book) between 1 and 180),
  reading text not null check (char_length(reading) between 1 and 400),
  starts_at timestamptz not null,
  link text check (char_length(link) <= 1200 and link ~ '^https://[^[:space:]]+$'),
  invite_hash bytea unique,
  invite_expires_at timestamptz
);

create table reader_online.members (
  session_id uuid not null references reader_online.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  primary key (session_id, user_id)
);
create index reader_members_by_user on reader_online.members (user_id, session_id);

create table reader_online.messages (
  id uuid primary key,
  session_id uuid not null,
  user_id uuid not null,
  body text not null check (char_length(body) between 1 and 2000),
  sent_at timestamptz not null default clock_timestamp(),
  foreign key (session_id, user_id)
    references reader_online.members (session_id, user_id) on delete cascade
);
create index reader_messages_by_session on reader_online.messages (session_id, sent_at desc, id desc);
create index reader_messages_by_user on reader_online.messages (user_id, sent_at desc);

alter table reader_online.sessions enable row level security;
alter table reader_online.members enable row level security;
alter table reader_online.messages enable row level security;
revoke all on all tables in schema reader_online from public, anon, authenticated;

create function reader_online.my_profile()
returns table(full_name text, username text)
language sql stable security definer set search_path = ''
as $$
  select p.full_name, p.username
  from reader_online.profiles p
  join auth.users u on u.id = p.user_id
  where p.user_id = (select auth.uid()) and u.email_confirmed_at is not null
    and exists (select 1 from auth.sessions a where a.user_id = u.id
      and a.id::text = (select auth.jwt()->>'session_id'));
$$;

create function reader_online.claim_profile(display_name text, requested_username text)
returns table(full_name text, username text)
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  normalized text := lower(btrim(requested_username));
begin
  if actor is null or not exists (
    select 1 from auth.users u where u.id = actor and u.email_confirmed_at is not null
    and exists (select 1 from auth.sessions a where a.user_id = u.id
      and a.id::text = (select auth.jwt()->>'session_id'))
  ) then raise exception 'Verify your email and sign in first.' using errcode = '42501'; end if;
  if exists (select 1 from reader_online.profiles p where p.user_id = actor) then
    return query select * from reader_online.my_profile();
    return;
  end if;
  if display_name is null or char_length(btrim(display_name)) not between 1 and 80
     or normalized is null or normalized !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'Enter a name and a username of 3 to 24 letters, numbers or underscores.' using errcode = '22023';
  end if;
  begin
    insert into reader_online.profiles(user_id, full_name, username)
      values (actor, btrim(display_name), normalized) on conflict (user_id) do nothing;
  exception when unique_violation then
    raise exception 'That username is taken. Choose another.' using errcode = '22023';
  end;
  return query select * from reader_online.my_profile();
end;
$$;

create function reader_online.require_profile()
returns text language plpgsql stable security definer set search_path = ''
as $$
declare handle text;
begin
  select p.username into handle from reader_online.my_profile() p;
  if handle is null then
    raise exception 'Sign in and complete your profile first.' using errcode = '42501';
  end if;
  return '@' || handle;
end;
$$;

create function reader_online.delete_account()
returns void language plpgsql security definer set search_path = ''
as $$
declare actor uuid := auth.uid();
begin
  if actor is null or not exists (
    select 1 from auth.sessions a where a.user_id = actor
      and a.id::text = (select auth.jwt()->>'session_id')
      and a.created_at > clock_timestamp() - interval '5 minutes'
  ) then raise exception 'Sign in again to delete your account.' using errcode = '42501'; end if;
  delete from auth.users u where u.id = actor;
end;
$$;

create function reader_online.require_member(session uuid)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare actor uuid := auth.uid();
begin
  perform reader_online.require_profile();
  if actor is null or not exists (
    select 1 from reader_online.members m where m.session_id = session and m.user_id = actor
  ) then
    raise exception 'This reading session is private.' using errcode = '42501';
  end if;
  return actor;
end;
$$;

create function reader_online.list_sessions(page_offset integer)
returns table(id uuid, book text, reading text, starts_at timestamptz, link text, is_host boolean)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.book, s.reading, s.starts_at, s.link, s.host_id = m.user_id
  from reader_online.members m
  join reader_online.sessions s on s.id = m.session_id
  where m.user_id = (select auth.uid()) and (select reader_online.require_profile()) is not null
  order by (s.starts_at < now()), case when s.starts_at >= now() then s.starts_at end, s.starts_at desc, s.id desc
  limit 40 offset greatest(page_offset, 0);
$$;

create function reader_online.create_session(
  session uuid, book_name text, reading_text text, start_time timestamptz, material_link text
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare actor uuid := auth.uid();
  profile_name text := reader_online.require_profile();
begin
  if actor is null then raise exception 'Sign in to create a session.' using errcode = '42501'; end if;
  if not isfinite(start_time) or start_time <= now() then
    if exists (select 1 from reader_online.sessions s where s.id = session and s.host_id = actor) then return session; end if;
    raise exception 'Choose a future start time.' using errcode = '22023';
  end if;
  insert into reader_online.sessions (id, host_id, book, reading, starts_at, link)
  values (session, actor, btrim(book_name), btrim(reading_text), start_time, nullif(btrim(material_link), ''))
  on conflict (id) do nothing;
  if not exists (select 1 from reader_online.sessions s where s.id = session and s.host_id = actor) then
    raise exception 'Could not create this reading session.' using errcode = '42501';
  end if;
  insert into reader_online.members (session_id, user_id, name)
  values (session, actor, profile_name) on conflict do nothing;
  return session;
end;
$$;

create function reader_online.make_invite(session uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform reader_online.require_profile();
  update reader_online.sessions s
  set invite_hash = sha256(convert_to(token, 'UTF8')), invite_expires_at = now() + interval '7 days'
  where s.id = session and s.host_id = actor;
  if not found then raise exception 'Only the host can create an invite.' using errcode = '42501'; end if;
  return token;
end;
$$;

create function reader_online.revoke_invite(session uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform reader_online.require_profile();
  update reader_online.sessions s set invite_hash = null, invite_expires_at = null
  where s.id = session and s.host_id = auth.uid();
  if not found then raise exception 'Only the host can disable an invite.' using errcode = '42501'; end if;
end;
$$;

create function reader_online.join_session(token text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  profile_name text := reader_online.require_profile();
  session uuid;
begin
  if actor is null then raise exception 'Sign in to join a session.' using errcode = '42501'; end if;
  if token is null or token !~ '^[a-f0-9]{64}$' then
    raise exception 'This invitation is invalid or expired.' using errcode = '22023';
  end if;
  select s.id into session from reader_online.sessions s
  where s.invite_hash = sha256(convert_to(token, 'UTF8')) and s.invite_expires_at > clock_timestamp()
  for share;
  if session is null then raise exception 'This invitation is invalid or expired.' using errcode = '22023'; end if;
  insert into reader_online.members (session_id, user_id, name)
  values (session, actor, profile_name) on conflict do nothing;
  return session;
end;
$$;

create function reader_online.session_details(session uuid)
returns table(id uuid, book text, reading text, starts_at timestamptz, link text, is_host boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare actor uuid := reader_online.require_member(session);
begin
  return query select s.id, s.book, s.reading, s.starts_at, s.link, s.host_id = actor
  from reader_online.sessions s where s.id = session;
end;
$$;

create function reader_online.list_messages(session uuid, before_time timestamptz, before_id uuid)
returns table(id uuid, name text, body text, sent_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform reader_online.require_member(session);
  return query select d.id, m.name, d.body, d.sent_at
  from reader_online.messages d
  join reader_online.members m on (m.session_id, m.user_id) = (d.session_id, d.user_id)
  where d.session_id = session and (before_time is null or (d.sent_at, d.id) < (before_time, before_id))
  order by d.sent_at desc, d.id desc limit 40;
end;
$$;

create function reader_online.post_message(session uuid, message_id uuid, message_text text)
returns void language plpgsql security definer set search_path = ''
as $$
declare actor uuid := reader_online.require_member(session);
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 741086));
  if exists (
    select 1 from reader_online.messages d
    where d.id = message_id and d.user_id = actor and d.session_id = session and d.body = btrim(message_text)
  ) then return; end if;
  if exists (
    select 1 from reader_online.messages d
    where d.user_id = actor and d.sent_at > clock_timestamp() - interval '2 seconds'
  ) then raise exception 'Wait a moment before posting again.' using errcode = 'P0001'; end if;
  insert into reader_online.messages (id, session_id, user_id, body)
  values (message_id, session, actor, btrim(message_text));
end;
$$;

-- PostgREST exposes these invoker functions, while privileged implementations remain in a private schema.
create function public.reader_my_profile()
returns table(full_name text, username text)
language sql stable security invoker set search_path = ''
as $$ select * from reader_online.my_profile(); $$;

create function public.reader_claim_profile(display_name text, requested_username text)
returns table(full_name text, username text)
language sql security invoker set search_path = ''
as $$ select * from reader_online.claim_profile(display_name, requested_username); $$;

create function public.reader_delete_account()
returns void language sql security invoker set search_path = ''
as $$ select reader_online.delete_account(); $$;

revoke execute on function public.reader_my_profile(), public.reader_claim_profile(text, text), public.reader_delete_account()
from public, anon, authenticated;
grant execute on function public.reader_my_profile(), public.reader_claim_profile(text, text), public.reader_delete_account()
to authenticated;

create function public.reader_list_sessions(page_offset integer default 0)
returns table(id uuid, book text, reading text, starts_at timestamptz, link text, is_host boolean)
language sql stable security invoker set search_path = ''
as $$ select * from reader_online.list_sessions(page_offset); $$;

create function public.reader_create_session(
  session uuid, book_name text, reading_text text, start_time timestamptz, material_link text
)
returns uuid language sql security invoker set search_path = ''
as $$ select reader_online.create_session(session, book_name, reading_text, start_time, material_link); $$;

create function public.reader_make_invite(session uuid)
returns text language sql security invoker set search_path = ''
as $$ select reader_online.make_invite(session); $$;

create function public.reader_revoke_invite(session uuid)
returns void language sql security invoker set search_path = ''
as $$ select reader_online.revoke_invite(session); $$;

create function public.reader_join_session(token text)
returns uuid language sql security invoker set search_path = ''
as $$ select reader_online.join_session(token); $$;

create function public.reader_session_details(session uuid)
returns table(id uuid, book text, reading text, starts_at timestamptz, link text, is_host boolean)
language sql stable security invoker set search_path = ''
as $$ select * from reader_online.session_details(session); $$;

create function public.reader_list_messages(session uuid, before_time timestamptz default null, before_id uuid default null)
returns table(id uuid, name text, body text, sent_at timestamptz)
language sql stable security invoker set search_path = ''
as $$ select * from reader_online.list_messages(session, before_time, before_id); $$;

create function public.reader_post_message(session uuid, message_id uuid, message_text text)
returns void language sql security invoker set search_path = ''
as $$ select reader_online.post_message(session, message_id, message_text); $$;

revoke execute on all functions in schema reader_online from public, anon, authenticated;
grant execute on all functions in schema reader_online to authenticated;
revoke execute on function reader_online.require_member(uuid), reader_online.require_profile() from authenticated;

revoke execute on function
  public.reader_list_sessions(integer),
  public.reader_create_session(uuid, text, text, timestamptz, text),
  public.reader_make_invite(uuid),
  public.reader_revoke_invite(uuid),
  public.reader_join_session(text),
  public.reader_session_details(uuid),
  public.reader_list_messages(uuid, timestamptz, uuid),
  public.reader_post_message(uuid, uuid, text)
from public, anon, authenticated;

grant execute on function
  public.reader_list_sessions(integer),
  public.reader_create_session(uuid, text, text, timestamptz, text),
  public.reader_make_invite(uuid),
  public.reader_revoke_invite(uuid),
  public.reader_join_session(text),
  public.reader_session_details(uuid),
  public.reader_list_messages(uuid, timestamptz, uuid),
  public.reader_post_message(uuid, uuid, text)
to authenticated;

commit;
