create table if not exists public.apartments (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 200),
  location text check (char_length(location) between 1 and 300),
  price numeric check (price between 0 and 100000000),
  size text check (size in ('1+kk', '1+1', '2+kk', '2+1', '3+kk', '3+1', '4+kk', '4+1', '5+kk', '5+1', '6+', 'atypical', 'room')),
  area numeric check (area between 1 and 100000),
  url text not null default '' check (url = '' or url ~* '^https?://'),
  notes text not null default '' check (char_length(notes) <= 3000),
  created_at timestamptz not null default now()
);

alter table public.apartments
  alter column location drop not null,
  alter column price drop not null,
  alter column size drop not null,
  alter column area drop not null,
  alter column url set default '';

alter table public.apartments
  drop constraint if exists apartments_url_check,
  drop constraint if exists apartments_url_optional_check;

alter table public.apartments
  add constraint apartments_url_optional_check
  check (url = '' or url ~* '^https?://');

alter table public.apartments
  drop constraint if exists apartments_at_least_one_field_check;

alter table public.apartments
  add constraint apartments_at_least_one_field_check
  check (
    length(btrim(name)) > 0
    or coalesce(length(btrim(location)), 0) > 0
    or price is not null
    or size is not null
    or area is not null
    or url <> ''
    or length(btrim(notes)) > 0
  ) not valid;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  apartment_id uuid not null references public.apartments(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists comments_apartment_created_idx
  on public.comments (apartment_id, created_at);

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

revoke all on public.site_admins from anon, authenticated;

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.site_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to authenticated;

alter table public.apartments enable row level security;
alter table public.comments enable row level security;
alter table public.site_admins enable row level security;

drop policy if exists "Apartments are public to read" on public.apartments;
create policy "Apartments are public to read"
  on public.apartments for select to anon, authenticated
  using (true);

drop policy if exists "Anyone can submit an apartment" on public.apartments;
create policy "Anyone can submit an apartment"
  on public.apartments for insert to anon, authenticated
  with check (true);

drop policy if exists "Only site admins can update apartments" on public.apartments;
create policy "Only site admins can update apartments"
  on public.apartments for update to authenticated
  using (public.is_site_admin())
  with check (public.is_site_admin());

drop policy if exists "Only site admins can delete apartments" on public.apartments;
create policy "Only site admins can delete apartments"
  on public.apartments for delete to authenticated
  using (public.is_site_admin());

drop policy if exists "Comments are public to read" on public.comments;
create policy "Comments are public to read"
  on public.comments for select to anon, authenticated
  using (true);

drop policy if exists "Anyone can post a comment" on public.comments;
create policy "Anyone can post a comment"
  on public.comments for insert to anon, authenticated
  with check (true);

grant select, insert on public.apartments to anon, authenticated;
grant update, delete on public.apartments to authenticated;
grant select, insert on public.comments to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'apartments'
  ) then
    execute 'alter publication supabase_realtime add table public.apartments';
  end if;
end
$$;
