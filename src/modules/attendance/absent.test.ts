import { describe, expect, it } from 'vitest'
import { buildAbsentText, DEFAULT_MIN_WEEKS, parseMinWeeks } from './absent'
import type { AbsentRow } from './types'

const a = (name: string, cell: string, missed: number): AbsentRow => ({
  person_id: `p-${name}`,
  name,
  cell_name: cell,
  missed,
})

describe('buildAbsentText', () => {
  const rows = [a('김철수', '1구역', 5), a('이영희', '1구역', 3), a('박민수', '2구역', 4)]

  it('starts with service, threshold and the reference time', () => {
    const text = buildAbsentText({ serviceName: '주일 대예배', minWeeks: 3, rows, asOf: '12/6 14:07' })
    expect(text.split('\n')[0]).toBe('[연속 결석] 주일 대예배 3주 이상 (12/6 14:07 기준)')
  })

  it('groups people by cell and shows the missed count', () => {
    const text = buildAbsentText({ serviceName: '주일 대예배', minWeeks: 3, rows, asOf: '12/6 14:07' })
    expect(text).toContain('■ 1구역: 김철수(5주), 이영희(3주)')
    expect(text).toContain('■ 2구역: 박민수(4주)')
  })

  it('keeps cells in the order they first appear', () => {
    const text = buildAbsentText({ serviceName: 'x', minWeeks: 3, rows, asOf: 't' })
    expect(text.indexOf('1구역')).toBeLessThan(text.indexOf('2구역'))
  })

  it('says so when nobody qualifies', () => {
    const text = buildAbsentText({ serviceName: '수요예배', minWeeks: 3, rows: [], asOf: '12/6 14:07' })
    expect(text).toContain('해당하는 사람이 없어요')
  })

  it('does not mutate the input', () => {
    const copy = JSON.parse(JSON.stringify(rows))
    buildAbsentText({ serviceName: 'x', minWeeks: 3, rows, asOf: 't' })
    expect(rows).toEqual(copy)
  })
})

describe('parseMinWeeks', () => {
  it('defaults to 3', () => {
    expect(DEFAULT_MIN_WEEKS).toBe(3)
  })
  it('accepts integers from 1 to 12', () => {
    expect(parseMinWeeks('1')).toBe(1)
    expect(parseMinWeeks(' 12 ')).toBe(12)
  })
  it('rejects zero, too large, decimals and text', () => {
    expect(parseMinWeeks('0')).toBeNull()
    expect(parseMinWeeks('13')).toBeNull()
    expect(parseMinWeeks('2.5')).toBeNull()
    expect(parseMinWeeks('abc')).toBeNull()
    expect(parseMinWeeks('')).toBeNull()
  })
})
