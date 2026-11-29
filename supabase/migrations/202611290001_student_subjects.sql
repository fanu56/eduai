-- Student profiles and subject choices. Apply this migration to the EduAI
-- Supabase project before enabling the subject selection controls.

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'premium')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  code text primary key,
  name text not null,
  description text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.student_subjects (
  user_id uuid not null references public.student_profiles (user_id) on delete cascade,
  subject_code text not null references public.subjects (code) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (user_id, subject_code)
);

alter table public.student_profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.student_subjects enable row level security;

revoke all on public.student_profiles, public.subjects, public.student_subjects from anon, authenticated;
grant select on public.student_profiles, public.subjects, public.student_subjects to authenticated;
grant insert, delete on public.student_subjects to authenticated;

drop policy if exists "Students can read their own profile" on public.student_profiles;
create policy "Students can read their own profile"
  on public.student_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Signed-in students can read active subjects" on public.subjects;
create policy "Signed-in students can read active subjects"
  on public.subjects for select to authenticated
  using (is_active);

drop policy if exists "Students can read their own subject choices" on public.student_subjects;
create policy "Students can read their own subject choices"
  on public.student_subjects for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can add their own subject choices" on public.student_subjects;
create policy "Students can add their own subject choices"
  on public.student_subjects for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can remove their own subject choices" on public.student_subjects;
create policy "Students can remove their own subject choices"
  on public.student_subjects for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.create_student_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.student_profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_student_profile on auth.users;
create trigger on_auth_user_created_student_profile
  after insert on auth.users
  for each row execute procedure public.create_student_profile();

-- Existing Auth users predate the profile trigger, so create their default
-- free-plan profile rows as part of the migration too.
insert into public.student_profiles (user_id)
select id from auth.users
on conflict (user_id) do nothing;

create or replace function public.enforce_student_subject_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_tier text;
  selected_count integer;
begin
  if (select auth.uid()) is distinct from new.user_id then
    raise exception 'You can only change your own subject choices.'
      using errcode = '42501';
  end if;

  -- Serialize concurrent additions for a user so two simultaneous requests
  -- cannot both pass the allowance check.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select plan_tier into current_tier
  from public.student_profiles
  where user_id = new.user_id;

  if current_tier is null then
    insert into public.student_profiles (user_id)
    values (new.user_id)
    on conflict (user_id) do nothing;
    current_tier := 'free';
  end if;

  if current_tier = 'free' then
    select count(*) into selected_count
    from public.student_subjects
    where user_id = new.user_id;

    if selected_count >= 2 then
      raise exception 'The free learning plan allows up to two subjects.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_student_subject_limit_before_insert on public.student_subjects;
create trigger enforce_student_subject_limit_before_insert
  before insert on public.student_subjects
  for each row execute procedure public.enforce_student_subject_limit();

insert into public.subjects (code, name, description)
values
  ('4024', 'Mathematics', 'Build confidence with number, algebra, geometry, and statistics.'),
  ('5054', 'Physics', 'Explore forces, energy, waves, electricity, and matter.'),
  ('5070', 'Chemistry', 'Study particles, reactions, acids, metals, and organic chemistry.'),
  ('5090', 'Biology', 'Learn about cells, organisms, ecology, and human biology.'),
  ('2210', 'Computer Science', 'Understand computational thinking, systems, and programming.'),
  ('2281', 'Economics', 'Explore markets, choices, development, and the wider economy.')
on conflict (code) do update
set name = excluded.name,
    description = excluded.description;
