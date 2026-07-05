/**
 * Canonical contestant areaIds: mandatory areas + explicitly selected optionals.
 * Empty/missing stored areaIds means mandatory only (not all optionals).
 */

/** @returns {string[]} */
export function normalizeContestantAreaIds(storedAreaIds, mandatoryAreaIds, optionalAreaIds) {
  const mandatory = [...(mandatoryAreaIds || [])]
  const optionalSet = new Set(optionalAreaIds || [])

  if (!Array.isArray(storedAreaIds) || storedAreaIds.length === 0) {
    return mandatory
  }

  const storedOptional = storedAreaIds.filter(
    (id) => optionalSet.has(id) && !mandatory.includes(id)
  )
  return [...mandatory, ...storedOptional]
}

/** @returns {boolean} */
export function contestantCompetesInOptionalArea(storedAreaIds, optionalAreaId, mandatoryAreaIds, optionalAreaIds) {
  const effective = normalizeContestantAreaIds(storedAreaIds, mandatoryAreaIds, optionalAreaIds)
  return effective.includes(optionalAreaId)
}

/**
 * Toggle one optional area on/off while keeping mandatory areas in sync with current config.
 * @returns {string[]}
 */
export function buildAreaIdsAfterOptionalToggle(
  storedAreaIds,
  optionalAreaId,
  checked,
  mandatoryAreaIds,
  optionalAreaIds
) {
  const mandatory = [...(mandatoryAreaIds || [])]
  const effective = normalizeContestantAreaIds(storedAreaIds, mandatoryAreaIds, optionalAreaIds)
  const optionalOnly = effective.filter((id) => !mandatory.includes(id))
  const nextOptional = checked
    ? [...new Set([...optionalOnly, optionalAreaId])]
    : optionalOnly.filter((id) => id !== optionalAreaId)
  return [...mandatory, ...nextOptional]
}
