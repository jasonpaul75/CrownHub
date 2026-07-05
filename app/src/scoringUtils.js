/**
 * Scoring normalization utilities for bias reduction.
 * Used in EventScores and EventScoresDivision.
 */

/**
 * Compute per-area aggregate scores with optional normalization.
 * @param {Array} resultsForArea - areaResults filtered by areaId: [{ judgeId, rankings: [{ contestantId, totalScore, ... }] }]
 * @param {Function} getJudgeWeight - (judgeId) => number
 * @param {'none'|'zscore'|'drop_high_low'} mode
 * @returns {Object} byContestant: { [contestantId]: { name, number, weightedSum } }
 */
export function computeAreaAggregate(resultsForArea, getJudgeWeight, mode = 'none') {
  const byContestant = {}
  for (const res of resultsForArea) {
    for (const r of res.rankings || []) {
      if (!byContestant[r.contestantId]) {
        byContestant[r.contestantId] = { name: r.contestantName, number: r.contestantNumber, weightedSum: 0, scores: [] }
      }
      byContestant[r.contestantId].scores.push({ judgeId: res.judgeId, totalScore: r.totalScore, weight: getJudgeWeight(res.judgeId) })
    }
  }

  if (mode === 'zscore') {
    // Per judge: compute mean and std across contestants, convert to z-score, then weighted sum
    for (const res of resultsForArea) {
      const scores = (res.rankings || []).map((r) => r.totalScore)
      const n = scores.length
      if (n < 2) continue
      const mean = scores.reduce((s, x) => s + x, 0) / n
      const variance = scores.reduce((s, x) => s + (x - mean) ** 2, 0) / n
      const std = Math.sqrt(variance) || 1
      const jw = getJudgeWeight(res.judgeId)
      for (const r of res.rankings || []) {
        if (!byContestant[r.contestantId]) continue
        const z = (r.totalScore - mean) / std
        byContestant[r.contestantId].weightedSum = (byContestant[r.contestantId].weightedSum || 0) + jw * z
      }
    }
  } else if (mode === 'drop_high_low') {
    // Per contestant: collect scores, drop highest and lowest, average the rest (optionally weighted)
    for (const cid of Object.keys(byContestant)) {
      const { scores } = byContestant[cid]
      if (scores.length === 0) continue
      const raw = scores.map((s) => s.totalScore)
      raw.sort((a, b) => a - b)
      let middle = raw
      if (raw.length >= 3) {
        middle = raw.slice(1, -1)
      }
      const avg = middle.reduce((s, x) => s + x, 0) / middle.length
      byContestant[cid].weightedSum = avg
    }
  } else {
    // none: current weighted sum
    for (const res of resultsForArea) {
      const jw = getJudgeWeight(res.judgeId)
      for (const r of res.rankings || []) {
        if (!byContestant[r.contestantId]) continue
        byContestant[r.contestantId].weightedSum += jw * r.totalScore
      }
    }
  }

  return byContestant
}
