create table if not exists public.apartments (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 200),
  location text not null check (char_length(location) between 1 and 300),
  price numeric not null check (price between 0 and 100000000),
  size text not null check (size in ('1+kk', '1+1', '2+kk', '2+1', '3+kk', '3+1', '4+kk', '4+1', '5+kk', '5+1', '6+', 'atypical', 'room')),
  area numeric not null check (area between 1 and 100000),
  url text not null check (url ~* '^https?://'),
  notes text not null default '' check (char_length(notes) <= 3000),
  created_at timestamptz not null default now()
);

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
