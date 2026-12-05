import { describe, expect, it } from 'vitest'
import {
  buildRollupText,
  formatAdjust,
  formatShare,
  parseDelta,
  pivotRollup,
  validateAdjustment,
  type RollupRow,
} from './rollup'

const r = (
  child: string,
  service: string,
  mode: 'onsite' | 'online',
  source: 'derived' | 'manual' | 'adjust',
  count: number,
): RollupRow => ({
  child_id: `c-${child}`,
  child_name: child,
  service_type_id: `s-${service}`,
  service_name: service,
  mode,
  source,
  count,
})

const rows: RollupRow[] = [
  r('가스펠', '주일 5부', 'onsite', 'derived', 30),
  r('가스펠', '주일 5부', 'onsite', 'adjust', 2),
  r('가스펠', '주일 5부', 'online', 'derived', 10),
  r('가스펠', '수요', 'onsite', 'derived', 8),
  r('프뉴마', '주일 5부', 'onsite', 'manual', 40),
  r('프뉴마', '주일 5부', 'online', 'manual', 20),
]

describe('pivotRollup', () => {
  it('sums derived, manual and adjust into one cell and tracks the adjustment apart', () => {
    const table = pivotRollup(rows)
    const gospel = table.rows[0]
    expect(gospel.childName).toBe('가스펠')
    expect(gospel.cells['s-주일 5부']).toEqual({ onsite: 32, online: 10, adjustOnsite: 2, adjustOnline: 0 })
    expect(gospel.cells['s-수요']).toEqual({ onsite: 8, online: 0, adjustOnsite: 0, adjustOnline: 0 })
  })

  it('keeps first-seen order of children and services', () => {
    const table = pivotRollup(rows)
    expect(table.rows.map((x) => x.childName)).toEqual(['가스펠', '프뉴마'])
    expect(table.services.map((s) => s.name)).toEqual(['주일 5부', '수요'])
  })

  it('fills missing cells with zeros', () => {
    const table = pivotRollup(rows)
    expect(table.rows[1].cells['s-수요']).toEqual({ onsite: 0, online: 0, adjustOnsite: 0, adjustOnline: 0 })
  })

  it('computes row, column and grand totals', () => {
    const table = pivotRollup(rows)
    expect(table.rows[0].total).toEqual({ onsite: 40, online: 10, adjustOnsite: 2, adjustOnline: 0 })
    expect(table.columnTotals['s-주일 5부']).toEqual({ onsite: 72, online: 30, adjustOnsite: 2, adjustOnline: 0 })
    expect(table.grandTotal).toEqual({ onsite: 80, online: 30, adjustOnsite: 2, adjustOnline: 0 })
  })

  it('computes onsite share (%) and ranks by it, ties share a rank', () => {
    const table = pivotRollup(rows)
    expect(table.rows[0].share).toBe(80) // 40 / 50
    expect(table.rows[1].share).toBe(67) // 40 / 60
    expect(table.rows.map((x) => x.rank)).toEqual([1, 2])
    expect(table.grandShare).toBe(73) // 80 / 110

    const tied = pivotRollup([r('A', 's', 'onsite', 'derived', 5), r('B', 's', 'onsite', 'derived', 5), r('C', 's', 'online', 'derived', 5)])
    expect(tied.rows.map((x) => x.rank)).toEqual([1, 1, 3])
  })

  it('gives no share or rank when a unit has no positive total', () => {
    const table = pivotRollup([r('A', 's', 'onsite', 'derived', 0), r('B', 's', 'onsite', 'derived', 3)])
    expect(table.rows[0].share).toBeNull()
    expect(table.rows[0].rank).toBeNull()
    expect(table.rows[1].rank).toBe(1)
  })

  it('clamps share into 0..100 when a negative adjustment dominates', () => {
    const table = pivotRollup([r('A', 's', 'onsite', 'adjust', -5), r('A', 's', 'online', 'derived', 10)])
    expect(table.rows[0].share).toBe(0)
  })

  it('does not mutate its input', () => {
    const input = rows.map((x) => ({ ...x }))
    const copy = JSON.parse(JSON.stringify(input))
    pivotRollup(input)
    expect(input).toEqual(copy)
  })

  it('returns an empty table for no rows', () => {
    const table = pivotRollup([])
    expect(table.rows).toEqual([])
    expect(table.grandShare).toBeNull()
  })
})

describe('formatAdjust', () => {
  it('marks positive and negative adjustments', () => {
    expect(formatAdjust(2)).toBe('(+2 보정)')
    expect(formatAdjust(-3)).toBe('(-3 보정)')
  })
  it('is empty when there is no adjustment', () => {
    expect(formatAdjust(0)).toBe('')
  })
})

describe('formatShare', () => {
  it('shows percent or a dash', () => {
    expect(formatShare(67)).toBe('67%')
    expect(formatShare(null)).toBe('-')
  })
})

describe('parseDelta', () => {
  it('accepts signed integers in -100..100 except zero', () => {
    expect(parseDelta('+2')).toBe(2)
    expect(parseDelta(' -15 ')).toBe(-15)
    expect(parseDelta('100')).toBe(100)
  })
  it('rejects zero, decimals, out of range and text', () => {
    for (const bad of ['', '0', '1.5', '101', '-101', 'abc', '+-1']) expect(parseDelta(bad)).toBeNull()
  })
})

describe('validateAdjustment', () => {
  const ok = { unit: 'u', serviceType: 's', mode: 'onsite' as const, delta: '3', reason: ' 찬양팀 ' }
  it('returns trimmed, typed values when valid', () => {
    expect(validateAdjustment(ok)).toEqual({ ok: true, value: { unit: 'u', serviceType: 's', mode: 'onsite', delta: 3, reason: '찬양팀' } })
  })
  it('explains what is missing', () => {
    expect(validateAdjustment({ ...ok, unit: '' })).toEqual({ ok: false, message: '단위를 골라 주세요.' })
    expect(validateAdjustment({ ...ok, serviceType: '' })).toEqual({ ok: false, message: '예배 종류를 골라 주세요.' })
    expect(validateAdjustment({ ...ok, delta: '0' }).ok).toBe(false)
    expect(validateAdjustment({ ...ok, reason: '  ' })).toEqual({ ok: false, message: '사유를 적어 주세요.' })
    expect(validateAdjustment({ ...ok, reason: 'x'.repeat(101) }).ok).toBe(false)
  })
})

describe('buildRollupText', () => {
  const table = pivotRollup(rows)
  const text = buildRollupText({ unitName: '대학청장년국', sunday: '2026-12-06', table, asOf: '12/6 14:07' })

  it('has a header with unit, week and as-of stamp', () => {
    expect(text.split('\n')[0]).toBe('[대학청장년국 출석 보고] 12/6(일) 주 (12/6 14:07 기준)')
  })
  it('lists each unit with services, adjustment note, total and share', () => {
    expect(text).toContain('■ 가스펠 (현장 비중 80%, 1위)')
    expect(text).toContain('· 주일 5부 현장 32 (+2 보정) · 온라인 10')
    expect(text).toContain('합계 현장 40 (+2 보정) · 온라인 10')
    expect(text).toContain('■ 프뉴마 (현장 비중 67%, 2위)')
  })
  it('ends with the overall block', () => {
    expect(text).toContain('■ 전체 (현장 비중 73%)')
    expect(text.trim().endsWith('합계 현장 80 (+2 보정) · 온라인 30')).toBe(true)
  })
  it('says so when nothing is counted', () => {
    const empty = buildRollupText({ unitName: '국', sunday: '2026-12-06', table: pivotRollup([]), asOf: '12/6 14:07' })
    expect(empty).toContain('집계된 출석이 없어요.')
  })
})
