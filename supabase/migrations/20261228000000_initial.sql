-- Baddies: circles of people keeping four shared daily goals plus their own.
-- A person belongs to one circle at a time. Row-level security is the only
-- thing between one circle's data and another's, so every table has it.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  color text not null default 'olive' check (char_length(color) <= 20),
  timezone text not null default 'America/Phoenix' check (char_length(timezone) <= 64),
  reminder_on boolean not null default true,
  reminder_time time not null default '19:30',
  reminded_on date,
  recapped_on date,
  created_at timestamptz not null default now()
);

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  invite_code text not null unique,
  start_date date not null,
  length_days int check (length_days between 1 and 366),
  eat_goal text not null default 'Eat clean' check (char_length(btrim(eat_goal)) between 1 and 60),
  water_oz int not null default 80 check (water_oz between 8 and 300),
  workout_min int not null default 45 check (workout_min between 5 and 300),
  read_pages int not null default 10 check (read_pages between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.circle_members (
  user_id uuid primary key references public.profiles on delete cascade,
  circle_id uuid not null references public.circles on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_on date not null default current_date,
  joined_at timestamptz not null default now()
);
create index on public.circle_members (circle_id);

-- Goals a person adds for themselves. Private unless they choose to share.
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 60),
  emoji text not null default '🌼' check (char_length(emoji) <= 16),
  target numeric not null default 1 check (target > 0 and target <= 100000),
  unit text not null default '' check (char_length(unit) <= 16),
  step numeric not null default 1 check (step > 0 and step <= 100000),
  shared boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.goals (user_id);

-- One row per person, day and goal. goal is eat, water, workout, read, or a goals.id.
-- done is saved with the row, so changing a target later never rewrites history.
create table public.entries (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  goal text not null check (char_length(goal) <= 36),
  value numeric not null default 0 check (value between 0 and 100000),
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day, goal)
);

create table public.cheers (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  from_user uuid not null references public.profiles on delete cascade,
  to_user uuid not null references public.profiles on delete cascade,
  emoji text not null check (char_length(emoji) <= 16),
  note text not null default '' check (char_length(note) <= 140),
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  check (from_user <> to_user)
);
create index on public.cheers (circle_id, created_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
create index on public.messages (circle_id, created_at desc);

create table public.reactions (
  message_id uuid not null references public.messages on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  circle_id uuid not null references public.circles on delete cascade,
  emoji text not null check (char_length(emoji) <= 16),
  primary key (message_id, user_id)
);

create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  user_id uuid not null references public.profiles on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);

-- Helpers. Security definer so policies can use them without recursing.
create function public.my_circle() returns uuid
language sql stable security definer set search_path = '' as $$
  select circle_id from public.circle_members where user_id = auth.uid()
$$;

create function public.i_own_circle(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circle_members
    where user_id = auth.uid() and circle_id = c and role = 'owner')
$$;

create function public.in_my_circle(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circle_members a
    join public.circle_members b using (circle_id)
    where a.user_id = auth.uid() and b.user_id = u)
$$;

create function public.goal_is_visible(u uuid, g text) returns boolean
language sql stable security definer set search_path = '' as $$
  select g in ('eat', 'water', 'workout', 'read')
    or exists (select 1 from public.goals where id::text = g and user_id = u and shared)
$$;

alter table public.profiles enable row level security;
alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.goals enable row level security;
alter table public.entries enable row level security;
alter table public.cheers enable row level security;
alter table public.messages enable row level security;
alter table public.reactions enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "see self and circle" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.in_my_circle(id));
create policy "create self" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "edit self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "see my circle" on public.circles for select to authenticated
  using (id = (select public.my_circle()));
create policy "owner edits circle" on public.circles for update to authenticated
  using (public.i_own_circle(id)) with check (public.i_own_circle(id));

create policy "see my circle's members" on public.circle_members for select to authenticated
  using (circle_id = (select public.my_circle()));

create policy "see own and shared goals" on public.goals for select to authenticated
  using (user_id = (select auth.uid()) or (shared and public.in_my_circle(user_id)));
create policy "add own goals" on public.goals for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "edit own goals" on public.goals for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "see own and shared entries" on public.entries for select to authenticated
  using (user_id = (select auth.uid())
    or (public.in_my_circle(user_id) and public.goal_is_visible(user_id, goal)));
create policy "add own entries" on public.entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "edit own entries" on public.entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "see circle cheers" on public.cheers for select to authenticated
  using (circle_id = (select public.my_circle()));
create policy "cheer a circle mate" on public.cheers for insert to authenticated
  with check (from_user = (select auth.uid()) and circle_id = (select public.my_circle())
    and public.in_my_circle(to_user));

create policy "see circle messages" on public.messages for select to authenticated
  using (circle_id = (select public.my_circle()));
create policy "post to my circle" on public.messages for insert to authenticated
  with check (user_id = (select auth.uid()) and circle_id = (select public.my_circle()));
create policy "delete own messages" on public.messages for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "see circle reactions" on public.reactions for select to authenticated
  using (circle_id = (select public.my_circle()));
create policy "react in my circle" on public.reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and circle_id = (select public.my_circle())
    and exists (select 1 from public.messages m where m.id = message_id and m.circle_id = reactions.circle_id));
create policy "change own reaction" on public.reactions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and circle_id = (select public.my_circle())
    and exists (select 1 from public.messages m where m.id = message_id and m.circle_id = reactions.circle_id));
create policy "remove own reaction" on public.reactions for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "remove own devices" on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));
create policy "see own devices" on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

-- Grants, spelled out column by column where people shouldn't touch everything.
revoke all on all tables in schema public from anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant update (name, color, timezone, reminder_on, reminder_time) on public.profiles to authenticated;
grant select on public.circles, public.circle_members to authenticated;
grant update (name, start_date, length_days, eat_goal, water_oz, workout_min, read_pages) on public.circles to authenticated;
grant select, insert on public.goals to authenticated;
grant update (title, emoji, target, unit, step, shared, archived) on public.goals to authenticated;
grant select, insert, update on public.entries to authenticated;
grant select on public.cheers, public.messages to authenticated;
grant insert (id, circle_id, from_user, to_user, emoji, note) on public.cheers to authenticated;
grant insert (id, circle_id, user_id, body) on public.messages to authenticated;
grant delete on public.messages to authenticated;
grant select, insert, update, delete on public.reactions to authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant all on all tables in schema public to service_role;

-- Invite codes skip look-alike characters (0/O, 1/I/L) and use a secure source.
create function public.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '')
  from (select decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex') b) r,
    unnest(array[0, 1, 2, 3, 4, 5, 9, 10]) i
$$;

create function public.create_circle(
  p_name text, p_start date, p_length int, p_eat text, p_water int, p_workout int, p_read int, p_today date
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if public.my_circle() is not null then raise exception 'already in a circle'; end if;
  insert into public.circles (name, invite_code, start_date, length_days, eat_goal, water_oz, workout_min, read_pages)
  values (btrim(p_name), public.new_invite_code(), p_start, p_length, btrim(p_eat), p_water, p_workout, p_read)
  returning id into c;
  insert into public.circle_members (user_id, circle_id, role, joined_on) values (auth.uid(), c, 'owner', p_today);
  return c;
end $$;

create function public.join_circle(p_code text, p_today date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into c from public.circles where invite_code = upper(btrim(p_code));
  if c is null then raise exception 'code not found'; end if;
  if public.my_circle() = c then return c; end if;
  if public.my_circle() is not null then raise exception 'already in a circle'; end if;
  insert into public.circle_members (user_id, circle_id, joined_on) values (auth.uid(), c, p_today);
  return c;
end $$;

-- Lets someone holding an invite see what they're joining, before signing in.
create function public.peek_circle(p_code text) returns text
language sql stable security definer set search_path = '' as $$
  select name from public.circles where invite_code = upper(btrim(p_code))
$$;

create function public.leave_circle() returns void
language sql security definer set search_path = '' as $$
  delete from public.circle_members where user_id = auth.uid()
$$;

-- Removing someone also changes the invite code, so the old link can't bring them back.
create function public.remove_member(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid := public.my_circle();
begin
  if not public.i_own_circle(c) or p_user = auth.uid() then raise exception 'not allowed'; end if;
  delete from public.circle_members where user_id = p_user and circle_id = c;
  update public.circles set invite_code = public.new_invite_code() where id = c;
end $$;

-- A phone's subscription follows whoever signed in on it last.
create function public.save_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth);
end $$;

-- When an owner goes, the longest-standing member takes over. An empty circle is removed.
create function public.after_member_leaves() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.circle_members where circle_id = old.circle_id) then
    delete from public.circles where id = old.circle_id;
  elsif not exists (select 1 from public.circle_members where circle_id = old.circle_id and role = 'owner') then
    update public.circle_members set role = 'owner' where user_id = (
      select user_id from public.circle_members where circle_id = old.circle_id order by joined_at limit 1);
  end if;
  return null;
end $$;
create trigger after_member_leaves after delete on public.circle_members
  for each row execute function public.after_member_leaves();

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.my_circle(), public.i_own_circle(uuid), public.in_my_circle(uuid),
  public.goal_is_visible(uuid, text), public.leave_circle(), public.remove_member(uuid),
  public.create_circle(text, date, int, text, int, int, int, date), public.join_circle(text, date),
  public.save_push(text, text, text) to authenticated;
grant execute on function public.peek_circle(text) to anon, authenticated;

-- Live updates in the app.
alter publication supabase_realtime add table
  public.entries, public.cheers, public.messages, public.reactions, public.circle_members, public.circles;
