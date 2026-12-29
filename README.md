# Comment

## Deploy
1. Create a project at supabase.com. In SQL Editor, run `supabase/schema.sql` once.
2. Copy the Project URL and publishable key (never the secret key).
3. Push this folder to GitHub and import it in Vercel (preset: Vite).
4. In Vercel, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`, then deploy.
5. In Supabase, Authentication > URL Configuration: set Site URL to your Vercel URL.
6. Before real users, add custom SMTP in Supabase; the built-in email sender is for testing only.

## Run locally
Copy `.env.example` to `.env.local`, fill it in, then `npm install && npm run dev`.
