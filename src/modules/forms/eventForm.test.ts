import { describe, expect, it } from 'vitest'
import { emptyEventForm, formFromEvent, fromDatetimeLocal, toDatetimeLocal, toSavePayload, validateEventForm } from './eventForm'
import type { EventRow } from './types'

describe('validateEventForm', () => {
  it('제목이 비어 있으면 오류다', () => {
    expect(validateEventForm({ ...emptyEventForm(), title: ' ' }).title).toBeDefined()
  })

  it('제목은 80자까지다', () => {
    expect(validateEventForm({ ...emptyEventForm(), title: 'a'.repeat(81) }).title).toBeDefined()
  })

  it('정원은 비우거나 양의 정수여야 한다', () => {
    const f = { ...emptyEventForm(), title: 't' }
    expect(validateEventForm({ ...f, capacity: '' })).toEqual({})
    expect(validateEventForm({ ...f, capacity: '50' })).toEqual({})
    for (const bad of ['0', '-1', '1.5', 'abc']) {
      expect(validateEventForm({ ...f, capacity: bad }).capacity).toBeDefined()
    }
  })

  it('마감 시각이 날짜로 읽히지 않으면 오류다', () => {
    const f = { ...emptyEventForm(), title: 't' }
    expect(validateEventForm({ ...f, deadline: 'zzz' }).deadline).toBeDefined()
  })
})

describe('toSavePayload', () => {
  it('새 행사는 id 없이, 빈 마감·정원은 null 로 보낸다', () => {
    const payload = toSavePayload({ ...emptyEventForm(), title: ' 행사 ' }, 'unit1')
    expect(payload).toEqual({
      orgUnitId: 'unit1',
      title: '행사',
      description: '',
      questions: [],
      deadline: null,
      capacity: null,
    })
    expect('id' in payload).toBe(false)
  })

  it('기존 행사는 id 를 싣고 정원을 숫자, 마감을 ISO 로 보낸다', () => {
    const payload = toSavePayload(
      { title: 't', description: 'd', questions: [], deadline: '2026-12-06T18:30', capacity: '40' },
      'unit1',
      'ev1',
    )
    expect(payload.id).toBe('ev1')
    expect(payload.capacity).toBe(40)
    expect(payload.deadline).toBe(new Date(2026, 11, 6, 18, 30).toISOString())
  })
})

describe('datetime-local 변환', () => {
  it('왕복해도 같은 값이다', () => {
    expect(toDatetimeLocal(fromDatetimeLocal('2026-12-06T18:30') ?? '')).toBe('2026-12-06T18:30')
  })

  it('비었거나 잘못된 값은 빈 문자열/null 이다', () => {
    expect(toDatetimeLocal(null)).toBe('')
    expect(fromDatetimeLocal('')).toBeNull()
  })
})

describe('formFromEvent', () => {
  it('행사 행을 편집 폼 값으로 바꾼다', () => {
    const event: EventRow = {
      id: 'e',
      org_unit_id: 'u',
      title: '제목',
      description: '설명',
      questions: [{ id: 'q1', type: 'text', label: 'a' }],
      deadline: new Date(2026, 11, 6, 18, 30).toISOString(),
      capacity: 40,
    }
    expect(formFromEvent(event)).toEqual({
      title: '제목',
      description: '설명',
      questions: event.questions,
      deadline: '2026-12-06T18:30',
      capacity: '40',
    })
  })
})
