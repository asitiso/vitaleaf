# Product Discovery Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans or superpowers:subagent-driven-development task by task.

**Goal:** Browse more distinct products and prices from home without leaving the page.

**Architecture:** Keep the server catalogue and existing detail links. Use a native scroll-snap shelf for ranked/new items and a server-selected compact discovery row. Decorate missing photos locally.

**Tech Stack:** React, Next.js, CSS, Vitest, Chromium.

**Spec:** docs/superpowers/specs/2026-12-12-product-discovery-design.md

## Global Constraints

Keep the four-card first group, real rankings, sample disclosure, current checkout, green branding and the 3-second price check. No new dependencies, external image requests or writes to production.

## Review Focus

Small catalogue, uneven last page, swipe/resize/keyboard behavior, category aliases and unavailable stock, failed photos versus real photos.

### Task 1: Surface other categories and make missing photos distinguishable

- [ ] Add failing tests in app/page.test.tsx and components/commerce/product-card.test.tsx: no repeated first-four IDs, one-per-category preference, no empty discovery, working detail links, distinct decorative art and unmodified real photos.
- [ ] Implement selectDiscoveryProducts in lib/products/discovery.ts, shared card artwork and compact price-first cards. Place discovery before benefits in app/page.tsx.
- [ ] Verify with focused Vitest and commit.

### Task 2: Browse each shelf in four-product pages

- [ ] Extend tests/home-viewport.mjs and app/page.test.tsx for next/previous, disabled endpoints, accessible swipe pages and the existing 3-second preview. Confirm current desktop behavior fails.
- [ ] Implement HomeProductShelf and its native scroll-snap pages, controls and small-screen layout. Replace only the obsolete hidden-card CSS/test.
- [ ] Verify 320–1440px, keyboard and a sample product → detail → basket → checkout without placing an order. Run pnpm test, lint and build:vercel. Commit.
