import { hasOptions, QUESTION_TYPE_LABELS, type QuestionsAction } from './questions'
import type { Question, QuestionType } from './types'

interface QuestionEditorProps {
  questions: readonly Question[]
  dispatch: (action: QuestionsAction) => void
}

const TYPES = Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]

/** 질문 목록 편집(추가·삭제·유형·선택지). 상태는 부모가 reducer 로 들고 있다. */
export function QuestionEditor({ questions, dispatch }: QuestionEditorProps) {
  return (
    <div className="question-editor">
      {questions.map((question, index) => {
        const no = index + 1
        return (
          <fieldset key={question.id} className="card question-card">
            <legend>{no}번 질문</legend>
            <div className="field">
              <label htmlFor={`qe-label-${question.id}`}>{no}번 질문 문구</label>
              <input
                id={`qe-label-${question.id}`}
                value={question.label}
                onChange={(e) => dispatch({ type: 'setLabel', id: question.id, label: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor={`qe-type-${question.id}`}>{no}번 질문 유형</label>
              <select
                id={`qe-type-${question.id}`}
                value={question.type}
                onChange={(e) => dispatch({ type: 'setType', id: question.id, questionType: e.target.value as QuestionType })}
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {QUESTION_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
            {hasOptions(question.type) && (
              <div className="field">
                <span className="field-label">{no}번 질문 선택지</span>
                {(question.options ?? []).map((option, optionIndex) => (
                  <div className="option-row" key={optionIndex}>
                    <input
                      aria-label={`${no}번 질문 선택지 ${optionIndex + 1}`}
                      value={option}
                      onChange={(e) =>
                        dispatch({ type: 'setOption', id: question.id, index: optionIndex, value: e.target.value })
                      }
                    />
                    <input
                      className="capacity-input"
                      inputMode="numeric"
                      placeholder="정원"
                      aria-label={`${no}번 질문 선택지 ${optionIndex + 1} 정원`}
                      value={question.optionCapacity?.[option] ?? ''}
                      onChange={(e) =>
                        dispatch({ type: 'setOptionCapacity', id: question.id, option, value: e.target.value.replace(/\D/g, '') })
                      }
                    />
                    <button
                      type="button"
                      className="btn"
                      aria-label={`선택지 ${optionIndex + 1} 삭제 (${no}번 질문)`}
                      onClick={() => dispatch({ type: 'removeOption', id: question.id, index: optionIndex })}
                    >
                      삭제
                    </button>
                  </div>
                ))}
                <p className="muted">정원은 비워 두면 제한이 없어요. 가득 차면 신청 화면에서 "마감"으로 막혀요.</p>
                <button type="button" className="btn" onClick={() => dispatch({ type: 'addOption', id: question.id })}>
                  선택지 추가
                </button>
              </div>
            )}
            <label className="check-row">
              <input
                type="checkbox"
                checked={question.required === true}
                onChange={(e) => dispatch({ type: 'setRequired', id: question.id, required: e.target.checked })}
              />
              <span>{no}번 질문은 꼭 답해야 해요</span>
            </label>
            <button type="button" className="btn btn-danger" onClick={() => dispatch({ type: 'remove', id: question.id })}>
              {no}번 질문 삭제
            </button>
          </fieldset>
        )
      })}
      <button
        type="button"
        className="btn btn-block"
        onClick={() => dispatch({ type: 'add', questionType: 'choice', id: `q${Date.now().toString(36)}` })}
      >
        질문 추가
      </button>
    </div>
  )
}
