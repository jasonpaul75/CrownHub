# Crown Hub: Differentiation & Dynamic Pricing Strategy

## Competitor Landscape (Summary)

| Platform | Core Model | Key Differentiator | Vote Revenue Share |
|----------|------------|-------------------|--------------------|
| **Bombyhead** | 100% free core | US-only, mobile-first, clone past events, one-click scoresheets | 25% of People's Choice |
| **Tally Genie** | ~$7/contestant (portal optional) | AI tabulation, merchandise, auditing | Not specified |
| **CompetitionSuite** | $2–$10 per performance | Audio/video commentary, marching arts focus | N/A |
| **Perfect Pageant** | Contact for pricing | QR codes, offline judging, flexible workflows | N/A |
| **LiveJudge** | Free through Mar 2026 | Slider scoring, bias normalization, custom rubrics | N/A |

---

## Part 1: Differentiation Features

These features would differentiate Crown Hub from competitors and justify premium positioning.

### High-Impact (Recommended First)

1. **Cross-Event Contestant Portfolio**
   - Contestants carry a profile across Crown Hub events (headshot, bio, video) instead of re-uploading each time. Bombyhead does this; others mostly don't.
   - **Crown Hub already has** contestant profiles and public browse. Extend to: "Your Crown Hub profile" showing all past events, placements, and growth over time.

2. **Scoring Normalization as a Premium Feature**
   - You already have z-score and drop-high-low. Market it prominently: "Fair judging. No halo effect." LiveJudge promotes this; Bombyhead doesn't mention it. Position Crown Hub as the *serious* choice for unbiased results.

3. **Revenue Dashboard & Transparency**
   - Directors see registration fees, store sales, vote credits, and net payouts in one place. Most competitors either lack this or bury it. Make it a core differentiator: "Know exactly what you're making."

4. **SMS Judge Links**
   - Send station links via SMS (you already support this). Competitors rely on email or QR codes. Judges often check their phone first—SMS = fewer no-shows.

5. **Promo Codes for Vote Bundles**
   - Directors can run targeted campaigns (e.g., "SUPPORTJANE20" for 20% off). Bombyhead and others typically don't offer this. Flexibility = differentiation.

### Medium-Impact (Next Phase)

6. **Director White-Label / Sub-Brand**
   - Let state/regional directors run Crown Hub under their own brand (custom domain, logo, colors). Attracts franchise-style systems (e.g., "Miss Kentucky" system of 10+ prelims).

7. **International & Multi-Currency**
   - Bombyhead is US-only. Support CAD, GBP, etc., and non-US Stripe accounts. Expands addressable market significantly.

8. **Sponsor / Ad Integration**
   - Directors can sell sponsor slots on event landing page, leaderboard, or social feed. Revenue share or flat fee. Adds a revenue stream without raising director costs.

9. **Post-Event AI Feedback (Optional)**
   - For contestants: "You scored high in interview, lower in talent—here are resources." Lightweight AI summary from score breakdown. Novel in this space.

10. **Station-Based Judging Workflow**
    - You support stations (interview, talent, etc.). Emphasize this as a *workflow* advantage: judges stay focused, no flipping between screens. Compare to generic "score everyone" interfaces.

### Lower-Effort Differentiators (Leverage What You Have)

11. **Public Event Browse**
    - Already built. Competitors often require favoriting or direct links. Market: "Discover pageants near you or across the country."

12. **Marketplace Beyond Single-Event Store**
    - Event store + marketplace for vendors (dresses, coaches, etc.). Pageant Planet does marketplace; Bombyhead/Tally Genie don't. You have `MarketplaceEventStores`—expand visibility.

13. **Offline Judging + Draft Recovery**
    - Judges work offline; scores sync when back online. Draft recovery for directors. Reliability = trust.

14. **Guided Setup Wizard**
    - First-time directors get step-by-step setup. Reduces abandonment and support load.

---

## Part 2: Dynamic Pricing Plan

Design principles:
- Compete with free (Bombyhead) by offering *more value* at paid tiers.
- Use a mix of **subscription**, **usage-based**, and **revenue-share**.
- Reward volume and loyalty with tiered fees.

### Director Tiers (Subscription / One-Time)

| Tier | Monthly | One-Time Annual | Includes |
|------|---------|-----------------|----------|
| **Starter** | $0 | — | 1 active event, basic judging, contestant portal, public browse. Vote credits enabled (platform fee applies). Store disabled. |
| **Pro** | $29/mo or $249/yr | $199 one-time (3 events) | Up to 3 active events, store, SMS judge links, revenue dashboard, scoring normalization, promo codes, bulk import. |
| **Growth** | $59/mo or $499/yr | — | Up to 10 events, white-label option, sponsor slots, priority support. |
| **Enterprise** | Custom | Custom | Unlimited events, custom domain, API access, dedicated support. |

**Rationale:**
- Starter competes with Bombyhead’s free tier but caps at 1 event to push upgrades.
- Pro is the sweet spot: store + normalization + SMS + dashboard justify $29/mo vs. Bombyhead’s "free but 25% vote share."
- One-time option appeals to directors who run 1–3 pageants/year and don’t want recurring.

### Vote Credits (Revenue-Share)

| Director Tier | Platform Fee on Vote $ |
|---------------|------------------------|
| Starter | 12% |
| Pro | 10% (current default) |
| Growth | 8% |
| Enterprise | 6% (negotiable) |

**Rationale:** Bombyhead takes 25%. Crown Hub at 10–12% is a clear value story. Tiering rewards commitment.

### Store / Marketplace

| Director Tier | Transaction Fee |
|---------------|-----------------|
| Starter | Store not available |
| Pro | 10% (current default) |
| Growth | 8% |
| Enterprise | 6% (or custom) |

Keep the existing volume-based tiering (8% at $10k, 6% at $50k lifetime) as *additional* perks for high-volume sellers.

### Usage-Based Add-Ons (Optional)

| Add-On | Price | Notes |
|--------|-------|------|
| Extra events (beyond tier limit) | $15/event | Pro + 2 more events = $30 add-on |
| SMS credits (beyond tier allowance) | $0.02/SMS | Pro: 50/month included; overage billed |
| White-label domain | $10/mo | Growth tier or add-on |
| Export / API access | $20/mo | Pro add-on or Growth included |

### Summary: Revenue Streams

1. **Director subscriptions** (monthly, annual, one-time)
2. **Vote credit revenue share** (10% default, tiered down)
3. **Store transaction fees** (10% default, tiered by volume and tier)
4. **Add-ons** (SMS overage, extra events, white-label)

### Positioning vs. Competitors

| Competitor | Crown Hub Response |
|------------|--------------------|
| Bombyhead (free + 25% votes) | "Lower vote fees (10–12%), more control with store + normalization + dashboard. Free Starter for 1 event." |
| Tally Genie ($7/contestant) | "No per-contestant fees. One Pro subscription covers your whole season." |
| CompetitionSuite ($2–10/performance) | "Simple per-event or subscription model. No performance math—just run your pageants." |

---

## Implementation Order

1. **Pricing:** Implement Director tier logic (Starter / Pro / Growth) and gate features (store, SMS, normalization) by tier.
2. **Differentiation:** Market normalization, revenue dashboard, SMS links, and promo codes as Pro+ differentiators.
3. **Growth:** Add cross-event contestant portfolio and white-label for Growth/Enterprise.
4. **International:** Multi-currency and non-US Stripe when demand justifies.

---

*Document created from competitor research and Crown Hub feature audit. Adjust tiers and percentages based on actual costs and target margins.*
