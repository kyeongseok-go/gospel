import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useSession } from '../../core/session'
import { fetchPersonTrend } from './api'
import { formatDateLabel } from './texts'
import { pivotTrend, trendCellText } from './trend'
import type { TrendRow } from './types'
import './attendance.css'

const WEEKS = 12

interface Loaded {
  person: string
  rows: TrendRow[]
}

/** /attendance/person/:personId — 최근 12주 날짜 × 예배 출석 표. */
export function PersonTrendPage() {
  const { personId = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const me = useSession((s) => s.me)
  const sessionLoaded = useSession((s) => s.loaded)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const name = params.get('name')?.trim() || '개인'

  useEffect(() => {
    if (!me || !personId) return
    let alive = true
    fetchPersonTrend(personId, WEEKS)
      .then((rows) => {
        if (!alive) return
        setLoaded({ person: personId, rows })
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [me, personId])

  const rows = loaded && loaded.person === personId ? loaded.rows : null
  const table = useMemo(() => (rows ? pivotTrend(rows) : null), [rows])

  if (sessionLoaded && !me) {
    return (
      <main className="page">
        <div className="page-head">
          <h1>{name} 출석 추이</h1>
        </div>
        <p className="muted">개인 링크로 들어와 주세요. 받은 링크를 한 번 열면 이 기기에서 계속 쓸 수 있어요.</p>
        <Link className="btn" to="/">
          홈으로
        </Link>
      </main>
    )
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>{name} 출석 추이</h1>
      </div>
      <p className="muted">최근 {WEEKS}주 · 사유가 있으면 사유를, 기록이 없으면 —를 보여 줘요.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!table && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {table && table.dates.length === 0 && <p className="muted">이 기간에 만들어진 예배 회차가 없어요.</p>}
      {table && table.dates.length > 0 && (
        <div className="table-wrap">
          <table className="data att-trend">
            <caption>{`${name} 날짜별 출석`}</caption>
            <thead>
              <tr>
                <th scope="col">날짜</th>
                {table.services.map((s) => (
                  <th key={s} scope="col">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.dates.map((date) => (
                <tr key={date}>
                  <th scope="row">{formatDateLabel(date)}</th>
                  {table.services.map((s) => {
                    const cell = table.cells[date][s]
                    return (
                      <td key={s} data-mode={cell.mode ?? (cell.reason ? 'reason' : 'none')}>
                        {trendCellText(cell)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button type="button" className="btn" onClick={() => void navigate(-1)}>
        돌아가기
      </button>
    </main>
  )
}
