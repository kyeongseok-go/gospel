import type { Role } from '../../core/can'

export const ROLE_LABEL: Readonly<Record<Role, string>> = {
  admin: '관리자',
  pastor: '교역자',
  clerk: '서기',
  leader: '구역장',
  mission_clerk: '선교회 서기',
}

export const ROLES = Object.keys(ROLE_LABEL) as Role[]

export const roleLabel = (role: string): string => (ROLE_LABEL as Record<string, string>)[role] ?? role

/** 새 링크로 공유할 주소. HashRouter 라서 #/i/<토큰> 이다. */
export function inviteLink(origin: string, pathname: string, token: string): string {
  return `${origin}${pathname}#/i/${token}`
}

const ACTION_LABEL: Readonly<Record<string, string>> = {
  issue_invite: '링크 발급',
  revoke_invite: '링크 끊기',
  core_reset_pin: 'PIN 재발급',
  core_grant_role: '역할 추가',
  core_set_module: '모듈 켜기·끄기',
  core_save_unit: '조직 저장',
  core_save_term: '임기 저장',
  core_set_categories: '구분 목록 저장',
  core_import_people: '명단 가져오기',
  core_export_people: '명단 내보내기',
  core_move_person: '구역 이동',
  core_set_person: '상태·구분 변경',
  core_anonymize_person: '익명화',
}

export const actionLabel = (action: string): string => ACTION_LABEL[action] ?? action

/** 변경 기록의 내용 칸: 길면 잘라서 보여 준다. */
export function payloadText(payload: unknown, max = 120): string {
  if (payload === null || payload === undefined) return ''
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload)
  return text.length > max ? `${text.slice(0, max)}…` : text
}
