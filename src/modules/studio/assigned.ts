// 수동 배정 결과(frm_groups)를 배정표 칸(ChoiceGroup)으로 바꾼다. 입력은 바꾸지 않는다.
import { kindsOfRows } from '../forms/assign/assign'
import type { GroupRow } from '../forms/assign/types'
import type { RegistrationRow } from '../forms/types'
import type { ChoiceGroup, ChoiceMember } from './group'

export const UNASSIGNED_LABEL = '미배정'

export interface AssignedBoard {
  /** 화면 제목에 붙일 이름(종류). 종류가 여럿이면 가운뎃점으로 잇는다. */
  label: string
  groups: ChoiceGroup[]
}

/** 묶음이 하나도 없으면 null(그때는 choice 답변 기준으로 그린다). 신청 중 아무 묶음에도 없는 사람은 '미배정' 칸에 모은다. */
export function assignedChoiceGroups(rows: readonly GroupRow[], registrations: readonly RegistrationRow[]): AssignedBoard | null {
  if (rows.length === 0) return null
  const kinds = kindsOfRows(rows)
  const multi = kinds.length > 1

  const columns = new Map<string, { option: string; kind: string; sort: number; members: ChoiceMember[] }>()
  const placed = new Set<string>()
  for (const r of rows) {
    const column = columns.get(r.group_id) ?? { option: multi ? `${r.kind} ${r.name}` : r.name, kind: r.kind, sort: r.sort, members: [] }
    const members =
      r.registration_id && r.person_name
        ? [...column.members, { name: r.person_name, districtName: r.district_name ?? '', status: 'registered' as const }]
        : column.members
    if (r.registration_id) placed.add(r.registration_id)
    columns.set(r.group_id, { ...column, members })
  }

  const ordered = [...columns.values()].sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || a.sort - b.sort)
  const groups: ChoiceGroup[] = ordered.map(({ option, members }) => ({ option, members }))

  const unassigned: ChoiceMember[] = registrations
    .filter((r) => r.status === 'registered' && !placed.has(r.id))
    .map((r) => ({ name: r.name, districtName: r.district_name, status: 'registered' }))
  return {
    label: kinds.join('·'),
    groups: unassigned.length > 0 ? [...groups, { option: UNASSIGNED_LABEL, members: unassigned }] : groups,
  }
}
