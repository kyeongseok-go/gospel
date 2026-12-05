import type { FullOptionMap } from './optionCapacity'
import type { Draft, DraftValue, Question } from './types'

interface QuestionFieldsProps {
  questions: readonly Question[]
  draft: Draft
  errors: Readonly<Record<string, string>>
  onChange: (id: string, value: DraftValue) => void
  /** 같은 화면에 두 번 그려도 input 이름이 겹치지 않게 하는 접두사. */
  idPrefix: string
  /** 정원이 찬 선택지(질문 id → 선택지들). 고를 수 없게 막고 "마감"을 붙인다. */
  closedOptions?: FullOptionMap
}

function legendText(question: Question): string {
  return question.required ? `${question.label} (필수)` : question.label
}

/** 행사 질문을 유형별 입력칸으로 그린다. 선택형은 폰에서 누르기 쉬운 큰 카드. */
export function QuestionFields({ questions, draft, errors, onChange, idPrefix, closedOptions }: QuestionFieldsProps) {
  return (
    <>
      {questions.map((question) => {
        const fieldId = `${idPrefix}-${question.id}`
        const error = errors[question.id]
        const errorId = `${fieldId}-error`
        const value = draft[question.id]
        const errorLine = error ? (
          <p id={errorId} className="error">
            {error}
          </p>
        ) : null

        if (question.type === 'choice' || question.type === 'multi') {
          const isMulti = question.type === 'multi'
          const selected = Array.isArray(value) ? value : value ? [value] : []
          return (
            <fieldset key={question.id} className="field choice-group" aria-describedby={error ? errorId : undefined}>
              <legend>{legendText(question)}</legend>
              {(question.options ?? []).map((option) => {
                const closed = (closedOptions?.[question.id] ?? []).includes(option) && !selected.includes(option)
                return (
                <label key={option} className={closed ? 'choice-card choice-closed' : 'choice-card'}>
                  <input
                    type={isMulti ? 'checkbox' : 'radio'}
                    name={fieldId}
                    value={option}
                    disabled={closed}
                    checked={selected.includes(option)}
                    onChange={(e) => {
                      if (!isMulti) onChange(question.id, option)
                      else {
                        const next = e.target.checked ? [...selected, option] : selected.filter((o) => o !== option)
                        onChange(question.id, next)
                      }
                    }}
                  />
                  <span>{option}</span>
                  {closed && <span className="badge badge-warn full-badge">마감</span>}
                </label>
                )
              })}
              {errorLine}
            </fieldset>
          )
        }

        const inputType = question.type === 'number' ? 'number' : question.type === 'date' ? 'date' : 'text'
        return (
          <div key={question.id} className="field">
            <label htmlFor={fieldId}>{legendText(question)}</label>
            <input
              id={fieldId}
              type={inputType}
              inputMode={question.type === 'number' ? 'decimal' : undefined}
              step={question.type === 'number' ? 'any' : undefined}
              value={typeof value === 'string' ? value : ''}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(e) => onChange(question.id, e.target.value)}
            />
            {errorLine}
          </div>
        )
      })}
    </>
  )
}
