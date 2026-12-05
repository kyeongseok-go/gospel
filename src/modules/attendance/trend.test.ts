import { describe, expect, it } from 'vitest'
import { pivotTrend, trendCellText } from './trend'
import type { TrendRow } from './types'

const t = (date: string, service: string, mode: TrendRow['mode'], reason: string | null = null): TrendRow => ({
  date,
  service_name: service,
  mode,
  reason,
})

describe('pivotTrend', () => {
  const rows = [
    t('2026-12-06', '주일', 'onsite'),
    t('2026-12-06', '수요', null, '출장'),
    t('2026-11-29', '주일', 'online'),
    t('2026-11-29', '수요', null),
  ]

  it('uses dates as rows (newest first) and services as columns', () => {
    const p = pivotTrend(rows)
    expect(p.dates).toEqual(['2026-12-06', '2026-11-29'])
    expect(p.services).toEqual(['주일', '수요'])
  })

  it('keeps mode and reason in each cell', () => {
    const p = pivotTrend(rows)
    expect(p.cells['2026-12-06']['주일']).toEqual({ mode: 'onsite', reason: null })
    expect(p.cells['2026-12-06']['수요']).toEqual({ mode: null, reason: '출장' })
  })

  it('gives an empty cell for a date × service with no session', () => {
    const p = pivotTrend([t('2026-12-06', '주일', 'onsite'), t('2026-11-29', '수요', 'onsite')])
    expect(p.cells['2026-12-06']['수요']).toEqual({ mode: null, reason: null })
  })

  it('sorts dates newest first even if the input is not sorted', () => {
    const p = pivotTrend([t('2026-11-22', '주일', 'onsite'), t('2026-12-06', '주일', 'onsite')])
    expect(p.dates).toEqual(['2026-12-06', '2026-11-22'])
  })

  it('handles empty input', () => {
    expect(pivotTrend([])).toEqual({ dates: [], services: [], cells: {} })
  })

  it('does not mutate the input', () => {
    const input = [t('2026-11-22', '주일', 'onsite'), t('2026-12-06', '주일', null, '여행')]
    const copy = JSON.parse(JSON.stringify(input))
    pivotTrend(input)
    expect(input).toEqual(copy)
  })
})

describe('trendCellText', () => {
  it('shows onsite and online labels', () => {
    expect(trendCellText({ mode: 'onsite', reason: null })).toBe('현장')
    expect(trendCellText({ mode: 'online', reason: null })).toBe('온라인')
  })
  it('shows the absence reason when there is no record', () => {
    expect(trendCellText({ mode: null, reason: '출장' })).toBe('출장')
  })
  it('shows a dash when there is neither', () => {
    expect(trendCellText({ mode: null, reason: null })).toBe('—')
  })
  it('prefers the attendance mode over a stale reason', () => {
    expect(trendCellText({ mode: 'onsite', reason: '출장' })).toBe('현장')
  })
})
