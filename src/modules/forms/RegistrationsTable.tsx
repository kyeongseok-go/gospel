import { formatAnswers, matchLabel, statusLabel } from './summary'
import type { Question, RegistrationRow } from './types'

interface RegistrationsTableProps {
  rows: readonly RegistrationRow[]
  questions: readonly Question[]
}

export function RegistrationsTable({ rows, questions }: RegistrationsTableProps) {
  if (rows.length === 0) return <p className="muted">아직 신청한 사람이 없어요.</p>
  return (
    <div className="table-wrap">
      <table className="data">
        <caption>신청자 명단</caption>
        <thead>
          <tr>
            <th scope="col">교구</th>
            <th scope="col">이름</th>
            <th scope="col">응답</th>
            <th scope="col">상태</th>
            <th scope="col">명단 대조</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const match = matchLabel(row.match)
            return (
              <tr key={row.id} className={row.status === 'cancelled' ? 'row-cancelled' : undefined}>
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
                  <span className={row.status === 'registered' ? 'badge badge-ok' : 'badge'}>{statusLabel(row.status)}</span>
                </td>
                <td>
                  <span className={match.tone === 'ok' ? 'badge badge-ok' : 'badge badge-warn'}>{match.text}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
