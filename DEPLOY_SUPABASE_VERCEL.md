# Deploying MiningWebs on Supabase + Vercel

## 1. Set Up Supabase (PostgreSQL + Auth)

1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. **Create database tables** (pick either method):
   - **Option A (SQL Editor — fastest):** Open **SQL Editor** in Supabase, paste the contents of `supabase/schema.sql`, and click **Run**.
   - **Option B (Drizzle CLI):** Set `DATABASE_URL` locally and run `npm run db:push:supabase`.
3. **Configure Authentication:**
   - Go to **Authentication → Providers** and keep **Email** enabled (and optionally enable **Google** OAuth).
   - Go to **Authentication → URL Configuration** and set **Site URL** to your Vercel domain (e.g., `https://miningwebs.vercel.app`) and add it to **Redirect URLs**.
4. **Copy Credentials:**
   - **Database Pooler URI:** Project Settings → Database → Connection string → **Transaction Pooler (port 6543)** URI (`DATABASE_URL`).
   - **Project URL & Keys:** Project Settings → API → `Project URL`, `anon public` key, and `service_role` secret key.

## 2. Deploy to Vercel

1. Push this repository to GitHub.
2. Open [Vercel](https://vercel.com/new), import the GitHub repository (Vercel will read `vercel.json` automatically).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `DATABASE_URL` = your Supabase Transaction Pooler URI
   - `SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase `service_role` key (server-only)
   - `VITE_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon` key
   - `ADMIN_EMAIL` = your administrator email (e.g., `vishal07252@gmail.com`)
4. Click **Deploy**. On the first visit, MiningWebs will automatically seed initial Zoho & software developer communities, sample posts, stories, and jobs into Supabase PostgreSQL.
