-- ShareShelf Supabase Schema, RLS Policies, Storage & Realtime Setup
-- Run this entire script once in Supabase Dashboard -> SQL Editor.

-- 1. Private schema for auth trigger function (keeps SECURITY DEFINER out of public API)
create schema if not exists private;

-- 2. Schema usage grants (required when auto-grant is disabled)
grant usage on schema public to anon, authenticated;

-- 3. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Profiles readable by authenticated users" on public.profiles;
create policy "Profiles readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 4. Marketplace Listings table
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_name text not null,
  owner_email text not null,
  name text not null,
  category text not null,
  description text not null,
  condition text not null,
  mode text not null,
  price text not null,
  contact text not null default '',
  image_url text,
  bidding boolean not null default false,
  status text not null default 'Available' check (status in ('Available', 'Unavailable')),
  created_at timestamptz not null default now()
);

create index if not exists listings_owner_id_idx on public.listings (owner_id);
create index if not exists listings_created_at_idx on public.listings (created_at desc);

alter table public.listings enable row level security;
grant select on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;

drop policy if exists "Listings are viewable by everyone" on public.listings;
create policy "Listings are viewable by everyone"
  on public.listings for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create own listings" on public.listings;
create policy "Authenticated users can create own listings"
  on public.listings for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can update own listings" on public.listings;
create policy "Owners can update own listings"
  on public.listings for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete own listings" on public.listings;
create policy "Owners can delete own listings"
  on public.listings for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- 5. Item Requests table
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  item_name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_name text not null,
  owner_email text not null,
  owner_contact text,
  requester_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null,
  requester_email text not null,
  duration text not null,
  offer_amount text,
  message text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Rejected')),
  created_at timestamptz not null default now()
);

create index if not exists requests_owner_id_idx on public.requests (owner_id);
create index if not exists requests_requester_id_idx on public.requests (requester_id);
create index if not exists requests_listing_id_idx on public.requests (listing_id);

alter table public.requests enable row level security;
grant select, insert, update, delete on public.requests to authenticated;

drop policy if exists "Participants can view their requests" on public.requests;
create policy "Participants can view their requests"
  on public.requests for select
  to authenticated
  using ((select auth.uid()) = owner_id or (select auth.uid()) = requester_id);

drop policy if exists "Users can create requests for others listings" on public.requests;
create policy "Users can create requests for others listings"
  on public.requests for insert
  to authenticated
  with check ((select auth.uid()) = requester_id and requester_id <> owner_id);

drop policy if exists "Owners can update request status" on public.requests;
create policy "Owners can update request status"
  on public.requests for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Requesters can cancel pending requests" on public.requests;
create policy "Requesters can cancel pending requests"
  on public.requests for delete
  to authenticated
  using ((select auth.uid()) = requester_id and status = 'Pending');

-- 6. In-App Request Messages table
create table if not exists public.request_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists request_messages_request_id_idx on public.request_messages (request_id, created_at asc);
create index if not exists request_messages_sender_id_idx on public.request_messages (sender_id);

alter table public.request_messages enable row level security;
grant select, insert on public.request_messages to authenticated;

drop policy if exists "Request participants can view messages" on public.request_messages;
create policy "Request participants can view messages"
  on public.request_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and ((select auth.uid()) = r.owner_id or (select auth.uid()) = r.requester_id)
    )
  );

drop policy if exists "Request participants can send messages" on public.request_messages;
create policy "Request participants can send messages"
  on public.request_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and ((select auth.uid()) = r.owner_id or (select auth.uid()) = r.requester_id)
    )
  );

-- 7. Wanted / Looking For Requests table
create table if not exists public.wanted_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null,
  requester_email text not null,
  item_name text not null,
  category text not null,
  type text not null check (type in ('Borrow', 'Buy', 'Exchange', 'Free')),
  description text not null,
  deadline text not null default '',
  status text not null default 'Open' check (status in ('Open', 'Fulfilled')),
  created_at timestamptz not null default now()
);

create index if not exists wanted_requests_requester_id_idx on public.wanted_requests (requester_id);
create index if not exists wanted_requests_status_created_idx on public.wanted_requests (status, created_at desc);

alter table public.wanted_requests enable row level security;
grant select on public.wanted_requests to anon, authenticated;
grant insert, update, delete on public.wanted_requests to authenticated;

drop policy if exists "Wanted requests are viewable by everyone" on public.wanted_requests;
create policy "Wanted requests are viewable by everyone"
  on public.wanted_requests for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create wanted requests" on public.wanted_requests;
create policy "Authenticated users can create wanted requests"
  on public.wanted_requests for insert
  to authenticated
  with check ((select auth.uid()) = requester_id);

drop policy if exists "Requesters can update own wanted requests" on public.wanted_requests;
create policy "Requesters can update own wanted requests"
  on public.wanted_requests for update
  to authenticated
  using ((select auth.uid()) = requester_id)
  with check ((select auth.uid()) = requester_id);

drop policy if exists "Requesters can delete own wanted requests" on public.wanted_requests;
create policy "Requesters can delete own wanted requests"
  on public.wanted_requests for delete
  to authenticated
  using ((select auth.uid()) = requester_id);

-- 8. Storage bucket for listing images
insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Listing images are publicly readable" on storage.objects;
create policy "Listing images are publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'listing-images');

drop policy if exists "Users can upload listing images to own folder" on storage.objects;
create policy "Users can upload listing images to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update own listing images" on storage.objects;
create policy "Users can update own listing images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete own listing images" on storage.objects;
create policy "Users can delete own listing images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 9. Enable Realtime updates for live dashboard & messaging
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'listings'
  ) then
    alter publication supabase_realtime add table public.listings;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'requests'
  ) then
    alter publication supabase_realtime add table public.requests;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'request_messages'
  ) then
    alter publication supabase_realtime add table public.request_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wanted_requests'
  ) then
    alter publication supabase_realtime add table public.wanted_requests;
  end if;
end $$;
