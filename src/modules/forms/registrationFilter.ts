import type { MatchState, RegistrationRow, RegistrationStatus } from './types'

export interface RegistrationFilter {
  status: 'all' | RegistrationStatus
  match: 'all' | MatchState
  /** 비우면 모든 교구 */
  districtId: string
  /** 회비를 아직 안 낸 유효 신청(취소 제외)만 */
  unpaidOnly: boolean
}

export const DEFAULT_FILTER: RegistrationFilter = { status: 'all', match: 'all', districtId: '', unpaidOnly: false }

export type BulkAction = 'markPaid' | 'cancel'

/** 조건을 모두 만족하는 행만 남긴다. 입력은 그대로 두고 새 배열을 돌려준다. */
export function filterRegistrations(rows: readonly RegistrationRow[], filter: RegistrationFilter): RegistrationRow[] {
  return rows.filter(
    (row) =>
      (filter.status === 'all' || row.status === filter.status) &&
      (filter.match === 'all' || row.match === filter.match) &&
      (filter.districtId === '' || row.district_id === filter.districtId) &&
      (!filter.unpaidOnly || (!row.paid && row.status !== 'cancelled')),
  )
}

/** 체크한 행 중 이 일괄 처리가 실제로 바꿀 행의 id(명단 순서). */
export function bulkTargets(rows: readonly RegistrationRow[], selectedIds: readonly string[], action: BulkAction): string[] {
  const selected = new Set(selectedIds)
  return rows
    .filter((row) => selected.has(row.id))
    .filter((row) => (action === 'markPaid' ? !row.paid && row.status !== 'cancelled' : row.status !== 'cancelled'))
    .map((row) => row.id)
}

export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}
