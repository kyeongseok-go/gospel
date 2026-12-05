import { friendlyError, rpc, supabase } from '../../lib/supabase'
import type {
  Answers,
  District,
  EventRow,
  EventSummary,
  MyRegistration,
  RegisterResult,
  RegistrationStatus,
  RegistrationRow,
  UnregisteredRow,
} from './types'
import type { SavePayload } from './eventForm'
import { fullOptionMap, type FullOptionMap } from './optionCapacity'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '알 수 없는 오류가 났어요'
}

/** 행사 한 건(공개 읽기). 없거나 id 모양이 틀리면 null. */
export async function fetchEvent(id: string): Promise<EventRow | null> {
  if (!UUID_PATTERN.test(id)) return null
  const { data, error } = await supabase.from('frm_event').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(friendlyError(error.message))
  return (data as EventRow | null) ?? null
}

export async function fetchDistricts(eventOrgUnitId: string): Promise<District[]> {
  const { data, error } = await supabase
    .from('core_org_unit')
    .select('id,name,sort')
    .eq('parent_id', eventOrgUnitId)
    .eq('kind', 'district')
    .order('sort')
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as District[]
}

export async function fetchEventsOfUnit(unitId: string): Promise<EventRow[]> {
  const { data, error } = await supabase
    .from('frm_event')
    .select('*')
    .eq('org_unit_id', unitId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(friendlyError(error.message))
  return (data ?? []) as EventRow[]
}

/** 조직 트리의 부모 관계(권한 판정 can() 에 넘길 parentOf 용). */
export async function fetchOrgParents(): Promise<Record<string, string | null>> {
  const { data, error } = await supabase.from('core_org_unit').select('id,parent_id')
  if (error) throw new Error(friendlyError(error.message))
  const rows = (data ?? []) as { id: string; parent_id: string | null }[]
  return Object.fromEntries(rows.map((row) => [row.id, row.parent_id]))
}

export interface RegisterInput {
  eventId: string
  districtId: string
  name: string
  last4: string
  answers: Answers
}

export function registerFor(input: RegisterInput): Promise<RegisterResult> {
  return rpc<RegisterResult>('frm_register', {
    event: input.eventId,
    district: input.districtId,
    person_name: input.name,
    last4: input.last4,
    answers: input.answers,
  })
}

export function fetchMyRegistration(token: string): Promise<MyRegistration> {
  return rpc<MyRegistration>('frm_get_registration', { token })
}

export function updateMyRegistration(token: string, answers: Answers, cancel: boolean): Promise<{ ok: boolean; status: string }> {
  return rpc('frm_update_registration', { token, answers, cancel })
}

export function fetchSummary(eventId: string): Promise<EventSummary> {
  return rpc<EventSummary>('frm_summary', { event: eventId })
}

/**
 * 선택지 정원이 있는 행사만 집계를 받아 이미 찬 선택지를 계산한다. 집계를 못 받으면(현황판이 꺼짐 등)
 * 마감 표시 없이 신청을 받는다 — 서버가 정원을 강제하지 않으므로 화면 안내일 뿐이다.
 */
export async function fetchClosedOptions(event: EventRow, own: Answers = {}): Promise<FullOptionMap> {
  if (!event.questions.some((q) => q.optionCapacity)) return {}
  try {
    return fullOptionMap(event.questions, (await fetchSummary(event.id)).byOption, own)
  } catch {
    return {}
  }
}

export async function fetchRegistrations(eventId: string): Promise<RegistrationRow[]> {
  return (await rpc<RegistrationRow[] | null>('frm_registrations', { event: eventId })) ?? []
}

export async function fetchUnregistered(eventId: string, districtId: string): Promise<UnregisteredRow[]> {
  return (await rpc<UnregisteredRow[] | null>('frm_unregistered', { event: eventId, district: districtId })) ?? []
}

export interface AdminPatch {
  status?: RegistrationStatus
  paid?: boolean
  answers?: Answers
}

/** 관리자: 신청 한 건의 상태·회비·답변을 고친다. */
export async function adminUpdateRegistration(registrationId: string, patch: AdminPatch): Promise<void> {
  await rpc<null>('frm_admin_update', { registration: registrationId, patch })
}

/** 관리자: 수정 링크를 새로 발급한다. 새 토큰은 이 응답에서만 볼 수 있다. */
export function reissueEditLink(registrationId: string): Promise<string> {
  return rpc<string>('frm_reissue_edit_link', { registration: registrationId })
}

/** 관리자: 집계 전용 링크·보관 상태를 바꾼다. null 은 그대로 둔다. */
export async function setEventFlags(eventId: string, flags: { publicSummary: boolean | null; archived: boolean | null }): Promise<void> {
  await rpc<null>('frm_set_event_flags', { event: eventId, public_summary: flags.publicSummary, archived: flags.archived })
}

export function saveEvent(payload: SavePayload): Promise<string> {
  return rpc<string>('frm_save_event', { event: payload })
}
