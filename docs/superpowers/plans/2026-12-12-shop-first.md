# Product-first Home Implementation Plan

> For agentic workers: use superpowers:executing-plans or superpowers:subagent-driven-development task by task.

**Goal:** Make the first product and price visible at three seconds.

**Architecture:** Keep server-rendered products and existing product detail/cart routes. Change the ordering of the existing home sections and their CSS.

**Tech Stack:** Next.js, React, Vitest, Chromium.

**Spec:** docs/superpowers/specs/2026-12-12-shop-first-design.md

## Global Constraints

Preserve green branding, accessible navigation, search query parameters and actual option pricing. No new data or promotion to production.

## Review Focus

Small phones; missing product images; sample catalog; option products; products beyond the first four.

### Task 1: Constrain the mobile search and carousel

- [x] In tests/home-viewport.mjs reproduce the off-screen search button; confirm the fail on the existing shop.
- [x] Bound the grid tracks in app/globals.css and verify actual search submission and horizontal carousel movement at 320, 390 and 620px.

### Task 2: Put the first product before benefits

- [ ] Update app/page.test.tsx to require the descriptive heading and DOM order; extend the browser test for complete name and price at 390×844 and 1440×900. Run and confirm failure.
- [ ] In app/page.tsx use one short introduction, render best cards before proof/benefits; keep sample notices and product-detail option selection. Update only affected layout rules and obsolete assertions in app/home-responsive-css.test.ts.
- [ ] Run the focused tests, full suite, lint, production build; repeat the 3s check and exercise option selection → cart → checkout without submitting a real order.
