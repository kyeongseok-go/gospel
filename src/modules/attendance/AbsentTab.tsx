import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchConsecutiveAbsent } from './api'
import { buildAbsentText, DEFAULT_MIN_WEEKS, MAX_MIN_WEEKS, parseMinWeeks } from './absent'
import { CopyButton } from './CopyButton'
import { ServiceTypeSelect } from './ServiceTypeSelect'
import { formatSeoulStamp } from './texts'
import type { AbsentRow, ServiceType } from './types'
import './attendance.css'

/** att_consecutive_absent 가 돌려주는 최대 인원. */
const SERVER_LIMIT = 500

interface Loaded {
  key: string
  rows: AbsentRow[]
}

/** 탭 (c) 연속 결석자: 목록과 단톡방용 글(알림은 보내지 않는다). */
export function AbsentTab({ unit, types }: { unit: string; types: readonly ServiceType[] }) {
  const [typeId, setTypeId] = useState<string | null>(types[0]?.id ?? null)
  const [weeksText, setWeeksText] = useState(String(DEFAULT_MIN_WEEKS))
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const minWeeks = parseMinWeeks(weeksText)
  const key = `${unit}|${typeId}|${minWeeks}`
  const serviceName = types.find((t) => t.id === typeId)?.name ?? ''

  useEffect(() => {
    if (!typeId || minWeeks === null) return
    let alive = true
    fetchConsecutiveAbsent(unit, typeId, minWeeks)
      .then((rows) => {
        if (!alive) return
        setLoaded({ key, rows })
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [unit, typeId, minWeeks, key])

  const rows = minWeeks !== null && loaded && loaded.key === key ? loaded.rows : null

  return (
    <>
      <ServiceTypeSelect id="att-absent-type" types={types} value={typeId} onChange={setTypeId} />
      <div className="field att-weeks">
        <label htmlFor="att-absent-weeks">연속 결석 기준 (주)</label>
        <input
          id="att-absent-weeks"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={weeksText}
          onChange={(e) => setWeeksText(e.target.value)}
        />
      </div>
      {minWeeks === null && (
        <p className="error" role="alert">
          1~{MAX_MIN_WEEKS} 사이의 숫자를 적어 주세요.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {minWeeks !== null && !rows && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {rows && rows.length === 0 && <p className="muted">{minWeeks}주 이상 연속으로 빠진 사람이 없어요.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data att-absent">
            <caption>연속 결석자</caption>
            <thead>
              <tr>
                <th scope="col">구역</th>
                <th scope="col">이름</th>
                <th scope="col" className="num">
                  연속 결석
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.person_id}>
                  <td>{r.cell_name}</td>
                  <th scope="row">
                    <Link to={`/attendance/person/${r.person_id}?name=${encodeURIComponent(r.name)}`}>{r.name}</Link>
                  </th>
                  <td className="num">{r.missed}주</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows && rows.length >= SERVER_LIMIT && (
        <p className="muted" role="status">
          {SERVER_LIMIT}명까지만 보여요. 기준 주수를 늘리거나 교구를 좁혀 보세요.
        </p>
      )}
      <p className="muted att-legend">최근 {MAX_MIN_WEEKS}회차까지 거꾸로 세요. 제출·알림은 이 화면에서 보내지 않아요.</p>
      {rows && minWeeks !== null && (
        <CopyButton
          label="단톡방용 텍스트 복사"
          getText={() => buildAbsentText({ serviceName, minWeeks, rows, asOf: formatSeoulStamp(new Date()) })}
        />
      )}
    </>
  )
}
