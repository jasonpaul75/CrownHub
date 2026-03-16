/**
 * Criteria can be stored as:
 * - legacy: string (e.g. "Poise") — gets equal weight 1/n
 * - object: { name: "Poise", weight: 0.4 }
 * Weights are normalized to sum to 1 when computing scores.
 */

export function getCriteriaList(area) {
  const raw = area?.criteria || []
  if (raw.length === 0) return []
  const n = raw.length
  const useWeights = area?.useCriterionWeights === true
  return raw.map((cr) => {
    const name = typeof cr === 'string' ? cr : (cr?.name || '')
    if (!useWeights) {
      return { name, weight: 1 / n }
    }
    if (typeof cr === 'string') {
      return { name, weight: 1 / n }
    }
    return { name, weight: typeof cr.weight === 'number' ? cr.weight : 1 / n }
  })
}

export function getCriterionName(cr) {
  return typeof cr === 'string' ? cr : (cr?.name || '')
}

/**
 * Compute weighted average area score from criterion scores.
 * areaScores: { criterionName: score }
 * criteria: raw area.criteria (strings or objects)
 */
export function computeWeightedAreaScore(areaScores, criteria, minScore = 0) {
  const list = getCriteriaList({ criteria })
  if (list.length === 0) return 0
  const totalWeight = list.reduce((s, c) => s + c.weight, 0) || 1
  let sum = 0
  for (const c of list) {
    const score = parseFloat(areaScores[c.name] ?? minScore) || 0
    sum += (c.weight / totalWeight) * score
  }
  return sum
}

/**
 * Compute area total for results/rankings.
 * By default returns the SUM of all criterion scores (total of subcategories).
 * Set area.criterionTotalMode === 'average' for weighted average instead.
 */
export function computeAreaScoreTotal(areaScores, area, minScore = 0) {
  const list = getCriteriaList(area)
  if (list.length === 0) return 0
  if (area?.criterionTotalMode === 'average') {
    return computeWeightedAreaScore(areaScores, area?.criteria, minScore)
  }
  return list.reduce((acc, c) => acc + (parseFloat(areaScores[c.name] ?? minScore) || 0), 0)
}

/**
 * User scoring: categories MIMIC official judging (same structure) but are scored
 * INDEPENDENTLY with NO WEIGHTS. Each criterion contributes equally.
 * User scores are never part of official results.
 */
export function getUserCriteriaList(area) {
  const raw = area?.criteria || []
  if (raw.length === 0) return []
  return raw.map((cr) => ({
    name: typeof cr === 'string' ? cr : (cr?.name || ''),
  }))
}

/**
 * Compute UNWEIGHTED average for User scoring.
 * All criteria contribute equally (1/n each) — no official weights applied.
 */
export function computeUserAreaScore(areaScores, area, minScore = 0) {
  const list = getUserCriteriaList(area)
  if (list.length === 0) return 0
  let sum = 0
  for (const c of list) {
    sum += parseFloat(areaScores[c.name] ?? minScore) || 0
  }
  return sum / list.length
}
