import { describe, expect, it } from 'vitest'
import { choiceQuestions, groupByChoice, groupByDistrict, pickChoiceQuestion } from './group'
import type { Question, RegistrationRow } from '../forms/types'

const reg = (over: Partial<RegistrationRow> & Pick<RegistrationRow, 'name'>): RegistrationRow => ({
  id: over.name,
  district_id: 'd1',
  district_name: '소망',
  answers: {},
  status: 'registered',
  match: 'matched',
  paid: false,
  created_at: '2026-12-01T00:00:00Z',
  ...over,
})

const freeze = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

describe('groupByDistrict', () => {
  const rows: RegistrationRow[] = [
    reg({ name: '가', district_id: 'd1', district_name: '소망' }),
    reg({ name: '나', district_id: 'd1', district_name: '소망', status: 'waitlist' }),
    reg({ name: '다', district_id: 'd1', district_name: '소망', status: 'cancelled' }),
    reg({ name: '라', district_id: 'd2', district_name: '사랑' }),
    reg({ name: '마', district_id: 'd3', district_name: '믿음', status: 'cancelled' }),
  ]

  it('groups by district in first-seen order and drops cancelled people', () => {
    const groups = groupByDistrict(rows)
    expect(groups.map((g) => g.name)).toEqual(['소망', '사랑'])
    expect(groups[0].members).toEqual([
      { name: '가', status: 'registered' },
      { name: '나', status: 'waitlist' },
    ])
  })
  it('counts registered and waitlist separately', () => {
    const [first, second] = groupByDistrict(rows)
    expect([first.registered, first.waitlist]).toEqual([1, 1])
    expect([second.registered, second.waitlist]).toEqual([1, 0])
  })
  it('returns an empty list for no rows and leaves the input alone', () => {
    expect(groupByDistrict([])).toEqual([])
    const before = freeze(rows)
    groupByDistrict(rows)
    expect(rows).toEqual(before)
  })
})

describe('question helpers', () => {
  const go: Question = { id: 'go', type: 'choice', label: '갈 때 이동수단', options: ['교회 버스', '자차'] }
  const back: Question = { id: 'back', type: 'choice', label: '귀가 하차 지역', options: ['1호차', '2호차'] }
  const memo: Question = { id: 'memo', type: 'text', label: '메모' }
  const multi: Question = { id: 'm', type: 'multi', label: '간식', options: ['빵', '떡'] }

  it('lists only questions that have options', () => {
    expect(choiceQuestions([go, memo, multi, back]).map((q) => q.id)).toEqual(['go', 'm', 'back'])
  })
  it('prefers a label with 호차 or 하차', () => {
    expect(pickChoiceQuestion([go, back], undefined)?.id).toBe('back')
    const ride: Question = { id: 'ride', type: 'choice', label: '3호차 탑승', options: ['a'] }
    expect(pickChoiceQuestion([go, ride], undefined)?.id).toBe('ride')
  })
  it('falls back to the first option question, then null', () => {
    expect(pickChoiceQuestion([memo, go], undefined)?.id).toBe('go')
    expect(pickChoiceQuestion([memo], undefined)).toBeNull()
    expect(pickChoiceQuestion([], undefined)).toBeNull()
  })
  it('honours an explicit id and ignores an unknown one', () => {
    expect(pickChoiceQuestion([go, back], 'go')?.id).toBe('go')
    expect(pickChoiceQuestion([go, back], 'nope')?.id).toBe('back')
    expect(pickChoiceQuestion([go, back], 'memo')?.id).toBe('back')
  })
})

describe('groupByChoice', () => {
  const question: Question = { id: 'back', type: 'choice', label: '귀가', options: ['1호차', '2호차', '3호차'] }
  const rows: RegistrationRow[] = [
    reg({ name: '가', answers: { back: '2호차' } }),
    reg({ name: '나', answers: { back: '1호차' }, status: 'waitlist', district_name: '사랑' }),
    reg({ name: '다', answers: { back: '1호차' }, status: 'cancelled' }),
    reg({ name: '라', answers: { back: '옛 선택지' } }),
    reg({ name: '마', answers: {} }),
  ]

  it('lists every declared option in order, even with nobody', () => {
    const groups = groupByChoice(rows, question)
    expect(groups.slice(0, 3).map((g) => [g.option, g.members.length])).toEqual([
      ['1호차', 1],
      ['2호차', 1],
      ['3호차', 0],
    ])
  })
  it('keeps name, district and status and drops cancelled people', () => {
    const [first] = groupByChoice(rows, question)
    expect(first.members).toEqual([{ name: '나', districtName: '사랑', status: 'waitlist' }])
  })
  it('appends removed options and an unanswered bucket after the declared ones', () => {
    const groups = groupByChoice(rows, question)
    expect(groups.slice(3).map((g) => [g.option, g.members.map((m) => m.name)])).toEqual([
      ['옛 선택지', ['라']],
      ['선택 안 함', ['마']],
    ])
  })
  it('omits the unanswered bucket when everybody answered', () => {
    const groups = groupByChoice([rows[0]], question)
    expect(groups.map((g) => g.option)).toEqual(['1호차', '2호차', '3호차'])
  })
  it('handles multi answers by listing a person under every pick', () => {
    const multi: Question = { id: 'm', type: 'multi', label: '간식', options: ['빵', '떡'] }
    const groups = groupByChoice([reg({ name: '가', answers: { m: ['빵', '떡'] } })], multi)
    expect(groups.map((g) => g.members.length)).toEqual([1, 1])
  })
  it('treats an empty multi answer as unanswered and does not mutate input', () => {
    const multi: Question = { id: 'm', type: 'multi', label: '간식', options: ['빵'] }
    const input = [reg({ name: '가', answers: { m: [] } })]
    const before = freeze(input)
    expect(groupByChoice(input, multi).at(-1)?.option).toBe('선택 안 함')
    expect(input).toEqual(before)
  })
  it('ignores numeric answers by turning them into text', () => {
    const q: Question = { id: 'n', type: 'choice', label: '숫자', options: ['1'] }
    expect(groupByChoice([reg({ name: '가', answers: { n: 1 } })], q)[0].members).toHaveLength(1)
  })
})
