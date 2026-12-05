// 배정 화면의 자료 모양. frm_groups 한 행은 (묶음 × 배정된 사람) 이다.
export interface GroupRow {
  group_id: string
  kind: string
  name: string
  capacity: number | null
  sort: number
  registration_id: string | null
  person_name: string | null
  district_name: string | null
}

export interface Bundle {
  id: string
  name: string
  /** 정원. 없으면 제한 없음. */
  capacity: number | null
}

/** 신청 id → 묶음 id (배정 안 됨은 null). */
export type Assignment = Readonly<Record<string, string | null>>

export interface Person {
  id: string
  name: string
  districtName: string
  /** 교구 순서(작을수록 앞). 같은 교구끼리 이어 붙이는 기준. */
  districtRank: number
}

export interface AssignChange {
  registrationId: string
  groupId: string | null
}

export interface BundleLoad {
  groupId: string
  name: string
  count: number
  capacity: number | null
  over: boolean
}
