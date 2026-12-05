// 출석 RPC 호출 한 곳. 화면은 이 함수만 부른다.
import { ensureSession, friendlyError, rpc, supabase } from '../../lib/supabase'
import type { QueueItem } from './queue'
import type { RollupRow } from './rollup'
import type { ServiceTypePayload } from './serviceTypeForm'
import type { AbsentRow, MatrixRow, Mode, RosterRow, ServiceType, TrendRow, UnitStatusRow, WeekReportRow } from './types'

export async function fetchServiceTypes(): Promise<ServiceType[]> {
  await ensureSession()
  const { data, error } = await supabase
    .from('att_service_type')
    .select('id,name,weekday,allowed_modes,sort')
    .order('sort')
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as ServiceType[]
}

export interface ServiceTypeRow extends ServiceType {
  org_unit_id: string
}

/** 설정 화면용: 소속 단위까지 포함한 예배 종류 목록. */
export async function fetchServiceTypeRows(): Promise<ServiceTypeRow[]> {
  await ensureSession()
  const { data, error } = await supabase
    .from('att_service_type')
    .select('id,name,weekday,allowed_modes,sort,org_unit_id')
    .order('sort')
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as ServiceTypeRow[]
}

export const saveServiceType = (st: ServiceTypePayload) => rpc<string>('att_save_service_type', { st })

export interface ChildUnit {
  id: string
  name: string
  kind: string
}

/** 한 단위 바로 아래 단위(교구·구역) 목록. */
export async function fetchChildUnits(parentId: string): Promise<ChildUnit[]> {
  await ensureSession()
  const { data, error } = await supabase
    .from('core_org_unit')
    .select('id,name,kind')
    .eq('parent_id', parentId)
    .eq('archived', false)
    .order('sort')
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as ChildUnit[]
}

export const ensureAttendanceSession = (serviceType: string, onDate: string) =>
  rpc<string>('att_ensure_session', { service_type: serviceType, on_date: onDate })

export const fetchRoster = (cell: string, session: string) =>
  rpc<RosterRow[]>('att_cell_roster', { cell, session })

export const setAttendance = (item: Pick<QueueItem, 'session' | 'person' | 'mode'>) =>
  rpc<void>('att_set', { session: item.session, person: item.person, mode: item.mode })

export const submitCell = (session: string, cell: string, note: string) =>
  rpc<void>('att_submit', { session, cell, note })

export const fetchUnitStatus = (unit: string, session: string) =>
  rpc<UnitStatusRow[]>('att_unit_status', { unit, session })

export const fetchWeekReport = (unit: string, sunday: string) =>
  rpc<WeekReportRow[]>('att_week_report', { unit, sunday })

export const saveCount = (session: string, unit: string, mode: Mode, n: number) =>
  rpc<void>('att_set_count', { session, unit, mode, n })

export const addVisitor = (cell: string, personName: string) =>
  rpc<string>('att_add_visitor', { cell, person_name: personName })

/** 사유를 비우면 서버가 기록을 지운다. */
export const setAbsenceReason = (session: string, person: string, reason: string) =>
  rpc<void>('att_set_absence', { session, person, reason })

export const fetchPersonTrend = (person: string, weeks: number) =>
  rpc<TrendRow[]>('att_person_trend', { person, weeks })

export const fetchMatrix = (unit: string, serviceType: string, fromDate: string, toDate: string) =>
  rpc<MatrixRow[]>('att_matrix', { unit, service_type: serviceType, from_date: fromDate, to_date: toDate })

export const fetchConsecutiveAbsent = (unit: string, serviceType: string, minWeeks: number) =>
  rpc<AbsentRow[]>('att_consecutive_absent', { unit, service_type: serviceType, min_weeks: minWeeks })

export const fetchRollup = (unit: string, sunday: string) =>
  rpc<RollupRow[]>('att_rollup', { unit, sunday })

export const saveAdjustment = (unit: string, serviceType: string, mode: Mode, delta: number, reason: string) =>
  rpc<string>('att_save_adjustment', { unit, service_type: serviceType, mode, delta, reason })
