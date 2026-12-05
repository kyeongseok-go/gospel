import { describe, expect, it } from 'vitest'
import { registrationSheet } from './registrationExport'
import type { Question, RegistrationRow } from './types'

const questions: Question[] = [
  { id: 'q1', type: 'choice', label: '이동수단', options: ['버스'] },
  { id: 'q2', type: 'multi', label: '귀가', options: ['1호차', '2호차'] },
]

const rows: RegistrationRow[] = [
  {
    id: 'a',
    district_id: 'd1',
    district_name: '달란트',
    name: '김은혜',
    answers: { q1: '버스', q2: ['1호차', '2호차'] },
    status: 'registered',
    match: 'matched',
    paid: true,
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'b',
    district_id: 'd2',
    district_name: '여호수아',
    name: '박믿음',
    answers: {},
    status: 'waitlist',
    match: 'unlisted',
    paid: false,
    created_at: '2026-12-01T00:00:00Z',
  },
]

describe('registrationSheet', () => {
  const sheet = registrationSheet({ title: '수련회', stamp: '기준 시각 2026-12-06 14:07', questions, rows })

  it('제목·기준 시각·빈 줄·머리글 순서', () => {
    expect(sheet.rows[0]).toEqual(['신청자 명단 · 수련회'])
    expect(sheet.rows[1]).toEqual(['기준 시각 2026-12-06 14:07'])
    expect(sheet.rows[2]).toEqual([])
    expect(sheet.rows[3]).toEqual(['교구', '이름', '상태', '명단 대조', '회비', '이동수단', '귀가'])
  })

  it('행마다 한글 상태·회비·답변을 담는다', () => {
    expect(sheet.rows[4]).toEqual(['달란트', '김은혜', '신청', '명단 일치', '냈음', '버스', '1호차, 2호차'])
    expect(sheet.rows[5]).toEqual(['여호수아', '박믿음', '대기', '명단에 없음', '안 냄', '', ''])
  })

  it('시트 이름은 엑셀 규칙에 맞는다', () => {
    expect(sheet.name).toBe('신청자 명단')
  })

  it('행이 없으면 머리글만 있다', () => {
    const empty = registrationSheet({ title: 'x', stamp: 's', questions, rows: [] })
    expect(empty.rows).toHaveLength(4)
  })
})
