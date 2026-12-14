# Club Store Creator

A Next.js App Router application deployed to Cloudflare Workers.

## Access

The app uses one shared password. There are no email addresses, individual accounts, or public sign-up.

Set these as **Cloudflare Worker secrets** for `club-store-creator`:

- `CLUB_STORE_PASSWORD`: the shared password.
- `CLUB_STORE_SESSION_SECRET`: a separate random secret used to sign secure, HttpOnly login sessions. Use at least 32 random bytes.

Neither value belongs in this public GitHub repository or in a `NEXT_PUBLIC_*` variable. A fresh deployment is triggered by pushing a commit to the connected `main` branch after saving or changing either secret.

## Cloudflare deployment

The Worker is named `club-store-creator`.

For Cloudflare Workers Builds, use:

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`
- Root directory: leave blank (repository root).

## Supabase

The Supabase project remains connected for future application data features. The current shared-password gate does not use Supabase email authentication or require individual Supabase accounts. Keep the existing database and RLS setup intact.
