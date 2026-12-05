// 개인별 추이 표: 날짜(행, 최신순) × 예배(열) 피벗. 입력을 바꾸지 않는다.
import { MODE_LABEL } from './texts'
import type { Mode, TrendRow } from './types'

export interface TrendCell {
  mode: Mode | null
  reason: string | null
}

export interface TrendTable {
  dates: string[]
  services: string[]
  cells: Readonly<Record<string, Readonly<Record<string, TrendCell>>>>
}

const EMPTY: TrendCell = { mode: null, reason: null }

export function pivotTrend(rows: readonly TrendRow[]): TrendTable {
  const dates = [...new Set(rows.map((r) => r.date))].sort().reverse()
  const services = [...new Set(rows.map((r) => r.service_name))]
  const byKey = new Map<string, TrendCell>()
  for (const r of rows) byKey.set(`${r.date}|${r.service_name}`, { mode: r.mode, reason: r.reason })
  const cells = Object.fromEntries(
    dates.map((date) => [date, Object.fromEntries(services.map((s) => [s, byKey.get(`${date}|${s}`) ?? EMPTY]))]),
  )
  return { dates, services, cells }
}

/** 표 칸에 쓸 글: 현장·온라인, 기록이 없으면 사유, 그것도 없으면 '—'. */
export function trendCellText(cell: TrendCell): string {
  if (cell.mode) return MODE_LABEL[cell.mode]
  return cell.reason ?? '—'
}
