import { Fragment } from 'react'
import { CopyButton } from './CopyButton'
import { canLinkPerson } from './eventRules'
import { PersonLinker } from './PersonLinker'
import { RowAnswerEditor } from './RowAnswerEditor'
import { formatAnswers, matchLabel, statusLabel } from './summary'
import type { Answers, Question, RegistrationRow, RegistrationStatus } from './types'

const STATUSES: readonly RegistrationStatus[] = ['registered', 'waitlist', 'cancelled']

/** 관리 권한이 있을 때만 받는 편집 도구 묶음. */
export interface RowManage {
  selected: readonly string[]
  busyId: string | null
  openEditId: string | null
  openLinkId: string | null
  /** 행 id → 방금 재발급한 수정 링크(이 화면에만 있다) */
  links: Readonly<Record<string, string>>
  onToggle: (id: string) => void
  onToggleAll: () => void
  onStatus: (row: RegistrationRow, status: RegistrationStatus) => void
  onPaid: (row: RegistrationRow, paid: boolean) => void
  onSaveAnswers: (row: RegistrationRow, answers: Answers) => void
  onOpenEdit: (id: string | null) => void
  onOpenLink: (id: string | null) => void
  onLinkPerson: (row: RegistrationRow, personId: string) => void
  onReissue: (row: RegistrationRow) => void
  onDismissLink: (id: string) => void
}

interface RegistrationsTableProps {
  rows: readonly RegistrationRow[]
  questions: readonly Question[]
  manage?: RowManage
}

export function RegistrationsTable({ rows, questions, manage }: RegistrationsTableProps) {
  if (rows.length === 0) return <p className="muted">조건에 맞는 신청자가 없어요.</p>
  const allSelected = manage !== undefined && rows.every((row) => manage.selected.includes(row.id))
  const columns = manage ? 8 : 5
  return (
    <div className="table-wrap">
      <table className={manage ? 'data data-manage' : 'data'}>
        <caption>신청자 명단</caption>
        <thead>
          <tr>
            {manage && (
              <th scope="col">
                <input type="checkbox" aria-label="보이는 신청자 모두 선택" checked={allSelected} onChange={manage.onToggleAll} />
              </th>
            )}
            <th scope="col">교구</th>
            <th scope="col">이름</th>
            <th scope="col">응답</th>
            <th scope="col">상태</th>
            <th scope="col">명단 대조</th>
            {manage && <th scope="col">회비</th>}
            {manage && <th scope="col">관리</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const match = matchLabel(row.match)
            const busy = manage?.busyId === row.id
            const link = manage?.links[row.id]
            return (
              <Fragment key={row.id}>
                <tr className={row.status === 'cancelled' ? 'row-cancelled' : undefined}>
                  {manage && (
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`${row.name} 선택`}
                        checked={manage.selected.includes(row.id)}
                        onChange={() => manage.onToggle(row.id)}
                      />
                    </td>
                  )}
                  <td>{row.district_name}</td>
                  <th scope="row">{row.name}</th>
                  <td>
                    {formatAnswers(questions, row.answers).map((line) => (
                      <div key={line.label}>
                        <span className="muted">{line.label}</span> {line.text}
                      </div>
                    ))}
                  </td>
                  <td>
                    {manage ? (
                      <select
                        aria-label={`${row.name} 상태`}
                        value={row.status}
                        disabled={busy}
                        onChange={(e) => manage.onStatus(row, e.target.value as RegistrationStatus)}
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {statusLabel(status)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className={row.status === 'registered' ? 'badge badge-ok' : 'badge'}>{statusLabel(row.status)}</span>
                    )}
                  </td>
                  <td>
                    <span className={match.tone === 'ok' ? 'badge badge-ok' : 'badge badge-warn'}>{match.text}</span>
                  </td>
                  {manage && (
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`${row.name} 회비 냄`}
                        checked={row.paid}
                        disabled={busy}
                        onChange={(e) => manage.onPaid(row, e.target.checked)}
                      />
                    </td>
                  )}
                  {manage && (
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn"
                          aria-expanded={manage.openEditId === row.id}
                          onClick={() => manage.onOpenEdit(manage.openEditId === row.id ? null : row.id)}
                        >
                          답변 고치기
                        </button>
                        {canLinkPerson(row.match) && (
                          <button
                            type="button"
                            className="btn"
                            aria-expanded={manage.openLinkId === row.id}
                            onClick={() => manage.onOpenLink(manage.openLinkId === row.id ? null : row.id)}
                          >
                            사람 연결
                          </button>
                        )}
                        <button type="button" className="btn" disabled={busy} onClick={() => manage.onReissue(row)}>
                          수정 링크 재발급
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
                {manage && manage.openEditId === row.id && (
                  <tr>
                    <td colSpan={columns}>
                      <RowAnswerEditor
                        row={row}
                        questions={questions}
                        busy={busy}
                        onSave={(answers) => manage.onSaveAnswers(row, answers)}
                        onClose={() => manage.onOpenEdit(null)}
                      />
                    </td>
                  </tr>
                )}
                {manage && manage.openLinkId === row.id && (
                  <tr>
                    <td colSpan={columns}>
                      <PersonLinker
                        row={row}
                        busy={busy}
                        onPick={(personId) => manage.onLinkPerson(row, personId)}
                        onClose={() => manage.onOpenLink(null)}
                      />
                    </td>
                  </tr>
                )}
                {manage && link && (
                  <tr>
                    <td colSpan={columns}>
                      <div className="card reissued" role="status">
                        <p>
                          <strong>{row.name}</strong> 님의 새 수정 링크예요. 지금 복사해 전해 주세요. 이 화면을 닫으면 다시 볼 수 없고, 예전 링크는 더 이상 열리지 않아요.
                        </p>
                        <code className="edit-url">{link}</code>
                        <div className="inline-actions">
                          <CopyButton text={link} label="링크 복사" />
                          <button type="button" className="btn" onClick={() => manage.onDismissLink(row.id)}>
                            숨기기
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
