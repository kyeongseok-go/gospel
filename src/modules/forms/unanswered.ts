import type { Answers, Question, RegistrationRow } from './types'

export interface UnansweredRow {
  row: RegistrationRow
  missing: Question[]
}

function isMissing(value: Answers[string] | undefined | null): boolean {
  if (value === undefined || value === null) return true
  if (Array.isArray(value)) return value.length === 0
  return typeof value === 'string' && value.trim() === ''
}

/**
 * 지금 질문 중 필수인데 답이 없는 유효 신청자(신청·대기). 질문을 나중에 더했을 때
 * 먼저 신청한 사람에게 다시 답해 달라고 요청할 명단이다.
 */
export function findUnanswered(questions: readonly Question[], rows: readonly RegistrationRow[]): UnansweredRow[] {
  const required = questions.filter((q) => q.required)
  if (required.length === 0) return []
  return rows
    .filter((row) => row.status !== 'cancelled')
    .map((row) => ({ row, missing: required.filter((q) => isMissing(row.answers[q.id])) }))
    .filter((entry) => entry.missing.length > 0)
}
