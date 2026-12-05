// 주간 보고 표: 교구(행) × 예배 종류(열) 피벗과 합계. 입력을 바꾸지 않는다.
import type { Tally, WeekReportRow } from './types'

export interface PivotService {
  id: string
  name: string
}

export interface PivotRow {
  districtId: string
  districtName: string
  cells: Readonly<Record<string, Tally>>
  total: Tally
}

export interface PivotTable {
  services: PivotService[]
  rows: PivotRow[]
  columnTotals: Readonly<Record<string, Tally>>
  grandTotal: Tally
}

export const ZERO: Tally = { onsite: 0, online: 0 }

export const addTally = (a: Tally, b: Tally): Tally => ({ onsite: a.onsite + b.onsite, online: a.online + b.online })

export function pivotWeekReport(report: readonly WeekReportRow[]): PivotTable {
  const services: PivotService[] = []
  const districts: Array<{ id: string; name: string }> = []
  const cellMap = new Map<string, Tally>()

  for (const r of report) {
    if (!services.some((s) => s.id === r.service_type_id)) services.push({ id: r.service_type_id, name: r.service_name })
    if (!districts.some((d) => d.id === r.district_id)) districts.push({ id: r.district_id, name: r.district_name })
    const key = `${r.district_id}|${r.service_type_id}`
    cellMap.set(key, addTally(cellMap.get(key) ?? ZERO, { onsite: r.onsite, online: r.online }))
  }

  const rows: PivotRow[] = districts.map((d) => {
    const cells = Object.fromEntries(services.map((s) => [s.id, cellMap.get(`${d.id}|${s.id}`) ?? ZERO]))
    const total = services.reduce((sum, s) => addTally(sum, cells[s.id]), ZERO)
    return { districtId: d.id, districtName: d.name, cells, total }
  })

  const columnTotals = Object.fromEntries(
    services.map((s) => [s.id, rows.reduce((sum, row) => addTally(sum, row.cells[s.id]), ZERO)]),
  )
  const grandTotal = rows.reduce((sum, row) => addTally(sum, row.total), ZERO)
  return { services, rows, columnTotals, grandTotal }
}
