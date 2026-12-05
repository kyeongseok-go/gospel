import { useEffect, useMemo, useState } from 'react'
import { seoulToday } from '../../core/week'
import { fetchChildUnits, fetchMatrix, type ChildUnit } from './api'
import { MAX_RANGE_DAYS, pivotMatrix, presetRange, validateRange } from './matrix'
import { ServiceTypeSelect } from './ServiceTypeSelect'
import { supabase } from '../../lib/supabase'
import { currentTerm, termRange, type Term } from './term'
import { formatDateLabel } from './texts'
import type { MatrixRow, ServiceType, Tally } from './types'
import './attendance.css'

type Preset = '4' | '8' | 'custom' | 'term'

interface Loaded {
  key: string
  rows: MatrixRow[]
}

function TallyCell({ tally }: { tally: Tally }) {
  return (
    <td className="num">
      {tally.onsite}
      {tally.online > 0 && <small className="att-online">{` +${tally.online}`}</small>}
    </td>
  )
}

/** 탭 (b) 월간·기간 표: 교구 × 날짜 매트릭스(최대 26주). */
export function MatrixTab({ unit: rootUnit, types }: { unit: string; types: readonly ServiceType[] }) {
  const today = useMemo(() => seoulToday(), [])
  // 표 위에서 고른 하위 단위(교구·구역). 비우면 현재 단위 그대로 조회한다.
  const [pickedUnit, setPickedUnit] = useState('')
  const [children, setChildren] = useState<ChildUnit[]>([])
  const unit = pickedUnit || rootUnit
  const [typeId, setTypeId] = useState<string | null>(types[0]?.id ?? null)
  const [preset, setPreset] = useState<Preset>('4')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState(today)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchChildUnits(rootUnit)
      .then((list) => alive && setChildren(list))
      .catch(() => alive && setChildren([]))
    return () => {
      alive = false
    }
  }, [rootUnit])

  const [term, setTerm] = useState<Term | null>(null)
  useEffect(() => {
    let alive = true
    supabase
      .from('core_term')
      .select('id,name,starts_on,ends_on')
      .eq('org_unit_id', unit)
      .then(({ data }) => alive && setTerm(currentTerm((data ?? []) as Term[], today)))
    return () => {
      alive = false
    }
  }, [unit, today])

  const range =
    preset === 'custom'
      ? { from: customFrom, to: customTo }
      : preset === 'term' && term
        ? termRange(term, today)
        : presetRange(today, preset === 'term' ? 4 : Number(preset))
  const problem = preset === 'custom' ? validateRange(range.from, range.to) : null
  const key = `${unit}|${typeId}|${range.from}|${range.to}`
  const ready = typeId !== null && problem === null && (preset !== 'custom' || customFrom !== '')

  useEffect(() => {
    if (!ready || !typeId) return
    let alive = true
    fetchMatrix(unit, typeId, range.from, range.to)
      .then((rows) => {
        if (!alive) return
        setLoaded({ key, rows })
        setError(null)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [ready, key, unit, typeId, range.from, range.to])

  const rows = ready && loaded && loaded.key === key ? loaded.rows : null
  const table = useMemo(() => (rows ? pivotMatrix(rows) : null), [rows])

  return (
    <>
      {children.length > 0 && (
        <div className="field att-date">
          <label htmlFor="att-matrix-unit">교구/구역 고르기</label>
          <select id="att-matrix-unit" value={pickedUnit} onChange={(e) => setPickedUnit(e.target.value)}>
            <option value="">전체 (현재 단위)</option>
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <ServiceTypeSelect id="att-matrix-type" types={types} value={typeId} onChange={setTypeId} />
      <div className="field att-date">
        <label htmlFor="att-matrix-range">기간</label>
        <select id="att-matrix-range" value={preset} onChange={(e) => setPreset(e.target.value as Preset)}>
          <option value="4">최근 4주</option>
          <option value="8">최근 8주</option>
          {term && <option value="term">이번 임기 누적 ({term.name})</option>}
          <option value="custom">직접 고르기 (최대 26주)</option>
        </select>
      </div>
      {preset === 'custom' && (
        <div className="att-range">
          <div className="field">
            <label htmlFor="att-matrix-from">시작일</label>
            <input id="att-matrix-from" type="date" value={customFrom} max={customTo || undefined} onChange={(e) => setCustomFrom(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="att-matrix-to">끝일</label>
            <input id="att-matrix-to" type="date" value={customTo} min={customFrom || undefined} onChange={(e) => setCustomTo(e.target.value)} />
          </div>
        </div>
      )}
      {problem && customFrom !== '' && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      {preset === 'custom' && customFrom === '' && <p className="muted">시작일을 골라 주세요. 기간은 {MAX_RANGE_DAYS / 7}주까지예요.</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {ready && !table && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {table && table.rows.length === 0 && <p className="muted">이 기간에는 집계된 출석이 없어요.</p>}
      {table && table.rows.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="data att-matrix">
              <caption>교구별 날짜 매트릭스</caption>
              <thead>
                <tr>
                  <th scope="col">교구</th>
                  {table.dates.map((d) => (
                    <th key={d} scope="col" className="num">
                      {formatDateLabel(d)}
                    </th>
                  ))}
                  <th scope="col" className="num">
                    합계
                  </th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.districtId}>
                    <th scope="row">{row.districtName}</th>
                    {table.dates.map((d) => (
                      <TallyCell key={d} tally={row.cells[d]} />
                    ))}
                    <TallyCell tally={row.total} />
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">총 합계</th>
                  {table.dates.map((d) => (
                    <TallyCell key={d} tally={table.columnTotals[d]} />
                  ))}
                  <TallyCell tally={table.grandTotal} />
                </tr>
                {(['max', 'min', 'avg'] as const).map((stat) => (
                  <tr key={stat} className="att-stat">
                    <th scope="row">{STAT_LABEL[stat]}</th>
                    {table.dates.map((d) => (
                      <td key={d} className="num">
                        {table.stats.byDate[d][stat]}
                      </td>
                    ))}
                    <td className="num">{table.stats.total[stat]}</td>
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
          <p className="muted att-legend">큰 숫자는 현장, +숫자는 온라인이에요. 최대·최소·평균은 교구 사이의 현장 숫자예요.</p>
        </>
      )}
    </>
  )
}

const STAT_LABEL = { max: '현장 최대', min: '현장 최소', avg: '현장 평균' } as const
