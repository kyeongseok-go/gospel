import { findUnanswered } from './unanswered'
import type { Question, RegistrationRow } from './types'

interface UnansweredPanelProps {
  questions: readonly Question[]
  rows: readonly RegistrationRow[]
}

/** 질문을 나중에 더했을 때: 필수인데 답이 없는 신청자 목록(수정 링크 재발급으로 다시 받는다). */
export function UnansweredPanel({ questions, rows }: UnansweredPanelProps) {
  if (!questions.some((q) => q.required)) return null
  const entries = findUnanswered(questions, rows)
  return (
    <section aria-labelledby="unanswered-heading">
      <h2 id="unanswered-heading" className="section-title">
        새 질문에 답하지 않은 사람
      </h2>
      {entries.length === 0 ? (
        <p className="muted">필수 질문에 답하지 않은 신청자는 없어요.</p>
      ) : (
        <>
          <p className="muted">{entries.length}명이 아직 답하지 않았어요. 위 표에서 수정 링크를 다시 만들어 전하거나 답변을 직접 고쳐 주세요.</p>
          <ul className="unanswered-list">
            {entries.map(({ row, missing }) => (
              <li key={row.id}>
                <strong>{row.name}</strong> <span className="muted">{row.district_name}</span> — {missing.map((q) => q.label).join(', ')}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
