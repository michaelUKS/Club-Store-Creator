# Club Store Creator

A Next.js App Router starter connected to the Supabase project `rdkuvojbiqmqeqfyeato`.

## Included

- Email/password registration and login.
- Email confirmation callback (when confirmation is enabled in Supabase Auth).
- Server-side session refresh using the Next.js `proxy.ts` convention and `supabase.auth.getClaims()`.
- Protected `/dashboard` route, with a second server-side claims check.
- Logout.
- Supabase browser and server clients using `@supabase/ssr`.
- A private `profiles` table with row-level security and per-user policies.

## Configure

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Club-Store-Creator project.
4. In Supabase **Authentication → URL Configuration**, set the Site URL to your deployed app URL and add these Redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://YOUR-DEPLOYED-DOMAIN/auth/callback`
5. Run locally with `npm run dev`.

The publishable key is intended for browser use. Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_*` variable or commit it to Git.

## Checks

Run `npm run typecheck`, `npm run lint`, and `npm run build` after installing dependencies.
