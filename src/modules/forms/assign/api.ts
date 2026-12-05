import { rpc } from '../../../lib/supabase'
import type { AssignChange, GroupRow } from './types'

/** 행사의 모든 묶음(종류 무관)과 배정된 사람. 사람이 없는 묶음도 한 행으로 온다. */
export async function fetchGroups(eventId: string): Promise<GroupRow[]> {
  return (await rpc<GroupRow[] | null>('frm_groups', { event: eventId })) ?? []
}

/** 한 종류의 묶음 목록을 통째로 바꾼다(이 종류의 기존 배정은 사라진다). */
export async function saveGroups(eventId: string, kind: string, names: string[], capacity: number | null): Promise<void> {
  await rpc<null>('frm_save_groups', { event: eventId, kind, names, capacity })
}

/** 바뀐 사람만 보낸다. groupId null 은 배정 해제. */
export async function saveAssignments(eventId: string, kind: string, assignments: readonly AssignChange[]): Promise<void> {
  await rpc<null>('frm_assign', { event: eventId, kind, assignments })
}
