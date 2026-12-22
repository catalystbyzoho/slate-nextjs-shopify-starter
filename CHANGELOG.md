# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-09

### Added
- Headless Shopify storefront built with Next.js App Router, Tailwind CSS v4, and shadcn/base-ui components.
- Product catalog, search, sorting, cursor pagination, collection pages, and product detail variant/gallery selector.
- Persistent Shopify cart drawer powered by httpOnly cookies, Server Actions, and `/api/cart`.
- Vitest + React Testing Library test suite (`test/`) with 51 passing tests.
- GitHub Actions CI (`ci.yml`) and tag-based Release (`release.yml`) workflows.
- Semantic versioning release scripts (`release:patch`, `release:minor`, `release:major`).

### Fixed
- Client-side Next.js `Link` navigation in pagination.
- Variant-accurate sale/compare-at pricing and fallback for unavailable option combinations.
- Cart error handling to preserve existing cart on inventory errors and clear stale cart cookies.
- Static/ISR route caching support by moving cart hydration to client mount.
