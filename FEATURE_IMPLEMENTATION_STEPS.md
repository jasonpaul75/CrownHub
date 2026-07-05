# Crown Hub — Feature Implementation Steps

This document breaks down the suggested features into actionable implementation steps. Work through them in order of priority, or pick items by phase.

**Director event UI:** All routes under `/director/event/:eventId` use **`EventDetailLayout.jsx`** (and nested tab pages). There is no separate `EventDetail.jsx` in the codebase.

## Status Overview

| Phase | Feature | Status |
|-------|---------|--------|
| 1.1 | Judge nav bar | ✅ DONE |
| 1.2 | Judge progress indicator | ✅ DONE |
| 1.3 | Admin modals (ConfirmDialog/PromptDialog) | ✅ DONE |
| 1.4 | Director setup checklist | ✅ DONE |
| 1.5 | Public event browse | ✅ DONE |
| 2.1 | Judge slider scoring | ✅ DONE |
| 2.2 | Offline judging (persistence + OfflineBanner) | ✅ DONE |
| 2.3 | Judge QR code entry | ⛔ WON’T DO (use station link / judge login) |
| 3.1 | Guided setup wizard | ✅ DONE |
| 3.2 | Contestant portal | ✅ DONE |
| 3.3 | Bulk contestant import | ✅ DONE |
| 4.1 | Real-time viewer's choice leaderboard | ✅ DONE |
| 4.2 | Contestant profile pages (public) | ✅ DONE |
| 4.3 | Vote bundles & discount codes | ✅ DONE |
| 5.1 | Admin sidebar navigation | ✅ DONE |
| 5.2 | SMS for station links | ✅ DONE |
| 6.1 | Scoring normalization | ✅ DONE |
| 6.2 | Revenue dashboard for directors | ✅ DONE |

---

## Phase 1: Quick Wins (Low Effort, High Impact)

### 1.1 Judge Navigation Bar [DONE]

**Goal:** Give judges persistent navigation instead of relying on browser back.

**Steps:**
1. Open `app/src/JudgeLayout.jsx` (or create it if missing).
2. Add a minimal top bar with:
   - "Crown Hub" or event name (links to `/judge`)
   - "Sign out" button
3. Wrap Judge routes in this layout in `App.jsx`.
4. Ensure the bar is visible on `/judge` and `/judge/event/:eventId`.

**Files:** `JudgeLayout.jsx`, `App.jsx`

---

### 1.2 Judge Progress Indicator [DONE]

**Goal:** Show judges "Area 2 of 4" and "Contestant 5 of 12" for context.

**Steps:**
1. In `JudgeEventScore.jsx`, locate where `selectedAreaId` and `currentIndex` are used.
2. Add a progress badge above or below the scoring UI:
   - `Area: {currentAreaIndex + 1} of {sortedAreas.length}`
   - `Contestant: {currentIndex + 1} of {contestantsToScore.length}`
3. Compute `currentAreaIndex` from `sortedAreas.findIndex(a => a.id === selectedAreaId)`.
4. Apply the same pattern in `StationJudgeScore.jsx`.

**Files:** `JudgeEventScore.jsx`, `StationJudgeScore.jsx`

---

### 1.3 Replace Admin window.confirm with Modals [DONE]

**Goal:** Use shared ConfirmDialog instead of `window.confirm` and `window.prompt`.

**Steps:**
1. In `Admin.jsx`, search for `window.confirm` and `window.prompt`.
2. For each:
   - Add state: `confirmDialog: { open, title, message, onConfirm, onCancel }`
   - Replace `window.confirm` with `setConfirmDialog({ open: true, ... })`
   - Render `<ConfirmDialog ... />` using that state.
3. For `window.prompt`, create a simple `PromptDialog` component (input + Confirm/Cancel) or use an inline modal.
4. In `AdminUserView.jsx`, apply the same pattern if it uses `window.confirm`/`prompt`.

**Files:** `Admin.jsx`, `AdminUserView.jsx`, optionally `PromptDialog.jsx`

---

### 1.4 Director Setup Checklist [DONE]

**Goal:** Show directors a "Event readiness" checklist with progress.

**Steps:**
1. Create `app/src/components/EventSetupChecklist.jsx`.
2. Define checklist items (e.g.):
   - At least 1 contestant
   - At least 1 judge
   - At least 1 area of competition
   - Scoring range set
   - At least 1 division (if using divisions)
3. Accept props: `event`, `contestants`, `judges`, `areas`, `divisions`.
4. Render checkmarks for completed items and empty circles for incomplete.
5. Add the component to `EventLanding.jsx` or `EventDetailLayout.jsx` (visible on event home).
6. Optionally show a compact version in the event tab bar.

**Files:** `EventSetupChecklist.jsx`, `EventLanding.jsx` or `EventDetailLayout.jsx`

---

### 1.5 Public Event Browse [DONE]

**Goal:** Let users discover events by date, location, or search without favoriting first.

**Steps:**
1. Create `app/src/pages/EventBrowse.jsx`.
2. Query Firestore: `events` collection, filter by:
   - `date >= today` (or configurable)
   - Optional: `location` (text search or proximity)
   - Optional: `name` (text search)
3. Add Firestore rules for public read of events (name, date, location, imageUrl if public).
4. Add route `/events` or `/browse` and link from User home or landing.
5. Add a search/filter bar (date range, location, search term).
6. Render event cards with name, date, location, CTA to view event or favorite.

**Files:** `EventBrowse.jsx`, `App.jsx`, `firestore.rules`, `User.jsx` (or User home)

---

## Phase 2: Judge UX & Offline

### 2.1 Judge Slider / Gesture Scoring [DONE]

**Goal:** Add slider or tap-to-decrement as an alternative to numeric input.

**Steps:**
1. In `JudgeEventScore.jsx`, locate the criterion score input (e.g. `input type="number"`).
2. Add a range slider: `<input type="range" min={minScore} max={maxScore} step={step} value={...} onChange={...} />`
3. Optionally add a toggle: "Slider" vs "Number" input mode (store in localStorage).
4. Apply the same in `StationJudgeScore.jsx`.
5. Ensure slider is accessible (labels, keyboard support).

**Files:** `JudgeEventScore.jsx`, `StationJudgeScore.jsx`

---

### 2.2 Offline Judging for Judge Stations [DONE]

**Goal:** Cache scores when offline and sync when back online.

**Steps:**
1. Enable Firestore offline persistence in `firebase.js`:
   ```js
   import { enableIndexedDbPersistence } from 'firebase/firestore'
   enableIndexedDbPersistence(db).catch(err => { if (err.code === 'failed-precondition') return })
   ```
2. In `StationJudgeScore.jsx`, scores are written to Firestore; Firestore will queue writes when offline.
3. Add `OfflineBanner` or similar when `navigator.onLine === false`.

**Note:** If judges need to write to a custom collection that doesn't persist well, consider a local queue (IndexedDB) and a sync function. For most cases, Firestore persistence is sufficient.

**Files:** `firebase.js`, `StationJudgeScore.jsx`

---

### 2.3 Judge QR Code Entry [SKIPPED]

**Goal:** Let judges scan contestant QR to jump to that contestant.

**Steps:**
1. Ensure contestants have QR codes (check `EventContestants.jsx` or contestant detail).
2. Add a "Scan QR" button on the scoring screen.
3. Use `jsQR` (already in package.json) or `@capacitor/barcode-scanner` to scan.
4. On scan, parse contestant ID from QR payload.
5. Find index of that contestant in `contestantsToScore` and set `setCurrentIndex(idx)`.

**Files:** `JudgeEventScore.jsx`, `StationJudgeScore.jsx`

---

## Phase 3: Director Onboarding & Contestant Portal

### 3.1 Guided Setup Wizard [DONE]

**Goal:** Step-by-step flow for new event setup.

**Steps:**
1. Create `app/src/components/EventSetupWizard.jsx`.
2. Define steps: [1. Basics, 2. Divisions, 3. Areas, 4. Judges, 5. Store (optional), 6. Review].
3. Each step is a full-screen or modal view with Next/Back.
4. On "Create event", create the event after step 1; subsequent steps edit the same event.
5. Add a route `/director/event/new/wizard` or show wizard when creating first event.
6. Link "Create event" to wizard instead of direct create.

**Files:** `EventSetupWizard.jsx`, `App.jsx`, `Director.jsx`

---

### 3.2 Contestant Portal (Self-Service) [DONE]

**Goal:** Contestants can update profile, view requirements, pay fees.

**Steps:**
1. **Auth:** Contestants sign in with email (or magic link). Link contestant doc to `userId` when they first sign in.
2. **Route:** `/contestant/event/:eventId` or `/contestant`.
3. **Pages:**
   - Dashboard: list of events they're registered for
   - Event detail: profile, photo, bio, division, optional areas, payments
   - Requirements checklist: what's complete (e.g. photo uploaded, fee paid)
4. **Firestore rules:** Contestants can read/write their own contestant doc for their events.
5. **Director flow:** When adding contestant with email, send invitation email with link to portal.
6. **Payments:** Use existing store/checkout for contestant fees.

**Files:** New `ContestantLayout.jsx`, `ContestantPortal.jsx`, `ContestantEventDetail.jsx`, `firestore.rules`, `App.jsx`

**Config:** For portal link in registration emails, set `firebase functions:config:set app.url="https://yourapp.com"` (or `APP_URL` env var).

---

### 3.3 Bulk Contestant Import [DONE]

**Goal:** Import contestants from CSV/Excel.

**Steps:**
1. Add "Import CSV" button in `EventContestants.jsx`.
2. Create `app/src/components/ContestantImport.jsx`:
   - File input (accept `.csv`)
   - Parse CSV (use `papaparse` or manual split)
   - Map columns: name, number, email, divisionId (by name)
   - Preview table before import
   - "Import" button: loop and `addDoc` for each row (or use batch for Firestore)
3. Handle duplicates (optional: match by email, update vs insert).

**Files:** `ContestantImport.jsx`, `EventContestants.jsx`, `package.json` (add papaparse if needed)

---

## Phase 4: User / Fan Experience

### 4.1 Real-Time Viewer's Choice Leaderboard [DONE]

**Goal:** Live leaderboard for user votes.

**Steps:**
1. In `UserLeaderboard.jsx` or User event score page, ensure `userVotes` or equivalent is subscribed with `onSnapshot` (real-time).
2. If not, replace `getDocs` with `onSnapshot` for the votes collection.
3. Add a "Live" badge or indicator when data is real-time.
4. Ensure leaderboard re-renders when new votes come in.

**Files:** `UserLeaderboard.jsx`, `UserEventScore.jsx`, or relevant vote-fetching component

---

### 4.2 Contestant Profile Pages (Public) [DONE]

**Goal:** Public profile for each contestant with photo, bio, video.

**Steps:**
1. Add `bio` and `videoUrl` (optional) to contestant schema in Firestore.
2. Create route `/event/:eventId/contestant/:contestantId` or `/e/:eventId/contestant/:contestantId`.
3. Create `ContestantProfile.jsx`: display photo, name, number, bio, video embed.
4. Add Firestore rules: public read for contestants in public events.
5. Link from event page, leaderboard, or user score view.

**Files:** `ContestantProfile.jsx`, `App.jsx`, `firestore.rules`, contestant detail components

---

### 4.3 Vote Bundles & Discount Codes [DONE]

**Goal:** Sell vote bundles (e.g. 10 votes, 50 votes) and support promo codes.

**Steps:**
1. **Bundles:** In `VoteCreditsStore.jsx` or event store config, add predefined bundles (e.g. 10 credits = $2, 50 = $8).
2. **Discount codes:** Add `promoCodes` subcollection or field on event:
   - `code`, `discountPercent` or `discountCents`, `maxUses`, `usedCount`
3. At checkout, add "Promo code" input; validate and apply discount.
4. Update Stripe/checkout to pass discount amount.

**Files:** `VoteCreditsStore.jsx`, `EventStoreConfig.jsx`, checkout flow, `functions/` (if validation server-side)

---

## Phase 5: Admin & Platform

### 5.1 Admin Sidebar Navigation [DONE]

**Goal:** Consistent navigation for admin.

**Steps:**
1. Create `app/src/AdminLayout.jsx`.
2. Add sidebar with links: Dashboard, Users, Reports, Disputes, Settings (if any).
3. Wrap admin routes in `AdminLayout` in `App.jsx`.
4. Style to match existing admin UI.

**Files:** `AdminLayout.jsx`, `App.jsx`

---

### 5.2 SMS for Station Links [DONE]

**Goal:** Send judge station links via SMS (optional).

**Steps:**
1. Add Twilio (or similar) to Cloud Functions.
2. Create `sendStationLinkSms` callable function: `eventId`, `judgeId`, `phoneNumber`.
3. Generate station link (reuse `generateStationLink` logic), send SMS with short URL.
4. In `EventJudging.jsx`, add "Send via SMS" button next to "Copy station link"; prompt for phone number or use judge's phone if stored.

**Files:** `functions/index.js`, `EventJudging.jsx`, add Twilio dependency

**Config:** `firebase functions:config:set twilio.account_sid="AC..." twilio.auth_token="..." twilio.from_number="+15551234567"`

---

## Phase 6: Advanced Features

### 6.1 Scoring Normalization (Bias Reduction) [DONE]

**Goal:** Optional normalization (e.g. z-score, drop high/low) for fairness.

**Steps:**
1. Add event setting: `scoringNormalization: 'none' | 'zscore' | 'drop_high_low'`.
2. In `EventScores.jsx` and `EventScoresDivision.jsx`, when computing aggregate:
   - For each area, collect raw scores per judge per contestant.
   - If `zscore`: compute mean/std per judge, apply z-score, then aggregate.
   - If `drop_high_low`: for each contestant per area, drop highest and lowest judge score, then average.
3. Store normalized scores in `areaResults` or compute on-the-fly for display.

**Files:** `EventScores.jsx`, `EventScoresDivision.jsx`, `EventManagement.jsx` (add setting)

---

### 6.2 Revenue Dashboard for Directors [DONE]

**Goal:** Simple view of registration fees, store sales, vote credits.

**Steps:**
1. Query `orders` (event store), `userVotes` or vote credit purchases, registration fees.
2. Create `DirectorRevenue.jsx` or add section to `EventDetailLayout` / `EventOrders`.
3. Display: total revenue, by source (registration, store, votes), over time (optional).

**Files:** New `DirectorRevenue.jsx` or add to `EventOrders.jsx`

---

## Implementation Order Summary

| Priority | Feature | Phase | Est. Effort |
|----------|---------|-------|-------------|
| 1 | Judge nav bar | 1.1 | Low |
| 2 | Judge progress indicator | 1.2 | Low |
| 3 | Admin modals | 1.3 | Low |
| 4 | Director setup checklist | 1.4 | Medium |
| 5 | Public event browse | 1.5 | Medium |
| 6 | Judge slider scoring | 2.1 | Low |
| 7 | Offline judging | 2.2 | Low |
| 8 | Judge QR entry | 2.3 | Medium |
| 9 | Setup wizard | 3.1 | High |
| 10 | Contestant portal | 3.2 | High |
| 11 | Bulk import | 3.3 | Medium |
| 12 | Real-time leaderboard | 4.1 | Medium |
| 13 | Contestant profiles | 4.2 | Medium |
| 14 | Vote bundles & promo codes | 4.3 | Medium |
| 15 | Admin sidebar | 5.1 | Low |
| 16 | SMS station links | 5.2 | Medium |
| 17 | Scoring normalization | 6.1 | High |
| 18 | Revenue dashboard | 6.2 | Medium |

---

## Notes

- Each step can be implemented independently unless noted.
- Test each feature in isolation before moving to the next.
- Update `firestore.rules` whenever adding new collections or access patterns.
- Consider feature flags for gradual rollout of larger features (e.g. contestant portal).
