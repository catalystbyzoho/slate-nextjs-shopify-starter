# Catalyst Store — Next.js Shopify Storefront

A headless e-commerce storefront built with Next.js 16 (App Router), React 19, Tailwind CSS v4, shadcn/ui, and the Shopify Storefront GraphQL API.

[![CI](https://github.com/catalystbyzoho/slate-nextjs-shopify-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/catalystbyzoho/slate-nextjs-shopify-starter/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/v/tag/catalystbyzoho/slate-nextjs-shopify-starter?label=version&sort=semver)](https://github.com/catalystbyzoho/slate-nextjs-shopify-starter/releases)

## Quick Start

Use the latest **Node.js 22** release and a Shopify development store.

```bash
git clone https://github.com/catalystbyzoho/slate-nextjs-shopify-starter.git
cd slate-nextjs-shopify-starter
npm ci
cp .env.example .env.local
npm run dev
```

Set `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_ACCESS_TOKEN` in `.env.local` and restart to browse products published to the connected sales channel.

- **Catalog & Product Pages:** `/`, `/products` (search, sort, pagination), and `/products/[handle]` (variant selector, zoom/swipe gallery, plain-text description, streamed recommendations).
- **Cart & Checkout:** Slide-over `CartDrawer` backed by `httpOnly` cookies, Server Actions, `/api/cart`, and Shopify hosted checkout.
- **Theme & RTL:** Dark mode by default with header toggle, RTL-ready logical CSS, and `npm run shadcn:apply -- <preset>` support.

## Deployment (Zoho Catalyst Slate)

Deploy this Next.js App Router storefront (SSR, ISR, Server Actions, and API routes) to **Zoho Catalyst Slate** via the Catalyst CLI or Git integration:

1. **Activate Slate & Authenticate CLI**
   Open the [Zoho Catalyst Console](https://console.catalyst.zoho.com/), select your project → **Slate** → **Start Exploring** (one-time setup), then install and log in to the CLI:
   ```bash
   npm install -g zcatalyst-cli
   catalyst login
   ```
2. **Link the Next.js App**
   From the template root (or connect your GitHub repo in **Slate → Create App**):
   ```bash
   catalyst slate:link --source . --name catalyst-store --framework nextjs -ni
   ```
3. **Configure Environment Variables**
   In **Slate → Settings → Environment Variables**, set:
   - `SHOPIFY_STORE_DOMAIN` (e.g. `your-store.myshopify.com`)
   - `SHOPIFY_STOREFRONT_ACCESS_TOKEN` (Storefront API token)
   - `SHOPIFY_API_VERSION` (optional, defaults to `2026-10`)
   - `SHOPIFY_STORE_NAME` (optional, defaults to `Catalyst Store`)
   - `NEXT_PUBLIC_SITE_URL` (required at production build time; your public HTTPS origin, with no path, query, fragment, or credentials)
4. **Verify Locally & Deploy**
   Test locally with Catalyst, run checks, deploy to Development, then promote to Production:
   ```bash
   catalyst serve --only slate
   npm run lint && npm test && npm run build
   catalyst deploy slate catalyst-store -ni
   catalyst deploy slate catalyst-store --production -ni
   ```

> **Note:** Never commit `.env.local` or API tokens. Git-connected Slate apps auto-build on push to `main`.

## Scripts

- `npm run dev` / `npm run build` — Local development & production build
- `npm run lint` / `npm test` — ESLint & Vitest suite
- `npm run shadcn:apply -- <preset>` — Apply a shadcn/ui preset and sync App Router boundaries

The production build fetches Google Fonts and requires `NEXT_PUBLIC_SITE_URL`. Local `npm run dev` defaults to `http://localhost:3000`; CI uses a reserved example origin.

## Before Going Live

- In a Shopify development store, verify the effective Storefront API version, published catalog, variant selection, cart updates, and Shopify-hosted checkout. Check that cart API and action responses do not include the full Storefront cart ID.
- Set the public HTTPS origin in Slate before building. Check the home and product canonical URLs, `/sitemap.xml`, and `/robots.txt` against that origin.
- Keep the Storefront access token server-side and out of Git. See the [security policy](SECURITY.md).

## License

This template is licensed under the Apache License 2.0. See [LICENSE](LICENSE).
