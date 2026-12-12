# Product Card Clarity Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement the task below in the existing worktree.

**Goal:** Compare the pack behind a displayed price without visiting product detail.

**Architecture:** Derive the card price and its pack caption together from existing validated options. Share the result across existing card variants. Make the introduction lighter and shorten it to preserve first-viewport visibility.

**Tech Stack:** React, TypeScript, CSS, Vitest, Chromium.

**Spec:** docs/superpowers/specs/2026-12-12-product-card-clarity-design.md

## Global Constraints

Keep native detail links, search, navigation, four-at-a-time shelves and purchase options. No added dependencies, external writes or changes to order amounts.

## Review Focus

Unavailable cheapest pack, tied prices, implicit legacy option, inaccurate discounts, long labels on narrow cards.

### Task 1: Make card prices comparable

**Files:** lib/products/purchase-options.ts and its test; components/commerce/product-card.tsx and its test; app/{page.tsx,globals.css}; tests/home-viewport.mjs.

- [x] Add tests for 2-month price basis, availability, tied prices, unsupported discounts and legacy options. Add viewport checks for the sample pack beside its price on home and the listing; run and observe failures.
- [x] Update getProductDisplayPrice and its card consumer so the price, variation, caption and discount decision describe the same purchasable configuration. Use that price for listing budget filters, price ordering and the 30,000 KRW entry recommendation. Keep quantities on the actual option selector. Limit the visual work to the introduction, shelf labels and shared product cards.
- [x] Run focused/full Vitest, lint, production build and responsive home/menu/checkout smoke checks. Compare the first card on 320, 390 and 1440px, capture previews and commit locally.

## Observed layout

The 390px introduction is 62px tall (was 83px); at 1440px it is also 62px (was 98px). At 320×640 the first pack caption ends at y=608 without scrolling. On the phone both first-row prices now share a baseline even though the second sample name wraps. Smoke tests navigate to the matching list, verify the pack and its price, and exercise existing discovery controls; checkout smoke testing stops before submitting an order.
