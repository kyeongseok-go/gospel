import { describe, expect, it } from 'vitest'
import { emptyServiceTypeForm, formFromServiceType, toServiceTypePayload, validateServiceTypeForm, type ServiceTypeForm } from './serviceTypeForm'

const base: ServiceTypeForm = { id: null, name: '주일예배', weekday: 0, onsite: true, online: false, sort: 1 }

describe('validateServiceTypeForm', () => {
  it('accepts a valid form', () => {
    expect(validateServiceTypeForm(base)).toBeNull()
  })

  it('rejects a blank name', () => {
    expect(validateServiceTypeForm({ ...base, name: '   ' })).toBe('예배 이름을 적어 주세요.')
  })

  it('rejects a name longer than 30 characters', () => {
    expect(validateServiceTypeForm({ ...base, name: 'ㄱ'.repeat(31) })).toBe('이름은 30자까지 쓸 수 있어요.')
  })

  it('rejects a weekday outside 0..6', () => {
    expect(validateServiceTypeForm({ ...base, weekday: 7 })).toBe('요일을 골라 주세요.')
    expect(validateServiceTypeForm({ ...base, weekday: -1 })).toBe('요일을 골라 주세요.')
    expect(validateServiceTypeForm({ ...base, weekday: 1.5 })).toBe('요일을 골라 주세요.')
  })

  it('requires at least one allowed mode', () => {
    expect(validateServiceTypeForm({ ...base, onsite: false, online: false })).toBe('현장·온라인 중 하나는 허용해야 해요.')
  })

  it('rejects a negative or non-integer sort', () => {
    expect(validateServiceTypeForm({ ...base, sort: -1 })).toBe('순서는 0 이상의 정수예요.')
    expect(validateServiceTypeForm({ ...base, sort: Number.NaN })).toBe('순서는 0 이상의 정수예요.')
  })
})

describe('toServiceTypePayload', () => {
  it('builds a jsonb payload with trimmed name and modes in fixed order', () => {
    expect(toServiceTypePayload({ ...base, name: ' 주일예배 ', online: true }, 'unit-1')).toEqual({
      orgUnitId: 'unit-1',
      name: '주일예배',
      weekday: 0,
      allowedModes: ['onsite', 'online'],
      sort: 1,
    })
  })

  it('includes id only when editing', () => {
    expect(toServiceTypePayload(base, 'u')).not.toHaveProperty('id')
    expect(toServiceTypePayload({ ...base, id: 'st-1', onsite: false, online: true }, 'u')).toMatchObject({ id: 'st-1', allowedModes: ['online'] })
  })
})

describe('form helpers', () => {
  it('maps a service type row to a form', () => {
    expect(formFromServiceType({ id: 'a', name: '수요', weekday: 3, allowed_modes: ['online'], sort: 2 })).toEqual({
      id: 'a',
      name: '수요',
      weekday: 3,
      onsite: false,
      online: true,
      sort: 2,
    })
  })

  it('starts a new form after the largest sort', () => {
    expect(emptyServiceTypeForm([{ id: 'a', name: 'x', weekday: 0, allowed_modes: ['onsite'], sort: 4 }])).toEqual({
      id: null,
      name: '',
      weekday: 0,
      onsite: true,
      online: false,
      sort: 5,
    })
    expect(emptyServiceTypeForm([]).sort).toBe(0)
  })
})
