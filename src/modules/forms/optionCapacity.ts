import { hasOptions } from './questions'
import type { Answers, OptionCount, Question } from './types'

export type FullOptionMap = Readonly<Record<string, readonly string[]>>

function chosen(value: Answers[string] | undefined): string[] {
  if (Array.isArray(value)) return value
  return typeof value === 'string' ? [value] : []
}

/**
 * 정원이 찬 선택지(질문 id → 선택지들). 정원이 없는 선택지는 마감이 아니다.
 * own 은 이미 신청한 본인의 답 — 본인이 잡고 있는 자리는 비워 둔 것으로 센다(수정 화면용).
 */
export function fullOptionMap(questions: readonly Question[], byOption: readonly OptionCount[], own: Answers = {}): FullOptionMap {
  const result: Record<string, string[]> = {}
  for (const question of questions) {
    const capacity = question.optionCapacity
    if (!capacity || !hasOptions(question.type)) continue
    const mine = chosen(own[question.id])
    const full = (question.options ?? []).filter((option) => {
      const limit = capacity[option]
      if (limit === undefined) return false
      const count = byOption.find((c) => c.questionId === question.id && c.option === option)?.count ?? 0
      return count - (mine.includes(option) ? 1 : 0) >= limit
    })
    if (full.length > 0) result[question.id] = full
  }
  return result
}

const FULL_MESSAGE = '마감된 선택지예요. 다른 걸 골라 주세요'

/** 입력 중인 답이 마감된 선택지를 담고 있으면 질문 id → 오류 문구. */
export function fullSelectionErrors(
  questions: readonly Question[],
  draft: Readonly<Record<string, string | string[]>>,
  full: FullOptionMap,
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const question of questions) {
    const closed = full[question.id] ?? []
    if (chosen(draft[question.id]).some((option) => closed.includes(option))) errors[question.id] = FULL_MESSAGE
  }
  return errors
}
