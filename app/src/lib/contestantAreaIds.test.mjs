import { describe, it } from 'node:test'
import assert from 'node:assert'
import {
  normalizeContestantAreaIds,
  buildAreaIdsAfterOptionalToggle,
} from './contestantAreaIds.js'

const mandatory = ['beauty']
const optional = ['ooc', 'talent']

describe('normalizeContestantAreaIds', () => {
  it('empty stored ids means mandatory only', () => {
    assert.deepStrictEqual(normalizeContestantAreaIds([], mandatory, optional), ['beauty'])
    assert.deepStrictEqual(normalizeContestantAreaIds(undefined, mandatory, optional), ['beauty'])
  })

  it('keeps stored optional selections only', () => {
    assert.deepStrictEqual(
      normalizeContestantAreaIds(['beauty', 'ooc'], mandatory, optional),
      ['beauty', 'ooc']
    )
  })

  it('drops unknown ids and stale mandatory duplicates', () => {
    assert.deepStrictEqual(
      normalizeContestantAreaIds(['oldMandatory', 'ooc', 'unknown'], mandatory, optional),
      ['beauty', 'ooc']
    )
  })
})

describe('buildAreaIdsAfterOptionalToggle', () => {
  it('adds optional area when checked', () => {
    assert.deepStrictEqual(
      buildAreaIdsAfterOptionalToggle([], 'ooc', true, mandatory, optional),
      ['beauty', 'ooc']
    )
  })

  it('removes optional area when unchecked', () => {
    assert.deepStrictEqual(
      buildAreaIdsAfterOptionalToggle(['beauty', 'ooc'], 'ooc', false, mandatory, optional),
      ['beauty']
    )
  })

  it('does not add all optionals when unchecking one', () => {
    assert.deepStrictEqual(
      buildAreaIdsAfterOptionalToggle(['beauty', 'ooc', 'talent'], 'ooc', false, mandatory, optional),
      ['beauty', 'talent']
    )
  })
})
