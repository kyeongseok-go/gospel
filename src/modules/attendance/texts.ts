// 날짜·시각 표기와 복사용 문구. 모두 순수 함수.
import type { PivotTable } from './pivot'
import type { Mode, UnitStatusRow } from './types'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const
const SEOUL_OFFSET_MS = 9 * 3_600_000
export const MAX_COUNT = 99_999
export const MODE_LABEL: Record<Mode, string> = { onsite: '현장', online: '온라인' }

/** '2026-12-06' -> '12/6(일)' */
export function formatDateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${m}/${d}(${weekday})`
}

const pad = (n: number): string => String(n).padStart(2, '0')

function seoulParts(ms: number) {
  const d = new Date(ms + SEOUL_OFFSET_MS)
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes() }
}

/** ISO 시각 -> 서울 'HH:MM' */
export function formatSeoulTime(iso: string): string {
  const { hour, minute } = seoulParts(new Date(iso).getTime())
  return `${pad(hour)}:${pad(minute)}`
}

/** 기준 시각 표기: '12/6 14:07' (서울) */
export function formatSeoulStamp(now: Date): string {
  const { month, day, hour, minute } = seoulParts(now.getTime())
  return `${month}/${day} ${pad(hour)}:${pad(minute)}`
}

export interface ReminderInput {
  districtName: string
  serviceName: string
  date: string
  rows: readonly UnitStatusRow[]
}

export function buildReminderText({ districtName, serviceName, date, rows }: ReminderInput): string {
  const head = `[${districtName}] ${formatDateLabel(date)} ${serviceName}`
  const missing = rows.filter((r) => !r.submitted_at).map((r) => r.cell_name)
  if (missing.length === 0) return `${head} 출석: 모든 구역이 제출했어요. 감사합니다!`
  return `${head} 출석을 아직 제출하지 않은 구역: ${missing.join(', ')}. 확인하시고 제출 부탁드려요.`
}

export interface WeekTextInput {
  sunday: string
  table: PivotTable
  /** 기준 시각 표기. formatSeoulStamp 결과 */
  asOf: string
}

const pair = (t: { onsite: number; online: number }): string => `현장 ${t.onsite} · 온라인 ${t.online}`

export function buildWeekText({ sunday, table, asOf }: WeekTextInput): string {
  const head = `[주간 출석] ${formatDateLabel(sunday)} 주 (${asOf} 기준)`
  if (table.rows.length === 0) return `${head}\n집계된 출석이 없어요.`
  const services = table.services
  const districtBlocks = table.rows.map((row) =>
    [
      `■ ${row.districtName}`,
      ...services.map((s) => `· ${s.name} ${pair(row.cells[s.id])}`),
      `합계 ${pair(row.total)}`,
    ].join('\n'),
  )
  const totalBlock = [
    '■ 전체',
    ...services.map((s) => `· ${s.name} ${pair(table.columnTotals[s.id])}`),
    `합계 ${pair(table.grandTotal)}`,
  ].join('\n')
  return [head, ...districtBlocks, totalBlock].join('\n\n')
}

/** 숫자 입력칸 값을 0~99999 정수로. 아니면 null. */
export function parseCount(text: string): number | null {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const n = Number(trimmed)
  return n <= MAX_COUNT ? n : null
}
