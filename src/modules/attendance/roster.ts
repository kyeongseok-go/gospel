// 구역 명단 화면의 순수 계산: 집계, 탭 규칙, 낙관적 반영.
import type { QueueItem } from './queue'
import type { Mode, RosterRow } from './types'

export interface RosterTally {
  onsite: number
  online: number
  unmarked: number
}

export function tallyRoster(rows: readonly RosterRow[]): RosterTally {
  return rows.reduce<RosterTally>(
    (sum, r) => ({
      onsite: sum.onsite + (r.mode === 'onsite' ? 1 : 0),
      online: sum.online + (r.mode === 'online' ? 1 : 0),
      unmarked: sum.unmarked + (r.mode === null ? 1 : 0),
    }),
    { onsite: 0, online: 0, unmarked: 0 },
  )
}

/** 탭 한 번의 결과: 미입력이면 현장, 이미 입력돼 있으면 해제. */
export function nextTapMode(current: Mode | null, allowed: readonly Mode[]): Mode | null {
  if (current !== null) return null
  return allowed.includes('onsite') ? 'onsite' : (allowed[0] ?? null)
}

export function withMode(rows: readonly RosterRow[], personId: string, mode: Mode | null): RosterRow[] {
  return rows.map((r) => (r.person_id === personId ? { ...r, mode } : r))
}

/** 아직 서버에 못 보낸 탭을 서버에서 받은 명단 위에 덮어 보여 준다. */
export function applyPending(rows: RosterRow[], items: readonly QueueItem[], session: string): RosterRow[] {
  const mine = items.filter((i) => i.session === session)
  if (mine.length === 0) return rows
  const byPerson = new Map(mine.map((i) => [i.person, i.mode] as const))
  return rows.map((r) => (byPerson.has(r.person_id) ? { ...r, mode: byPerson.get(r.person_id) ?? null } : r))
}
