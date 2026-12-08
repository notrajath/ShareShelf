# ShareShelf

A campus-based sharing marketplace where students can **borrow, lend, sell, exchange, or give away** everyday essentials within their student community.

**Live App:** [https://share-shelf-smoky.vercel.app/](https://share-shelf-smoky.vercel.app/)

---

## Features

- **Accounts & Authentication:** Email/password signup and login powered by Supabase Auth with cookie-based SSR sessions.
- **Marketplace Listings:** Browse, search, and filter by category (`Books`, `Electronics`, `Stationery`, `Sports`, `Fashion`, `Hostel Essentials`, `Tools & Equipment`, `Other`), view full item details, and upload photos to Supabase Storage.
- **Requests & Offers:** Submit item requests, propose price or exchange offers on negotiable items, and reveal owner pickup contact once accepted.
- **In-App Messaging:** Real-time chat between item owners and requesters inside the Dashboard.
- **Looking For (Wanted Requests):** Post requests for un-listed items, filter by category/search, respond via email, or pre-fill a new listing with one click.
- **Student Dashboard:** Manage listings (edit, toggle `Available` / `Unavailable`, delete), review incoming requests (`Accept` / `Reject`), track outgoing requests, and manage wanted posts.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4
- **Backend:** Supabase (PostgreSQL with Row-Level Security, Auth, Storage, Realtime)
- **Hosting:** Vercel

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create `.env.local` in the project root:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   ```

3. **Set up the Supabase database:**
   Run [supabase/schema.sql](supabase/schema.sql) once in your Supabase project's **SQL Editor** to create the tables, RLS policies, `listing-images` storage bucket, and Realtime publications.

4. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
