// 월간·기간 표: 교구(행) × 날짜(열) 피벗, 합계, 현장 최대·최소·평균. 입력을 바꾸지 않는다.
import { addDays } from '../../core/week'
import { addTally, ZERO } from './pivot'
import { isIsoDate } from './services'
import type { MatrixRow, Tally } from './types'

/** att_matrix 가 받는 최대 기간(26주). 서버와 같은 값. */
export const MAX_RANGE_DAYS = 182
const DAY_MS = 86_400_000

export interface MatrixDistrictRow {
  districtId: string
  districtName: string
  cells: Readonly<Record<string, Tally>>
  total: Tally
}

export interface OnsiteStats {
  max: number
  min: number
  avg: number
}

export interface MatrixTable {
  dates: string[]
  rows: MatrixDistrictRow[]
  columnTotals: Readonly<Record<string, Tally>>
  grandTotal: Tally
  /** 교구들 사이의 현장 최대·최소·평균. 날짜 열마다, 그리고 합계 열. */
  stats: { byDate: Readonly<Record<string, OnsiteStats>>; total: OnsiteStats }
}

const roundOne = (n: number): number => Math.round(n * 10) / 10

function onsiteStats(values: readonly number[]): OnsiteStats {
  if (values.length === 0) return { max: 0, min: 0, avg: 0 }
  const sum = values.reduce((a, b) => a + b, 0)
  return { max: Math.max(...values), min: Math.min(...values), avg: roundOne(sum / values.length) }
}

export function pivotMatrix(report: readonly MatrixRow[]): MatrixTable {
  const dates = [...new Set(report.map((r) => r.date))].sort()
  const districts: Array<{ id: string; name: string }> = []
  const cellMap = new Map<string, Tally>()

  for (const r of report) {
    if (!districts.some((d) => d.id === r.district_id)) districts.push({ id: r.district_id, name: r.district_name })
    const key = `${r.district_id}|${r.date}`
    cellMap.set(key, addTally(cellMap.get(key) ?? ZERO, { onsite: r.onsite, online: r.online }))
  }

  const rows: MatrixDistrictRow[] = districts.map((d) => {
    const cells = Object.fromEntries(dates.map((date) => [date, cellMap.get(`${d.id}|${date}`) ?? ZERO]))
    const total = dates.reduce((sum, date) => addTally(sum, cells[date]), ZERO)
    return { districtId: d.id, districtName: d.name, cells, total }
  })

  const columnTotals = Object.fromEntries(
    dates.map((date) => [date, rows.reduce((sum, row) => addTally(sum, row.cells[date]), ZERO)]),
  )
  const grandTotal = rows.reduce((sum, row) => addTally(sum, row.total), ZERO)
  const byDate = Object.fromEntries(dates.map((date) => [date, onsiteStats(rows.map((r) => r.cells[date].onsite))]))
  const total = onsiteStats(rows.map((r) => r.total.onsite))
  return { dates, rows, columnTotals, grandTotal, stats: { byDate, total } }
}

/** 오늘로 끝나는 최근 n주. */
export function presetRange(today: string, weeks: number): { from: string; to: string } {
  return { from: addDays(today, -7 * weeks), to: today }
}

const dayNumber = (date: string): number => {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}

/** 문제가 있으면 사용자에게 보일 문장, 괜찮으면 null. */
export function validateRange(from: string, to: string): string | null {
  if (!isIsoDate(from) || !isIsoDate(to)) return '시작일과 끝일 날짜를 모두 골라 주세요.'
  const days = dayNumber(to) - dayNumber(from)
  if (days < 0) return '시작일이 끝일보다 늦을 수 없어요.'
  if (days > MAX_RANGE_DAYS) return '기간은 26주까지 볼 수 있어요.'
  return null
}
