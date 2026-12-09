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
  quantity integer not null default 1 check (quantity >= 1),
  bidding boolean not null default false,
  status text not null default 'Available' check (status in ('Available', 'Reserved', 'Unavailable')),
  reserved_at timestamptz,
  sold_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.listings add column if not exists quantity integer not null default 1;
alter table public.listings add column if not exists reserved_at timestamptz;
alter table public.listings add column if not exists sold_at timestamptz;
alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings add constraint listings_status_check check (status in ('Available', 'Reserved', 'Unavailable'));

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

-- 5. Auction Bids table (created before requests policy so cross-table RLS validates cleanly)
create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  bidder_id uuid not null references auth.users(id) on delete cascade,
  bidder_name text not null,
  bidder_email text not null,
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists bids_listing_id_amount_idx on public.bids (listing_id, amount desc);
create index if not exists bids_bidder_id_idx on public.bids (bidder_id);

alter table public.bids enable row level security;
grant select on public.bids to anon, authenticated;
grant insert on public.bids to authenticated;

drop policy if exists "Bids are viewable by everyone" on public.bids;
create policy "Bids are viewable by everyone"
  on public.bids for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can place bids" on public.bids;
create policy "Authenticated users can place bids"
  on public.bids for insert
  to authenticated
  with check ((select auth.uid()) = bidder_id);

create or replace function private.validate_bid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_listing record;
  current_max numeric;
begin
  select id, owner_id, bidding, status
  into target_listing
  from public.listings
  where id = new.listing_id;

  if not found then
    raise exception 'Listing not found';
  end if;

  if not target_listing.bidding then
    raise exception 'Bidding is not enabled for this listing';
  end if;

  if target_listing.status <> 'Available' then
    raise exception 'This listing is no longer available for bidding';
  end if;

  if target_listing.owner_id = new.bidder_id then
    raise exception 'Owners cannot bid on their own listing';
  end if;

  select coalesce(max(amount), 0)
  into current_max
  from public.bids
  where listing_id = new.listing_id;

  if current_max > 0 and new.amount <= current_max then
    raise exception 'Bid must be higher than the current highest bid (%)', current_max;
  end if;

  return new;
end;
$$;

drop trigger if exists on_bid_validate on public.bids;
create trigger on_bid_validate
  before insert on public.bids
  for each row execute function private.validate_bid();

-- 6. Item Requests table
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
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.requests add column if not exists accepted_at timestamptz;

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
  with check (
    requester_id <> owner_id
    and (
      ((select auth.uid()) = requester_id and status = 'Pending')
      or (
        (select auth.uid()) = owner_id
        and status = 'Accepted'
        and listing_id is not null
        and exists (
          select 1 from public.bids b
          where b.listing_id = listing_id
            and b.bidder_id = requester_id
        )
      )
    )
  );

drop policy if exists "Owners can update request status" on public.requests;
create policy "Owners can update request status"
  on public.requests for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Requesters can cancel pending requests" on public.requests;
drop policy if exists "Participants can delete their requests" on public.requests;
create policy "Participants can delete their requests"
  on public.requests for delete
  to authenticated
  using ((select auth.uid()) = owner_id or (select auth.uid()) = requester_id);

-- 7. In-App Request Messages table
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
grant select, insert, delete on public.request_messages to authenticated;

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

drop policy if exists "Request participants can delete messages" on public.request_messages;
create policy "Request participants can delete messages"
  on public.request_messages for delete
  to authenticated
  using (
    exists (
      select 1 from public.requests r
      where r.id = request_id
        and ((select auth.uid()) = r.owner_id or (select auth.uid()) = r.requester_id)
    )
  );

-- 8. Wanted / Looking For Requests table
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

-- 8b. Wanted Request In-App Messages table (private 1-on-1 chat per responder)
create table if not exists public.wanted_messages (
  id uuid primary key default gen_random_uuid(),
  wanted_id uuid references public.wanted_requests(id) on delete set null,
  wanted_item_name text not null,
  poster_id uuid not null references auth.users(id) on delete cascade,
  poster_name text not null,
  helper_id uuid not null references auth.users(id) on delete cascade,
  helper_name text not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists wanted_messages_wanted_id_idx on public.wanted_messages (wanted_id, created_at asc);
create index if not exists wanted_messages_poster_id_idx on public.wanted_messages (poster_id, created_at asc);
create index if not exists wanted_messages_helper_id_idx on public.wanted_messages (helper_id, created_at asc);

alter table public.wanted_messages enable row level security;
grant select, insert, delete on public.wanted_messages to authenticated;

drop policy if exists "Wanted chat participants can view messages" on public.wanted_messages;
create policy "Wanted chat participants can view messages"
  on public.wanted_messages for select
  to authenticated
  using ((select auth.uid()) = poster_id or (select auth.uid()) = helper_id);

drop policy if exists "Wanted chat participants can send messages" on public.wanted_messages;
create policy "Wanted chat participants can send messages"
  on public.wanted_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and poster_id <> helper_id
    and ((select auth.uid()) = poster_id or (select auth.uid()) = helper_id)
  );

drop policy if exists "Wanted chat participants can delete messages" on public.wanted_messages;
create policy "Wanted chat participants can delete messages"
  on public.wanted_messages for delete
  to authenticated
  using ((select auth.uid()) = poster_id or (select auth.uid()) = helper_id);

-- 9. Storage bucket for listing images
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

-- 10. Enable Realtime updates for live dashboard, bidding & messaging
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

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wanted_messages'
  ) then
    alter publication supabase_realtime add table public.wanted_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bids'
  ) then
    alter publication supabase_realtime add table public.bids;
  end if;
end $$;
