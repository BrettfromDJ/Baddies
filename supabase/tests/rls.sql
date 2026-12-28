\set ON_ERROR_STOP on
\set QUIET on
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create publication supabase_realtime;
\i supabase/migrations/20261228000000_initial.sql
-- Twice, because people paste it by hand and may do so again.
\i supabase/migrations/20261228120000_photos_garden_charms.sql
\i supabase/migrations/20261228120000_photos_garden_charms.sql

create function public.ok(label text, pass boolean) returns void language plpgsql as $$
begin if pass is not true then raise exception 'FAILED: %', label; end if; raise notice 'ok: %', label; end $$;
create function public.refused(label text, q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok: % (%)', label, sqlerrm; return; end;
  raise exception 'FAILED, was allowed: %', label;
end $$;
grant execute on function public.ok(text, boolean), public.refused(text, text) to anon, authenticated;

insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 4) n;
\set a '00000000-0000-0000-0000-000000000001'
\set b '00000000-0000-0000-0000-000000000002'
\set x '00000000-0000-0000-0000-000000000003'

set role authenticated;
select set_config('request.uid', :'a', false);
insert into profiles (id, name) values (:'a', 'Ann');
select create_circle('Sisters', '2026-01-01', 75, 'Eat clean', 80, 45, 10, '2026-01-01');
select invite_code as code from circles \gset
select refused('second circle', $$select create_circle('Two', '2026-01-01', 75, 'x', 80, 45, 10, '2026-01-01')$$);
insert into goals (id, user_id, title, shared) values
  ('00000000-0000-0000-0000-0000000000aa', :'a', 'Secret', false), ('00000000-0000-0000-0000-0000000000bb', :'a', 'Open', true);
insert into entries (user_id, day, goal, value, done) values (:'a', '2026-01-01', 'water', 80, true),
  (:'a', '2026-01-01', '00000000-0000-0000-0000-0000000000aa', 1, true), (:'a', '2026-01-01', '00000000-0000-0000-0000-0000000000bb', 1, true);

select set_config('request.uid', :'b', false);
insert into profiles (id, name) values (:'b', 'Bea');
select ok('nothing visible before joining', (select count(*) from entries) + (select count(*) from circles) + (select count(*) from goals) = 0);
select join_circle(lower(:'code'), '2026-01-03');
select ok('sees shared goals only', (select count(*) from goals) = 1);
select ok('sees core and shared entries only', (select count(*) from entries) = 2);
select ok('sees both members', (select count(*) from circle_members) = 2 and (select count(*) from profiles) = 2);
select refused('writes as someone else', $$insert into entries (user_id, day, goal) values ('00000000-0000-0000-0000-000000000001', '2026-01-02', 'eat')$$);
select refused('makes self owner', $$update circle_members set role = 'owner'$$);
select refused('changes invite code', $$update circles set invite_code = 'AAAA'$$);
select refused('removes the owner', $$select remove_member('00000000-0000-0000-0000-000000000001')$$);
update circles set name = 'Hacked';
select ok('member cannot edit circle', (select name from circles) = 'Sisters');
insert into cheers (circle_id, from_user, to_user, emoji) select my_circle(), :'b', :'a', '👏';
insert into messages (id, circle_id, user_id, body) select '00000000-0000-0000-0000-0000000000cc', my_circle(), :'b', 'hi';
insert into reactions select '00000000-0000-0000-0000-0000000000cc', :'b', my_circle(), '❤️';
select save_push('https://p/1', 'k', 'a');
select refused('adds a photo without the server', $$insert into moments (circle_id, user_id, day, file) select my_circle(), auth.uid(), '2026-01-03', gen_random_uuid()$$);
reset role; set role service_role;
insert into moments (id, circle_id, user_id, day, file) select '00000000-0000-0000-0000-0000000000dd', circle_id, user_id, '2026-01-03', gen_random_uuid() from circle_members where user_id = :'a';
reset role; set role authenticated;
select ok('sees circle photos', (select count(*) from moments) = 1);
insert into moment_reactions select '00000000-0000-0000-0000-0000000000dd', :'b', my_circle(), '❤️';
insert into awards (user_id, kind) values (:'b', 'sun');
insert into awards (user_id, kind) values (:'b', 'sun') on conflict do nothing;
select refused('earns a charm for someone else', $$insert into awards (user_id, kind) values ('00000000-0000-0000-0000-000000000001', 'sun')$$);
select refused('backdates a charm', $$insert into awards (user_id, kind, earned_at) values (auth.uid(), 'crown', '2020-01-01')$$);
select refused('gives up a charm', $$delete from awards$$);
select refused('removes a photo without the server', $$delete from moments$$);

select set_config('request.uid', :'x', false);
insert into profiles (id, name) values (:'x', 'Xan');
select refused('bad code', $$select join_circle('NOPE', '2026-01-01')$$);
select create_circle('Others', '2026-01-01', null, 'Eat', 80, 45, 10, '2026-01-01');
select ok('outsider sees no messages, cheers, entries, devices',
  (select count(*) from messages) + (select count(*) from cheers) + (select count(*) from entries) + (select count(*) from push_subscriptions) = 0);
select ok('outsider sees only self', (select count(*) from profiles) = 1);
select ok('outsider sees no photos, reactions, charms', (select count(*) from moments) + (select count(*) from moment_reactions) + (select count(*) from awards) = 0);
select refused('reacts to an outside photo', $$insert into moment_reactions select '00000000-0000-0000-0000-0000000000dd', auth.uid(), my_circle(), 'x'$$);
select refused('cheers across circles', $$insert into cheers (circle_id, from_user, to_user, emoji) select my_circle(), auth.uid(), '00000000-0000-0000-0000-000000000001', 'x'$$);
select refused('reacts across circles', $$insert into reactions select '00000000-0000-0000-0000-0000000000cc', auth.uid(), my_circle(), 'x'$$);
select save_push('https://p/1', 'k', 'a');
select ok('device moves to new person', (select count(*) from push_subscriptions) = 1);

reset role; set role anon;
select set_config('request.uid', '', false);
select ok('invite shows circle name', peek_circle(:'code') = 'Sisters');
select refused('anon reads profiles', $$select * from profiles$$);
select refused('anon reads photos', $$select * from moments$$);
select refused('anon joins', $$select join_circle('x', '2026-01-01')$$);

reset role; set role authenticated;
select set_config('request.uid', :'a', false);
select remove_member(:'b');
select ok('code changes after removal', (select invite_code from circles) <> :'code' and (select count(*) from circle_members) = 1);
select invite_code as code from circles \gset
select set_config('request.uid', :'b', false);
select ok('removed member sees nothing', (select count(*) from messages) + (select count(*) from circles) = 0);
select join_circle(:'code', '2026-01-04');
select set_config('request.uid', :'a', false);
select leave_circle();
select set_config('request.uid', :'b', false);
select ok('ownership passes on', (select role from circle_members) = 'owner');
reset role;
delete from auth.users where id = :'b';
select ok('empty circle removed', not exists (select 1 from circles where name = 'Sisters'));
