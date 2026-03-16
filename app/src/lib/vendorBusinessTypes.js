/** Business type options for vendor signup */
export const VENDOR_BUSINESS_TYPES = [
  { label: 'Dress Designer', value: 'dress-designer' },
  { label: 'Formal Wear', value: 'formal-wear' },
  { label: 'Jeweler', value: 'jeweler' },
  { label: 'Accessories', value: 'accessories' },
  { label: 'Makeup Artist', value: 'makeup-artist' },
  { label: 'Hair Stylist', value: 'hair-stylist' },
  { label: 'Photographer', value: 'photographer' },
  { label: 'Coaching', value: 'coaching' },
  { label: 'Consulting', value: 'consulting' },
  { label: 'Other', value: 'other' },
]

export function getBusinessTypeLabel(value) {
  return VENDOR_BUSINESS_TYPES.find((t) => t.value === value)?.label ?? value ?? 'Other'
}
