// 출석 모듈 공용 타입. DB RPC 응답 모양을 그대로 옮긴 것이다.
export type Mode = 'onsite' | 'online'

export interface ServiceType {
  id: string
  name: string
  weekday: number
  allowed_modes: Mode[]
  sort: number
}

export interface RosterRow {
  person_id: string
  name: string
  category: string | null
  status: string
  mode: Mode | null
}

export interface UnitStatusRow {
  cell_id: string
  cell_name: string
  parent_name: string | null
  members: number
  onsite: number
  online: number
  submitted_at: string | null
  note: string | null
  edited: boolean
}

export interface WeekReportRow {
  district_id: string
  district_name: string
  service_type_id: string
  service_name: string
  onsite: number
  online: number
}

export interface Tally {
  onsite: number
  online: number
}
