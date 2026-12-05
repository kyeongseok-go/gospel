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
      startsAt: null,
      place: null,
      closeWhenFull: false,
      kind: 'event',
    })
    expect('id' in payload).toBe(false)
  })

  it('기존 행사는 id 를 싣고 정원을 숫자, 마감을 ISO 로 보낸다', () => {
    const payload = toSavePayload(
      { ...emptyEventForm(), title: 't', description: 'd', deadline: '2026-12-06T18:30', capacity: '40' },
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
      startsAt: '',
      place: '',
      closeWhenFull: false,
      kind: 'event',
    })
  })

  it('일시·장소·정원 마감·종류를 폼 값으로 옮긴다', () => {
    const event: EventRow = {
      id: 'e', org_unit_id: 'u', title: 't', description: '', questions: [], deadline: null, capacity: null,
      starts_at: new Date(2026, 11, 20, 10, 0).toISOString(), place: '본당', close_when_full: true, kind: 'reply',
    }
    const form = formFromEvent(event)
    expect(form).toMatchObject({ startsAt: '2026-12-20T10:00', place: '본당', closeWhenFull: true, kind: 'reply' })
  })
})

describe('새 칸 검증과 payload', () => {
  const base = { ...emptyEventForm(), title: 't' }
  it('장소는 80자까지다', () => {
    expect(validateEventForm({ ...base, place: 'a'.repeat(80) }).place).toBeUndefined()
    expect(validateEventForm({ ...base, place: 'a'.repeat(81) }).place).toBeDefined()
  })
  it('일시가 날짜로 읽히지 않으면 오류다', () => {
    expect(validateEventForm({ ...base, startsAt: 'zzz' }).startsAt).toBeDefined()
  })
  it('payload 에 startsAt ISO, place, closeWhenFull, kind 를 싣는다', () => {
    const payload = toSavePayload(
      { ...base, startsAt: '2026-12-20T10:00', place: ' 본당 ', closeWhenFull: true, kind: 'reply' },
      'u',
    )
    expect(payload.startsAt).toBe(new Date(2026, 11, 20, 10, 0).toISOString())
    expect(payload.place).toBe('본당')
    expect(payload.closeWhenFull).toBe(true)
    expect(payload.kind).toBe('reply')
  })
})
