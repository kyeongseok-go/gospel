import type { Answers, Draft, DraftValue, Question } from './types'

const MAX_TEXT_LENGTH = 500
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

const REQUIRED_MESSAGE = '꼭 답해야 하는 질문이에요'
const NOT_IN_LIST_MESSAGE = '목록에 없는 선택이에요'

function isBlank(value: DraftValue | undefined): boolean {
  if (value === undefined) return true
  if (Array.isArray(value)) return value.length === 0
  return value.trim() === ''
}

function isRealDate(text: string): boolean {
  const m = DATE_PATTERN.exec(text)
  if (!m) return false
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function checkValue(question: Question, value: DraftValue): string | null {
  const options = question.options ?? []
  switch (question.type) {
    case 'choice':
      return typeof value === 'string' && options.includes(value) ? null : NOT_IN_LIST_MESSAGE
    case 'multi':
      return Array.isArray(value) && value.every((v) => options.includes(v)) ? null : NOT_IN_LIST_MESSAGE
    case 'number': {
      const text = typeof value === 'string' ? value.trim() : ''
      return text !== '' && Number.isFinite(Number(text)) ? null : '숫자로 적어 주세요'
    }
    case 'date':
      return typeof value === 'string' && isRealDate(value) ? null : '날짜를 확인해 주세요'
    case 'text':
      return typeof value === 'string' && value.length > MAX_TEXT_LENGTH ? `${MAX_TEXT_LENGTH}자까지만 적을 수 있어요` : null
  }
}

/** 질문 id → 오류 문구. 비어 있으면 통과. */
export function validateAnswers(questions: readonly Question[], draft: Draft): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const question of questions) {
    const value = draft[question.id]
    if (isBlank(value)) {
      if (question.required) errors[question.id] = REQUIRED_MESSAGE
      continue
    }
    const problem = checkValue(question, value as DraftValue)
    if (problem) errors[question.id] = problem
  }
  return errors
}

/** 입력칸 값을 서버에 보낼 모양으로 바꾼다. 질문에 없는 키와 빈 답은 뺀다. */
export function normalizeAnswers(questions: readonly Question[], draft: Draft): Answers {
  const result: Answers = {}
  for (const question of questions) {
    const value = draft[question.id]
    if (isBlank(value)) continue
    if (Array.isArray(value)) result[question.id] = value
    else if (question.type === 'number') result[question.id] = Number((value as string).trim())
    else result[question.id] = (value as string).trim()
  }
  return result
}

/** 저장된 답을 입력칸 값으로 되돌린다(수정 화면). */
export function toDraft(questions: readonly Question[], answers: Answers): Draft {
  const result: Record<string, DraftValue> = {}
  for (const question of questions) {
    const value = answers[question.id]
    if (value === undefined || value === null) continue
    result[question.id] = typeof value === 'number' ? String(value) : value
  }
  return result
}

/** 관리자가 고칠 때의 검사. 필수 답이 비어 있어도 저장은 되고, 형식만 본다. */
export function validateAdminAnswers(questions: readonly Question[], draft: Draft): Record<string, string> {
  return validateAnswers(
    questions.map((q) => ({ ...q, required: false })),
    draft,
  )
}

/** 고친 답으로 덮되, 지금 질문에 없는 옛 답은 지킨다(서버는 answers 를 통째로 바꾼다). */
export function mergeAdminAnswers(questions: readonly Question[], existing: Answers, draft: Draft): Answers {
  const ids = new Set(questions.map((q) => q.id))
  const kept = Object.fromEntries(Object.entries(existing).filter(([id]) => !ids.has(id)))
  return { ...kept, ...normalizeAnswers(questions, draft) }
}
