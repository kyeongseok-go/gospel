// 출석 RPC 호출 한 곳. 화면은 이 함수만 부른다.
import { ensureSession, friendlyError, rpc, supabase } from '../../lib/supabase'
import type { QueueItem } from './queue'
import type { Mode, RosterRow, ServiceType, UnitStatusRow, WeekReportRow } from './types'

export async function fetchServiceTypes(): Promise<ServiceType[]> {
  await ensureSession()
  const { data, error } = await supabase
    .from('att_service_type')
    .select('id,name,weekday,allowed_modes,sort')
    .order('sort')
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as ServiceType[]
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
