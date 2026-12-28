-- Photo of the day, earned charms, and the "something rare bloomed" notification.
-- Paste into Supabase's SQL Editor and press Run. Safe to run again.

-- One photo per person per day. The picture itself sits in private storage; file is its name there.
-- Only the server adds or removes these, once it has checked and stored the picture.
create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  file uuid not null unique,
  goal text check (goal in ('eat', 'water', 'workout', 'read')),
  caption text not null default '' check (char_length(caption) <= 140),
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
create index if not exists moments_circle_day on public.moments (circle_id, created_at desc);

create table if not exists public.moment_reactions (
  moment_id uuid not null references public.moments on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  circle_id uuid not null references public.circles on delete cascade,
  emoji text not null check (char_length(emoji) <= 16),
  primary key (moment_id, user_id)
);

-- Charms people have earned. Once earned, always kept. kind matches src/lib/awards.ts.
create table if not exists public.awards (
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind ~ '^[a-z0-9]{2,24}$'),
  earned_at timestamptz not null default now(),
  primary key (user_id, kind)
);

-- The last day everyone's rare bloom was announced, so it goes out once.
alter table public.circles add column if not exists bloomed_on date;

alter table public.moments enable row level security;
alter table public.moment_reactions enable row level security;
alter table public.awards enable row level security;

drop policy if exists "see circle moments" on public.moments;
create policy "see circle moments" on public.moments for select to authenticated
  using (circle_id = (select public.my_circle()));

drop policy if exists "see circle moment reactions" on public.moment_reactions;
create policy "see circle moment reactions" on public.moment_reactions for select to authenticated
  using (circle_id = (select public.my_circle()));
drop policy if exists "react to a circle moment" on public.moment_reactions;
create policy "react to a circle moment" on public.moment_reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and circle_id = (select public.my_circle())
    and exists (select 1 from public.moments m where m.id = moment_id and m.circle_id = moment_reactions.circle_id));
drop policy if exists "change own moment reaction" on public.moment_reactions;
create policy "change own moment reaction" on public.moment_reactions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and circle_id = (select public.my_circle())
    and exists (select 1 from public.moments m where m.id = moment_id and m.circle_id = moment_reactions.circle_id));
drop policy if exists "remove own moment reaction" on public.moment_reactions;
create policy "remove own moment reaction" on public.moment_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "see own and circle awards" on public.awards;
create policy "see own and circle awards" on public.awards for select to authenticated
  using (user_id = (select auth.uid()) or public.in_my_circle(user_id));
drop policy if exists "earn own awards" on public.awards;
create policy "earn own awards" on public.awards for insert to authenticated
  with check (user_id = (select auth.uid()));

revoke all on public.moments, public.moment_reactions, public.awards from anon, authenticated;
grant select on public.moments to authenticated;
grant select, insert, update, delete on public.moment_reactions to authenticated;
grant select on public.awards to authenticated;
grant insert (user_id, kind) on public.awards to authenticated;
grant all on public.moments, public.moment_reactions, public.awards to service_role;

-- Live updates in the app.
do $$
declare t text;
begin
  foreach t in array array['moments', 'moment_reactions', 'awards'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
notify pgrst, 'reload schema';

select 'All set. Photos, the garden and charms are on.' as result;
