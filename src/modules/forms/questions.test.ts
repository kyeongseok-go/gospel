import { describe, expect, it } from 'vitest'
import { cleanOptionCapacity, questionsReducer, validateQuestions } from './questions'
import type { Question } from './types'

function freeze<T>(value: T): T {
  return JSON.parse(JSON.stringify(value), (_k, v) => (typeof v === 'object' && v !== null ? Object.freeze(v) : v))
}

const base: readonly Question[] = freeze([
  { id: 'q1', type: 'choice', label: '이동수단', options: ['버스', '자차'], required: true },
  { id: 'q2', type: 'text', label: '메모' },
])

describe('questionsReducer', () => {
  it('add: 새 id 로 질문을 맨 끝에 붙이고 원본은 그대로 둔다', () => {
    const next = questionsReducer(base, { type: 'add', questionType: 'text' })
    expect(next).toHaveLength(3)
    expect(next[2]).toMatchObject({ id: 'q3', type: 'text', label: '' })
    expect(base).toHaveLength(2)
  })

  it('add: id 를 넘기면 그대로 쓴다(지운 질문의 id 재사용 방지용)', () => {
    const next = questionsReducer(base, { type: 'add', questionType: 'text', id: 'qabc' })
    expect(next[2].id).toBe('qabc')
  })

  it('add: 넘긴 id 가 이미 있으면 번호 규칙으로 새로 만든다', () => {
    const next = questionsReducer(base, { type: 'add', questionType: 'text', id: 'q1' })
    expect(next[2].id).toBe('q3')
  })

  it('add: 선택형은 기본 선택지 둘을 가진다', () => {
    const next = questionsReducer([], { type: 'add', questionType: 'multi' })
    expect(next[0].options).toEqual(['옵션 1', '옵션 2'])
  })

  it('remove: 해당 질문만 뺀다', () => {
    expect(questionsReducer(base, { type: 'remove', id: 'q1' }).map((q) => q.id)).toEqual(['q2'])
  })

  it('setLabel / setRequired: 해당 질문만 바꾼다', () => {
    const a = questionsReducer(base, { type: 'setLabel', id: 'q2', label: '남길 말' })
    expect(a[1].label).toBe('남길 말')
    expect(a[0]).toBe(base[0])
    const b = questionsReducer(base, { type: 'setRequired', id: 'q2', required: true })
    expect(b[1].required).toBe(true)
  })

  it('setType: 선택형에서 글 입력으로 바꾸면 선택지를 버린다', () => {
    const next = questionsReducer(base, { type: 'setType', id: 'q1', questionType: 'text' })
    expect(next[0].options).toBeUndefined()
    expect(next[0].type).toBe('text')
  })

  it('setType: choice 와 multi 사이에서는 선택지를 지킨다', () => {
    const next = questionsReducer(base, { type: 'setType', id: 'q1', questionType: 'multi' })
    expect(next[0].options).toEqual(['버스', '자차'])
  })

  it('setType: 글 입력에서 선택형으로 바꾸면 기본 선택지를 준다', () => {
    const next = questionsReducer(base, { type: 'setType', id: 'q2', questionType: 'choice' })
    expect(next[1].options).toEqual(['옵션 1', '옵션 2'])
  })

  it('addOption / setOption / removeOption', () => {
    const added = questionsReducer(base, { type: 'addOption', id: 'q1' })
    expect(added[0].options).toEqual(['버스', '자차', '옵션 3'])
    const edited = questionsReducer(added, { type: 'setOption', id: 'q1', index: 2, value: '도보' })
    expect(edited[0].options).toEqual(['버스', '자차', '도보'])
    const removed = questionsReducer(edited, { type: 'removeOption', id: 'q1', index: 0 })
    expect(removed[0].options).toEqual(['자차', '도보'])
    expect(base[0].options).toEqual(['버스', '자차'])
  })

  it('선택지가 없는 질문에 option 동작을 해도 그대로 둔다', () => {
    expect(questionsReducer(base, { type: 'addOption', id: 'q2' })).toEqual(base)
  })
})

describe('validateQuestions', () => {
  it('질문 문구가 비어 있으면 문제로 알린다', () => {
    const problems = validateQuestions([{ id: 'q1', type: 'text', label: ' ' }])
    expect(problems).toContain('1번 질문의 문구를 적어 주세요')
  })

  it('선택형은 선택지가 둘 이상이고 비어 있거나 겹치지 않아야 한다', () => {
    const few = validateQuestions([{ id: 'q1', type: 'choice', label: 'a', options: ['x'] }])
    expect(few).toContain('1번 질문은 선택지가 2개 이상 필요해요')
    const dup = validateQuestions([{ id: 'q1', type: 'choice', label: 'a', options: ['x', ' x '] }])
    expect(dup).toContain('1번 질문의 선택지가 겹쳐요')
    const empty = validateQuestions([{ id: 'q1', type: 'multi', label: 'a', options: ['x', ''] }])
    expect(empty).toContain('1번 질문에 빈 선택지가 있어요')
  })

  it('문제가 없으면 빈 배열이다', () => {
    expect(validateQuestions(base)).toEqual([])
  })
})

describe('선택지 정원', () => {
  const base: Question[] = [{ id: 'q1', type: 'choice', label: '차', options: ['버스', '자차'] }]

  it('setOptionCapacity 는 숫자를 넣고 새 배열을 돌려준다', () => {
    const next = questionsReducer(base, { type: 'setOptionCapacity', id: 'q1', option: '버스', value: '12' })
    expect(next[0].optionCapacity).toEqual({ 버스: 12 })
    expect(base[0].optionCapacity).toBeUndefined()
  })

  it('비우거나 0·숫자 아님이면 정원을 지운다', () => {
    const withCap = questionsReducer(base, { type: 'setOptionCapacity', id: 'q1', option: '버스', value: '5' })
    for (const value of ['', '0', 'abc']) {
      const next = questionsReducer(withCap, { type: 'setOptionCapacity', id: 'q1', option: '버스', value })
      expect(next[0].optionCapacity).toBeUndefined()
    }
  })

  it('선택지 이름을 바꾸면 정원도 따라간다', () => {
    const withCap = questionsReducer(base, { type: 'setOptionCapacity', id: 'q1', option: '버스', value: '5' })
    const next = questionsReducer(withCap, { type: 'setOption', id: 'q1', index: 0, value: '대형버스' })
    expect(next[0].optionCapacity).toEqual({ 대형버스: 5 })
  })

  it('선택지를 지우면 정원도 지운다', () => {
    const withCap = questionsReducer(base, { type: 'setOptionCapacity', id: 'q1', option: '버스', value: '5' })
    const next = questionsReducer(withCap, { type: 'removeOption', id: 'q1', index: 0 })
    expect(next[0].optionCapacity).toBeUndefined()
  })

  it('선택형이 아닌 유형으로 바꾸면 정원을 버린다', () => {
    const withCap = questionsReducer(base, { type: 'setOptionCapacity', id: 'q1', option: '버스', value: '5' })
    const next = questionsReducer(withCap, { type: 'setType', id: 'q1', questionType: 'text' })
    expect(next[0]).not.toHaveProperty('optionCapacity')
  })

  it('cleanOptionCapacity 는 남은 선택지만 두고 이름을 다듬는다', () => {
    const q: Question = { id: 'q1', type: 'choice', label: '차', options: [' 버스 ', '자차'], optionCapacity: { ' 버스 ': 4, 사라진: 2 } }
    expect(cleanOptionCapacity(q).optionCapacity).toEqual({ 버스: 4 })
    expect(cleanOptionCapacity({ ...q, optionCapacity: { 사라진: 2 } })).not.toHaveProperty('optionCapacity')
  })

  it('validateQuestions 는 정원이 1 미만이거나 정수가 아니면 알려 준다', () => {
    const bad: Question[] = [{ id: 'q1', type: 'choice', label: '차', options: ['버스', '자차'], optionCapacity: { 버스: 1.5 } }]
    expect(validateQuestions(bad).join(' ')).toContain('정원')
  })
})
