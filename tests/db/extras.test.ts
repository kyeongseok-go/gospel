import { describe, expect, it } from 'vitest'
import { anonClient, cellOf, staffClient, unitId } from './client'

const EVENT = '00000000-0000-0000-0000-0000000000e1'

describe('출석 보강', () => {
  it('leader adds a visitor who appears in roster as visitor', async () => {
    const leader = await staffClient('dev-leader')
    const cell = await cellOf(leader, '달란트', '1구역')
    const { data: pid, error } = await leader.rpc('att_add_visitor', { cell, person_name: '처음온손님' })
    expect(error).toBeNull()
    const { data: types } = await leader.from('att_service_type').select('id').eq('name', '주일 대예배')
    const { data: session } = await leader.rpc('att_ensure_session', { service_type: types![0].id, on_date: '2026-11-22' })
    const { data: roster } = await leader.rpc('att_cell_roster', { cell, session })
    expect(roster.find((r: { person_id: string }) => r.person_id === pid).status).toBe('visitor')
    const reason = await leader.rpc('att_set_absence', { session, person: roster[0].person_id, reason: '출장' })
    expect(reason.error).toBeNull()
    const trend = await leader.rpc('att_person_trend', { person: roster[0].person_id, weeks: 6 })
    expect(trend.data.some((t: { reason: string | null }) => t.reason === '출장')).toBe(true)
  })

  it('lists consecutive absentees and the district × date matrix', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data: types } = await admin.from('att_service_type').select('id').eq('name', '주일 대예배')
    await admin.rpc('att_ensure_session', { service_type: types![0].id, on_date: '2026-11-15' })
    const absent = await admin.rpc('att_consecutive_absent', { unit: gospel, service_type: types![0].id, min_weeks: 1 })
    expect(absent.error).toBeNull()
    expect(absent.data.length).toBeGreaterThan(0)
    const matrix = await admin.rpc('att_matrix', { unit: gospel, service_type: types![0].id, from_date: '2026-10-01', to_date: '2026-12-31' })
    expect(matrix.error).toBeNull()
  })
})

describe('신청 보강', () => {
  it('admin marks paid, reissues edit link, and can close the public board', async () => {
    const anon = await anonClient()
    const district = await unitId(anon, '두나미스', 'district')
    const { data: reg } = await anon.rpc('frm_register', { event: EVENT, district, person_name: '회비낸사람', last4: '', answers: {} })
    const admin = await staffClient('dev-admin')
    const { data: rows } = await admin.rpc('frm_registrations', { event: EVENT })
    const row = rows.find((r: { name: string }) => r.name === '회비낸사람')
    expect((await admin.rpc('frm_admin_update', { registration: row.id, patch: { paid: true } })).error).toBeNull()
    const { data: token } = await admin.rpc('frm_reissue_edit_link', { registration: row.id })
    expect((await anon.rpc('frm_get_registration', { token: reg.editToken })).error).not.toBeNull()
    expect((await anon.rpc('frm_get_registration', { token })).error).toBeNull()
    await admin.rpc('frm_set_event_flags', { event: EVENT, public_summary: false, archived: null })
    const closed = await (await anonClient()).rpc('frm_summary', { event: EVENT })
    expect(closed.error?.message).toContain('권한')
    await admin.rpc('frm_set_event_flags', { event: EVENT, public_summary: true, archived: null })
  })
})

describe('임기 누적', () => {
  it('matrix accepts a whole-term range', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data: types } = await admin.from('att_service_type').select('id').eq('name', '주일 대예배')
    const { error } = await admin.rpc('att_matrix', { unit: gospel, service_type: types![0].id, from_date: '2026-01-04', to_date: '2026-12-06' })
    expect(error).toBeNull()
  })
})
