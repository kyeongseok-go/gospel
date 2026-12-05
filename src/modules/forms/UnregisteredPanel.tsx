import { useCallback, useState } from 'react'
import { errorMessage, fetchUnregistered } from './api'
import { usePolling } from './hooks'
import type { DistrictCount, UnregisteredRow } from './types'

interface UnregisteredPanelProps {
  eventId: string
  districts: readonly DistrictCount[]
  pollMs: number
}

/** 교구를 고르면 그 교구에서 아직 신청하지 않은 사람 목록을 보여 준다. */
export function UnregisteredPanel({ eventId, districts, pollMs }: UnregisteredPanelProps) {
  const [districtId, setDistrictId] = useState('')
  const [rows, setRows] = useState<UnregisteredRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!districtId) return
    try {
      setRows(await fetchUnregistered(eventId, districtId))
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [eventId, districtId])
  usePolling(refresh, pollMs)

  return (
    <section aria-labelledby="unreg-heading">
      <h2 id="unreg-heading" className="section-title">
        미신청자
      </h2>
      <div className="field">
        <label htmlFor="unreg-district">교구 선택</label>
        <select
          id="unreg-district"
          value={districtId}
          onChange={(e) => {
            setDistrictId(e.target.value)
            setRows(null)
          }}
        >
          <option value="">교구를 골라 주세요</option>
          {districts.map((d) => (
            <option key={d.districtId} value={d.districtId}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {districtId && rows && rows.length === 0 && <p className="muted">모두 신청했어요.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data">
            <caption>{rows.length}명 미신청 (최대 500명까지 보여요)</caption>
            <thead>
              <tr>
                <th scope="col">구역</th>
                <th scope="col">이름</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.person_id}>
                  <td>{row.cell_name}</td>
                  <th scope="row">{row.name}</th>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
