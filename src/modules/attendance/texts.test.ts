import { describe, expect, it } from 'vitest'
import { buildReminderText, buildWeekText, formatDateLabel, formatSeoulStamp, formatSeoulTime, parseCount } from './texts'
import { pivotWeekReport } from './pivot'
import type { UnitStatusRow } from './types'

const cell = (name: string, submitted: string | null, over: Partial<UnitStatusRow> = {}): UnitStatusRow => ({
  cell_id: name,
  cell_name: name,
  parent_name: '달란트 교구',
  members: 10,
  onsite: 0,
  online: 0,
  submitted_at: submitted,
  note: null,
  edited: false,
  ...over,
})

describe('formatting', () => {
  it('labels a date with month, day and weekday', () => {
    expect(formatDateLabel('2026-12-06')).toBe('12/6(일)')
    expect(formatDateLabel('2026-12-09')).toBe('12/9(수)')
  })
  it('shows seoul HH:MM for an ISO timestamp', () => {
    expect(formatSeoulTime('2026-12-06T05:07:00Z')).toBe('14:07')
    expect(formatSeoulTime('2026-12-06T15:30:00Z')).toBe('00:30')
  })
  it('stamps a reference time with date and clock', () => {
    expect(formatSeoulStamp(new Date('2026-12-06T05:07:00Z'))).toBe('12/6 14:07')
  })
})

describe('buildReminderText', () => {
  const args = { districtName: '달란트 교구', serviceName: '주일예배', date: '2026-12-06' }

  it('lists only cells that have not submitted', () => {
    const text = buildReminderText({ ...args, rows: [cell('1구역', '2026-12-06T05:00:00Z'), cell('2구역', null), cell('3구역', null)] })
    expect(text).toContain('12/6(일) 주일예배')
    expect(text).toContain('2구역, 3구역')
    expect(text).not.toContain('1구역')
  })

  it('thanks everyone when all have submitted', () => {
    const text = buildReminderText({ ...args, rows: [cell('1구역', '2026-12-06T05:00:00Z')] })
    expect(text).toContain('모든 구역')
  })
})

describe('buildWeekText', () => {
  const table = pivotWeekReport([
    { district_id: 'a', district_name: '달란트', service_type_id: 's1', service_name: '주일예배', onsite: 30, online: 4 },
    { district_id: 'a', district_name: '달란트', service_type_id: 's2', service_name: '수요예배', onsite: 12, online: 0 },
    { district_id: 'b', district_name: '므나', service_type_id: 's1', service_name: '주일예배', onsite: 20, online: 6 },
  ])

  it('includes the reference time, each district and the grand total', () => {
    const text = buildWeekText({ sunday: '2026-12-06', table, asOf: '12/6 14:07' })
    expect(text).toContain('12/6(일)')
    expect(text).toContain('12/6 14:07 기준')
    expect(text).toContain('달란트')
    expect(text).toContain('주일예배 현장 30 · 온라인 4')
    expect(text).toContain('합계 현장 42 · 온라인 4')
    expect(text).toContain('전체')
    expect(text).toContain('합계 현장 62 · 온라인 10')
  })

  it('says so when there is no data', () => {
    const text = buildWeekText({ sunday: '2026-12-06', table: pivotWeekReport([]), asOf: '12/6 14:07' })
    expect(text).toContain('집계된 출석이 없어요')
  })
})

describe('parseCount', () => {
  it('accepts whole numbers from 0 to 99999', () => {
    expect(parseCount('0')).toBe(0)
    expect(parseCount(' 35 ')).toBe(35)
  })
  it('rejects blanks, decimals, negatives and huge values', () => {
    expect(parseCount('')).toBeNull()
    expect(parseCount('3.5')).toBeNull()
    expect(parseCount('-1')).toBeNull()
    expect(parseCount('abc')).toBeNull()
    expect(parseCount('100000')).toBeNull()
  })
})
