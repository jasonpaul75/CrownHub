/** Categories that are typically services (coaching, photography, etc.) — support booking */
export const SERVICE_CATEGORY_SLUGS = ['coaching-services', 'production-services', 'photographers']

export function isServiceCategory(slug) {
  return SERVICE_CATEGORY_SLUGS.includes(slug || '')
}

/** Marketplace item categories — used for posting and filtering */
export const MARKETPLACE_CATEGORIES = [
  { label: 'Dresses', slug: 'dresses' },
  { label: 'Earrings', slug: 'earrings' },
  { label: 'Shoes', slug: 'shoes' },
  { label: 'Open Fashion Apparel', slug: 'open-fashion-apparel' },
  { label: 'Interview Apparel', slug: 'interview-apparel' },
  { label: 'Casual Wear', slug: 'casual-wear' },
  { label: 'Themed Costumes', slug: 'themed-costumes' },
  { label: 'Crowns', slug: 'crowns' },
  { label: 'Sashes', slug: 'sashes' },
  { label: 'Trophies', slug: 'trophies' },
  { label: 'Awards', slug: 'awards' },
  { label: 'Coaching Services', slug: 'coaching-services' },
  { label: 'Decoration', slug: 'decoration' },
  { label: 'Party Wear', slug: 'party-wear' },
  { label: 'Party Decor', slug: 'party-decor' },
  { label: 'Production Services', slug: 'production-services' },
  { label: 'Photographers', slug: 'photographers' },
  { label: 'Misc', slug: 'misc' },
]

export function getCategoryLabel(slug) {
  return MARKETPLACE_CATEGORIES.find((c) => c.slug === slug)?.label ?? slug ?? 'Misc'
}
