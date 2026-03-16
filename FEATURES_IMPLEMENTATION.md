# Feature Implementation Plan

Implementation notes and code changes for the requested features. Apply these edits manually or via your IDE.

---

## 1. Marketplace Seller Order Management (ENHANCED)

**Current:** Sellers see Purchase Requests and Cart Sales (duplicate sections). No fulfillment status.

**Changes needed:**

### A. Remove duplicate "Recent sales" block in UserStoreManagement.jsx
Delete lines ~492-518 (the first `{marketplaceSales.length > 0 && (` block with "Recent sales" heading). Keep only the "Cart sales" section.

### B. Add fulfillment status + Mark shipped
In the Cart sales section, add:
- State: `const [fulfillmentMap, setFulfillmentMap] = useState({})` 
- useEffect to load fulfillment: when marketplaceSales changes, fetch `doc(db, 'marketplaceOrders', sale.id, 'fulfillment', userId)` for each sale
- Display status badge (pending / shipped)
- "Mark as shipped" button that writes to `marketplaceOrders/{orderId}/fulfillment/{userId}` with `{ status: 'shipped', updatedAt: new Date().toISOString() }`

### C. Firestore rules
Add to firestore.rules after `match /marketplaceOrders/{orderId}`:

```
    // Seller fulfillment status (per-seller)
    match /marketplaceOrders/{orderId}/fulfillment/{sellerId} {
      allow read: if request.auth != null && (
        request.auth.uid in get(/databases/$(database)/documents/marketplaceOrders/$(orderId)).data.sellerIds
        || get(/databases/$(database)/documents/marketplaceOrders/$(orderId)).data.buyerId == request.auth.uid
      );
      allow create, update: if request.auth != null && sellerId == request.auth.uid
        && request.auth.uid in get(/databases/$(database)/documents/marketplaceOrders/$(orderId)).data.sellerIds;
      allow delete: if false;
    }
```

---

## 2. Search/Filters for Marketplace

**File:** `app/src/pages/MarketplaceUserStores.jsx`

**Changes:**
- Add state: `priceMin`, `priceMax` (numbers, optional)
- Add filter inputs above the grid: price range (min $, max $), category (already exists via URL)
- In `filteredItems` useMemo, also filter by:
  - `(item.priceCents || 0) >= (priceMin * 100)` if priceMin set
  - `(item.priceCents || 0) <= (priceMax * 100)` if priceMax set

---

## 3. Wishlist/Favorites for Marketplace Items

**Data:** Add `favoriteItemIds: string[]` to users collection (array of `authorId_itemId` keys).

**Firestore rules:** Allow users to update own `favoriteItemIds` in users doc (already allowed via user update).

**Changes:**
- **MarketplaceUserStores.jsx:** Add heart icon on each card. On click, toggle item in `users/{uid}.favoriteItemIds`. Filter: add "Favorites only" toggle that filters to items where `${authorId}_${item.id}` is in favoriteItemIds.
- **MarketplaceItem.jsx:** Add heart button to favorite/unfavorite.
- Use `updateDoc(doc(db, 'users', uid), { favoriteItemIds: arrayUnion(itemKey) })` or `arrayRemove(itemKey)`.

---

## 4. Seller Analytics (Views, Sales Trends)

**Data:**
- `marketplaceItems/{id}`: add `viewCount` (number). Increment on MarketplaceItem mount (debounce/throttle).
- Or: `users/{sellerId}/analytics/itemViews/{itemId}` with view count (more granular).

**Sales trends:** Aggregate from marketplaceOrders. Add a simple "Sales this month" / "Last 30 days" summary in Store Management.

**Changes:**
- **MarketplaceItem.jsx:** On load, increment view count (Firestore `increment`).
- **UserStoreManagement.jsx:** Add Analytics section: total sales (from marketplaceSales), sales by month (client-side aggregate), view counts per item (if stored).

**Firestore:** Allow sellers to update `viewCount` on marketplaceItems they own (or use Cloud Function on item view).

---

## 5. Email Digest for Directors

**Implementation:** Cloud Function scheduled daily (e.g. `0 8 * * *` = 8am).

**Logic:**
- Query events where directorId = X
- For each event: new contestants (created since last digest), new orders (event store), pending actions (e.g. unprocessed bookings)
- Aggregate and send one email per director with summary.

**Function:**
```js
exports.directorDigest = functions.pubsub.schedule('0 8 * * *').onRun(async (context) => {
  // Get all directors with email
  // For each: aggregate new contestants, orders, pending items
  // Send email via Resend/sendGrid
});
```

---

## 6. PWA/Offline Support for Judges Station

**Steps:**
1. Add `vite-plugin-pwa` to app: `npm install -D vite-plugin-pwa`
2. In `vite.config.js`, add plugin with `workbox` config. Include `/station/*` routes for offline.
3. Add `manifest.json` (or use plugin's manifest option) with app name, icons.
4. In `StationJudgeScore`, use localStorage/IndexedDB to cache scores when offline; sync when back online (or use Firestore's built-in persistence which helps with reads).

**Note:** Firestore has `enableIndexedDbPersistence` for offline reads. For writes, queue scores locally and sync when online.

---

## Summary Checklist

- [x] Remove duplicate Sales section in UserStoreManagement
- [x] Add fulfillment subcollection + rules + Mark shipped UI
- [x] Add price range filter to MarketplaceUserStores
- [x] Add wishlist (favoriteItemIds, heart toggle, filter)
- [x] Add view count increment on MarketplaceItem
- [x] Add seller analytics summary in Store Management
- [x] Add director digest Cloud Function
- [x] Add vite-plugin-pwa + manifest for station routes
