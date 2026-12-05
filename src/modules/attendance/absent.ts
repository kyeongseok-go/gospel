// 연속 결석자: 입력 검사와 단톡방용 복사 글. 알림 발송은 하지 않는다.
import type { AbsentRow } from './types'

export const DEFAULT_MIN_WEEKS = 3
/** 서버가 최근 12회차까지만 거꾸로 세므로 그 이상은 의미가 없다. */
export const MAX_MIN_WEEKS = 12

/** 기준 주수 입력칸 값을 1~12 정수로. 아니면 null. */
export function parseMinWeeks(text: string): number | null {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const n = Number(trimmed)
  return n >= 1 && n <= MAX_MIN_WEEKS ? n : null
}

export interface AbsentTextInput {
  serviceName: string
  minWeeks: number
  rows: readonly AbsentRow[]
  /** 기준 시각 표기. formatSeoulStamp 결과 */
  asOf: string
}

export function buildAbsentText({ serviceName, minWeeks, rows, asOf }: AbsentTextInput): string {
  const head = `[연속 결석] ${serviceName} ${minWeeks}주 이상 (${asOf} 기준)`
  if (rows.length === 0) return `${head}\n해당하는 사람이 없어요.`
  const byCell = new Map<string, string[]>()
  for (const r of rows) byCell.set(r.cell_name, [...(byCell.get(r.cell_name) ?? []), `${r.name}(${r.missed}주)`])
  const lines = [...byCell].map(([cell, people]) => `■ ${cell}: ${people.join(', ')}`)
  return [head, ...lines].join('\n')
}
