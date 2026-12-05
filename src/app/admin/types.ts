// 코어 관리 화면이 쓰는 타입. 서버 응답(snake_case)은 api.ts 에서 이 모양으로 바꾼다.
export type UnitKind = 'bureau' | 'mission' | 'district' | 'region' | 'cell'

export interface OrgUnit {
  id: string
  parentId: string | null
  kind: UnitKind
  name: string
  sort: number
  archived: boolean
}

export interface TreeNode {
  unit: OrgUnit
  depth: number
  children: TreeNode[]
}

export interface ModuleToggle {
  unitId: string
  module: string
  enabled: boolean
}

export interface TermRow {
  id: string
  unitId: string
  name: string
  startsOn: string
  endsOn: string | null
}

export type PersonStatus = 'active' | 'visitor' | 'graduated' | 'left'

export interface PersonRow {
  personId: string
  name: string
  category: string | null
  status: PersonStatus
  unitId: string
  unitName: string
}

export interface ExportRow {
  name: string
  category: string | null
  status: string
  unitName: string
  parentName: string | null
}

export interface StaffRow {
  staffId: string
  label: string
  role: string
  unitId: string
  unitName: string
  locked: boolean
  revoked: boolean
  devices: number
}

export interface AuditRow {
  id: number
  at: string
  staffLabel: string | null
  action: string
  target: string | null
  payload: unknown
}

export interface ExistingName {
  name: string
  unitName: string
}

/** 가져오기 대상이 될 수 있는 구역(cell) */
export interface CellOption {
  id: string
  name: string
  parentName: string
}

export interface RawImportRow {
  name: string
  category: string
  unitName: string
  phoneLast4: string
  /** 미리보기에 보여 줄 출처(시트 이름·행 번호) */
  source: string
  /** 시트를 구역에 직접 연결했거나 기본 구역을 골랐을 때 미리 정해진 구역 */
  cellId?: string
}

export type ImportStatus = 'new' | 'exists' | 'homonym' | 'dupInFile' | 'noCell' | 'noName' | 'tooLong'

export interface PreviewRow {
  key: number
  name: string
  category: string
  phoneLast4: string
  cellId: string | null
  cellName: string
  source: string
  status: ImportStatus
}

export interface ColumnMapping {
  name: number
  category: number
  unit: number
  phone: number
}

export interface ImportRowPayload {
  cellId: string
  name: string
  category: string
  phoneLast4: string
}
