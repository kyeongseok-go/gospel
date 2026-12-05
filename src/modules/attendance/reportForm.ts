// 가스펠 주간 보고 양식(현행 시트): 주일·금요·특별 표와 단톡방용 글. 모두 순수 함수이고 입력을 바꾸지 않는다.
import { formatDateLabel } from './texts'
import type { WeekReportRow } from './types'

export const SUNDAY_MAIN = '주일 대예배'
export const SUNDAY_FIFTH = '주일 5부'
export const FRIDAY = '금요성령대망회'
export const SPECIAL = '특별예배'

export const SUNDAY_HEADS = ['대예배', '5부 현장', '5부 온라인', '교구 합계'] as const
export const SIMPLE_HEADS = ['현장', '온라인', '합계'] as const

export interface FormRow {
  districtId: string
  districtName: string
  values: number[]
}

export interface FormTable {
  heads: readonly string[]
  rows: FormRow[]
  /** 맨 아래 유형별 합계 */
  totals: number[]
}

export interface ReportForms {
  sunday: FormTable
  friday: FormTable
  /** 특별예배 기록이 없으면 null */
  special: FormTable | null
}

interface Pair {
  onsite: number
  online: number
}

const ZERO: Pair = { onsite: 0, online: 0 }
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)

function districtsOf(report: readonly WeekReportRow[]): Array<{ id: string; name: string }> {
  const seen = new Map<string, string>()
  for (const r of report) if (!seen.has(r.district_id)) seen.set(r.district_id, r.district_name)
  return [...seen].map(([id, name]) => ({ id, name }))
}

/** 교구·예배 이름별 현장/온라인 합 */
function indexByName(report: readonly WeekReportRow[]): Map<string, Pair> {
  const map = new Map<string, Pair>()
  for (const r of report) {
    const key = `${r.district_id}|${r.service_name}`
    const prev = map.get(key) ?? ZERO
    map.set(key, { onsite: prev.onsite + r.onsite, online: prev.online + r.online })
  }
  return map
}

function makeTable(
  heads: readonly string[],
  districts: ReadonlyArray<{ id: string; name: string }>,
  toValues: (districtId: string) => number[],
): FormTable {
  const rows = districts.map((d) => ({ districtId: d.id, districtName: d.name, values: toValues(d.id) }))
  const totals = heads.map((_, i) => sum(rows.map((row) => row.values[i])))
  return { heads, rows, totals }
}

export function buildReportForms(report: readonly WeekReportRow[]): ReportForms {
  const districts = districtsOf(report)
  const byName = indexByName(report)
  const get = (districtId: string, service: string): Pair => byName.get(`${districtId}|${service}`) ?? ZERO

  const sunday = makeTable(SUNDAY_HEADS, districts, (id) => {
    const main = get(id, SUNDAY_MAIN)
    const fifth = get(id, SUNDAY_FIFTH)
    const mainTotal = main.onsite + main.online
    return [mainTotal, fifth.onsite, fifth.online, mainTotal + fifth.onsite + fifth.online]
  })

  const simple = (service: string) => (id: string) => {
    const p = get(id, service)
    return [p.onsite, p.online, p.onsite + p.online]
  }
  const friday = makeTable(SIMPLE_HEADS, districts, simple(FRIDAY))
  const hasSpecial = report.some((r) => r.service_name === SPECIAL)
  const special = hasSpecial ? makeTable(SIMPLE_HEADS, districts, simple(SPECIAL)) : null
  return { sunday, friday, special }
}

export interface ReportTextInput {
  sunday: string
  rows: readonly WeekReportRow[]
  /** 기준 시각 표기. formatSeoulStamp 결과 */
  asOf: string
  note: string
}

function tableText(title: string, table: FormTable): string {
  const lines = [`■ ${title} (${table.heads.join(' / ')})`]
  for (const row of table.rows) lines.push(`${row.districtName} ${row.values.join(' / ')}`)
  lines.push(`합계 ${table.totals.join(' / ')}`)
  return lines.join('\n')
}

export function buildReportText({ sunday, rows, asOf, note }: ReportTextInput): string {
  const head = `[가스펠 주간 보고] ${formatDateLabel(sunday)} 주 (${asOf} 기준)`
  const forms = buildReportForms(rows)
  if (forms.sunday.rows.length === 0) return `${head}\n집계된 출석이 없어요.`
  const blocks = [head, tableText('주일', forms.sunday), tableText('금요성령대망회', forms.friday)]
  if (forms.special) blocks.push(tableText('특별예배', forms.special))
  const trimmed = note.trim()
  if (trimmed) blocks.push(`비고: ${trimmed}`)
  return blocks.join('\n\n')
}
