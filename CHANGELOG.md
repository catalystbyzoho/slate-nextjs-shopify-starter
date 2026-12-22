# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0]

### Added
- Next.js storefront for Catalyst Slate backed by the Shopify Storefront API, with catalog search, sorting, pagination, and product variant selection.
- Shopify-hosted checkout and a persistent storefront cart that keeps the full Storefront cart ID in an HttpOnly cookie rather than returning it in API or action responses.
- Plain-text product descriptions and a required public HTTPS origin for production canonical URLs, sitemap, and robots metadata.
