import { describe, expect, it } from 'vitest'
import { pivotWeekReport } from './pivot'
import type { WeekReportRow } from './types'

const r = (d: string, s: string, onsite: number, online: number): WeekReportRow => ({
  district_id: `d-${d}`,
  district_name: d,
  service_type_id: `s-${s}`,
  service_name: s,
  onsite,
  online,
})

describe('pivotWeekReport', () => {
  const rows = [r('달란트', '주일', 30, 4), r('달란트', '수요', 12, 0), r('므나', '주일', 20, 6)]

  it('builds districts as rows and services as columns', () => {
    const table = pivotWeekReport(rows)
    expect(table.services.map((s) => s.name)).toEqual(['주일', '수요'])
    expect(table.rows.map((x) => x.districtName)).toEqual(['달란트', '므나'])
    expect(table.rows[0].cells['s-주일']).toEqual({ onsite: 30, online: 4 })
  })

  it('fills missing district × service cells with zero', () => {
    const table = pivotWeekReport(rows)
    expect(table.rows[1].cells['s-수요']).toEqual({ onsite: 0, online: 0 })
  })

  it('totals each row, each column and the whole table', () => {
    const table = pivotWeekReport(rows)
    expect(table.rows[0].total).toEqual({ onsite: 42, online: 4 })
    expect(table.rows[1].total).toEqual({ onsite: 20, online: 6 })
    expect(table.columnTotals['s-주일']).toEqual({ onsite: 50, online: 10 })
    expect(table.columnTotals['s-수요']).toEqual({ onsite: 12, online: 0 })
    expect(table.grandTotal).toEqual({ onsite: 62, online: 10 })
  })

  it('sums duplicate district × service rows', () => {
    const table = pivotWeekReport([r('달란트', '주일', 5, 1), r('달란트', '주일', 3, 2)])
    expect(table.rows[0].cells['s-주일']).toEqual({ onsite: 8, online: 3 })
  })

  it('handles an empty report', () => {
    const table = pivotWeekReport([])
    expect(table.rows).toEqual([])
    expect(table.grandTotal).toEqual({ onsite: 0, online: 0 })
  })

  it('does not mutate the input', () => {
    const input = [r('달란트', '주일', 1, 1)]
    const copy = JSON.parse(JSON.stringify(input))
    pivotWeekReport(input)
    expect(input).toEqual(copy)
  })
})
