-- Ephemeral PostgreSQL RLS tests. JWT claims are injected only in this CI harness.
create function pg_temp.check(ok boolean,label text) returns void language plpgsql as $$
begin if not coalesce(ok,false) then raise exception 'FAILED: %',label; end if;raise notice 'PASS: %',label;end $$;
create function pg_temp.denied(command text,label text) returns void language plpgsql as $$
begin
 begin execute command; exception when insufficient_privilege then raise notice 'PASS: %',label;return;end;
 raise exception 'FAILED (not denied): %',label;
end $$;
create function pg_temp.rejected(command text,label text) returns void language plpgsql as $$
begin
 begin execute command; exception when raise_exception then raise notice 'PASS: %',label;return;end;
 raise exception 'FAILED (not rejected): %',label;
end $$;
set role anon;
select pg_temp.denied('select * from public.reader_private_library','anonymous private library access');
select pg_temp.denied('select * from public.reader_messages','anonymous chat access');
reset role;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","is_anonymous":false}',false);
insert into public.reader_private_library(owner_id,source_id,title,format) values(auth.uid(),'book','Private book','pdf');
update public.reader_private_library set title='Changed' where source_id='book' and revision=1;
select pg_temp.check((select revision=2 from public.reader_private_library where source_id='book'),'server increments revision');
select pg_temp.denied('update public.reader_private_library set revision=99','client cannot set revision');
insert into public.reader_communities(owner_id,name) values(auth.uid(),'Reading club') returning id as cid \gset
select pg_temp.check((select count(*)=1 from public.reader_memberships where community_id=:'cid' and role='owner'),'creator is owner');
insert into public.reader_categories(community_id,name) values(:'cid','Books') returning id as cat \gset
insert into public.reader_channels(community_id,category_id,name,kind,private) values(:'cid',:'cat','general','text',false) returning id as general \gset
insert into public.reader_channels(community_id,category_id,name,kind,private) values(:'cid',:'cat','private group','group',true) returning id as private_channel \gset
insert into public.reader_messages(community_id,channel_id,author_id,body) values(:'cid',:'private_channel',auth.uid(),'Secret message');
select public.reader_issue_invite(:'cid',null) as invite_b \gset
select public.reader_issue_invite(:'cid',:'private_channel') as invite_c \gset
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","is_anonymous":false}',false);
select pg_temp.check((select count(*)=0 from public.reader_private_library),'other account cannot read private library');
select pg_temp.denied('insert into public.reader_private_library(owner_id,source_id,title,format) values(''aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'',''x'',''stolen'',''pdf'')','cross-account write denied');
select pg_temp.check((select count(*)=0 from public.reader_communities),'nonmember cannot list community');
select pg_temp.denied(format('insert into public.reader_memberships(community_id,user_id,role) values(%L,auth.uid(),''owner'')',:'cid'),'self enrollment as owner denied');
select public.reader_redeem_invite(:'invite_b');
select pg_temp.check((select count(*)=1 from public.reader_memberships where role='member'),'invite grants member role');
select pg_temp.check((select count(*)=1 from public.reader_channels where community_id=:'cid'),'member cannot list private channel');
select pg_temp.check((select count(*)=0 from public.reader_messages where channel_id=:'private_channel'),'member cannot read private messages');
select pg_temp.denied(format('insert into public.reader_messages(community_id,channel_id,author_id,body) values(%L,%L,auth.uid(),''forbidden'')',:'cid',:'private_channel'),'private channel posting denied');
select pg_temp.denied(format('insert into public.reader_channels(community_id,name,kind) values(%L,''forbidden'',''text'')',:'cid'),'member channel creation denied');
select pg_temp.denied(format('select public.reader_issue_invite(%L,null)',:'cid'),'member invite issuance denied');
select pg_temp.rejected(format('select public.reader_redeem_invite(%L)',:'invite_b'),'invitation single use');
insert into public.reader_messages(community_id,channel_id,author_id,body) values(:'cid',:'general',auth.uid(),'Hello group');
select pg_temp.check((select count(*)=1 from public.reader_messages where channel_id=:'general'),'member can post/read text');
select pg_temp.denied(format('insert into public.reader_messages(community_id,channel_id,author_id,body) values(%L,%L,%L,''impersonation'')',:'cid',:'general','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),'author spoofing denied');
select set_config('request.jwt.claims','{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","is_anonymous":false}',false);
select public.reader_redeem_invite(:'invite_c');
select pg_temp.check((select count(*)=2 from public.reader_channels where community_id=:'cid'),'private invite grants selected channel');
select pg_temp.check((select count(*)=1 from public.reader_messages where channel_id=:'private_channel'),'authorized private message read');
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","is_anonymous":false}',false);
delete from public.reader_memberships where community_id=:'cid' and user_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
select set_config('request.jwt.claims','{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","is_anonymous":false}',false);
select pg_temp.check((select count(*)=0 from public.reader_channels),'removal revokes all channel access');
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","is_anonymous":true}',false);
select pg_temp.check((select count(*)=0 from public.reader_private_library),'anonymous JWT denied private data');
select pg_temp.check((select count(*)=0 from public.reader_communities),'anonymous JWT denied community data');
reset role;
