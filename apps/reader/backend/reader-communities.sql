-- Apply after reader-private-library.sql to a dedicated Reader project.
begin;
create table public.reader_communities (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 100),
 created_at timestamptz not null default now()
);
create table public.reader_memberships (
 community_id uuid not null references public.reader_communities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','admin','moderator','member')),
 primary key(community_id,user_id)
);
create unique index reader_one_owner on public.reader_memberships(community_id) where role='owner';
create index reader_membership_user on public.reader_memberships(user_id,community_id);
create table public.reader_categories(
 id uuid primary key default gen_random_uuid(),
 community_id uuid not null references public.reader_communities(id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 1 and 100),
 created_at timestamptz not null default now(),
 unique(community_id,id)
);
create table public.reader_channels(
 id uuid primary key default gen_random_uuid(),
 community_id uuid not null references public.reader_communities(id) on delete cascade,
 category_id uuid,
 name text not null check(char_length(btrim(name)) between 1 and 100),
 kind text not null check(kind in ('text','book','group')),
 private boolean not null default false,
 book_title text check(char_length(book_title)<=1000),
 created_at timestamptz not null default now(),
 unique(community_id,id),
 foreign key(community_id,category_id) references public.reader_categories(community_id,id) on delete cascade
);
create table public.reader_channel_members(
 community_id uuid not null,
 channel_id uuid not null,
 user_id uuid not null,
 primary key(community_id,channel_id,user_id),
 foreign key(community_id,channel_id) references public.reader_channels(community_id,id) on delete cascade,
 foreign key(community_id,user_id) references public.reader_memberships(community_id,user_id) on delete cascade
);
create table public.reader_messages(
 id uuid primary key default gen_random_uuid(),
 community_id uuid not null,
 channel_id uuid not null,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 4000),
 created_at timestamptz not null default now(),
 foreign key(community_id,channel_id) references public.reader_channels(community_id,id) on delete cascade
);
create index reader_messages_channel on public.reader_messages(channel_id,created_at desc,id);
create table reader_internal.community_invites(
 code_hash bytea primary key,
 community_id uuid not null references public.reader_communities(id) on delete cascade,
 channel_id uuid,
 issuer_id uuid not null references auth.users(id) on delete cascade,
 expires_at timestamptz not null,
 redeemed_at timestamptz,
 foreign key(community_id,channel_id) references public.reader_channels(community_id,id) on delete cascade
);
alter table reader_internal.community_invites enable row level security;
revoke all on reader_internal.community_invites from public,anon,authenticated;
grant usage on schema reader_internal to authenticated;

create function reader_internal.actor() returns uuid language sql stable security invoker set search_path='' as $$
 select case when coalesce(auth.jwt()->>'is_anonymous','false')='true' then null else auth.uid() end
$$;
create function reader_internal.member_role(cid uuid) returns text language sql stable security definer set search_path='' as $$
 select role from public.reader_memberships where community_id=cid and user_id=reader_internal.actor()
$$;
create function reader_internal.can_manage(cid uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(reader_internal.member_role(cid) in ('owner','admin'),false)
$$;
create function reader_internal.can_read_channel(cid uuid,ch uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.reader_channels c
 where c.community_id=cid and c.id=ch
 and reader_internal.member_role(cid) is not null
 and (not c.private or reader_internal.can_manage(cid) or exists(
 select 1 from public.reader_channel_members cm where cm.community_id=cid and cm.channel_id=ch and cm.user_id=reader_internal.actor())))
$$;
create function reader_internal.bootstrap_community() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if reader_internal.actor() is null or new.owner_id<>reader_internal.actor() then raise exception 'Invalid community owner' using errcode='42501'; end if;
 insert into public.reader_memberships(community_id,user_id,role) values(new.id,new.owner_id,'owner');
 return new;
end
$$;
create trigger reader_community_owner after insert on public.reader_communities for each row execute function reader_internal.bootstrap_community();
revoke all on function reader_internal.actor(),reader_internal.member_role(uuid),reader_internal.can_manage(uuid),reader_internal.can_read_channel(uuid,uuid),reader_internal.bootstrap_community() from public,anon,authenticated;
grant execute on function reader_internal.actor(),reader_internal.member_role(uuid),reader_internal.can_manage(uuid),reader_internal.can_read_channel(uuid,uuid) to authenticated;

alter table public.reader_communities enable row level security;
alter table public.reader_memberships enable row level security;
alter table public.reader_categories enable row level security;
alter table public.reader_channels enable row level security;
alter table public.reader_channel_members enable row level security;
alter table public.reader_messages enable row level security;
revoke all on public.reader_communities,public.reader_memberships,public.reader_categories,public.reader_channels,public.reader_channel_members,public.reader_messages from public,anon,authenticated;
grant select on public.reader_communities,public.reader_memberships,public.reader_categories,public.reader_channels,public.reader_messages to authenticated;
grant insert(owner_id,name) on public.reader_communities to authenticated;
grant insert(community_id,name) on public.reader_categories to authenticated;
grant insert(community_id,category_id,name,kind,private,book_title) on public.reader_channels to authenticated;
grant insert(id,community_id,channel_id,author_id,body) on public.reader_messages to authenticated;
grant delete on public.reader_messages to authenticated;
grant update(role),delete on public.reader_memberships to authenticated;

create policy reader_community_read on public.reader_communities for select to authenticated using(owner_id=reader_internal.actor() or reader_internal.member_role(id) is not null);
create policy reader_community_create on public.reader_communities for insert to authenticated with check(owner_id=reader_internal.actor());
create policy reader_membership_read on public.reader_memberships for select to authenticated using(user_id=reader_internal.actor() or reader_internal.can_manage(community_id));
create policy reader_membership_role on public.reader_memberships for update to authenticated
 using(reader_internal.member_role(community_id)='owner' and role<>'owner')
 with check(reader_internal.member_role(community_id)='owner' and role in ('member','moderator','admin'));
create policy reader_membership_remove on public.reader_memberships for delete to authenticated
 using(role<>'owner' and (user_id=reader_internal.actor() or reader_internal.member_role(community_id)='owner' or (reader_internal.member_role(community_id)='admin' and role in ('member','moderator'))));
create policy reader_category_read on public.reader_categories for select to authenticated using(reader_internal.member_role(community_id) is not null);
create policy reader_category_create on public.reader_categories for insert to authenticated with check(reader_internal.can_manage(community_id));
create function reader_internal.has_channel_membership(cid uuid,ch uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.reader_channel_members where community_id=cid and channel_id=ch and user_id=reader_internal.actor())
$$;
revoke all on function reader_internal.has_channel_membership(uuid,uuid) from public,anon,authenticated;
grant execute on function reader_internal.has_channel_membership(uuid,uuid) to authenticated;
-- Evaluate the inserted row itself so INSERT ... RETURNING works under RLS.
create policy reader_channel_read on public.reader_channels for select to authenticated using(
 reader_internal.member_role(community_id) is not null and
 (not private or reader_internal.can_manage(community_id) or reader_internal.has_channel_membership(community_id,id))
);
create policy reader_channel_create on public.reader_channels for insert to authenticated with check(reader_internal.can_manage(community_id));
create policy reader_message_read on public.reader_messages for select to authenticated using(reader_internal.can_read_channel(community_id,channel_id));
create policy reader_message_create on public.reader_messages for insert to authenticated with check(author_id=reader_internal.actor() and reader_internal.can_read_channel(community_id,channel_id));
create policy reader_message_remove on public.reader_messages for delete to authenticated using(reader_internal.can_read_channel(community_id,channel_id) and (author_id=reader_internal.actor() or reader_internal.member_role(community_id) in ('owner','admin','moderator')));

-- A one-time invitation authorizes membership or access to a specific private channel.
create function reader_internal.issue_invite(cid uuid,ch uuid) returns text language plpgsql security definer set search_path='' as $$
declare actor uuid:=reader_internal.actor();code text;
begin
 if actor is null or not reader_internal.can_manage(cid) then raise exception 'Not authorized' using errcode='42501';end if;
 if ch is not null and not exists(select 1 from public.reader_channels where community_id=cid and id=ch and private) then raise exception 'Invalid private channel';end if;
 code:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 insert into reader_internal.community_invites(code_hash,community_id,channel_id,issuer_id,expires_at)
 values(pg_catalog.sha256(pg_catalog.convert_to(code,'UTF8')),cid,ch,actor,now()+interval '24 hours');
 return code;
end $$;
create function reader_internal.redeem_invite(code text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=reader_internal.actor();inv reader_internal.community_invites%rowtype;
begin
 if actor is null then raise exception 'Not authorized' using errcode='42501';end if;
 if code is null or code !~ '^[a-f0-9]{64}$' then raise exception 'Invalid or expired invite';end if;
 select * into inv from reader_internal.community_invites where code_hash=pg_catalog.sha256(pg_catalog.convert_to(code,'UTF8')) for update;
 if not found or inv.redeemed_at is not null or inv.expires_at<=now() then raise exception 'Invalid or expired invite';end if;
 if not exists(select 1 from public.reader_memberships where community_id=inv.community_id and user_id=inv.issuer_id and role in ('owner','admin')) then raise exception 'Invalid or expired invite';end if;
 insert into public.reader_memberships(community_id,user_id,role) values(inv.community_id,actor,'member') on conflict do nothing;
 if inv.channel_id is not null then
 insert into public.reader_channel_members(community_id,channel_id,user_id) values(inv.community_id,inv.channel_id,actor) on conflict do nothing;
 end if;
 update reader_internal.community_invites set redeemed_at=now() where code_hash=inv.code_hash;
 return inv.community_id;
end $$;
revoke all on function reader_internal.issue_invite(uuid,uuid),reader_internal.redeem_invite(text) from public,anon,authenticated;
grant execute on function reader_internal.issue_invite(uuid,uuid),reader_internal.redeem_invite(text) to authenticated;
create function public.reader_issue_invite(community uuid,channel uuid default null) returns text language sql security invoker set search_path='' as $$select reader_internal.issue_invite(community,channel)$$;
create function public.reader_redeem_invite(code text) returns uuid language sql security invoker set search_path='' as $$select reader_internal.redeem_invite(code)$$;
revoke all on function public.reader_issue_invite(uuid,uuid),public.reader_redeem_invite(text) from public,anon,authenticated;
grant execute on function public.reader_issue_invite(uuid,uuid),public.reader_redeem_invite(text) to authenticated;
commit;
