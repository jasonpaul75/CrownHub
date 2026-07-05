# Event Store & Direct Payments — Implementation Plan

## Overview

Outward-facing event page with:
- **Merchandise** — directors sell products
- **Contestant sign-up** — registration with payment
- **Services** — director-defined services (e.g. headshots, coaching)
- **Stripe Connect** — directors receive payments directly to their Stripe account

---

## Phase 1: Foundation ✓ (Done)
- [x] Public event page route (`/e/:eventId`)
- [x] Firestore rules: public read when `publicStoreEnabled`; products/services subcollections
- [x] Event store toggle in director UI (`EventDetailLayout`)
- [x] Stripe Connect Express onboarding (Cloud Functions: `createConnectAccount`, `createAccountLink`)
- [x] Director: Connect Stripe button, store link, copy/open store

## Phase 2: Merchandise
- Products subcollection: `events/{eventId}/products`
- Director: add/edit/delete products (name, price, description, image)
- Store page: product grid, add to cart
- Checkout with Stripe (destination charge to director's Connect account)

## Phase 3: Contestant Sign-up
- Sign-up form: name, division, optional areas, photo upload
- Entry fee (director-set amount)
- Payment → add to `events/{eventId}/contestants`
- Confirmation email (optional)

## Phase 4: Services
- Services subcollection: `events/{eventId}/services`
- Director: add services (name, price, description)
- Store page: services section, checkout
- Orders subcollection for tracking

---

## Stripe Connect Setup

1. **Platform** uses Stripe Connect Express.
2. **Directors** complete Connect onboarding → `stripeConnectAccountId` stored on user.
3. **Checkout** uses destination charges: `transfer_data.destination = stripeConnectAccountId`.
4. **Payouts** go directly to the director's bank account.

### Config Required
- `stripe.secret`, `stripe.webhook_secret` (existing)
- `stripe.connect_client_id` — optional for basic onboarding; required if using Stripe-hosted Connect flow. For custom flow we use `accounts.create` + `accountLinks.create` (no client_id needed for backend-only).

---

## Firestore Structure

```
events/{eventId}
  - publicStoreEnabled: boolean
  - storeLink: string (optional, for sharing)

  products/{productId}
  - name, price (cents), description, imageUrl, createdAt

  services/{serviceId}
  - name, price (cents), description, createdAt

  orders/{orderId}  // created by Cloud Function after payment
  - customerEmail, items, total, status, stripeSessionId, createdAt
```

---

## Security

- Public store page: read-only for event (when enabled), products, services
- Orders: created by Cloud Function (Stripe webhook)
- Contestant sign-up: create in contestants via Cloud Function after payment (or with signed token)
