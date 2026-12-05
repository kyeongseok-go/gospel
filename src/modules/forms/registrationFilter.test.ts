import { describe, expect, it } from 'vitest'
import { bulkTargets, DEFAULT_FILTER, filterRegistrations, toggleId } from './registrationFilter'
import type { RegistrationRow } from './types'

function row(over: Partial<RegistrationRow> & { id: string }): RegistrationRow {
  return {
    district_id: 'd1',
    district_name: '달란트',
    name: over.id,
    answers: {},
    status: 'registered',
    match: 'matched',
    paid: false,
    created_at: '2026-12-01T00:00:00Z',
    ...over,
  }
}

const rows: RegistrationRow[] = [
  row({ id: 'a', paid: true }),
  row({ id: 'b', status: 'waitlist', match: 'unlisted' }),
  row({ id: 'c', status: 'cancelled', match: 'ambiguous', district_id: 'd2', district_name: '여호수아' }),
  row({ id: 'd', district_id: 'd2', district_name: '여호수아' }),
]

describe('filterRegistrations', () => {
  it('기본 필터는 모두 돌려주고 새 배열이다', () => {
    const result = filterRegistrations(rows, DEFAULT_FILTER)
    expect(result.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(result).not.toBe(rows)
  })

  it('상태로 거른다', () => {
    expect(filterRegistrations(rows, { ...DEFAULT_FILTER, status: 'waitlist' }).map((r) => r.id)).toEqual(['b'])
  })

  it('명단 대조로 거른다', () => {
    expect(filterRegistrations(rows, { ...DEFAULT_FILTER, match: 'ambiguous' }).map((r) => r.id)).toEqual(['c'])
  })

  it('교구로 거른다', () => {
    expect(filterRegistrations(rows, { ...DEFAULT_FILTER, districtId: 'd2' }).map((r) => r.id)).toEqual(['c', 'd'])
  })

  it('회비 미납만 보면 취소 행은 뺀다', () => {
    expect(filterRegistrations(rows, { ...DEFAULT_FILTER, unpaidOnly: true }).map((r) => r.id)).toEqual(['b', 'd'])
  })

  it('조건을 겹쳐 쓰면 모두 만족하는 행만 남는다', () => {
    const filter = { ...DEFAULT_FILTER, districtId: 'd2', status: 'registered' as const }
    expect(filterRegistrations(rows, filter).map((r) => r.id)).toEqual(['d'])
  })

  it('입력 배열을 바꾸지 않는다', () => {
    const snapshot = JSON.stringify(rows)
    filterRegistrations(rows, { ...DEFAULT_FILTER, unpaidOnly: true })
    expect(JSON.stringify(rows)).toBe(snapshot)
  })
})

describe('bulkTargets', () => {
  it('회비 체크는 선택한 행 중 아직 안 낸 유효 신청만', () => {
    expect(bulkTargets(rows, ['a', 'b', 'c', 'd'], 'markPaid')).toEqual(['b', 'd'])
  })

  it('취소는 선택한 행 중 아직 취소가 아닌 것만', () => {
    expect(bulkTargets(rows, ['a', 'c'], 'cancel')).toEqual(['a'])
  })

  it('목록에 없는 id 는 무시하고 명단 순서를 지킨다', () => {
    expect(bulkTargets(rows, ['d', 'zzz', 'b'], 'markPaid')).toEqual(['b', 'd'])
  })

  it('선택이 비면 빈 배열', () => {
    expect(bulkTargets(rows, [], 'cancel')).toEqual([])
  })
})

describe('toggleId', () => {
  it('없으면 넣고 있으면 뺀다(새 배열)', () => {
    const base = ['a']
    expect(toggleId(base, 'b')).toEqual(['a', 'b'])
    expect(toggleId(base, 'a')).toEqual([])
    expect(base).toEqual(['a'])
  })
})
