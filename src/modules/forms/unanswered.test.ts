import { describe, expect, it } from 'vitest'
import { findUnanswered } from './unanswered'
import type { Question, RegistrationRow } from './types'

const questions: Question[] = [
  { id: 'q1', type: 'choice', label: '이동수단', options: ['버스', '자차'], required: true },
  { id: 'q2', type: 'multi', label: '귀가', options: ['1호차'], required: true },
  { id: 'q3', type: 'text', label: '메모' },
]

function row(id: string, answers: RegistrationRow['answers'], status: RegistrationRow['status'] = 'registered'): RegistrationRow {
  return {
    id,
    district_id: 'd1',
    district_name: '달란트',
    name: id,
    answers,
    status,
    match: 'matched',
    paid: false,
    created_at: '2026-12-01T00:00:00Z',
  }
}

describe('findUnanswered', () => {
  it('필수 질문 키가 없는 유효 신청자와 빠진 질문을 돌려준다', () => {
    const rows = [row('a', { q1: '버스' }), row('b', { q1: '버스', q2: ['1호차'] }), row('c', {})]
    const result = findUnanswered(questions, rows)
    expect(result.map((r) => [r.row.id, r.missing.map((q) => q.id)])).toEqual([
      ['a', ['q2']],
      ['c', ['q1', 'q2']],
    ])
  })

  it('필수가 아닌 질문은 보지 않는다', () => {
    expect(findUnanswered(questions, [row('a', { q1: '버스', q2: ['1호차'] })])).toEqual([])
  })

  it('취소한 신청자는 뺀다. 대기자는 넣는다', () => {
    const rows = [row('a', {}, 'cancelled'), row('b', {}, 'waitlist')]
    expect(findUnanswered(questions, rows).map((r) => r.row.id)).toEqual(['b'])
  })

  it('빈 문자열·빈 배열도 답하지 않은 것으로 본다', () => {
    const rows = [row('a', { q1: '', q2: [] })]
    expect(findUnanswered(questions, rows)[0].missing).toHaveLength(2)
  })

  it('숫자 0 은 답한 것이다', () => {
    const qs: Question[] = [{ id: 'n', type: 'number', label: '인원', required: true }]
    expect(findUnanswered(qs, [row('a', { n: 0 })])).toEqual([])
  })

  it('필수 질문이 없으면 빈 배열', () => {
    expect(findUnanswered([questions[2]], [row('a', {})])).toEqual([])
  })

  it('입력을 바꾸지 않는다', () => {
    const rows = [row('a', {})]
    const snapshot = JSON.stringify(rows)
    findUnanswered(questions, rows)
    expect(JSON.stringify(rows)).toBe(snapshot)
  })
})
