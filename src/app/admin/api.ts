import { friendlyError, rpc, supabase } from '../../lib/supabase'
import type {
  AuditRow, ExistingName, ExportRow, ImportRowPayload, ModuleToggle, OrgUnit, PersonRow, PersonStatus,
  StaffRow, TermRow, UnitKind,
} from './types'
import { chunk } from './paging'

export const IMPORT_BATCH = 2000

export const errorText = (e: unknown): string => (e instanceof Error ? e.message : '알 수 없는 오류가 났어요.')

async function readTable<T>(table: string, columns: string): Promise<T[]> {
  const { data, error } = await supabase.from(table).select(columns)
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as T[]
}

export async function fetchUnits(): Promise<OrgUnit[]> {
  const rows = await readTable<{ id: string; parent_id: string | null; kind: UnitKind; name: string; sort: number; archived: boolean }>(
    'core_org_unit', 'id,parent_id,kind,name,sort,archived',
  )
  return rows.map((r) => ({ id: r.id, parentId: r.parent_id, kind: r.kind, name: r.name, sort: r.sort, archived: r.archived }))
}

export async function fetchToggles(): Promise<ModuleToggle[]> {
  const rows = await readTable<{ org_unit_id: string; module: string; enabled: boolean }>('core_module_toggle', 'org_unit_id,module,enabled')
  return rows.map((r) => ({ unitId: r.org_unit_id, module: r.module, enabled: r.enabled }))
}

export async function fetchTerms(): Promise<TermRow[]> {
  const rows = await readTable<{ id: string; org_unit_id: string; name: string; starts_on: string; ends_on: string | null }>(
    'core_term', 'id,org_unit_id,name,starts_on,ends_on',
  )
  return rows
    .map((r) => ({ id: r.id, unitId: r.org_unit_id, name: r.name, startsOn: r.starts_on, endsOn: r.ends_on }))
    .sort((a, b) => b.startsOn.localeCompare(a.startsOn))
}

export interface CategoryRow {
  unitId: string
  name: string
  sort: number
}

export async function fetchCategories(): Promise<CategoryRow[]> {
  const rows = await readTable<{ org_unit_id: string; name: string; sort: number }>('core_category', 'org_unit_id,name,sort')
  return rows.map((r) => ({ unitId: r.org_unit_id, name: r.name, sort: r.sort }))
}

export interface UnitInput {
  id?: string
  parentId: string
  kind: UnitKind
  name: string
  sort: number
  archived: boolean
}

export const saveUnit = (unit: UnitInput): Promise<string> => rpc<string>('core_save_unit', { unit })

export const saveTerm = (term: { id?: string; orgUnitId: string; name: string; startsOn: string; endsOn: string }): Promise<string> =>
  rpc<string>('core_save_term', { term })

export const setCategories = (unit: string, names: string[]): Promise<void> => rpc<void>('core_set_categories', { unit, names })

interface PersonRpcRow {
  person_id: string
  name: string
  category: string | null
  status: PersonStatus
  unit_id: string
  unit_name: string
  total: number | string
}

export async function searchPeople(unit: string, q: string, page: number): Promise<{ rows: PersonRow[]; total: number }> {
  const data = await rpc<PersonRpcRow[]>('core_search_people', { unit, q, page })
  const rows = data.map((r) => ({
    personId: r.person_id, name: r.name, category: r.category, status: r.status, unitId: r.unit_id, unitName: r.unit_name,
  }))
  return { rows, total: data.length > 0 ? Number(data[0].total) : 0 }
}

export const movePerson = (person: string, toUnit: string): Promise<void> => rpc<void>('core_move_person', { person, to_unit: toUnit })

export const setPerson = (person: string, status: PersonStatus | null, category: string | null): Promise<void> =>
  rpc<void>('core_set_person', { person, status, category })

export const anonymizePerson = (person: string): Promise<void> => rpc<void>('core_anonymize_person', { person })

export async function exportPeople(unit: string): Promise<ExportRow[]> {
  const data = await rpc<{ name: string; category: string | null; status: string; unit_name: string; parent_name: string | null }[]>(
    'core_export_people', { unit },
  )
  return data.map((r) => ({ name: r.name, category: r.category, status: r.status, unitName: r.unit_name, parentName: r.parent_name }))
}

/** 파일에 있는 이름만 서버에 물어 대조한다(단위 아래 명단 전체를 받지 않는다). */
export async function existingNames(unit: string, names: readonly string[]): Promise<ExistingName[]> {
  if (names.length === 0) return []
  const data = await rpc<{ name: string; unit_name: string }[]>('core_existing_names', { unit, names })
  return data.map((r) => ({ name: r.name, unitName: r.unit_name }))
}

/** 2000행씩 나눠 가져온다. 합계를 돌려준다. 중간에 실패하면 그때까지 넣은 수를 오류에 붙인다. */
export async function importPeople(rows: readonly ImportRowPayload[]): Promise<number> {
  let done = 0
  for (const part of chunk(rows, IMPORT_BATCH)) {
    try {
      done += await rpc<number>('core_import_people', { rows: part })
    } catch (e) {
      throw new Error(`${errorText(e)} (여기까지 ${done}명은 이미 들어갔어요.)`)
    }
  }
  return done
}

interface StaffRpcRow {
  staff_id: string
  label: string
  role: string
  unit_id: string
  unit_name: string
  locked: boolean
  revoked: boolean
  devices: number
}

export async function listStaff(unit: string): Promise<StaffRow[]> {
  const data = await rpc<StaffRpcRow[]>('core_list_staff', { unit })
  return data.map((r) => ({
    staffId: r.staff_id, label: r.label, role: r.role, unitId: r.unit_id, unitName: r.unit_name,
    locked: r.locked, revoked: r.revoked, devices: r.devices,
  }))
}

export interface IssuedInvite {
  staffId: string
  token: string
  pin: string
}

export const issueInvite = (label: string, unit: string, role: string): Promise<IssuedInvite> =>
  rpc<IssuedInvite>('core_issue_invite', { label, unit, role })

export const revokeInvite = (staff: string): Promise<void> => rpc<void>('core_revoke_invite', { staff })
export const resetPin = (staff: string): Promise<string> => rpc<string>('core_reset_pin', { staff })
export const grantRole = (staff: string, unit: string, role: string): Promise<void> => rpc<void>('core_grant_role', { staff, unit, role })

export async function listAudit(unit: string, beforeId: number | null): Promise<AuditRow[]> {
  const data = await rpc<{ id: number | string; at: string; staff_label: string | null; action: string; target: string | null; payload: unknown }[]>(
    'core_list_audit', { unit, before_id: beforeId },
  )
  return data.map((r) => ({ id: Number(r.id), at: r.at, staffLabel: r.staff_label, action: r.action, target: r.target, payload: r.payload }))
}

export const setModule = (unit: string, module: string, enabled: boolean): Promise<void> =>
  rpc<void>('core_set_module', { unit, module, enabled })
