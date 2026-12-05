// 예배 종류 설정 폼: 검증과 att_save_service_type(st jsonb) 페이로드 변환(순수 함수).
import type { Mode, ServiceType } from './types'

export const SERVICE_NAME_MAX = 30

export interface ServiceTypeForm {
  id: string | null
  name: string
  weekday: number
  onsite: boolean
  online: boolean
  sort: number
}

export interface ServiceTypePayload {
  id?: string
  orgUnitId: string
  name: string
  weekday: number
  allowedModes: Mode[]
  sort: number
}

export function validateServiceTypeForm(form: ServiceTypeForm): string | null {
  const name = form.name.trim()
  if (name === '') return '예배 이름을 적어 주세요.'
  if (name.length > SERVICE_NAME_MAX) return `이름은 ${SERVICE_NAME_MAX}자까지 쓸 수 있어요.`
  if (!Number.isInteger(form.weekday) || form.weekday < 0 || form.weekday > 6) return '요일을 골라 주세요.'
  if (!form.onsite && !form.online) return '현장·온라인 중 하나는 허용해야 해요.'
  if (!Number.isInteger(form.sort) || form.sort < 0) return '순서는 0 이상의 정수예요.'
  return null
}

export function toServiceTypePayload(form: ServiceTypeForm, orgUnitId: string): ServiceTypePayload {
  const allowedModes: Mode[] = [...(form.onsite ? (['onsite'] as const) : []), ...(form.online ? (['online'] as const) : [])]
  return {
    ...(form.id ? { id: form.id } : {}),
    orgUnitId,
    name: form.name.trim(),
    weekday: form.weekday,
    allowedModes,
    sort: form.sort,
  }
}

export function formFromServiceType(t: Pick<ServiceType, 'id' | 'name' | 'weekday' | 'allowed_modes' | 'sort'>): ServiceTypeForm {
  return {
    id: t.id,
    name: t.name,
    weekday: t.weekday,
    onsite: t.allowed_modes.includes('onsite'),
    online: t.allowed_modes.includes('online'),
    sort: t.sort,
  }
}

/** 새 예배 종류 폼. 순서는 기존 가장 큰 값 다음. */
export function emptyServiceTypeForm(existing: readonly ServiceType[]): ServiceTypeForm {
  const next = existing.length === 0 ? 0 : Math.max(...existing.map((t) => t.sort)) + 1
  return { id: null, name: '', weekday: 0, onsite: true, online: false, sort: next }
}
