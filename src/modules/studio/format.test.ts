import { describe, expect, it } from 'vitest'
import { buildFileName, formatDeadline, formatStamp, safeSheetName, stampForFile } from './format'

const NOW = new Date('2026-12-06T05:07:00Z')

describe('formatStamp', () => {
  it('prints Seoul time as YYYY-MM-DD HH:MM', () => {
    expect(formatStamp(NOW)).toBe('기준 시각 2026-12-06 14:07')
  })
  it('rolls the date over after midnight in Seoul', () => {
    expect(formatStamp(new Date('2026-12-06T16:30:00Z'))).toBe('기준 시각 2026-12-07 01:30')
  })
  it('does not mutate the input date', () => {
    const date = new Date(NOW)
    formatStamp(date)
    expect(date.getTime()).toBe(NOW.getTime())
  })
})

describe('stampForFile', () => {
  it('prints a compact stamp without separators that break file names', () => {
    expect(stampForFile(NOW)).toBe('20261206-1407')
  })
})

describe('formatDeadline', () => {
  it('prints month/day(weekday) time in Seoul', () => {
    expect(formatDeadline('2026-12-20T09:00:00Z')).toBe('마감 12/20(일) 18:00')
  })
  it('says no deadline for null or broken values', () => {
    expect(formatDeadline(null)).toBe('마감 없음')
    expect(formatDeadline('not-a-date')).toBe('마감 없음')
  })
})

describe('buildFileName', () => {
  it('joins parts with underscores and strips characters files cannot hold', () => {
    expect(buildFileName({ template: '신청자 명단', label: '성령대망회/차량:신청', now: NOW, ext: 'png' })).toBe(
      '가스펠_신청자_명단_성령대망회_차량_신청_20261206-1407.png',
    )
  })
  it('skips an empty label', () => {
    expect(buildFileName({ template: '주간 출석 보고', label: '', now: NOW, ext: 'csv' })).toBe(
      '가스펠_주간_출석_보고_20261206-1407.csv',
    )
  })
  it('cuts a very long label', () => {
    const name = buildFileName({ template: '포스터', label: '가'.repeat(100), now: NOW, ext: 'png' })
    expect(name).toBe(`가스펠_포스터_${'가'.repeat(40)}_20261206-1407.png`)
  })
})

describe('safeSheetName', () => {
  it('replaces characters Excel forbids and keeps 31 characters at most', () => {
    expect(safeSheetName('a/b:c[d]')).toBe('a_b_c_d_')
    expect(safeSheetName('가'.repeat(40))).toHaveLength(31)
  })
  it('falls back for an empty name', () => {
    expect(safeSheetName('   ')).toBe('시트')
  })
})
