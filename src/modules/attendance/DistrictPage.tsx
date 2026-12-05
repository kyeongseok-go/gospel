import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../../core/session'
import { fetchUnitStatus } from './api'
import { CopyButton } from './CopyButton'
import { Gate } from './Gate'
import { ServicePicker } from './ServicePicker'
import { buildReminderText, formatSeoulTime } from './texts'
import type { UnitStatusRow } from './types'
import { useServiceChoice } from './useServiceChoice'
import './attendance.css'

interface Loaded {
  session: string
  rows: UnitStatusRow[]
}

function SubmitBadge({ row }: { row: UnitStatusRow }) {
  if (!row.submitted_at) return <span className="badge badge-warn">미제출</span>
  const time = formatSeoulTime(row.submitted_at)
  return row.edited ? (
    <span className="badge badge-warn">{`수정됨 ${time}`}</span>
  ) : (
    <span className="badge badge-ok">{`제출 ${time}`}</span>
  )
}

export function DistrictPage() {
  return <Gate title="교구 제출 현황">{(unit) => <DistrictBody unit={unit} />}</Gate>
}

function DistrictBody({ unit }: { unit: string }) {
  const [params] = useSearchParams()
  const me = useSession((s) => s.me)
  const choice = useServiceChoice({ serviceId: params.get('service'), date: params.get('date') })
  const { sessionId, type, date } = choice
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!sessionId) return
    let alive = true
    fetchUnitStatus(unit, sessionId)
      .then((rows) => {
        if (!alive) return
        setLoaded({ session: sessionId, rows })
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [unit, sessionId])

  const rows = loaded && loaded.session === sessionId ? loaded.rows : null
  const districtName = me?.roles.find((r) => r.unitId === unit)?.unitName ?? rows?.[0]?.parent_name ?? '교구'
  const submitted = rows?.filter((r) => r.submitted_at).length ?? 0
  const onsite = rows?.reduce((sum, r) => sum + r.onsite, 0) ?? 0
  const online = rows?.reduce((sum, r) => sum + r.online, 0) ?? 0
  const multiParent = new Set(rows?.map((r) => r.parent_name)).size > 1
  const linkQuery = (cellId: string) =>
    `/leader?unit=${cellId}${type ? `&service=${type.id}` : ''}${date ? `&date=${date}` : ''}`

  return (
    <main className="page">
      <div className="page-head">
        <h1>{districtName} 제출 현황</h1>
      </div>
      <ServicePicker choice={choice} />
      {(choice.error || error) && (
        <p className="error" role="alert">
          {choice.error ?? error}
        </p>
      )}
      {!rows && !choice.error && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {rows && rows.length === 0 && <p className="muted">이 단위 아래에 구역이 없어요.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data att-status">
            <caption>구역별 제출 현황</caption>
            <thead>
              <tr>
                <th scope="col">구역</th>
                <th scope="col">제출</th>
                <th scope="col" className="num">
                  현장
                </th>
                <th scope="col" className="num">
                  온라인
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.cell_id}>
                  <th scope="row">
                    <Link to={linkQuery(r.cell_id)}>{r.cell_name}</Link>
                    {multiParent && r.parent_name && <small className="muted"> {r.parent_name}</small>}
                    {r.note && <small className="att-note-text">{r.note}</small>}
                  </th>
                  <td>
                    <SubmitBadge row={r} />
                  </td>
                  <td className="num">{r.onsite}</td>
                  <td className="num">{r.online}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">합계</th>
                <td>{`${submitted}/${rows.length} 제출`}</td>
                <td className="num">{onsite}</td>
                <td className="num">{online}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {rows && rows.length > 0 && type && date && (
        <CopyButton
          label="미제출 구역 독촉 문구 복사"
          getText={() => buildReminderText({ districtName, serviceName: type.name, date, rows })}
        />
      )}
    </main>
  )
}
