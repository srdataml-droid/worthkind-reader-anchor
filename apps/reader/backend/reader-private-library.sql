-- Apply ONLY to a dedicated, explicitly selected Reader Supabase project.
-- Source installation SQL. Generate the tracked migration using the Supabase CLI before deployment.
begin;
create table public.reader_private_library (
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_id text not null check (char_length(source_id) between 1 and 512),
  title text not null check (char_length(btrim(title)) between 1 and 1000),
  author text check (char_length(author) <= 1000),
  format text not null check (format in ('pdf','epub','txt')),
  segment_index bigint check (segment_index between 0 and 9007199254740991),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  primary key (owner_id, source_id)
);
create index reader_private_library_updated on public.reader_private_library(owner_id,updated_at desc);
alter table public.reader_private_library enable row level security;
alter table public.reader_private_library force row level security;
revoke all on public.reader_private_library from public,anon,authenticated;
grant select,delete on public.reader_private_library to authenticated;
grant insert(owner_id,source_id,title,author,format,segment_index) on public.reader_private_library to authenticated;
grant update(title,author,format,segment_index) on public.reader_private_library to authenticated;
create policy reader_library_read on public.reader_private_library for select to authenticated
  using ((select auth.uid())=owner_id and not coalesce((select auth.jwt()->>'is_anonymous')='true',false));
create policy reader_library_insert on public.reader_private_library for insert to authenticated
  with check ((select auth.uid())=owner_id and not coalesce((select auth.jwt()->>'is_anonymous')='true',false));
create policy reader_library_update on public.reader_private_library for update to authenticated
  using ((select auth.uid())=owner_id and not coalesce((select auth.jwt()->>'is_anonymous')='true',false))
  with check ((select auth.uid())=owner_id and not coalesce((select auth.jwt()->>'is_anonymous')='true',false));
create policy reader_library_delete on public.reader_private_library for delete to authenticated
  using ((select auth.uid())=owner_id and not coalesce((select auth.jwt()->>'is_anonymous')='true',false));
create schema if not exists reader_internal;
revoke all on schema reader_internal from public,anon,authenticated;
create function reader_internal.touch_library_record() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
  new.revision=old.revision+1;
  new.updated_at=pg_catalog.now();
  return new;
end;
$$;
revoke all on function reader_internal.touch_library_record() from public,anon,authenticated;
create trigger reader_library_revision before update on public.reader_private_library for each row execute function reader_internal.touch_library_record();
commit;
