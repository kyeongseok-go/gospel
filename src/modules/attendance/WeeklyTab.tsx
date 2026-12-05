import { useEffect, useMemo, useState } from 'react'
import { recentSundays, seoulToday } from '../../core/week'
import { fetchWeekReport } from './api'
import { CopyButton } from './CopyButton'
import { pivotWeekReport } from './pivot'
import { ReportFormSection } from './ReportFormSection'
import { buildWeekText, formatDateLabel, formatSeoulStamp } from './texts'
import type { Tally, WeekReportRow } from './types'
import './attendance.css'

const WEEKS = 6

interface Loaded {
  key: string
  rows: WeekReportRow[]
}

function TallyCells({ tally }: { tally: Tally }) {
  return (
    <>
      <td className="num">{tally.onsite}</td>
      <td className="num">{tally.online}</td>
    </>
  )
}

function ModeHeads() {
  return (
    <>
      <th scope="col" className="num">
        현장
      </th>
      <th scope="col" className="num">
        온라인
      </th>
    </>
  )
}

/** 탭 (a) 주간 표: 한 주(일요일 기준)의 교구 × 예배 종류. */
export function WeeklyTab({ unit }: { unit: string }) {
  const sundays = useMemo(() => recentSundays(seoulToday(), WEEKS), [])
  const [sunday, setSunday] = useState(sundays[0])
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const key = `${unit}|${sunday}`

  useEffect(() => {
    let alive = true
    fetchWeekReport(unit, sunday)
      .then((rows) => {
        if (!alive) return
        setLoaded({ key, rows })
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [unit, sunday, key])

  const rows = loaded && loaded.key === key ? loaded.rows : null
  const table = useMemo(() => (rows ? pivotWeekReport(rows) : null), [rows])

  return (
    <>
      <div className="field att-date">
        <label htmlFor="att-week">주차 (일요일 기준)</label>
        <select id="att-week" value={sunday} onChange={(e) => setSunday(e.target.value)}>
          {sundays.map((d) => (
            <option key={d} value={d}>
              {formatDateLabel(d)} 주
            </option>
          ))}
        </select>
      </div>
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
      {table && table.rows.length === 0 && <p className="muted">이 주에는 집계된 출석이 없어요.</p>}
      {table && table.rows.length > 0 && (
        <div className="table-wrap">
          <table className="data att-week">
            <caption>교구별 주간 출석</caption>
            <thead>
              <tr>
                <th scope="col" rowSpan={2}>
                  교구
                </th>
                {table.services.map((s) => (
                  <th key={s.id} scope="colgroup" colSpan={2} className="num">
                    {s.name}
                  </th>
                ))}
                <th scope="colgroup" colSpan={2} className="num">
                  합계
                </th>
              </tr>
              <tr>
                {[...table.services, { id: 'total' }].map((s) => (
                  <ModeHeads key={s.id} />
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.districtId}>
                  <th scope="row">{row.districtName}</th>
                  {table.services.map((s) => (
                    <TallyCells key={s.id} tally={row.cells[s.id]} />
                  ))}
                  <TallyCells tally={row.total} />
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">합계</th>
                {table.services.map((s) => (
                  <TallyCells key={s.id} tally={table.columnTotals[s.id]} />
                ))}
                <TallyCells tally={table.grandTotal} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {table && (
        <CopyButton
          label="단톡방용 텍스트 복사"
          getText={() => buildWeekText({ sunday, table, asOf: formatSeoulStamp(new Date()) })}
        />
      )}
      {rows && <ReportFormSection sunday={sunday} rows={rows} />}
    </>
  )
}
