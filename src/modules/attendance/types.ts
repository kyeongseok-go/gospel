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
  /** 결석 사유(att_absence). 없으면 null */
  reason?: string | null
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

/** att_matrix 한 줄: 교구 × 날짜 */
export interface MatrixRow {
  district_id: string
  district_name: string
  date: string
  onsite: number
  online: number
}

/** att_person_trend 한 줄: 회차 하나에서 그 사람의 기록 */
export interface TrendRow {
  date: string
  service_name: string
  mode: Mode | null
  reason: string | null
}

/** att_consecutive_absent 한 줄 */
export interface AbsentRow {
  person_id: string
  name: string
  cell_name: string
  missed: number
}
