# Store Menu Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Choose a shopping destination without scrolling through unrelated groups.

**Architecture:** Reuse the storefront menu and existing document links. Keep all groups side by side on desktop; switch among the same groups in the mobile drawer.

**Tech Stack:** React, Next.js, CSS, Vitest, Chromium.

**Spec:** docs/superpowers/specs/2026-12-12-store-menu-design.md

## Global Constraints

Keep current URLs, compact search, header height on phones, authenticated/guest actions and the product-first homepage. No new dependencies, Firebase changes or production writes.

## Review Focus

Short screens, keyboard-only activation, hidden groups excluded from focus, resize while a menu is open, guest vs member navigation.

### Task 1: Redesign the shared menu

- [x] Add behavior tests to components/shell/{site-header,mega-menu}.test.tsx for new arrivals, mobile group switching, correct destinations, account/shopping separation, and update responsive tests to match the selected group. Run focused tests and observe failures.
- [x] Update lib/navigation/storefront-menu.ts, components/shell/{site-header,mega-menu}.tsx and app/globals.css; use accessible buttons/links, native document navigation when the menu unmounts, keep the groups data-driven.
- [x] Prove the visible links on 320–1440px, actual category, health, age, sorting, search and account routes, Escape and resize in tests/store-menu-viewport.mjs. Run full tests, lint, production build; record before/after. Commit locally.

## Browser checks

- At 390 × 844, with the same local guest state, the old menu was 2,089 px high and the skin link began at y=1,241 px. Selecting 건강 고민 in the new menu shows all ten choices without scrolling: skin now begins at y=427 px; the menu content is 888 px tall.
- At 1440 px, the expanded panel is 320 px tall (was 407 px). At 768 px the header shortcuts still fit one row.
- On short landscape screens, check the last promotion at 844 × 320 after scrolling the panel and reverse-Tab through the 620 × 320 drawer below its sticky heading. Both checks initially reproduced clipped links and now pass without scrolling the page behind the menu.
- With BASE_URL pointing to a local build, run `node tests/store-menu-viewport.mjs` and `node tests/home-viewport.mjs`. PW_CORE / CHROME_BIN can point to an existing Playwright and Chromium installation.
- Review boundary: account-state links and the option → cart → checkout flow were verified without creating a real account or submitting a payment. Live authentication and payment operations are not asserted by this menu change.
