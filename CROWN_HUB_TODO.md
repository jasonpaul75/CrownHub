# Crown Hub — living backlog

Use this file as the single place to track **what’s next**, **what’s done**, and **what we’re not doing**. Update statuses as you go; keep items small enough to ship in one sitting when possible.

**Status:** `todo` | `in_progress` | `done` | `wont_do`

---

## Out of scope (decided)

| Item | Notes |
|------|--------|
| Judge QR code entry | **Won’t build.** Judges use existing flows (logged-in judge URL, station link with token). |

---

## Priority 1 — Security & data integrity

| Status | Item | Notes |
|--------|------|--------|
| `done` | Tighten Firestore **`scores` delete** rule | Was: any authenticated user could delete any score doc. Now: judge who owns the row, station judge for that `judgeId`, director, or admin. See `firestore.rules`. |
| `done` | Review **`contestants` read** scope | Narrowed in `firestore.rules`: director/admin; linked contestant or email match; listed judge (`judgeEmails`, lowercased); station session (`stationJudgeAnonIndex` from `registerStation`); group moderator doc; event follower; saved director (`favoritedDirectorIds`); or event exposes roster (`votingEnabled`, `publicStoreEnabled`, non-empty `schedule`). **Station judges** must open their link once after deploy to refresh the index. **Group moderators** created before this change need a new group or manual `groupModeratorIds/{uid}` doc. |
| `done` | Enforce **App Check** in production | Client logs a **production** warning if `VITE_APP_CHECK_RECAPTCHA_SITE_KEY` is missing. Enforcement itself: Firebase Console → App Check → Firestore → Enforce (after verified traffic). CI note in `APP_CHECK_SETUP.md`. |

---

## Priority 2 — Operations & longevity

| Status | Item | Notes |
|--------|------|--------|
| `done` | Migrate **Cloud Functions config** off direct `functions.config()` calls | Centralized in `functions/runtimeConfig.js`: **`process.env` first**, legacy `functions.config()` only as fallback (warn once). Local emulator: `functions/.env` + `dotenv`. Next: 2nd gen + Secret Manager, then remove fallback — see `FUNCTIONS_CONFIG_MIGRATION.md`. |
| `done` | **Deploy runbook** | See `DEPLOY_RUNBOOK.md` (build, deploy hosting/functions/firestore, checks). |
| `done` | **`.firebaserc` / project ID** | Default project `crown-hub-586a9` committed; use `firebase use <id>` for other projects. |

---

## Priority 3 — Code health & maintainability

| Status | Item | Notes |
|--------|------|--------|
| `done` | Remove **`EventDetail.jsx`** | Unused duplicate of director event UI; app uses `EventDetailLayout.jsx` only. File removed. |
| `done` | Deduplicate **“Link user”** UI on `EventContestants.jsx` | Removed second duplicate block in each contestant row. |
| `done` | Add **ESLint** under `app/` | `eslint.config.js` + `npm run lint`. Stable `react-hooks` rules only; fix warnings incrementally (see Priority 5 “ESLint burn-down”). |
| `done` | Add **smoke tests** or emulator tests | `cd app && npm test` — Node test runner on **`src/scoringUtils.test.mjs`** (`computeAreaAggregate`: `none`, `zscore`, `drop_high_low`). Optional Firestore rules tests later via emulator (**JDK 21+**). |
| `done` | **React error boundary** at app shell | `ErrorBoundary.jsx` wraps app in `main.jsx`; added `componentDidCatch` logging. |

---

## Priority 4 — Product polish & docs

| Status | Item | Notes |
|--------|------|--------|
| `done` | **Doc consolidation** | Single “Configure & deploy” path: Firebase, env, App Check, Stripe, email. **`DEPLOY_RUNBOOK.md`** table links to client config, App Check, Functions migration, Stripe, email, judge stations, rules, mobile. |
| `done` | Align **`FEATURE_IMPLEMENTATION_STEPS.md`** | Revenue / checklist refs use **`EventDetailLayout`**; note at top that **`EventDetail.jsx`** was removed. |
| `done` | Live-event **UX pass** | **TicketScanner:** skeleton loading, event load `.catch`, close-registration error + dismiss on cancel, scan failure feedback + **`role="status"`** overlay. **EventScores:** load error + retry (earlier). **JudgeEventScore** / **StationJudgeScore:** focus first score control when contestant/area/mode changes; keyboard effect order fix (no TDZ on `contestantsToScore`). |

---

## Priority 5 — Growth & platform (next bets)

Sourced from **`DIFFERENTIATION_AND_PRICING.md`**, **`FEATURE_IMPLEMENTATION_STEPS.md`** (post–phase 6.2), and **`FUNCTIONS_CONFIG_MIGRATION.md`**. Pick one row at a time; add PR links or notes when done.

| Status | Item | Notes |
|--------|------|--------|
| `todo` | **Cross-event contestant portfolio** | “Your Crown Hub profile”: past events, placements, growth over time (`DIFFERENTIATION_AND_PRICING.md` §1). Builds on existing contestant profiles + browse. |
| `todo` | **Marketplace visibility** | Surface `MarketplaceEventStores` / vendor story; differentiate from single-event-only tools (differentiation doc §13). |
| `todo` | **Director white-label / sub-brand** | Custom domain, logo, colors for systems (§6). Large; spike scope first. |
| `todo` | **International & multi-currency** | Non-US Stripe, CAD/GBP, etc. (§7). Rules + checkout + display. |
| `todo` | **Sponsor / ad slots** | Director-configurable sponsor areas on landing, leaderboard, social (§8). |
| `todo` | **Post-event contestant insights (optional)** | Lightweight score-breakdown summary / resources (§9); policy + cost guardrails. |
| `todo` | **Cloud Functions v2 + Secret Manager** | Replace `functions.config()` path per **`FUNCTIONS_CONFIG_MIGRATION.md`**; env/secrets only. |
| `todo` | **Firestore rules automated tests** | Rules unit tests + emulator when **JDK 21+** available (see Priority 3 note). |
| `done` | **ESLint warning burn-down** | **`app`:** `cd app && npm run lint` clean on `src/`. **`functions`:** `eslint.config.mjs` + `cd functions && npm run lint` clean on `index.js` / `runtimeConfig.js` (fix: `updateDoc` → `contestantRef.update`, unused destructuring, empty `catch`). |

---

## How we work

1. Pick the **top unfinished** item you’re willing to ship.
2. Move it to `in_progress` while active.
3. When merged/deployed, set `done` and add a short note or PR link if helpful.
4. Don’t delete `wont_do` rows — they stop repeat debates.

*Last updated: 2026-04-30 (Priority 5 backlog + lint pass)*
