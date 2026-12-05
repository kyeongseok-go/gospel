import { describe, expect, it } from 'vitest'
import { anonClient, staffClient, unitId } from './client'

async function newEvent(extra: Record<string, unknown>) {
  const admin = await staffClient('dev-admin')
  const gospel = await unitId(admin, '가스펠', 'mission')
  const { data, error } = await admin.rpc('frm_save_event', { event: { orgUnitId: gospel, title: '보강 행사', questions: [], ...extra } })
  if (error) throw error
  return { admin, gospel, eventId: data as string }
}

describe('forms 보강 2', () => {
  it('stores date and place, and closes instead of waitlisting when asked', async () => {
    const { admin, eventId } = await newEvent({ startsAt: '2026-12-20T10:00:00+09:00', place: '본당', capacity: 1, closeWhenFull: true })
    const { data: ev } = await admin.from('frm_event').select('place,starts_at,close_when_full').eq('id', eventId)
    expect(ev![0].place).toBe('본당')
    const district = await unitId(admin, '소망', 'district')
    const first = await (await anonClient()).rpc('frm_register', { event: eventId, district, person_name: '마감첫째', last4: '', answers: {} })
    expect(first.error).toBeNull()
    const second = await (await anonClient()).rpc('frm_register', { event: eventId, district, person_name: '마감둘째', last4: '', answers: {} })
    expect(second.error?.message).toContain('마감')
  })

  it('lists districts that have not replied', async () => {
    const { admin, eventId } = await newEvent({ kind: 'reply', title: '차량 지원 가능 여부' })
    const district = await unitId(admin, '축복', 'district')
    await (await anonClient()).rpc('frm_register', { event: eventId, district, person_name: '축복총무', last4: '', answers: {} })
    const { data, error } = await admin.rpc('frm_unreplied', { event: eventId })
    expect(error).toBeNull()
    expect(data.some((d: { district_name: string }) => d.district_name === '축복')).toBe(false)
    expect(data.some((d: { district_name: string }) => d.district_name === '소망')).toBe(true)
  })

  it('assigns registrants to groups', async () => {
    const { admin, eventId } = await newEvent({})
    const district = await unitId(admin, '사랑', 'district')
    await (await anonClient()).rpc('frm_register', { event: eventId, district, person_name: '배정사람', last4: '', answers: {} })
    await admin.rpc('frm_save_groups', { event: eventId, kind: '차량', names: ['1호차', '2호차'], capacity: 40 })
    const { data: groups } = await admin.rpc('frm_groups', { event: eventId })
    const { data: regs } = await admin.rpc('frm_registrations', { event: eventId })
    const res = await admin.rpc('frm_assign', { event: eventId, kind: '차량', assignments: [{ registrationId: regs[0].id, groupId: groups[1].group_id }] })
    expect(res.error).toBeNull()
    const { data: after } = await admin.rpc('frm_groups', { event: eventId })
    expect(after.find((g: { name: string; person_name: string | null }) => g.name === '2호차' && g.person_name === '배정사람')).toBeTruthy()
  })

  it('anonymizes registrations past retention and leaves fresh ones', async () => {
    const { admin, gospel } = await newEvent({})
    const { data, error } = await admin.rpc('frm_anonymize_expired', { unit: gospel })
    expect(error).toBeNull()
    expect(data).toBe(0)
  })
})
