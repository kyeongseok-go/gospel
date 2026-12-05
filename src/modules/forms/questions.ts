import type { Question, QuestionType } from './types'

export type QuestionsAction =
  | { type: 'add'; questionType: QuestionType; id?: string }
  | { type: 'remove'; id: string }
  | { type: 'setLabel'; id: string; label: string }
  | { type: 'setRequired'; id: string; required: boolean }
  | { type: 'setType'; id: string; questionType: QuestionType }
  | { type: 'addOption'; id: string }
  | { type: 'setOption'; id: string; index: number; value: string }
  | { type: 'removeOption'; id: string; index: number }

export const QUESTION_TYPE_LABELS: Readonly<Record<QuestionType, string>> = {
  choice: '하나 고르기',
  multi: '여러 개 고르기',
  text: '글 입력',
  number: '숫자',
  date: '날짜',
}

const MIN_OPTIONS = 2

export function hasOptions(type: QuestionType): boolean {
  return type === 'choice' || type === 'multi'
}

function defaultOptions(): string[] {
  return ['옵션 1', '옵션 2']
}

function nextId(questions: readonly Question[]): string {
  const used = questions.map((q) => Number(/^q(\d+)$/.exec(q.id)?.[1] ?? 0))
  return `q${Math.max(0, ...used) + 1}`
}

function mapQuestion(questions: readonly Question[], id: string, change: (q: Question) => Question): Question[] {
  return questions.map((q) => (q.id === id ? change(q) : q))
}

function retype(question: Question, questionType: QuestionType): Question {
  const { options: _dropped, ...rest } = question
  if (!hasOptions(questionType)) return { ...rest, type: questionType }
  return { ...rest, type: questionType, options: question.options ?? defaultOptions() }
}

function withOptions(question: Question, change: (options: readonly string[]) => string[]): Question {
  return question.options ? { ...question, options: change(question.options) } : question
}

/** 질문 편집 상태 전이. 입력을 바꾸지 않고 새 배열을 돌려준다. */
export function questionsReducer(state: readonly Question[], action: QuestionsAction): Question[] {
  switch (action.type) {
    case 'add': {
      const taken = action.id !== undefined && state.some((q) => q.id === action.id)
      const id = action.id !== undefined && !taken ? action.id : nextId(state)
      const created: Question = { id, type: action.questionType, label: '' }
      return [...state, hasOptions(action.questionType) ? { ...created, options: defaultOptions() } : created]
    }
    case 'remove':
      return state.filter((q) => q.id !== action.id)
    case 'setLabel':
      return mapQuestion(state, action.id, (q) => ({ ...q, label: action.label }))
    case 'setRequired':
      return mapQuestion(state, action.id, (q) => ({ ...q, required: action.required }))
    case 'setType':
      return mapQuestion(state, action.id, (q) => retype(q, action.questionType))
    case 'addOption':
      return mapQuestion(state, action.id, (q) => withOptions(q, (o) => [...o, `옵션 ${o.length + 1}`]))
    case 'setOption':
      return mapQuestion(state, action.id, (q) =>
        withOptions(q, (o) => o.map((value, i) => (i === action.index ? action.value : value))),
      )
    case 'removeOption':
      return mapQuestion(state, action.id, (q) => withOptions(q, (o) => o.filter((_, i) => i !== action.index)))
  }
}

/** 저장 전 점검. 사람이 읽을 문장 목록을 돌려준다(비어 있으면 통과). */
export function validateQuestions(questions: readonly Question[]): string[] {
  const problems: string[] = []
  questions.forEach((question, index) => {
    const no = `${index + 1}번 질문`
    if (question.label.trim() === '') problems.push(`${no}의 문구를 적어 주세요`)
    if (!hasOptions(question.type)) return
    const options = (question.options ?? []).map((o) => o.trim())
    if (options.length < MIN_OPTIONS) problems.push(`${no}은 선택지가 ${MIN_OPTIONS}개 이상 필요해요`)
    if (options.some((o) => o === '')) problems.push(`${no}에 빈 선택지가 있어요`)
    if (new Set(options).size !== options.length) problems.push(`${no}의 선택지가 겹쳐요`)
  })
  return problems
}
