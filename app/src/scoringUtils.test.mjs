/**
 * Smoke tests for scoring normalization (pure logic, no Firebase / Java).
 */
import { describe, it } from 'node:test'
import assert from 'node:assert'
import { computeAreaAggregate } from './scoringUtils.js'

function unitWeight() {
  return 1
}

describe('computeAreaAggregate', () => {
  const resultsForArea = [
    {
      judgeId: 'j1',
      rankings: [
        { contestantId: 'a', contestantName: 'A', contestantNumber: '1', totalScore: 8 },
        { contestantId: 'b', contestantName: 'B', contestantNumber: '2', totalScore: 6 },
      ],
    },
    {
      judgeId: 'j2',
      rankings: [
        { contestantId: 'a', contestantName: 'A', contestantNumber: '1', totalScore: 7 },
        { contestantId: 'b', contestantName: 'B', contestantNumber: '2', totalScore: 9 },
      ],
    },
  ]

  it('mode none sums weighted raw scores', () => {
    const agg = computeAreaAggregate(resultsForArea, unitWeight, 'none')
    assert.strictEqual(agg.a.weightedSum, 15)
    assert.strictEqual(agg.b.weightedSum, 15)
  })

  it('mode zscore produces finite weighted sums', () => {
    const agg = computeAreaAggregate(resultsForArea, unitWeight, 'zscore')
    assert.ok(Number.isFinite(agg.a.weightedSum))
    assert.ok(Number.isFinite(agg.b.weightedSum))
  })

  it('mode drop_high_low trims extremes per contestant', () => {
    const threeJudges = [
      {
        judgeId: 'j1',
        rankings: [{ contestantId: 'a', contestantName: 'A', totalScore: 10 }],
      },
      {
        judgeId: 'j2',
        rankings: [{ contestantId: 'a', contestantName: 'A', totalScore: 8 }],
      },
      {
        judgeId: 'j3',
        rankings: [{ contestantId: 'a', contestantName: 'A', totalScore: 6 }],
      },
    ]
    const agg = computeAreaAggregate(threeJudges, unitWeight, 'drop_high_low')
    assert.strictEqual(agg.a.weightedSum, 8)
  })
})
