import { describe, expect, it } from 'vitest'
import { MAX_RANGE_DAYS, pivotMatrix, presetRange, validateRange } from './matrix'
import type { MatrixRow } from './types'

const m = (d: string, date: string, onsite: number, online: number): MatrixRow => ({
  district_id: `d-${d}`,
  district_name: d,
  date,
  onsite,
  online,
})

describe('pivotMatrix', () => {
  const rows = [
    m('달란트', '2026-11-22', 30, 4),
    m('달란트', '2026-11-29', 24, 2),
    m('므나', '2026-11-29', 18, 6),
    m('므나', '2026-11-22', 12, 0),
  ]

  it('uses districts as rows and sorted unique dates as columns', () => {
    const t = pivotMatrix(rows)
    expect(t.dates).toEqual(['2026-11-22', '2026-11-29'])
    expect(t.rows.map((r) => r.districtName)).toEqual(['달란트', '므나'])
    expect(t.rows[0].cells['2026-11-29']).toEqual({ onsite: 24, online: 2 })
  })

  it('fills missing district × date cells with zero', () => {
    const t = pivotMatrix([m('달란트', '2026-11-22', 5, 1), m('므나', '2026-11-29', 7, 0)])
    expect(t.rows[0].cells['2026-11-29']).toEqual({ onsite: 0, online: 0 })
  })

  it('totals each district, each date and the whole table', () => {
    const t = pivotMatrix(rows)
    expect(t.rows[0].total).toEqual({ onsite: 54, online: 6 })
    expect(t.rows[1].total).toEqual({ onsite: 30, online: 6 })
    expect(t.columnTotals['2026-11-22']).toEqual({ onsite: 42, online: 4 })
    expect(t.grandTotal).toEqual({ onsite: 84, online: 12 })
  })

  it('sums duplicate district × date rows', () => {
    const t = pivotMatrix([m('달란트', '2026-11-22', 5, 1), m('달란트', '2026-11-22', 3, 2)])
    expect(t.rows[0].cells['2026-11-22']).toEqual({ onsite: 8, online: 3 })
  })

  it('reports onsite max, min and average per date column and for the total column', () => {
    const t = pivotMatrix(rows)
    expect(t.stats.byDate['2026-11-22']).toEqual({ max: 30, min: 12, avg: 21 })
    expect(t.stats.byDate['2026-11-29']).toEqual({ max: 24, min: 18, avg: 21 })
    expect(t.stats.total).toEqual({ max: 54, min: 30, avg: 42 })
  })

  it('rounds the average to one decimal place', () => {
    const t = pivotMatrix([m('a', '2026-11-22', 1, 0), m('b', '2026-11-22', 1, 0), m('c', '2026-11-22', 2, 0)])
    expect(t.stats.byDate['2026-11-22'].avg).toBe(1.3)
  })

  it('handles an empty matrix', () => {
    const t = pivotMatrix([])
    expect(t.rows).toEqual([])
    expect(t.dates).toEqual([])
    expect(t.grandTotal).toEqual({ onsite: 0, online: 0 })
    expect(t.stats.total).toEqual({ max: 0, min: 0, avg: 0 })
  })

  it('does not mutate the input', () => {
    const input = [m('므나', '2026-11-29', 1, 1), m('달란트', '2026-11-22', 2, 2)]
    const copy = JSON.parse(JSON.stringify(input))
    pivotMatrix(input)
    expect(input).toEqual(copy)
  })
})

describe('presetRange', () => {
  it('covers the last 4 or 8 weeks ending today', () => {
    expect(presetRange('2026-12-06', 4)).toEqual({ from: '2026-11-08', to: '2026-12-06' })
    expect(presetRange('2026-12-06', 8)).toEqual({ from: '2026-10-11', to: '2026-12-06' })
  })
})

describe('validateRange', () => {
  it('accepts a normal range', () => {
    expect(validateRange('2026-11-01', '2026-12-06')).toBeNull()
  })
  it('accepts exactly 26 weeks', () => {
    expect(MAX_RANGE_DAYS).toBe(182)
    expect(validateRange('2026-06-06', '2026-12-05')).toBeNull()
  })
  it('rejects more than 26 weeks', () => {
    expect(validateRange('2026-06-01', '2026-12-06')).toContain('26주')
  })
  it('rejects a reversed range', () => {
    expect(validateRange('2026-12-06', '2026-11-01')).toContain('시작일')
  })
  it('rejects missing or malformed dates', () => {
    expect(validateRange('', '2026-12-06')).toContain('날짜')
    expect(validateRange('2026-13-40', '2026-12-06')).toContain('날짜')
  })
})
