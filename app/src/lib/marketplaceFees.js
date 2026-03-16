/**
 * Marketplace fee calculations (client-side display estimates).
 * Server (Cloud Function) performs authoritative calculation with tiered rates.
 *
 * Fee structure:
 * - 10% transaction fee on total sale (item + shipping, excluding tax)
 * - ~2.9% payment processing baked into buyer's total
 * - Tiered: 10% default, 8% at $10k+, 6% at $50k+ (server applies)
 */

const DEFAULT_FEE_RATE = 0.10
const STRIPE_RATE = 0.029
const STRIPE_FIXED_CENTS = 30

/**
 * Get fee rate for display (client uses default; server has tiered logic)
 * @param {number} lifetimeSalesCents - optional, for server-side tiered calc
 */
export function getFeeRate(lifetimeSalesCents = 0) {
  const dollars = lifetimeSalesCents / 100
  if (dollars >= 50000) return 0.06
  if (dollars >= 10000) return 0.08
  return DEFAULT_FEE_RATE
}

/**
 * Calculate charge and payout breakdown for a set of items.
 * @param {Array<{priceCents: number, shippingCents?: number}>} items
 * @param {number} feeRate - 0.10 default
 * @returns {{ baseCents, platformFeeCents, netCents, chargeCents, processingNote }}
 */
export function calculateFeeBreakdown(items, feeRate = DEFAULT_FEE_RATE) {
  const baseCents = items.reduce((s, i) => {
    const qty = i.quantity || 1
    return s + ((i.priceCents || 0) + (i.shippingCents || 0)) * qty
  }, 0)
  const platformFeeCents = Math.round(baseCents * feeRate)
  const netCents = baseCents - platformFeeCents
  // Bake in Stripe: charge enough so after 2.9% + $0.30 we have baseCents
  const chargeCents = Math.ceil((baseCents + STRIPE_FIXED_CENTS) / (1 - STRIPE_RATE))
  return {
    baseCents,
    platformFeeCents,
    netCents,
    chargeCents,
    processingNote: 'Payment processing (~2.9%) included in total.',
  }
}

/**
 * Per-seller breakdown for display
 */
export function calculateSellerBreakdown(bySeller, feeRate = DEFAULT_FEE_RATE) {
  return bySeller.map((group) => {
    const items = group.items.map((i) => ({
      priceCents: i.priceCents || 0,
      shippingCents: i.shippingCents || 0,
      quantity: i.quantity || 1,
    }))
    const { baseCents, platformFeeCents, netCents, chargeCents } = calculateFeeBreakdown(items, feeRate)
    return {
      ...group,
      baseCents,
      platformFeeCents,
      netCents,
      chargeCents,
    }
  })
}

/**
 * Fee disclosure text for UI
 */
export const FEE_DISCLOSURE =
  'Crown Hub charges a 10% transaction fee on each sale (excluding tax). Payment processing (~2.9%) is included in the buyer\'s total. High-volume sellers may qualify for lower fees (8% or 6%).'

export const FEE_VALUE_PROP =
  'Fee revenue supports platform moderation, promotion, seller protections, and tools to help your listings succeed.'
