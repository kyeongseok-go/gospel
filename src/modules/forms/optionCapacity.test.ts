import { describe, expect, it } from 'vitest'
import { fullOptionMap, fullSelectionErrors } from './optionCapacity'
import type { OptionCount, Question } from './types'

const questions: Question[] = [
  { id: 'go', type: 'choice', label: '갈 때', options: ['버스', '자차'], optionCapacity: { 버스: 2 } },
  { id: 'back', type: 'multi', label: '귀가', options: ['1호차', '2호차'], optionCapacity: { '1호차': 1, 없는선택지: 3 } },
  { id: 'memo', type: 'text', label: '메모' },
]
const counts: OptionCount[] = [
  { questionId: 'go', option: '버스', count: 2 },
  { questionId: 'go', option: '자차', count: 9 },
  { questionId: 'back', option: '1호차', count: 1 },
]

describe('fullOptionMap', () => {
  it('정원이 찬 선택지만 질문 id 별로 모은다', () => {
    expect(fullOptionMap(questions, counts)).toEqual({ go: ['버스'], back: ['1호차'] })
  })

  it('정원이 없는 선택지는 아무리 많아도 마감이 아니다', () => {
    expect(fullOptionMap(questions, counts).go).not.toContain('자차')
  })

  it('이미 고른 자기 답은 자리를 비운 것으로 센다', () => {
    expect(fullOptionMap(questions, counts, { go: '버스', back: ['1호차'] })).toEqual({})
  })

  it('정원보다 덜 찼으면 마감이 아니다', () => {
    expect(fullOptionMap(questions, [{ questionId: 'go', option: '버스', count: 1 }])).toEqual({})
  })

  it('집계를 못 받아도(빈 배열) 마감 표시는 없다', () => {
    expect(fullOptionMap(questions, [])).toEqual({})
  })
})

describe('fullSelectionErrors', () => {
  const full = { go: ['버스'], back: ['1호차'] }

  it('마감된 선택지를 고른 질문에 오류를 단다', () => {
    expect(fullSelectionErrors(questions, { go: '버스', back: ['2호차'] }, full)).toEqual({
      go: '마감된 선택지예요. 다른 걸 골라 주세요',
    })
  })

  it('multi 에 마감된 것이 섞여 있어도 잡는다', () => {
    expect(fullSelectionErrors(questions, { back: ['2호차', '1호차'] }, full)).toHaveProperty('back')
  })

  it('고르지 않았으면 오류가 없다', () => {
    expect(fullSelectionErrors(questions, {}, full)).toEqual({})
  })
})
