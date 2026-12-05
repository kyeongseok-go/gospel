import { useState } from 'react'
import { mergeAdminAnswers, toDraft, validateAdminAnswers } from './answers'
import { QuestionFields } from './QuestionFields'
import type { Answers, Draft, DraftValue, Question, RegistrationRow } from './types'

interface RowAnswerEditorProps {
  row: RegistrationRow
  questions: readonly Question[]
  busy: boolean
  onSave: (answers: Answers) => void
  onClose: () => void
}

/** 신청 한 건의 답변을 관리자가 고치는 작은 패널. 필수 여부는 따지지 않고 형식만 본다. */
export function RowAnswerEditor({ row, questions, busy, onSave, onClose }: RowAnswerEditorProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(questions, row.answers))
  const [errors, setErrors] = useState<Record<string, string>>({})

  function submit() {
    const found = validateAdminAnswers(questions, draft)
    setErrors(found)
    if (Object.keys(found).length === 0) onSave(mergeAdminAnswers(questions, row.answers, draft))
  }

  if (questions.length === 0) return <p className="muted">이 행사에는 질문이 없어요.</p>
  return (
    <div className="row-editor">
      <QuestionFields
        questions={questions}
        draft={draft}
        errors={errors}
        onChange={(id: string, value: DraftValue) => setDraft((prev) => ({ ...prev, [id]: value }))}
        idPrefix={`ae-${row.id}`}
      />
      <div className="inline-actions">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>
          {row.name} 답변 저장
        </button>
        <button type="button" className="btn" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  )
}
