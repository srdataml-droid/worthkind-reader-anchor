begin;
insert into auth.users(id,email,email_confirmed_at,created_at) values
('50000000-0000-4000-8000-000000000001','reader-check-a@example.invalid',now(),now()),
('50000000-0000-4000-8000-000000000002','reader-check-b@example.invalid',now(),now()),
('50000000-0000-4000-8000-000000000003','reader-check-c@example.invalid',null,now()),
('50000000-0000-4000-8000-000000000004','reader-check-d@example.invalid',now(),now());
insert into auth.sessions(id,user_id,created_at,updated_at) select ('60000000-0000-4000-8000-00000000000' || right(id::text,1))::uuid,id,now(),now() from auth.users where id::text like '50000000-0000-4000-8000-00000000000%';
create temporary table reader_test_result (name text, passed boolean);
grant all on reader_test_result to authenticated,anon;
set local role authenticated;
do $$
declare invite text; found_id uuid; n integer; denied boolean;
begin
perform set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000001","session_id":"60000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
perform public.reader_claim_profile('First Reader','First_Reader');
insert into reader_test_result select 'verified profile lowercases username', count(*)=1 from public.reader_my_profile() where username='first_reader';
found_id:=public.reader_create_session('70000000-0000-4000-8000-000000000001','Test book','Chapter 1',now()+interval '1 day','');
invite:=public.reader_make_invite(found_id);
perform public.reader_post_message(found_id,'80000000-0000-4000-8000-000000000001','Hello');
insert into reader_test_result select 'host session created', count(*)=1 from public.reader_list_sessions(0) where id=found_id;
perform set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000002","session_id":"60000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
denied:=false;begin perform public.reader_claim_profile('Second','FIRST_READER');exception when sqlstate '22023' then denied:=true;end;
insert into reader_test_result values ('case insensitive duplicate username denied',denied);
perform public.reader_claim_profile('Second','second_reader');
denied:=false;begin perform public.reader_list_messages(found_id,null,null);exception when insufficient_privilege then denied:=true;end;
insert into reader_test_result values ('nonmember discussion denied',denied);
perform public.reader_join_session(invite);
insert into reader_test_result select 'invite grants access, server username used',count(*)=1 from public.reader_list_messages(found_id,null,null) where name='@first_reader';
perform public.reader_post_message(found_id,'80000000-0000-4000-8000-000000000002','Reply');
insert into reader_test_result select 'joined reader can reply',count(*)=2 from public.reader_list_messages(found_id,null,null);
perform set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000003","session_id":"60000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
denied:=false;begin perform public.reader_claim_profile('Third','third_reader');exception when insufficient_privilege then denied:=true;end;
insert into reader_test_result values ('unverified account blocked',denied);
perform set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000004","session_id":"60000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
perform public.reader_claim_profile('Fourth','fourth_reader');
denied:=false;begin perform public.reader_session_details(found_id);exception when insufficient_privilege then denied:=true;end;
insert into reader_test_result values ('outsider cannot access room',denied);
perform public.reader_delete_account();
insert into reader_test_result select 'deleted account has no profile', count(*)=0 from public.reader_my_profile();
denied:=false;begin perform public.reader_join_session(invite);exception when insufficient_privilege then denied:=true;end;
insert into reader_test_result values ('deleted account token blocked',denied);
end $$;
reset role;
select * from reader_test_result;
rollback;
