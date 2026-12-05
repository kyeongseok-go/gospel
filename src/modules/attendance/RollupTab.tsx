import { useEffect, useMemo, useState } from 'react'
import { recentSundays, seoulToday } from '../../core/week'
import { fetchRollup } from './api'
import { AdjustForm } from './AdjustForm'
import { CopyButton } from './CopyButton'
import { formatAdjust, formatShare, buildRollupText, pivotRollup, type RollupCell, type RollupRow } from './rollup'
import { formatDateLabel, formatSeoulStamp } from './texts'
import './attendance.css'

const WEEKS = 6

interface Loaded {
  /** 단위·주차가 같으면 보정 저장 뒤 다시 불러오는 동안에도 이전 표를 유지한다 */
  scope: string
  rows: RollupRow[]
}

function CellValue({ value, adjust }: { value: number; adjust: number }) {
  return (
    <td className="num">
      {value}
      {adjust !== 0 && <small className="att-adjust"> {formatAdjust(adjust)}</small>}
    </td>
  )
}

function CellPair({ cell }: { cell: RollupCell }) {
  return (
    <>
      <CellValue value={cell.onsite} adjust={cell.adjustOnsite} />
      <CellValue value={cell.online} adjust={cell.adjustOnline} />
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

interface Props {
  unit: string
  /** 복사 글 머리에 쓰는 이름 */
  unitName: string
  /** 관리 권한자에게만 보정값 입력칸을 보인다 */
  canAdjust: boolean
}

/** 탭 "단위별 보고": 한 주(일요일 기준)의 자식 단위 × 예배 종류 × 현장/온라인. 국이면 선교부별, 선교부면 교구별. */
export function RollupTab({ unit, unitName, canAdjust }: Props) {
  const sundays = useMemo(() => recentSundays(seoulToday(), WEEKS), [])
  const [sunday, setSunday] = useState(sundays[0])
  const [reloads, setReloads] = useState(0)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const scope = `${unit}|${sunday}`

  useEffect(() => {
    let alive = true
    fetchRollup(unit, sunday)
      .then((rows) => {
        if (!alive) return
        setLoaded({ scope, rows })
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [unit, sunday, scope, reloads])

  const rows = loaded && loaded.scope === scope ? loaded.rows : null
  const table = useMemo(() => (rows ? pivotRollup(rows) : null), [rows])
  const units = useMemo(() => (table ? table.rows.map((r) => ({ id: r.childId, name: r.childName })) : []), [table])

  return (
    <>
      <div className="field att-date">
        <label htmlFor="att-rollup-week">주차 (일요일 기준)</label>
        <select id="att-rollup-week" value={sunday} onChange={(e) => setSunday(e.target.value)}>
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
          <table className="data att-rollup">
            <caption>단위별 주간 출석</caption>
            <thead>
              <tr>
                <th scope="col" rowSpan={2}>
                  단위
                </th>
                {table.services.map((s) => (
                  <th key={s.id} scope="colgroup" colSpan={2} className="num">
                    {s.name}
                  </th>
                ))}
                <th scope="colgroup" colSpan={2} className="num">
                  합계
                </th>
                <th scope="col" rowSpan={2} className="num">
                  현장 비중
                </th>
                <th scope="col" rowSpan={2} className="num">
                  순위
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
                <tr key={row.childId}>
                  <th scope="row">{row.childName}</th>
                  {table.services.map((s) => (
                    <CellPair key={s.id} cell={row.cells[s.id]} />
                  ))}
                  <CellPair cell={row.total} />
                  <td className="num">{formatShare(row.share)}</td>
                  <td className="num">{row.rank === null ? '-' : `${row.rank}위`}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">합계</th>
                {table.services.map((s) => (
                  <CellPair key={s.id} cell={table.columnTotals[s.id]} />
                ))}
                <CellPair cell={table.grandTotal} />
                <td className="num">{formatShare(table.grandShare)}</td>
                <td className="num">-</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {table && (
        <CopyButton
          label="단톡방용 텍스트 복사"
          getText={() => buildRollupText({ unitName, sunday, table, asOf: formatSeoulStamp(new Date()) })}
        />
      )}
      {canAdjust && table && <AdjustForm units={units} onSaved={() => setReloads((n) => n + 1)} />}
    </>
  )
}
