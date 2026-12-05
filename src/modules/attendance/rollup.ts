// 단위별 보고(att_rollup): 자식 단위(행) × 예배 종류(열) × 현장/온라인 피벗, 합계·현장 비중·순위,
// 보정 표기, 보정값 입력 검증, 단톡방 복사 글. 모두 순수 함수이고 입력을 바꾸지 않는다.
import { formatDateLabel } from './texts'
import type { Mode } from './types'

export type RollupSource = 'derived' | 'manual' | 'adjust'

/** att_rollup 한 줄 */
export interface RollupRow {
  child_id: string
  child_name: string
  service_type_id: string
  service_name: string
  mode: Mode
  source: RollupSource
  count: number
}

/** 값은 파생+숫자 제출+보정의 합. adjust* 는 그중 보정분만. */
export interface RollupCell {
  onsite: number
  online: number
  adjustOnsite: number
  adjustOnline: number
}

export interface RollupService {
  id: string
  name: string
}

export interface RollupUnitRow {
  childId: string
  childName: string
  cells: Readonly<Record<string, RollupCell>>
  total: RollupCell
  /** 현장 비중(%) 정수. 합계가 0 이하면 null */
  share: number | null
  /** 현장 비중 순위(공동 순위는 같은 번호). share 가 null 이면 null */
  rank: number | null
}

export interface RollupTable {
  services: RollupService[]
  rows: RollupUnitRow[]
  columnTotals: Readonly<Record<string, RollupCell>>
  grandTotal: RollupCell
  grandShare: number | null
}

export const ZERO_CELL: RollupCell = { onsite: 0, online: 0, adjustOnsite: 0, adjustOnline: 0 }

const addCell = (a: RollupCell, b: RollupCell): RollupCell => ({
  onsite: a.onsite + b.onsite,
  online: a.online + b.online,
  adjustOnsite: a.adjustOnsite + b.adjustOnsite,
  adjustOnline: a.adjustOnline + b.adjustOnline,
})

function rowToCell(row: RollupRow): RollupCell {
  const isOnsite = row.mode === 'onsite'
  const isAdjust = row.source === 'adjust'
  return {
    onsite: isOnsite ? row.count : 0,
    online: isOnsite ? 0 : row.count,
    adjustOnsite: isOnsite && isAdjust ? row.count : 0,
    adjustOnline: !isOnsite && isAdjust ? row.count : 0,
  }
}

/** 현장 비중(%) 정수. 합계가 0 이하면 null, 0~100 으로 맞춘다. */
function shareOf(cell: RollupCell): number | null {
  const sum = cell.onsite + cell.online
  if (sum <= 0) return null
  return Math.min(100, Math.max(0, Math.round((cell.onsite / sum) * 100)))
}

function ranksOf(shares: ReadonlyArray<number | null>): Array<number | null> {
  const present = shares.filter((s): s is number => s !== null)
  return shares.map((s) => (s === null ? null : present.filter((o) => o > s).length + 1))
}

export function pivotRollup(rows: readonly RollupRow[]): RollupTable {
  const services: RollupService[] = []
  const children: Array<{ id: string; name: string }> = []
  const cellMap = new Map<string, RollupCell>()

  for (const row of rows) {
    if (!services.some((s) => s.id === row.service_type_id)) services.push({ id: row.service_type_id, name: row.service_name })
    if (!children.some((c) => c.id === row.child_id)) children.push({ id: row.child_id, name: row.child_name })
    const key = `${row.child_id}|${row.service_type_id}`
    cellMap.set(key, addCell(cellMap.get(key) ?? ZERO_CELL, rowToCell(row)))
  }

  const built = children.map((c) => {
    const cells = Object.fromEntries(services.map((s) => [s.id, cellMap.get(`${c.id}|${s.id}`) ?? ZERO_CELL]))
    const total = services.reduce((sum, s) => addCell(sum, cells[s.id]), ZERO_CELL)
    return { childId: c.id, childName: c.name, cells, total, share: shareOf(total) }
  })
  const ranks = ranksOf(built.map((b) => b.share))
  const unitRows: RollupUnitRow[] = built.map((b, i) => ({ ...b, rank: ranks[i] }))

  const columnTotals = Object.fromEntries(
    services.map((s) => [s.id, unitRows.reduce((sum, row) => addCell(sum, row.cells[s.id]), ZERO_CELL)]),
  )
  const grandTotal = unitRows.reduce((sum, row) => addCell(sum, row.total), ZERO_CELL)
  return { services, rows: unitRows, columnTotals, grandTotal, grandShare: shareOf(grandTotal) }
}

/** 보정분 표기: 2 -> '(+2 보정)', 0 -> '' */
export function formatAdjust(delta: number): string {
  if (delta === 0) return ''
  return `(${delta > 0 ? '+' : ''}${delta} 보정)`
}

export function formatShare(share: number | null): string {
  return share === null ? '-' : `${share}%`
}

// ── 보정값 입력 ─────────────────────────────────────────────

export const MAX_ADJUST = 100
export const MAX_REASON = 100

/** '+2', '-15' 같은 정수(0 제외, -100~100). 아니면 null. */
export function parseDelta(text: string): number | null {
  const trimmed = text.trim()
  if (!/^[+-]?\d+$/.test(trimmed)) return null
  const n = Number(trimmed)
  return n !== 0 && Math.abs(n) <= MAX_ADJUST ? n : null
}

export interface AdjustmentInput {
  unit: string
  serviceType: string
  mode: Mode
  delta: string
  reason: string
}

export interface AdjustmentValue {
  unit: string
  serviceType: string
  mode: Mode
  delta: number
  reason: string
}

export type AdjustmentCheck = { ok: true; value: AdjustmentValue } | { ok: false; message: string }

export function validateAdjustment(input: AdjustmentInput): AdjustmentCheck {
  if (!input.unit) return { ok: false, message: '단위를 골라 주세요.' }
  if (!input.serviceType) return { ok: false, message: '예배 종류를 골라 주세요.' }
  const delta = parseDelta(input.delta)
  if (delta === null) return { ok: false, message: `보정 숫자는 0 이 아닌 정수(-${MAX_ADJUST}~+${MAX_ADJUST})로 적어 주세요.` }
  const reason = input.reason.trim()
  if (!reason) return { ok: false, message: '사유를 적어 주세요.' }
  if (reason.length > MAX_REASON) return { ok: false, message: `사유는 ${MAX_REASON}자 안으로 적어 주세요.` }
  return { ok: true, value: { unit: input.unit, serviceType: input.serviceType, mode: input.mode, delta, reason } }
}

// ── 단톡방 복사 글 ──────────────────────────────────────────

export interface RollupTextInput {
  unitName: string
  sunday: string
  table: RollupTable
  /** 기준 시각 표기. formatSeoulStamp 결과 */
  asOf: string
}

function cellText(cell: RollupCell): string {
  const onsite = [`현장 ${cell.onsite}`, formatAdjust(cell.adjustOnsite)].filter(Boolean).join(' ')
  const online = [`온라인 ${cell.online}`, formatAdjust(cell.adjustOnline)].filter(Boolean).join(' ')
  return `${onsite} · ${online}`
}

export function buildRollupText({ unitName, sunday, table, asOf }: RollupTextInput): string {
  const head = `[${unitName} 출석 보고] ${formatDateLabel(sunday)} 주 (${asOf} 기준)`
  if (table.rows.length === 0) return `${head}\n집계된 출석이 없어요.`
  const blocks = table.rows.map((row) => {
    const share = row.share === null ? '' : ` (현장 비중 ${row.share}%, ${row.rank}위)`
    return [
      `■ ${row.childName}${share}`,
      ...table.services.map((s) => `· ${s.name} ${cellText(row.cells[s.id])}`),
      `합계 ${cellText(row.total)}`,
    ].join('\n')
  })
  const grand = table.grandShare === null ? '' : ` (현장 비중 ${table.grandShare}%)`
  const total = [
    `■ 전체${grand}`,
    ...table.services.map((s) => `· ${s.name} ${cellText(table.columnTotals[s.id])}`),
    `합계 ${cellText(table.grandTotal)}`,
  ].join('\n')
  return [head, ...blocks, total].join('\n\n')
}
