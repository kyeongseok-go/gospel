import { describe, expect, it } from 'vitest'
import {
  formatAnswers,
  formatAsOf,
  matchLabel,
  statusLabel,
  summaryErrorText,
  toDistrictRows,
  toOptionGroups,
} from './summary'
import type { EventSummary, Question } from './types'

const questions: Question[] = [
  { id: 'go', type: 'choice', label: '갈 때 이동수단', options: ['교회 버스', '자차'] },
  { id: 'back', type: 'multi', label: '귀가 하차', options: ['1호차', '2호차', '3호차'] },
  { id: 'memo', type: 'text', label: '메모' },
]

const summary: EventSummary = {
  title: '성령대망회',
  capacity: 120,
  asOf: '2026-12-06T09:05:00.000Z',
  byDistrict: [
    { districtId: 'd1', name: '달란트', registered: 3, waitlist: 1 },
    { districtId: 'd2', name: '여호수아', registered: 0, waitlist: 0 },
  ],
  byOption: [
    { questionId: 'go', option: '교회 버스', count: 2 },
    { questionId: 'back', option: '2호차', count: 1 },
    { questionId: 'back', option: '4호차(삭제된 선택지)', count: 1 },
    { questionId: 'memo', option: '자유 입력', count: 5 },
    { questionId: 'ghost', option: 'x', count: 9 },
  ],
}

describe('toDistrictRows', () => {
  it('교구 행과 합계를 돌려준다', () => {
    const table = toDistrictRows(summary)
    expect(table.rows).toHaveLength(2)
    expect(table.totalRegistered).toBe(3)
    expect(table.totalWaitlist).toBe(1)
  })

  it('정원이 있으면 남은 자리를 계산하고, 넘치면 0 이다', () => {
    expect(toDistrictRows(summary).seatsLeft).toBe(117)
    const over = { ...summary, capacity: 2 }
    expect(toDistrictRows(over).seatsLeft).toBe(0)
  })

  it('정원이 없으면 남은 자리는 null 이다', () => {
    expect(toDistrictRows({ ...summary, capacity: null }).seatsLeft).toBeNull()
  })
})

describe('toOptionGroups', () => {
  it('선택형 질문만, 질문에 적힌 선택지 순서대로 0 명도 포함해 만든다', () => {
    const groups = toOptionGroups(summary.byOption, questions)
    expect(groups.map((g) => g.questionId)).toEqual(['go', 'back'])
    expect(groups[0].rows).toEqual([
      { option: '교회 버스', count: 2 },
      { option: '자차', count: 0 },
    ])
  })

  it('질문에서 사라진 선택지의 응답은 뒤에 덧붙인다', () => {
    const back = toOptionGroups(summary.byOption, questions)[1]
    expect(back.rows.map((r) => r.option)).toEqual(['1호차', '2호차', '3호차', '4호차(삭제된 선택지)'])
    expect(back.rows[1].count).toBe(1)
  })
})

describe('formatAnswers', () => {
  it('질문 문구와 답을 짝지어 돌려주고 답 없는 질문은 뺀다', () => {
    expect(formatAnswers(questions, { go: '자차', back: ['1호차', '3호차'] })).toEqual([
      { label: '갈 때 이동수단', text: '자차' },
      { label: '귀가 하차', text: '1호차, 3호차' },
    ])
  })

  it('숫자 답은 문자열로 바꾼다', () => {
    const q: Question[] = [{ id: 'n', type: 'number', label: '인원' }]
    expect(formatAnswers(q, { n: 3 })).toEqual([{ label: '인원', text: '3' }])
  })
})

describe('formatAsOf', () => {
  it('기준 시각을 HH:MM 으로 만든다', () => {
    const d = new Date(2026, 11, 6, 9, 5)
    expect(formatAsOf(d.toISOString())).toBe('기준 시각 09:05')
  })

  it('잘못된 값은 하이픈으로 둔다', () => {
    expect(formatAsOf('nope')).toBe('기준 시각 -')
  })
})

describe('라벨', () => {
  it('상태와 명단 대조 결과를 한국어로 바꾼다', () => {
    expect(statusLabel('registered')).toBe('신청')
    expect(statusLabel('waitlist')).toBe('대기')
    expect(statusLabel('cancelled')).toBe('취소')
    expect(matchLabel('matched').text).toBe('명단 일치')
    expect(matchLabel('unlisted').tone).toBe('warn')
    expect(matchLabel('ambiguous').text).toBe('동명이인 확인')
  })
})

describe('summaryErrorText', () => {
  it('권한 오류는 현황판 링크가 꺼진 것으로 안내한다', () => {
    expect(summaryErrorText('권한이 없습니다')).toBe('현황판 링크가 꺼져 있어요. 행사를 연 분에게 다시 열어 달라고 부탁해 주세요')
  })

  it('다른 오류는 그대로 둔다', () => {
    expect(summaryErrorText('통신이 끊겼어요')).toBe('통신이 끊겼어요')
  })
})

describe('toOptionGroups 정원', () => {
  it('질문에 정원이 있으면 선택지 행에 싣는다', () => {
    const qs: Question[] = [{ id: 'go', type: 'choice', label: '갈 때', options: ['버스', '자차'], optionCapacity: { 버스: 3 } }]
    const groups = toOptionGroups([{ questionId: 'go', option: '버스', count: 2 }], qs)
    expect(groups[0].rows).toEqual([
      { option: '버스', count: 2, capacity: 3 },
      { option: '자차', count: 0 },
    ])
  })
})
