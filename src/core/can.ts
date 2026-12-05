// 권한 판정 단일 함수. DB 의 public.can()/core_role_allows() 와 같은 표를 쓴다.
// 화면에서 버튼을 숨기는 데만 쓴다. 실제 막는 것은 DB(RPC 의 core_require)다.
export type Role = 'admin' | 'pastor' | 'clerk' | 'leader' | 'mission_clerk'

export type Action =
  | 'roster.read'
  | 'attendance.read'
  | 'attendance.write'
  | 'attendance.submit'
  | 'report.read'
  | 'forms.read'
  | 'forms.manage'
  | 'staff.manage'
  | 'count.write'

export interface RoleGrant {
  role: Role
  unitId: string
}

export interface Actor {
  roles: readonly RoleGrant[]
}

const ALL_ACTIONS: readonly Action[] = [
  'roster.read',
  'attendance.read',
  'attendance.write',
  'attendance.submit',
  'report.read',
  'forms.read',
  'forms.manage',
  'staff.manage',
  'count.write',
]

export const ROLE_ACTIONS: Readonly<Record<Role, readonly Action[]>> = {
  admin: ALL_ACTIONS,
  pastor: ['roster.read', 'attendance.read', 'report.read', 'forms.read'],
  clerk: ['roster.read', 'attendance.read', 'attendance.write', 'attendance.submit', 'report.read', 'forms.read'],
  leader: ['roster.read', 'attendance.read', 'attendance.write', 'attendance.submit'],
  mission_clerk: ['count.write', 'report.read'],
}

const MAX_DEPTH = 32

function isWithin(unit: string, ancestor: string, parentOf: (id: string) => string | null): boolean {
  let current: string | null = unit
  for (let depth = 0; current !== null && depth < MAX_DEPTH; depth++) {
    if (current === ancestor) return true
    current = parentOf(current)
  }
  return false
}

export function can(
  actor: Actor | null,
  action: Action,
  scope: string,
  parentOf: (id: string) => string | null,
): boolean {
  if (!actor) return false
  return actor.roles.some(
    (grant) => ROLE_ACTIONS[grant.role].includes(action) && isWithin(scope, grant.unitId, parentOf),
  )
}
