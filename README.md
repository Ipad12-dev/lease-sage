# LeaseSage

AI lease review for renters. Upload a rental agreement (PDF), get an instant report of
illegal/predatory clauses, your real move-in cost, and a polite negotiation email draft.

Built with **Next.js 16 (App Router)**, **Supabase** (auth, Postgres, storage), **OpenAI**,
and **Paystack** for payments.

## Tech stack

- **Next.js 16** — App Router, React 19, Tailwind v4, Turbopack
- **Supabase** — Auth (email/password), Postgres database, file storage, RLS
- **OpenAI** — GPT-4o-mini lease analysis
- **Paystack** — one-time credit packs (no subscriptions)

## Local setup

### 1. Prerequisites

- Node.js **>= 22.3.0**
- A Supabase project
- An OpenAI API key
- Paystack test keys (from the Paystack dashboard)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

Copy `.env.example` to `.env.local` and fill in the values:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=
PAYSTACK_SECRET_KEY=
APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Set up Supabase

1. In the Supabase **SQL Editor**, run the contents of `supabase/schema.sql`.
   This creates `profiles`, `documents`, `transactions`, RLS policies, the signup trigger,
   and the `add_credits()` function.
2. Create a **storage bucket** named `documents` (public or private — private is recommended).
3. Under **Authentication → Providers**, make sure **Email** is enabled.
4. Under **Authentication → URL Configuration**, set:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** `http://localhost:3000/**`

### 5. Run locally

```bash
npm run dev
```

Open http://localhost:3000.

## How payments work

Users buy **credit packs** (1, 5, or 12 analyses). A checkout redirects to Paystack; on a
successful `charge.success` webhook the user is credited atomically via
`add_credits()`. There are no subscriptions.

### Paystack webhook

In the Paystack dashboard, add a webhook endpoint:

```
https://<your-domain>/api/paystack/webhook
```

The webhook verifies the HMAC-SHA512 signature before crediting.

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it in the Vercel dashboard (Framework preset: **Next.js**). No build settings
   changes are needed — `vercel.json` pins `next build` / `npm install`.
3. Add the same environment variables (from `.env.local`) in **Settings → Environment Variables**.
4. Deploy.

### Post-deploy steps

- Update Supabase **Site URL** and **Redirect URLs** to your production domain.
- Set the Paystack webhook to `https://<your-domain>/api/paystack/webhook`.
- Note: the Hobby plan caps serverless functions at **60s**. If analysis routinely exceeds
  this, upgrade to Pro or move analysis to a background queue.

## Project structure

```
src/
  app/
    page.tsx              # Landing page
    pricing/page.tsx      # Pricing + checkout
    login, register       # Auth pages
    app/                  # Protected dashboard
      upload/             # PDF upload
      documents/[id]/     # Analysis results
    api/                  # Route handlers
      analyze/            # PDF → AI analysis (core logic)
      auth/               # login / register / logout
      documents/          # document records + status polling
      paystack/           # initialize / verify / webhook
  components/             # UI components
  lib/
    ai/                   # OpenAI analysis + rule engine
    supabase/             # client / server / admin clients
    paystack.ts           # Paystack API helpers + plans
    types.ts, utils.ts
  proxy.ts                # Next.js 16 proxy (formerly middleware)
supabase/schema.sql       # Database schema
```

## Disclaimer

LeaseSage provides general information, **not legal advice**. Users should consult a licensed
attorney or a local tenants' rights organization for a definitive opinion.
