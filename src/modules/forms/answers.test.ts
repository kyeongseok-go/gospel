import { describe, expect, it } from 'vitest'
import { normalizeAnswers, toDraft, validateAnswers } from './answers'
import type { Question } from './types'

const questions: Question[] = [
  { id: 'go', type: 'choice', label: '갈 때 이동수단', options: ['교회 버스', '자차'], required: true },
  { id: 'tags', type: 'multi', label: '참여 프로그램', options: ['찬양', '기도', '식사'] },
  { id: 'memo', type: 'text', label: '메모' },
  { id: 'age', type: 'number', label: '동행 인원' },
  { id: 'day', type: 'date', label: '도착일' },
]

describe('validateAnswers', () => {
  it('필수 질문이 비어 있으면 오류를 돌려준다', () => {
    const errors = validateAnswers(questions, {})
    expect(errors.go).toBe('꼭 답해야 하는 질문이에요')
  })

  it('필수 아닌 질문은 비어 있어도 통과한다', () => {
    expect(validateAnswers(questions, { go: '자차' })).toEqual({})
  })

  it('필수 multi 가 빈 배열이면 오류다', () => {
    const q: Question[] = [{ id: 'm', type: 'multi', label: '고르기', options: ['a'], required: true }]
    expect(validateAnswers(q, { m: [] }).m).toBeDefined()
  })

  it('공백뿐인 텍스트는 필수에서 빈 값으로 본다', () => {
    const q: Question[] = [{ id: 't', type: 'text', label: '메모', required: true }]
    expect(validateAnswers(q, { t: '   ' }).t).toBeDefined()
  })

  it('choice 는 선택지에 없는 값을 거절한다', () => {
    expect(validateAnswers(questions, { go: '비행기' }).go).toBe('목록에 없는 선택이에요')
  })

  it('multi 는 선택지에 없는 값이 하나라도 있으면 거절한다', () => {
    expect(validateAnswers(questions, { go: '자차', tags: ['찬양', '낮잠'] }).tags).toBe('목록에 없는 선택이에요')
  })

  it('number 는 숫자가 아니면 거절하고 소수·음수는 허용한다', () => {
    expect(validateAnswers(questions, { go: '자차', age: 'abc' }).age).toBe('숫자로 적어 주세요')
    expect(validateAnswers(questions, { go: '자차', age: '2.5' })).toEqual({})
    expect(validateAnswers(questions, { go: '자차', age: '-1' })).toEqual({})
  })

  it('date 는 YYYY-MM-DD 이면서 실제 있는 날짜여야 한다', () => {
    expect(validateAnswers(questions, { go: '자차', day: '2026-12-06' })).toEqual({})
    expect(validateAnswers(questions, { go: '자차', day: '2026-02-30' }).day).toBe('날짜를 확인해 주세요')
    expect(validateAnswers(questions, { go: '자차', day: '12/06' }).day).toBe('날짜를 확인해 주세요')
  })

  it('텍스트가 500자를 넘으면 거절한다', () => {
    expect(validateAnswers(questions, { go: '자차', memo: 'a'.repeat(501) }).memo).toBe('500자까지만 적을 수 있어요')
  })
})

describe('normalizeAnswers', () => {
  it('number 는 숫자로, 텍스트는 앞뒤 공백을 지우고, 빈 값은 뺀다', () => {
    const result = normalizeAnswers(questions, {
      go: '자차',
      tags: ['찬양'],
      memo: '  안녕 ',
      age: '3',
      day: '',
    })
    expect(result).toEqual({ go: '자차', tags: ['찬양'], memo: '안녕', age: 3 })
  })

  it('질문에 없는 키는 버린다', () => {
    expect(normalizeAnswers(questions, { go: '자차', hack: 'x' })).toEqual({ go: '자차' })
  })

  it('빈 배열 multi 는 뺀다', () => {
    expect(normalizeAnswers(questions, { go: '자차', tags: [] })).toEqual({ go: '자차' })
  })
})

describe('toDraft', () => {
  it('저장된 답을 입력칸 값(문자열)으로 되돌린다', () => {
    expect(toDraft(questions, { go: '자차', age: 3, tags: ['기도'] })).toEqual({ go: '자차', age: '3', tags: ['기도'] })
  })

  it('답이 없는 질문은 비워 둔다', () => {
    expect(toDraft(questions, {})).toEqual({})
  })
})
